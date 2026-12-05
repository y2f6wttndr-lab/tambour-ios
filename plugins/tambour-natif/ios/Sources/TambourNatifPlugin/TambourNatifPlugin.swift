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
        CAPPluginMethod(name: "audioRoute", returnType: CAPPluginReturnPromise)
    ]

    private var link: ABLLinkRef?
    private var quantum: Double = 4
    private var routePending = false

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
        scheduleRoute()
    }

    // on n'agit qu'à l'arrivée d'un appareil ou au changement de catégorie (la page passe en « play-and-record » pour le vinyle) :
    // les changements que l'on provoque soi-même ne relancent rien
    @objc private func audioRouteChanged(_ n: Notification) {
        let raw = (n.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt) ?? 0
        let reason = AVAudioSession.RouteChangeReason(rawValue: raw) ?? .unknown
        if reason == .newDeviceAvailable || reason == .categoryChange { scheduleRoute() }
    }

    // regroupé et appliqué un peu après : WebKit règle d'abord sa propre session (ouverture de l'entrée), on passe derrière lui
    private func scheduleRoute() {
        DispatchQueue.main.async {
            if self.routePending { return }
            self.routePending = true
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.routePending = false; self.applyRoute() }
        }
    }

    // platine USB, la page écoute l'entrée (« play-and-record ») : l'entrée reste sur la platine (vinyle timecode).
    // Ne jamais forcer le haut-parleur ici : iOS ferait passer l'entrée sur le micro de l'iPad (erreur de la version précédente).
    // iOS ne sépare pas l'entrée et la sortie d'un même appareil USB : la sortie suit la platine (un casque ou une enceinte Bluetooth / AirPlay
    // branchés après la platine peuvent la reprendre : à essayer).
    private func applyRoute() {
        let av = AVAudioSession.sharedInstance()
        guard av.category == .playAndRecord,
              let usb = av.availableInputs?.first(where: { $0.portType == .usbAudio }) else { return }
        try? av.overrideOutputAudioPort(.none)
        if av.preferredInput?.uid != usb.uid { try? av.setPreferredInput(usb) }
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
            "available": ports(av.availableInputs ?? [])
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
}
