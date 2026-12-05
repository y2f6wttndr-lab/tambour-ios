// TAMBOUR — module natif pour iPad (Capacitor 8).
//  • Ableton Link (LinkKit) : tempo, temps et phase, lecture / arrêt partagés entre les iPad du même Wi-Fi.
//    La page lit l'état (linkState) une trentaine de fois par seconde et cale le séquenceur dessus (www/interface/ui-link.js).
//  • MIDI réseau : la session CoreMIDI « réseau » est ouverte au démarrage ; elle apparaît comme un appareil MIDI ordinaire
//    (rôle TÉLÉCOMMANDE, table TAMBOUR RÉSEAU sur le canal 16).
// Licence : GPL-3.0. LinkKit : licence d'Ableton (à vérifier avant toute diffusion de l'app).
import Foundation
import UIKit
import CoreMIDI
import AVFoundation
import Capacitor
import LinkKit

@objc(TambourNatifPlugin)
public class TambourNatifPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "TambourNatifPlugin"
    public let jsName = "TambourNatif"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "linkEnable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "linkState", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "linkSetTempo", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "linkSetPlaying", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "linkSettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "midiNetwork", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "audioRoute", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "tcStart", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "tcStop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "tcSet", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "usbState", returnType: CAPPluginReturnPromise)
    ]

    private var link: ABLLinkRef?
    private var quantum: Double = 4
    private var routePending = false
    // iOS a refusé « haut-parleur + entrée platine » (il a pris le micro) : la sortie reste sur la platine, jusqu'au prochain branchement
    private var spkFail = false
    // [VINYLE] lecture native du timecode
    private var tcEngine: AVAudioEngine?
    private var tcTimer: DispatchSourceTimer?
    private var tcWanted = false
    private var tcLastStart = Date.distantPast
    private let tcDec = TCDecoder()

    override public func load() {
        // MIDI réseau ouvert d'office : les autres iPad (et les Mac) peuvent s'y connecter
        let s = MIDINetworkSession.default()
        s.isEnabled = true
        s.connectionPolicy = .anyone
        // session de départ ; la page la change ensuite : « playback » au repos, « play-and-record » quand l'entrée vinyle sert
        let av = AVAudioSession.sharedInstance()
        try? av.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetooth, .mixWithOthers])
        try? av.setActive(true)
        NotificationCenter.default.addObserver(self, selector: #selector(audioRouteChanged(_:)), name: AVAudioSession.routeChangeNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(tcConfigChanged(_:)), name: .AVAudioEngineConfigurationChange, object: nil)
        scheduleRoute()
    }

    // on n'agit qu'à l'arrivée d'un appareil ou au changement de catégorie (la page passe en « play-and-record » pour le vinyle) :
    // les changements que l'on provoque soi-même ne relancent rien
    @objc private func audioRouteChanged(_ n: Notification) {
        let raw = (n.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt) ?? 0
        let reason = AVAudioSession.RouteChangeReason(rawValue: raw) ?? .unknown
        if reason == .newDeviceAvailable || reason == .oldDeviceUnavailable { spkFail = false }
        if reason == .newDeviceAvailable || reason == .oldDeviceUnavailable || reason == .categoryChange {
            DispatchQueue.main.async { self.notifyListeners("usb", data: ["on": self.usbPresent()]) }
            scheduleRoute()
        }
    }

    // regroupé et appliqué un peu après : WebKit règle d'abord sa propre session (ouverture de l'entrée), on passe derrière lui
    private func scheduleRoute() {
        DispatchQueue.main.async {
            if self.routePending { return }
            self.routePending = true
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.routePending = false; self.applyRoute() }
        }
    }

    // sortie de la platine : iOS l'annonce en « USB », ou en « casque » / « sortie ligne » quand la carte son de la platine
    // se déclare ainsi (puces USB courantes des platines). Un vrai casque a en général son micro (headsetMic) : on le laisse.
    private func deckOut() -> Bool {
        let av = AVAudioSession.sharedInstance()
        let usbIn = av.availableInputs?.first(where: { $0.portType == .usbAudio })
        let headset = av.availableInputs?.contains { $0.portType == .headsetMic } ?? false
        return av.currentRoute.outputs.contains { o in
            if o.portType == .usbAudio { return true }
            guard let i = usbIn, o.portType == .headphones || o.portType == .lineOut else { return false }
            return o.portName == i.portName || !headset
        }
    }

    private func usbPresent() -> Bool {
        let av = AVAudioSession.sharedInstance()
        return av.currentRoute.outputs.contains { $0.portType == .usbAudio } || av.currentRoute.inputs.contains { $0.portType == .usbAudio }
            || (av.availableInputs?.contains { $0.portType == .usbAudio } ?? false)
    }

    // platine USB branchée : iOS envoie aussi le son vers elle (elle a une sortie), d'où le son coupé. En « play-and-record »
    // (la page y passe dès qu'un appareil USB est là), on ramène la sortie sur le haut-parleur :
    //  • platine non lue : rien à perdre, le haut-parleur est forcé ;
    //  • platine lue (vinyle) : forcer le haut-parleur peut faire passer l'entrée sur le micro de l'iPad. On force, on redemande
    //    la platine en entrée, puis on vérifie 0,5 s plus tard ; si iOS a pris le micro, on annule : la sortie reste sur la platine.
    private func applyRoute() {
        let av = AVAudioSession.sharedInstance()
        guard av.category == .playAndRecord else { return }
        let usbIn = av.availableInputs?.first(where: { $0.portType == .usbAudio })
        let usbOut = deckOut()
        if tcWanted {
            if let p = usbIn, av.preferredInput?.uid != p.uid { try? av.setPreferredInput(p) }
            if spkFail { try? av.overrideOutputAudioPort(.none); return }
            if usbOut {
                try? av.overrideOutputAudioPort(.speaker)
                if let p = usbIn { try? av.setPreferredInput(p) }
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { self.checkRoute() }
            }
        } else if usbOut {
            try? av.overrideOutputAudioPort(.speaker)
        } else if !usbPresent() {
            try? av.overrideOutputAudioPort(.none)
        }
    }

    private func checkRoute() {
        let av = AVAudioSession.sharedInstance()
        guard tcWanted, !spkFail else { return }
        if !av.currentRoute.inputs.contains(where: { $0.portType == .usbAudio }) {
            spkFail = true
            try? av.overrideOutputAudioPort(.none)
            if let p = av.availableInputs?.first(where: { $0.portType == .usbAudio }) { try? av.setPreferredInput(p) }
        }
    }

    @objc func usbState(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(["on": self.usbPresent(), "speakerRefused": self.spkFail]) }
    }

    // route audio du moment, pour la fenêtre ENTRÉE (diagnostic platine USB)
    @objc func audioRoute(_ call: CAPPluginCall) {
        let av = AVAudioSession.sharedInstance()
        func ports(_ list: [AVAudioSessionPortDescription]) -> [[String: String]] {
            return list.map { p in ["type": p.portType.rawValue, "name": p.portName] }
        }
        call.resolve([
            "category": av.category.rawValue,
            "inputs": ports(av.currentRoute.inputs),
            "outputs": ports(av.currentRoute.outputs),
            "available": ports(av.availableInputs ?? []),
            "speakerRefused": spkFail
        ])
    }

    private func ensure() -> ABLLinkRef {
        if let l = link { return l }
        let l = ABLLinkNew(120)!
        link = l
        return l
    }

    // heure « maintenant » au sens de Link (horloge machine) ; la page ajoute sa propre latence
    private func now() -> UInt64 { return mach_absolute_time() }

    @objc func linkEnable(_ call: CAPPluginCall) {
        let l = ensure()
        quantum = call.getDouble("quantum") ?? quantum
        ABLLinkSetActive(l, call.getBool("on") ?? true)
        call.resolve(["enabled": ABLLinkIsEnabled(l), "connected": ABLLinkIsConnected(l)])
    }

    @objc func linkState(_ call: CAPPluginCall) {
        guard let l = link else { call.resolve(["active": false]); return }
        let st = ABLLinkCaptureAppSessionState(l)
        let t = now()
        var info = mach_timebase_info_data_t()
        mach_timebase_info(&info)
        let hostMs = Double(t) * Double(info.numer) / Double(info.denom) / 1_000_000.0
        call.resolve([
            "active": true,
            "enabled": ABLLinkIsEnabled(l),
            "connected": ABLLinkIsConnected(l),
            "peers": ABLLinkNumPeers(l),
            "tempo": ABLLinkGetTempo(st),
            "beat": ABLLinkBeatAtTime(st, t, quantum),
            "phase": ABLLinkPhaseAtTime(st, t, quantum),
            "playing": ABLLinkIsPlaying(st),
            "startStop": ABLLinkIsStartStopSyncEnabled(l),
            "quantum": quantum,
            "hostMs": hostMs
        ])
    }

    @objc func linkSetTempo(_ call: CAPPluginCall) {
        let l = ensure()
        let st = ABLLinkCaptureAppSessionState(l)
        ABLLinkSetTempo(st, call.getDouble("bpm") ?? 120, now())
        ABLLinkCommitAppSessionState(l, st)
        call.resolve()
    }

    @objc func linkSetPlaying(_ call: CAPPluginCall) {
        let l = ensure()
        let st = ABLLinkCaptureAppSessionState(l)
        ABLLinkSetIsPlaying(st, call.getBool("playing") ?? false, now())
        ABLLinkCommitAppSessionState(l, st)
        call.resolve()
    }

    // réglages Link d'Ableton (activer Link, synchro lecture / arrêt) : LinkKit demande que l'utilisateur l'active ici
    @objc func linkSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let l = self.ensure()
            guard let vc = ABLLinkSettingsViewController.instance(l), let host = self.bridge?.viewController else {
                call.reject("Réglages Link indisponibles"); return
            }
            let nav = UINavigationController(rootViewController: vc)
            vc.navigationItem.rightBarButtonItem = UIBarButtonItem(barButtonSystemItem: .done, target: self, action: #selector(self.closeSettings))
            nav.modalPresentationStyle = .formSheet
            host.present(nav, animated: true)
            call.resolve()
        }
    }

    @objc private func closeSettings() {
        DispatchQueue.main.async { self.bridge?.viewController?.dismiss(animated: true) }
    }

    @objc func midiNetwork(_ call: CAPPluginCall) {
        let s = MIDINetworkSession.default()
        if let on = call.getBool("on") { s.isEnabled = on }
        call.resolve(["enabled": s.isEnabled, "name": s.networkName, "connections": s.connections().count])
    }

    // ============ [VINYLE] TIMECODE LU EN NATIF ============
    // WebKit (getUserMedia) n'est pas fiable pour un timecode sur iOS : traitement de la voix, mono, micro de l'iPad gardé.
    // Ici l'entrée USB est ouverte directement (AVAudioEngine, mode « measurement » : sans traitement), en stéréo, décodée
    // dans le fil audio ; la page reçoit la vitesse 100 fois par seconde (événement « tc »), ou « tcerr » si l'entrée tombe.
    @objc func tcStart(_ call: CAPPluginCall) {
        tcDec.f0 = call.getDouble("f0") ?? tcDec.f0
        tcDec.dir = call.getDouble("dir") ?? tcDec.dir
        DispatchQueue.main.async {
            self.tcWanted = true
            do { call.resolve(try self.tcOpen()) } catch {
                self.tcWanted = false
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func tcStop(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.tcWanted = false; self.tcClose(); call.resolve() }
    }

    @objc func tcSet(_ call: CAPPluginCall) {
        if let f = call.getDouble("f0") { tcDec.f0 = f }
        if let d = call.getDouble("dir") { tcDec.dir = d }
        call.resolve()
    }

    private func tcClose() {
        tcTimer?.cancel(); tcTimer = nil
        if let e = tcEngine { e.stop() }
        tcEngine = nil
    }

    private func tcOpen() throws -> [String: Any] {
        tcClose()
        tcLastStart = Date()
        let av = AVAudioSession.sharedInstance()
        // la page (WebKit) est déjà passée en « play-and-record » : on n'y touche que s'il le faut (chaque changement relance WebKit)
        if av.category != .playAndRecord || av.mode == .voiceChat || av.mode == .videoChat {
            try av.setCategory(.playAndRecord, mode: .measurement, options: [.defaultToSpeaker, .allowBluetoothA2DP, .mixWithOthers])
        }
        try? av.setPreferredSampleRate(48000)
        try? av.setPreferredIOBufferDuration(0.005)
        try av.setActive(true)
        guard let usb = av.availableInputs?.first(where: { $0.portType == .usbAudio }) else {
            throw NSError(domain: "TAMBOUR", code: 1, userInfo: [NSLocalizedDescriptionKey: "PLATINE USB NON TROUVÉE"])
        }
        try av.setPreferredInput(usb)
        try? av.setPreferredInputNumberOfChannels(min(2, av.maximumInputNumberOfChannels))
        let eng = AVAudioEngine()
        let input = eng.inputNode
        let fmt = input.outputFormat(forBus: 0)
        guard fmt.sampleRate > 0, fmt.channelCount > 0 else {
            throw NSError(domain: "TAMBOUR", code: 2, userInfo: [NSLocalizedDescriptionKey: "ENTRÉE USB SANS FORMAT"])
        }
        let dec = tcDec
        dec.sr = fmt.sampleRate
        dec.reset()
        // fil audio : rien d'autre que du calcul (pas d'allocation, pas de verrou)
        let sink = AVAudioSinkNode { _, frames, abl -> OSStatus in
            let list = UnsafeMutableAudioBufferListPointer(UnsafeMutablePointer(mutating: abl))
            guard list.count > 0, let p0 = list[0].mData?.assumingMemoryBound(to: Float.self) else { return noErr }
            let n = Int(frames)
            if list.count > 1, let p1 = list[1].mData?.assumingMemoryBound(to: Float.self) {
                dec.process(UnsafePointer(p0), UnsafePointer(p1), n, 1)
            } else if list[0].mNumberChannels >= 2 {
                let st = Int(list[0].mNumberChannels)
                dec.process(UnsafePointer(p0), UnsafePointer(p0 + 1), n, st)
            } else {
                dec.process(UnsafePointer(p0), UnsafePointer(p0), n, 1)
            }
            return noErr
        }
        eng.attach(sink)
        eng.connect(input, to: sink, format: fmt)
        try eng.start()
        tcEngine = eng
        scheduleRoute()   // sortie ramenée sur le haut-parleur si iOS le permet (voir applyRoute)
        let t = DispatchSource.makeTimerSource(queue: DispatchQueue.main)
        t.schedule(deadline: .now() + .milliseconds(10), repeating: .milliseconds(10))
        t.setEventHandler { [weak self] in
            self?.notifyListeners("tc", data: ["v": dec.v, "q": dec.q, "hz": dec.hz, "lev": dec.lev])
        }
        t.resume()
        tcTimer = t
        return ["input": usb.portName, "channels": Int(fmt.channelCount), "sr": fmt.sampleRate]
    }

    // la page change la session (WebKit), la platine est débranchée ou rebranchée : le moteur s'arrête ; on le relance
    @objc private func tcConfigChanged(_ n: Notification) {
        guard let e = n.object as? AVAudioEngine, e === tcEngine else { return }
        // relance reportée (au moins 0,6 s après le démarrage précédent) plutôt qu'abandonnée : pas de boucle, pas de coupure définitive
        let wait = max(0.25, 0.6 - Date().timeIntervalSince(tcLastStart))
        DispatchQueue.main.asyncAfter(deadline: .now() + wait) {
            guard self.tcWanted, self.tcEngine === e else { return }
            do { _ = try self.tcOpen() } catch {
                self.tcWanted = false
                self.tcClose()
                self.notifyListeners("tcerr", data: ["err": error.localizedDescription])
            }
        }
    }
}

// décodeur du timecode, même méthode que le worklet tb-deck (www/moteur/synthe-worklet.js) :
// stéréo en quadrature (avant, arrière) ; sinon mono, vitesse par la période de la porteuse. Valeurs lues par la minuterie.
final class TCDecoder {
    var sr: Double = 48000, f0: Double = 1000, dir: Double = 1
    var v: Double = 0, hz: Double = 0, lev: Double = 0, q: Int = 0
    private var ph = 0.0, hl = 0.0, hr = 0.0, el = 1e-6, er = 1e-6, xc = 0.0, qs = 0.5, ref = 1e-6, tc = 0.0, fh = 0.0
    private var ix = 0.0, zs = 0.0, zt = 0.0, zp = 0.0, arm = false, mv = 0.0, hold = 2048

    func reset() {
        ph = 0; hl = 0; hr = 0; el = 1e-6; er = 1e-6; xc = 0; qs = 0.5; ref = 1e-6; tc = 0; fh = 0
        ix = 0; zs = 0; zt = 0; zp = 0; arm = false; mv = 0; hold = Int(sr * 0.04)
        v = 0; hz = 0; lev = 0; q = 0
    }

    func process(_ pl: UnsafePointer<Float>, _ pr: UnsafePointer<Float>, _ n: Int, _ st: Int) {
        let SR = sr, f0 = self.f0
        let kt = 1 - exp(-1 / (SR * 0.003)), kh = 1 - exp(-2 * Double.pi * 40 / SR)
        let ke = 1 - exp(-1 / (SR * 0.01)), kr = 1 - exp(-1 / (SR * 4)), w = 2 * Double.pi * f0 / SR
        var qq = 0
        for j in 0..<n {
            var l = Double(pl[j * st]), r = Double(pr[j * st])
            hl += kh * (l - hl); hr += kh * (r - hr); l -= hl; r -= hr
            el += ke * (l * l - el); er += ke * (r * r - er); xc += ke * (l * r - xc)
            let e = el + er
            ref = max(e, ref + (e - ref) * kr)
            let p = atan2(l / (el + 1e-12).squareRoot(), r / (er + 1e-12).squareRoot())
            var d = p - ph
            if d > Double.pi { d -= 2 * Double.pi } else if d < -Double.pi { d += 2 * Double.pi }
            ph = p
            let cr = abs(xc) / (el * er + 1e-24).squareRoot(), bl = min(el, er) / (max(el, er) + 1e-24)
            qs += ke * ((cr < 0.5 && bl > 0.1 ? 1 : 0) - qs)
            let stereo = qs > 0.5
            let x = el >= er ? l : r, a = 0.25 * max(el, er).squareRoot()
            ix += 1
            if x < -a { arm = true }
            if arm && zs <= 0 && x > 0 {
                let t = ix - 1 + zs / (zs - x), per = t - zt
                zt = t; arm = false
                if per > 1.5 {
                    let ok = zp > 0 && abs(per - zp) < 0.2 * zp, f = SR / per
                    zp = per
                    if ok { mv = (f < 3 * f0 && f > 0.05 * f0) ? f / f0 : 0 }
                }
            }
            if ix - zt > SR / (0.05 * f0) { mv = 0; zp = 0 }
            zs = x
            if hold > 0 { hold -= 1 }
            let on = hold == 0 && e > ref * 3e-4 && e > 2e-6
            let vv = stereo ? d / w * dir : mv, ff = stereo ? d * SR / (2 * Double.pi) : mv * f0
            tc += kt * ((on ? vv : 0) - tc)
            fh += ke * ((on ? ff : 0) - fh)
            qq = on ? (stereo ? 2 : (mv != 0 ? 1 : 0)) : 0
        }
        v = tc; hz = fh; lev = el + er; q = qq
    }
}
