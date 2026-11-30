/* TAMBOUR·5 — interface : écran RÉGLAGES (audio, MIDI, pages du SMC, mes affectations, mémoire, aide) — page ■8
 * Licence : GPL-3.0 (voir CREDITS.md).
 */
const REG = (() => {
  'use strict';
  const { h, key, press, drag, menu, pop, pbtn, seg, toast, clamp } = UI;
  const SECTIONS = [['audio', 'AUDIO'], ['midi', 'MIDI'], ['pages', 'PAGES DU SMC'], ['learn', 'MES AFFECTATIONS'], ['memoire', 'MÉMOIRE'], ['aide', 'AIDE']];
  let body = null, live = [], cur = null, rev = -1, adv = false;
  const keys = {};

  const line = (label, ...ctl) => h('div', { class: 'rl' }, h('span', { class: 'rk' }, label), h('div', { class: 'rv' }, ...ctl));
  const btn = (label, fn, cls) => { const b = h('button', { class: 'rbtn ' + (cls || '') }, label); press(b, { tap: fn }); return b; };
  function slider(id, w = 320) {
    const fill = h('i'), val = h('span', { class: 'sv' }), bar = h('div', { class: 'hs', style: 'width:' + w + 'px', role: 'slider', 'aria-label': CTRL.label(id) }, fill);
    drag(bar, () => id, { axis: 'x', range: w });
    let last = '';
    live.push(() => { const x = CTRL.get01(id), t = CTRL.text(id); if (x + t === last) return; last = x + t; fill.style.width = (x * 100).toFixed(1) + '%'; val.textContent = t; });
    return h('span', { class: 'hsw' }, bar, val);
  }
  function stepper(get, set, fmt, lo, hi) {
    const v = h('span', { class: 'stv' });
    const upd = () => { v.textContent = fmt(get()); };
    const b1 = btn('−', () => { set(clamp(get() - 1, lo, hi)); upd(); }), b2 = btn('+', () => { set(clamp(get() + 1, lo, hi)); upd(); });
    upd(); return h('span', { class: 'stp' }, b1, v, b2);
  }
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function pickFile(accept, fn) {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept;
    i.onchange = () => { const f = i.files && i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => fn(String(r.result)); r.readAsText(f); };
    i.click();
  }
  const saveMidi = () => { TB.save(); };

  // ---------- sections ----------
  const R = {
    audio() {
      const st = h('span', { class: 'rtxt' });
      live.push(() => {
        const c = TB.ctx;
        const ms = (x) => Math.round((x || 0) * 1000);
        st.textContent = c ? (c.state === 'running' ? 'ACTIF' : 'EN PAUSE (TOUCHEZ L’ÉCRAN)') + ' · ' + c.sampleRate + ' Hz · TAMBOUR·5 ' + ms(c.baseLatency) + ' ms + SYSTÈME ' + ms(c.outputLatency) + ' ms' : 'NON DÉMARRÉ';
        lat.textContent = c ? 'TAMPON AUDIO : ' + ms(c.baseLatency) + ' ms · EFFETS ET COMPRESSEURS : 0 ms · SORTIE DU SYSTÈME (pilote, carte son, casque) : ' + ms(c.outputLatency) + ' ms, hors de portée de la page' : '';
      });
      const lat = h('span', { class: 'rnote' });
      const LV = ['min', 'normale', 'stable', 'large'], cur = TB.latency.get();
      const latSeg = seg(['MINIMALE', 'NORMALE', 'STABLE', 'TRÈS STABLE'], Math.max(0, LV.indexOf(cur)), (v) => {
        TB.latency.set(LV[v]); TB.save(); CTRL.saveUI();
        if (TB.ctx) pop(latSeg, (p) => { p.append(h('div', { class: 'pop-t' }, 'RELANCER LE MOTEUR AUDIO ?'), h('div', { class: 'pop-v' }, 'Le réglage de latence s’applique au démarrage du son. Le motif et les sons sont gardés.'),
          h('div', { class: 'pop-row' }, pbtn('RELANCER MAINTENANT', () => location.reload()), pbtn('PLUS TARD', UI.closePop))); });
      });
      return [
        line('MOTEUR AUDIO', st),
        line('LATENCE', latSeg, lat),
        h('p', { class: 'rpara' }, 'STABLE (réglage par défaut) laisse au moteur un tampon assez grand pour ne pas craquer quand on touche l’écran. TRÈS STABLE double encore cette marge, pour les iPad les plus anciens. NORMALE et MINIMALE réduisent le délai entre le geste et le son, au risque de craquements. Les compresseurs, le limiteur, les effets de piste et les effets de jeu de TAMBOUR·5 n’anticipent pas : ils n’ajoutent aucun retard. Le chiffre total additionne deux parts : celle de TAMBOUR·5 (le tampon audio, affiché ci-dessus) et celle du système, que le navigateur ne mesure qu’une fois le son lancé. Sous Windows, Chrome passe par le mixeur du système (souvent 10 à 20 ms) ; sur Mac la sortie intégrée ou une interface USB descendent plus bas ; un casque Bluetooth ajoute 100 à 250 ms.'),
        line('VOLUME GÉNÉRAL', slider('fx:mst.vol')),
        line('DRIVE MASTER', slider('fx:mst.drive')),
        line('COMPRESSEUR', slider('fx:mst.thr', 150), slider('fx:mst.amt', 150)),
        line('BUS BATTERIE', slider('fx:bus.thr', 150), slider('fx:bus.amt', 150)),
        line('TEMPO', slider('bpm')),
        line('COMMANDES', seg(['EN HAUT', 'EN BAS'], ST.barBas !== false ? 1 : 0, (v) => { ST.barBas = !!v; document.body.classList.toggle('barre-bas', ST.barBas); CTRL.saveSoon(); }),
          h('span', { class: 'rnote' }, 'pages, transport et tempo en bas de l’écran, comme sur le SMC-Mixer')),
        line('MODE LÉGER', seg(['NON', 'OUI'], ST.light ? 1 : 0, (v) => { ST.light = !!v; document.body.classList.toggle('leger', ST.light); CTRL.saveSoon(); }),
          h('span', { class: 'rnote' }, 'moins de lueurs et d’animations, pour les tablettes plus anciennes')),
        line('SÉCURITÉ', btn('PANIQUE · TOUT COUPER', () => { MIDI.panic(); toast('TOUTES LES NOTES SONT COUPÉES'); }, 'warn'), btn('ÉCOUTER LA PISTE CHOISIE', () => CTRL.audition(ST.sel))),
        h('p', { class: 'rpara' }, 'Sur iPad : si rien ne sort, vérifiez le volume et le bouton silencieux, puis touchez l’écran une fois. Pour un plein écran, ajoutez la page à l’écran d’accueil (Partager → Sur l’écran d’accueil).')
      ];
    },
    midi() {
      const M = TB.S.midi;
      const status = h('span', { class: 'rtxt' }), ins = h('div', { class: 'ports' }), mon = h('pre', { class: 'mon' }), clk = h('span', { class: 'rtxt' });
      let pr = -1, mr = -1, lastClock = 0, clockOn = false, lastT = 0, leds = [];
      live.push(() => { for (const f of leds) f(); });
      // un appareil par ligne (ses deux ports éventuels sont réunis) : actif ou non ; SMC : il suit les pages ; clavier : piste jouée
      const drawPorts = () => {
        ins.textContent = ''; leds = [];
        const L = MIDI.devices, nSmc = L.filter((d) => d.smc).length;
        if (!L.length) ins.append(h('div', { class: 'rnote' }, MIDI.ok ? 'Aucun appareil MIDI. Branchez le SMC-Mixer ou un clavier (USB, ou Bluetooth appairé dans le système).' : '—'));
        for (const D of L) {
          const c = MIDI.cfg(D.key), led = h('i', { class: 'led' });
          leds.push(() => led.classList.toggle('on', MIDI.active(D.key)));
          const redraw = () => { CTRL.saveSoon(); MIDI.bind(); pr = -1; };
          const what = D.smc ? 'SMC-MIXER · ' + (D.role === 'principal' ? 'SUIT LES PAGES DE L’ÉCRAN' : 'SECOND · SA PAGE : ' + PAGES.name(D.page)) + (D.outs ? '' : ' · AUCUNE SORTIE POUR LES VOYANTS') : 'CLAVIER / CONTRÔLEUR';
          const rows = [h('div', { class: 'port' }, led, h('span', { class: 'pn' }, D.name), seg(['ARRÊT', 'ACTIF'], c.on ? 1 : 0, (v) => { c.on = v; redraw(); }), h('span', { class: 'rk2' }, what))];
          if (D.smc && nSmc > 1) rows.push(h('div', { class: 'port sub' }, h('span', { class: 'rk2' }, 'RÔLE'), seg([{ n: 'PREMIER (SUIT L’ÉCRAN)', v: 'principal' }, { n: 'SECOND (SA PROPRE PAGE, ⏪ + CARRÉ)', v: 'second' }], D.role, (v) => { c.role = v; redraw(); })));
          if (!D.smc) rows.push(h('div', { class: 'port sub' }, h('span', { class: 'rk2' }, 'NOTES VERS'), seg([{ n: 'PISTE CHOISIE', v: -1 }].concat([...Array(8)].map((_, k) => ({ n: 'T' + (k + 1), v: k }))), c.target == null ? -1 : c.target, (v) => { c.target = v; redraw(); })));
          if (adv) rows.push(h('div', { class: 'port sub' }, h('span', { class: 'rk2' }, 'TYPE'), seg([{ n: 'AUTO', v: 'auto' }, { n: 'SMC (MACKIE)', v: 'smc' }, { n: 'CLAVIER / AUTRE', v: 'clavier' }], c.type || 'auto', (v) => { c.type = v; redraw(); }),
            h('span', { class: 'rnote' }, 'ports : ' + MIDI.ins.filter((x) => x.phys === D.key).map((x) => x.name).join(' + ') + ' · sorties : ' + (MIDI.outs.filter((o) => o.phys === D.key).map((o) => o.name).join(' + ') || 'aucune'))));
          ins.append(h('div', { class: 'ctrl' + (c.on ? '' : ' off') }, ...rows));
        }
      };
      live.push(() => {
        status.textContent = MIDI.status;
        const sig = JSON.stringify(MIDI.devices) + MIDI.devices.map((d) => JSON.stringify(MIDI.cfg(d.key))).join() + adv;
        if (sig !== pr) { pr = sig; drawPorts(); }
        if (!adv) return;
        if (MIDI.monRev !== mr) { mr = MIDI.monRev; mon.textContent = MIDI.mon.slice(-11).map((m) => String(m.pk).slice(0, 18).padEnd(18) + '  CH' + String(m.ch).padEnd(3) + m.t).join('\n') || '(rien reçu)'; }
        const now = performance.now(); if (now - lastT > 500) { clockOn = MIDI.clock !== lastClock; lastClock = MIDI.clock; lastT = now; clk.textContent = clockOn ? 'HORLOGE MIDI REÇUE' : 'PAS D’HORLOGE MIDI'; }
      });
      // essai du voyant de tranche : chenille 1 → 8
      const test = btn('ESSAYER', () => {
        const u = MIDI.testMeter();
        toast(u.length === 8 ? 'BOUGEZ D’ABORD LES FADERS DU SMC (LEUR POSITION N’EST PAS ENCORE CONNUE)'
          : u.length ? 'VOYANTS 1 → 8 · FADERS ' + u.join(', ') + ' : BOUGEZ-LES UNE FOIS POUR ACTIVER LEUR VOYANT' : 'VOYANTS 1 → 8');
      });
      const hold = stepper(() => Math.round((+ST.ledHold >= 40 ? +ST.ledHold : 150) / 10), (v) => { ST.ledHold = v * 10; CTRL.saveSoon(); }, (v) => v * 10 + ' MS', 6, 40);   // par pas de 10 ms
      const W = [
        line('ÉTAT', status, btn(MIDI.ok ? 'RELIRE LES PORTS' : 'ACTIVER LE MIDI', () => { localStorage.setItem('tambour5.midi', 'oui'); MIDI.enable().then(() => { rev = -1; }); })),
        h('div', { class: 'rl col' }, h('span', { class: 'rk' }, 'APPAREILS'), ins),
        h('p', { class: 'rpara' }, 'SMC-Mixer en mode DAW : branchez-le et passez de page en page (onglets du haut, ou ⏪ puis un carré ■1–■8 sur le SMC, « » = page précédente / suivante). Ce que fait chaque bouton dans chaque page : section PAGES DU SMC. Pour vos propres affectations : MES AFFECTATIONS (mode apprentissage).'),
        line('VOYANT DE PISTE', seg([{ n: 'À CHAQUE NOTE', v: 'notes' }, { n: 'CARRÉ ■ À CHAQUE NOTE', v: 'carre' }, { n: 'REPRISE DU FADER', v: 'reprise' }, { n: 'ÉTEINT', v: 'eteint' }], ST.ledMode || 'notes', (v) => { ST.ledMode = v; CTRL.saveSoon(); }), test),
        line('DURÉE DE L’ÉCLAT', hold, h('span', { class: 'rnote' }, 'allongez si le voyant rate des notes, raccourcissez si les notes rapides se fondent')),
        h('p', { class: 'rpara' }, 'Le voyant au-dessus de chaque fader du SMC clignote quand le fader n’est pas à la valeur que le logiciel lui renvoie (le SMC ne sait pas encore l’allumer fixe). À CHAQUE NOTE : TAMBOUR·5 renvoie la position exacte de chaque fader (voyant éteint) et le fait clignoter un court instant à chaque note de la piste ; bougez une fois chaque fader après avoir branché le SMC, pour que sa position soit connue. CARRÉ ■ : c’est le voyant du carré de la piste qui s’allume à chaque note. REPRISE : le voyant clignote tant que le fader n’a pas rejoint la valeur (après un changement de page). ESSAYER fait passer un éclat de la tranche 1 à la tranche 8.'),
        line('', btn(adv ? 'MASQUER LES RÉGLAGES AVANCÉS ▴' : 'RÉGLAGES AVANCÉS ▾', () => { adv = !adv; open('midi'); }))
      ];
      if (!adv) return W;
      const wiz = h('div', { class: 'wiz' });
      let wsig = '';
      live.push(() => {
        const L = MIDI.navLearn, smcs = MIDI.devices.filter((d) => d.smc), sig = L ? L.key + L.k : smcs.map((d) => d.key + JSON.stringify(MIDI.cfg(d.key).nav || {})).join();
        if (sig === wsig) return; wsig = sig; wiz.textContent = '';
        if (L) { wiz.append(h('div', { class: 'wiz-t' }, 'APPUYEZ SUR : ' + MIDI.NAVLBL[MIDI.NAVNAMES[L.k]] + '  (' + (L.k + 1) + ' / ' + MIDI.NAVNAMES.length + ')'), btn('PASSER (CE BOUTON N’EXISTE PAS)', () => MIDI.navLearnSkip()), btn('ANNULER', () => { for (let k = 0; k < 12; k++) MIDI.navLearnSkip(); })); return; }
        if (!smcs.length) wiz.append(h('span', { class: 'rnote' }, 'aucun SMC branché'));
        for (const D of smcs) {
          const nav = Object.assign({}, MIDI.NAVDEF, MIDI.cfg(D.key).nav || {});
          wiz.append(h('div', { class: 'port' }, h('span', { class: 'pn' }, D.name), btn('APPRENDRE LES BOUTONS DU BAS', () => MIDI.navLearnStart(D.key)), btn('PAR DÉFAUT', () => { MIDI.cfg(D.key).nav = {}; CTRL.saveSoon(); wsig = ''; }),
            h('span', { class: 'rnote' }, MIDI.NAVNAMES.map((k) => MIDI.NAVLBL[k].split(' ')[0] + ' ' + nav[k]).join(' · '))));
        }
      });
      return W.concat([
        line('PROFIL SMC (MACKIE)', seg(['NON', 'OUI'], ST.smcProfile ? 1 : 0, (v) => { ST.smcProfile = !!v; CTRL.saveSoon(); }), h('span', { class: 'rnote' }, 'NON = le SMC se comporte comme un contrôleur ordinaire (vos affectations seulement)')),
        h('div', { class: 'rl col' }, h('span', { class: 'rk' }, 'BOUTONS DU BAS'), wiz),
        line('TRANCHES À L’ÉCRAN', seg(['FADERS ET BOUTONS', 'PADS ET MACROS'], ST.smc === 'branche' ? 1 : 0, (v) => { ST.smc = v ? 'branche' : 'ecran'; CTRL.saveSoon(); }),
          seg(['BASCULE AUTO NON', 'BASCULE AUTO OUI'], ST.autoSmc ? 1 : 0, (v) => { ST.autoSmc = !!v; CTRL.saveSoon(); }), h('span', { class: 'rnote' }, 'bascule auto : PADS ET MACROS quand un SMC est branché')),
        line('FADERS (PADS ET MACROS)', seg(['NIVEAU', 'ENVOI FX'], ST.smcSwap ? 1 : 0, (v) => { ST.smcSwap = !!v; CTRL.saveSoon(); })),
        line('ROUTAGE DES NOTES', seg(['OMNI → PISTE CHOISIE', 'CANAL 1–8 → PISTE 1–8'], M.mode, (v) => { M.mode = v; if (!v) M.target = ST.sel; saveMidi(); })),
        line('CANAL BATTERIE (GM)', stepper(() => M.drumCh, (v) => { M.drumCh = v; saveMidi(); }, (v) => (v ? 'CANAL ' + v : 'AUCUN'), 0, 16),
          h('span', { class: 'rnote' }, 'notes 35–51 → pistes 1–4, 52–55 → pistes 5–8')),
        line('ZONE SÉQUENCES', seg(['NON', 'OUI'], M.zone ? 1 : 0, (v) => { M.zone = v; saveMidi(); }),
          stepper(() => M.zb | 0, (v) => { M.zb = v; saveMidi(); }, (v) => PARAMS.note(v) + ' → ' + PARAMS.note(v + 15), 0, 112),
          btn('APPRENDRE', () => { MIDI.zoneLearnStart(); toast('JOUEZ LA TOUCHE LA PLUS GRAVE DE VOTRE CLAVIER'); }),
          h('span', { class: 'rnote' }, 'les 16 touches les plus graves d’un clavier lancent les séquences 1 à 16')),
        line('PITCH BEND', stepper(() => M.pbr, (v) => { M.pbr = v; saveMidi(); }, (v) => '± ' + v + ' DEMI-TONS', 1, 24)),
        line('VÉLOCITÉ', seg([{ n: 'DOUCE', v: 0.6 }, { n: 'LINÉAIRE', v: 1 }, { n: 'DURE', v: 1.6 }], M.vcurve, (v) => { M.vcurve = v; saveMidi(); })),
        line('HORLOGE MIDI', seg(['IGNORER', 'SUIVRE START / STOP'], ST.clockIn ? 1 : 0, (v) => { ST.clockIn = !!v; CTRL.saveSoon(); }), clk),
        line('AU DÉMARRAGE', btn('NE PLUS OUVRIR LE MIDI TOUT SEUL', () => { localStorage.setItem('tambour5.midi', 'non'); toast('LE MIDI NE S’OUVRIRA PLUS TOUT SEUL'); })),
        h('div', { class: 'rl col' }, h('span', { class: 'rk' }, 'MONITEUR'), mon),
        h('p', { class: 'rpara' }, 'Le MIDI fonctionne dans Chrome, Edge ou Opera sur ordinateur (Mac, Windows, Linux) et sur Android. Safari, l’iPad et l’iPhone n’ont pas de MIDI dans le navigateur : sur iPad, tout se joue au doigt, avec les mêmes pages.')]);
    },
    pages() {
      const card = (id, k) => {
        const P = PAGES.D[id], I = PAGES.info(id), uniq = (a) => (a.every((x) => x === a[0]) ? '' : a.join(' · '));
        const lbl = (r) => uniq([...Array(8)].map((_, n) => PAGES.label(id, r, n)));
        const m = (a, b, c) => h('div', { class: 'mrow smc' }, h('span', {}, a), h('span', {}, b + (c ? ' — ' + c : '')));
        return h('div', { class: 'pgcard' + (id === PAGES.cur() ? ' cur' : '') },
          h('div', { class: 'pgc-t' }, h('b', {}, '■' + (k + 1)), h('span', {}, P.n), btn('OUVRIR', () => PAGES.go(id))),
          h('div', { class: 'maps' },
            m('M', I.rows[0][1], lbl('M')), m('S', I.rows[1][1], lbl('S')), m('R', I.rows[2][1], lbl('R')), m('■', I.rows[3][1], lbl('SEL')),
            m('MOLETTES', I.v, uniq([...Array(8)].map((_, n) => PAGES.vlabel(id, n)))), m('FADERS', I.f),
            m('◀ ▶', I.le + ' / ' + I.ri), m('⏩', I.ff)));
      };
      return [
        h('p', { class: 'rpara' }, 'Huit pages, les mêmes sur l’écran et sur le SMC-Mixer : toucher un onglet en haut change ce que font les boutons du SMC ; sur le SMC, ⏪ (MODE) fait clignoter les carrés, un carré ■1–■8 choisit la page, « » passe à la page précédente / suivante. Pas de SHIFT (celui du SMC n’envoie rien), pas d’appui long : chaque bouton fait une seule chose dans une page.'),
        h('div', { class: 'maps' },
          h('div', { class: 'mrow smc' }, h('span', {}, 'PARTOUT'), h('span', {}, '⏵ lecture / arrêt · ⏸ enregistrement à la volée tant qu’on le tient · ⏺ enregistrement (armé : ⏵ ou une note le lance) · ▲ ▼ piste précédente / suivante · V-pot poussé = valeur par défaut · touches 1–8 du clavier d’ordinateur = pages')),
          h('div', { class: 'mrow smc' }, h('span', {}, 'À L’ÉCRAN'), h('span', {}, 'la ligne sous les onglets rappelle la page ; ▲ ▼ ◀ ▶ ⏩ s’y touchent, comme sur le SMC'))),
        ...PAGES.LIST.map(card)];
    },
    learn() {
      const tbl = h('div', { class: 'maps' });
      const MODES = { cc: ['abs', 'rel1', 'rel2'], note: ['toggle', 'momentary'], pb: ['abs'] };
      const ML = { abs: 'ABSOLU', rel1: 'RELATIF 1', rel2: 'RELATIF 2', toggle: 'BASCULE', momentary: 'MOMENTANÉ' };
      const draw = () => {
        tbl.textContent = '';
        tbl.append(h('div', { class: 'mrow mh' }, h('span', {}, 'SOURCE'), h('span', {}, 'CIBLE'), h('span', {}, 'MODE'), h('span', {}, 'PLAGE'), h('span', {}, 'REPRISE'), h('span', {}, 'PAGE'), h('span', {}, '')));
        for (const m of MIDI.maps) {
          const tgt = m.target.replace(':ch', ':sel');
          const lab = CTRL.label(tgt).replace(/^T\d \S+ · /, m.target.includes(':ch') ? 'PISTE DU CANAL · ' : m.target.includes(':sel') ? 'PISTE CHOISIE · ' : '$&');
          const mb = btn(ML[m.mode] || m.mode, () => { const L = MODES[m.type] || ['abs']; m.mode = L[(L.indexOf(m.mode) + 1) % L.length]; mb.textContent = ML[m.mode]; CTRL.saveSoon(); });
          const rb = btn(Math.round((m.min || 0) * 100) + '–' + Math.round((m.max == null ? 1 : m.max) * 100) + ' %', () => rangePop(rb, m));
          const pb = btn(m.pickup ? 'OUI' : 'NON', () => { m.pickup = !m.pickup; pb.textContent = m.pickup ? 'OUI' : 'NON'; CTRL.saveSoon(); });
          // une affectation apprise sur le SMC vaut pour sa page ; TOUTES = dans toutes les pages
          const gb = btn(m.page ? PAGES.name(m.page) : 'TOUTES', () => { if (m.page) delete m.page; else m.page = PAGES.cur(); gb.textContent = m.page ? PAGES.name(m.page) : 'TOUTES'; CTRL.saveSoon(); });
          tbl.append(h('div', { class: 'mrow' + (m.builtin ? ' bi' : '') }, h('span', { class: 'src' }, MIDI.sigText(m).replace(/ · PAGE .*$/, '')), h('span', { class: 'tg' }, lab), mb, rb, m.type === 'cc' || m.type === 'pb' ? pb : h('span', {}, '—'),
            gb, btn('✕', () => MIDI.removeMap(m), 'x')));
        }
      };
      const rangePop = (a, m) => pop(a, (p) => {
        p.append(h('div', { class: 'pop-t' }, 'PLAGE DE ' + MIDI.sigText(m)));
        const v = h('span', { class: 'pop-big' });
        const upd = () => { v.textContent = Math.round(m.min * 100) + ' % → ' + Math.round(m.max * 100) + ' %'; CTRL.saveSoon(); rev = -1; };
        if (m.min == null) m.min = 0; if (m.max == null) m.max = 1; upd();
        p.append(v, h('div', { class: 'pop-s' }, 'MINIMUM'), seg([0, 10, 25, 50, 75].map((x) => ({ n: x + ' %', v: x / 100 })), m.min, (x) => { m.min = x; upd(); }),
          h('div', { class: 'pop-s' }, 'MAXIMUM'), seg([25, 50, 75, 90, 100].map((x) => ({ n: x + ' %', v: x / 100 })), m.max, (x) => { m.max = x; upd(); }),
          h('div', { class: 'pop-row' }, pbtn('INVERSER', () => { const t = m.min; m.min = m.max; m.max = t; upd(); UI.closePop(); })));
      });
      draw(); let r = -1;
      live.push(() => { const s = MIDI.maps.length + '|' + MIDI.maps.map((m) => m.target + m.num + m.mode + (m.page || '')).join(); if (s !== r) { r = s; draw(); } });
      const nb = btn('NOUVELLE AFFECTATION…', () => targetPicker(nb));
      const lm = h('span', {}); let lms = null;
      live.push(() => { if (lms === !!ST.learnMode) return; lms = !!ST.learnMode; lm.textContent = ''; lm.append(seg(['ARRÊT', 'MARCHE'], lms ? 1 : 0, (v) => { ST.learnMode = !!v; if (v) toast('MODE APPRENTISSAGE : CHOISISSEZ UNE PAGE EN HAUT, TOUCHEZ UN RÉGLAGE, BOUGEZ LE CONTRÔLE'); })); });
      return [
        line('MODE APPRENTISSAGE', lm, h('span', { class: 'rnote' }, 'aussi : LEARN au bout de la ligne sous les onglets')),
        h('p', { class: 'rpara' }, 'En marche : touchez un réglage ou un bouton à l’écran (n’importe quelle page), puis bougez le contrôle MIDI ; recommencez autant que vous voulez, puis touchez le bandeau pour sortir. Appris sur le SMC, un contrôle ne change que dans la page où vous étiez : les autres pages gardent leur rôle, vous composez ainsi vos propres pages. Les codeurs sans fin sont reconnus tout seuls (mode relatif). « Reprise » : la valeur ne saute pas, elle attend que le contrôle physique la rejoigne.'),
        h('div', { class: 'rl' }, nb, btn('EXPORTER', () => download(new Blob([JSON.stringify(MIDI.exportMaps(), null, 1)], { type: 'application/json' }), 'tambour5-midi-learn.json')),
          btn('IMPORTER', () => pickFile('.json,application/json', (t) => { try { MIDI.importMaps(JSON.parse(t)); CTRL.saveSoon(); toast('AFFECTATIONS IMPORTÉES'); } catch (e) { toast('FICHIER ILLISIBLE'); } })),
          btn('PAR DÉFAUT', () => MIDI.resetMaps())),
        tbl
      ];
    },
    memoire() {
      const bars = { v: 4 }, st = h('span', { class: 'rtxt' }, ''), bk = SONS.manager();
      live.push(bk.frame);
      return [
        line('CETTE TABLETTE', btn('SAUVER MAINTENANT', () => { TB.save(); CTRL.saveUI(); toast('PROJET SAUVÉ DANS LE NAVIGATEUR'); }),
          btn('RECHARGER LA SAUVEGARDE', () => { if (TB.restoreLocal()) { CTRL.syncFromPattern(); toast('SAUVEGARDE RECHARGÉE'); } else toast('AUCUNE SAUVEGARDE'); })),
        h('p', { class: 'rpara' }, 'Chaque modification est sauvée automatiquement dans le navigateur. Exportez un fichier pour garder une copie ou passer d’un appareil à l’autre.' +
          (window.top !== window.self ? ' Dans l’aperçu Claude, les téléchargements sont bloqués : exportez depuis la version installée (dossier ou tambour5.html).' : '')),
        line('FICHIER PROJET', btn('EXPORTER (.json)', () => download(new Blob([CTRL.projectJSON()], { type: 'application/json' }), 'tambour5-projet.json')),
          btn('IMPORTER', () => pickFile('.json,application/json', (t) => { try { CTRL.loadProject(t); toast('PROJET CHARGÉ'); } catch (e) { toast('FICHIER ILLISIBLE : ' + e.message); } }))),
        line('EXPORT AUDIO', seg([1, 2, 4, 8, 16].map((n) => ({ n: n + (n > 1 ? ' MESURES' : ' MESURE'), v: n })), bars.v, (v) => { bars.v = v; }),
          btn('EXPORTER EN WAV', async () => {
            const sec = bars.v * 4 * 60 / TB.S.bpm + 1.5;
            st.textContent = 'RENDU EN COURS…';
            try { const b = await TB.render(sec, { pattern: true }); download(TB.wav(b), 'tambour5-' + bars.v + 'mesures.wav'); st.textContent = 'WAV PRÊT · ' + sec.toFixed(1) + ' s'; }
            catch (e) { st.textContent = 'ERREUR : ' + e.message; }
          }), st),
        line('NOUVEAU', btn('MOTIF DE DÉMO', () => { TB.seq.demo(); TB.save(); toast('MOTIF DE DÉMO'); }),
          btn('NOUVEAU PROJET…', (e) => pop(e.currentTarget || null, (p) => {
            p.append(h('div', { class: 'pop-t' }, 'REPARTIR DES SONS ET DU MOTIF D’ORIGINE ?'), h('div', { class: 'pop-v' }, 'Annuler (↶) permet de revenir en arrière.'),
              h('div', { class: 'pop-row' }, pbtn('OUI', () => { TB.commit(); TB.load({ bpm: 120, kit: TB.defaults.kit(), pat: TB.defaults.pat() }); CTRL.syncFromPattern(); TB.save(); UI.closePop(); toast('NOUVEAU PROJET'); }, 'warn'), pbtn('NON', UI.closePop)));
          }), 'warn')),
        bk.el
      ];
    },
    aide() {
      const t = (a, b) => h('div', { class: 'mrow smc' }, h('span', {}, a), h('span', {}, b));
      return [line('BULLES D’AIDE', seg(['NON', 'OUI'], ST.tips ? 1 : 0, (v) => { ST.tips = !!v; CTRL.saveSoon(); if (!v) UI.hideTip(); }),
        h('span', { class: 'rnote' }, 'souris : survolez un bouton ; doigt : touchez-le, la bulle reste 2 secondes et le bouton agit quand même · aussi « ? » sous les onglets')),
        h('div', { class: 'maps' },
        t('GLISSER', 'molettes et faders : glisser vers le haut ou le bas (la molette suit le doigt, elle ne saute pas)'),
        t('DEUX DOIGTS / MAJ', 'réglage fin pendant qu’on glisse'),
        t('DOUBLE TAP', 'valeur par défaut'),
        t('APPUI LONG', 'menu du contrôle : MIDI learn, oubli, valeur par défaut'),
        t('SÉQUENCEUR', 'tap = pas allumé/éteint · glisser le long de la rangée = peindre · vers le haut = accent · appui long = réglages du pas · ⚙ = longueur, vitesse, sens'),
        t('PADS (BRANCHÉ)', 'JOUER (tenir pour les notes longues) · STYLE (appui long : choix du style) · ALÉA · MOTIF'),
        t('ÉCRAN D’ÉDITION', 'ÉDITION · Tn ouvre les sons (styles, presets, texte chanté) · ◀ ▶ change de page · EFFETS édite le delay, la réverb, le master'),
        t('CLAVIER', 'espace = lecture/stop · Ctrl/Cmd+Z = annuler · Maj+Ctrl/Cmd+Z = rétablir · Échap = fermer'),
        t('ENREGISTRER', '● arme l’enregistrement (▶ ou une note le lance) : notes et gestes s’écrivent jusqu’à ce qu’on réappuie · ∿● (⏸ du SMC) enregistre tant qu’on le tient, puis rejoue'),
        t('AUTOMATIONS', 'au séquenceur, ∿ sur une ligne : la liste des automations enregistrées ; en choisir une affiche sa courbe, modifiable au doigt'),
        t('EFFETS', 'page EFFETS : 16 effets de jeu sur tout le mix (doigt posé = effet, hauteur = réglage) · page ÉDITION, FX PISTE : les effets de chaque piste'),
        t('PAGES', 'les onglets du haut (ou les touches 1–8) choisissent la page ; le SMC suit, et inversement (⏪ puis un carré sur le SMC)'))];
    }
  };

  function open(sec) {
    if (!R[sec]) sec = 'midi';
    cur = sec; ST.regSection = sec; live = []; body.textContent = '';
    for (const [k] of SECTIONS) keys[k].setOn(k === sec);
    body.append(h('div', { class: 'rtitle' }, SECTIONS.find((s) => s[0] === sec)[1]), ...R[sec]().filter(Boolean));
    body.scrollTop = 0;
  }
  function build() {
    const nav = h('nav', { class: 'rnav' });
    for (const [k, n] of SECTIONS) { const b = key(170, 52, 'key_wide', 'key_wide_on', n); press(b, { tap: () => open(k) }); keys[k] = b; nav.append(b); }
    nav.append(h('div', { class: 'ver tx-paper' }, h('b', {}, 'TAMBOUR·5'), h('span', {}, 'moteur + interface tactile'), h('span', {}, 'GPL-3.0')));
    body = h('div', { class: 'rbody' });
    const el = h('section', { class: 'scr reg' }, nav, h('div', { class: 'rscreen' }, body, h('div', { class: 'rglass' })));
    ST.listeners.push((what) => { if (what === 'midi') rev = -1; });
    return {
      el,
      frame() { if (rev === -1 && cur) { rev = 0; if (cur === 'midi' || cur === 'pages') open(cur); } for (const f of live) f(); },
      enter() { open(ST.regSection === 'smc' ? 'pages' : ST.regSection && R[ST.regSection] ? ST.regSection : 'midi'); }
    };
  }

  // ---------- choix d'une cible pour une nouvelle affectation ----------
  function targetPicker(anchor) {
    pop(anchor, (p) => {
      p.classList.add('picker');
      p.append(h('div', { class: 'pop-t' }, 'NOUVELLE AFFECTATION · CHOISISSEZ LA CIBLE'));
      const srcs = h('div', { class: 'pk-src' }), list = h('div', { class: 'pk-list' });
      p.append(h('div', { class: 'pk' }, srcs, list));
      const go = (id) => { UI.closePop(); MIDI.learnStart(id); };
      const item = (id, label) => { const b = h('button', { class: 'pk-i' }, label || CTRL.label(id)); press(b, { tap: () => go(id) }); return b; };
      const group = (title, ids) => { list.append(h('div', { class: 'pop-s' }, title)); const g = h('div', { class: 'pk-g' }); ids.forEach((x) => g.append(Array.isArray(x) ? item(x[0], x[1]) : item(x))); list.append(g); };
      const show = (s) => {
        list.textContent = ''; [...srcs.children].forEach((c) => c.classList.toggle('on', c._s === s));
        if (s === 'sel') {
          group('PISTE CHOISIE (SUIT LA SÉLECTION)', [['lvl:sel', 'NIVEAU'], ['cut:sel', 'FILTRE'], ['send:sel', 'ENVOI FX'], ['res:sel', 'RÉSONANCE (SYNTHÉS)']]);
          group('MOLETTES DE L’ÉCRAN D’ÉDITION (SUIVENT LA PAGE)', [...Array(8)].map((_, k) => ['slot:' + k, 'MOLETTE ' + (k + 1)]));
        } else if (s === 'fx') {
          group('EFFETS ET SORTIE', Object.keys(PARAMS.FX).map((k) => ['fx:' + k, PARAMS.FX[k].lbl]));
          group('MACROS (4 PAR PISTE)', [...Array(8)].flatMap((_, i) => [0, 1, 2, 3].map((k) => ['mac:' + i + ':' + k, 'T' + (i + 1) + ' MACRO ' + (k + 1)])));
          group('EFFETS DE JEU : LANCER (TENIR)', TB.pfx.names.map((n, k) => ['pfx:' + k, n]));
          group('EFFETS DE JEU : RÉGLAGE', TB.pfx.names.map((n, k) => ['pfxx:' + k, n]));
          group('EFFETS DE JEU : COMMANDES', [['pfxpage:0', 'PAGE STRAWBERRY'], ['pfxpage:1', 'PAGE VANILLA'], ['pfxhold', 'HOLD'], ['pfxkill', 'TOUT COUPER']]);
        } else if (s === 'gen') {
          group('GÉNÉRAL', [['bpm', 'TEMPO'], ['shuf', 'SHUFFLE'], ['grv', 'GROOVE']]);
          group('TRANSPORT ET NAVIGATION', [['playstop', 'LECTURE / STOP'], ['play', 'LECTURE'], ['stop', 'STOP'], ['rec', 'ENREGISTREMENT À LA VOLÉE (●)'], ['undo', 'ANNULER'], ['redo', 'RÉTABLIR'],
            ['sel:-1', 'PISTE PRÉCÉDENTE'], ['sel:+1', 'PISTE SUIVANTE'], ['page:-1', 'PAGE D’ÉDITION ◀'], ['page:+1', 'PAGE D’ÉDITION ▶'], ['fxmode', 'PAGE EFFETS'], ['seqpage:0', 'SÉQUENCEUR 1–16'], ['seqpage:1', 'SÉQUENCEUR 17–32'], ['seqpage:2', 'SÉQUENCEUR 33–48'], ['seqpage:3', 'SÉQUENCEUR 49–64'], ['seqpage:-1', 'PAGE SÉQ. ◀'], ['seqpage:+1', 'PAGE SÉQ. ▶']]);
          group('PAGES', PAGES.LIST.map((id, k) => ['pg:' + id, '■' + (k + 1) + ' ' + PAGES.name(id)]).concat([['pg:-1', 'PAGE PRÉCÉDENTE'], ['pg:+1', 'PAGE SUIVANTE']]));
          group('ENREGISTREMENT ET PAS', [['recv', 'ENREGISTREMENT À LA VOLÉE (TENIR)'], ['metro', 'MÉTRONOME'], ['trkfx:sel', 'EFFETS DE LA PISTE CHOISIE'], ['res:-1', 'RÉSOLUTION ◀'], ['res:+1', 'RÉSOLUTION ▶'], ['win:-1', 'PAS 1–32'], ['win:+1', 'PAS 33–64'], ['double', '×2']]);
          group('SÉQUENCES ET TRANSPOSITION', [...Array(16)].map((_, k) => ['seqslot:' + k, 'SÉQUENCE ' + (k + 1)]).concat([['transp:-1', 'TRANSPOSER −1'], ['transp:+1', 'TRANSPOSER +1'], ['transp:-12', 'OCTAVE −'], ['transp:+12', 'OCTAVE +'], ['transp:0', 'TRANSPOSITION 0']]));
        } else {
          const i = +s;
          group('BOUTONS DE LA PISTE', [['trig:' + i, 'JOUER'], ['mute:' + i, 'SOURDINE'], ['solo:' + i, 'SOLO'], ['arm:' + i, 'ENREGISTREMENT'], ['sel:' + i, 'SÉLECTIONNER'],
            ['rstyle:' + i, 'SON DANS LE STYLE'], ['rfull:' + i, 'SON ALÉATOIRE'], ['rpat:' + i, 'MOTIF ALÉATOIRE'], ['preset:' + i + ':-1', 'PRESET ◀'], ['preset:' + i + ':+1', 'PRESET ▶']]);
          for (const pg of PARAMS.pages(i)) group(pg.n, pg.k.filter(Boolean).map((k) => { const m = PARAMS.meta(i, k); return ['p:' + i + ':' + k, m ? m.lbl : k]; }));
        }
      };
      const src = (s, n) => { const b = h('button', { class: 'pk-s' }, n); b._s = s; press(b, { tap: () => show(s) }); srcs.append(b); };
      src('sel', 'PISTE CHOISIE'); for (let i = 0; i < 8; i++) src(String(i), 'T' + (i + 1) + ' ' + TB.NAMES[i]); src('fx', 'EFFETS'); src('gen', 'GÉNÉRAL');
      show('sel');
    });
  }
  // section précédente / suivante (◀ ▶ du SMC dans la page RÉGLAGES)
  function step(d) { const k = SECTIONS.findIndex((x) => x[0] === cur); open(SECTIONS[(k + d + SECTIONS.length) % SECTIONS.length][0]); }
  return { build, open: (s) => { if (body) open(s); }, step: (d) => { if (body) step(d); } };
})();
