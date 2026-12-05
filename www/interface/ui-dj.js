/* TAMBOUR·5 — interface : écran DJ (bouton DJ de la barre du bas). Le moteur est dans sources/moteur/25-dj.js (TB.dj).
 * Formes d'onde à la Serato : les deux platines défilent sous une tête de lecture fixe (graves rouges, médiums verts, aigus bleus),
 *   grille des temps, hot cues numérotés, boucle en surbrillance ; sous chaque platine, le morceau entier (toucher = aller à cet endroit).
 * Chaque platine : CHARGER un morceau (MP3, WAV, AAC…), INTERNE (▶ CUE, pitch) ou VINYLE (la platine USB et son vinyle timecode),
 *   SYNC (la platine suit TAMBOUR), volume, et 8 pads : HOT CUE (toucher = poser, puis sauter ; appui long = effacer), BOUCLE (1/8 → 16 temps),
 *   ROLL (boucle tant que le pad est tenu, puis la lecture reprend comme si de rien n'était).
 * Centre : TAMBOUR SUIT A / B (le séquenceur prend le tempo et les temps de la platine), écarts de tempo et de phase, crossfader
 *   (courbe DOUCE ou SCRATCH ; le Mixfader s'y branche par LEARN), ENTRÉE (choix de l'entrée audio, calibrage du timecode).
 * Licence : GPL-3.0 (voir CREDITS.md).
 */
const DJUI = (() => {
  'use strict';
  const { h, key, press, drag, pop, pbtn, seg, toast, clamp } = UI;
  const AB = 'AB', COLS = ['#E8343B', '#F28C28', '#F5D03B', '#46C35A', '#33C8D8', '#3F7CF0', '#9B5CF0', '#E85CB4'];
  const PMODES = ['HOT CUE', 'BOUCLE', 'ROLL', 'PATTERNS', 'CLAVIER', 'FX', 'COUCHES'], SRCS = ['MORCEAU', 'VINYLE', 'THRU', 'TAMBOUR'];
  const PREF = 'tambour5.dj.v1';
  // [VINYLE] app iPad : le timecode est lu par le module natif (entrée USB en stéréo, sans le traitement de la voix de WebKit)
  (() => {
    const NP = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TambourNatif;
    if (!NP || !NP.tcStart || !NP.addListener || !TB.dj.useNative) return;
    try { NP.addListener('tc', (e) => TB.dj.ext(e)); NP.addListener('tcerr', (e) => TB.dj.extErr(e)); } catch (e) { return; }
    // platine branchée : la page passe en « play-and-record » pour que le module natif ramène le son sur le haut-parleur
    if (NP.usbState) { try { NP.addListener('usb', (e) => TB.dj.setUsbOut(!!(e && e.on))); } catch (e) { /* rien */ }
      NP.usbState().then((r) => TB.dj.setUsbOut(!!(r && r.on)), () => {}); }
    // ancienne app sans cette fonction : on retombe sur l'entrée de la page (fallback)
    const old = (e) => e && (e.code === 'UNIMPLEMENTED' || /not implemented|unimplemented|n.est pas implément/i.test(e.message || ''));
    TB.dj.useNative({
      start: (o) => NP.tcStart(o).then((r) => ({ ok: true, label: r.input, ch: r.channels }), (e) => ({ ok: false, err: (e && e.message) || String(e), fallback: old(e) })),
      stop: () => NP.tcStop().catch(() => {}),
      set: (o) => NP.tcSet(o).catch(() => {}),
    });
  })();
  const prefs = (() => { try { return JSON.parse(localStorage.getItem(PREF)) || {}; } catch (e) { return {}; } })();
  const savePrefs = () => { try { localStorage.setItem(PREF, JSON.stringify(prefs)); } catch (e) { /* rien */ } };
  const fmtT = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); };
  const fr = (x, d) => x.toFixed(d).replace('.', ',');
  const lenTxt = (b) => (b < 1 ? '1/' + Math.round(1 / b) : String(b));

  // ---------- une platine : en-tête, source, transport, réglages, pads ----------
  function deck(k) {
    const D = () => TB.dj.deck(k);
    const file = h('input', { type: 'file', accept: 'audio/*,.mp3,.wav,.aif,.aiff,.m4a,.aac,.flac,.ogg', style: 'display:none' });
    file.addEventListener('change', async () => {
      const f = file.files && file.files[0]; file.value = ''; if (!f) return;
      toast('PLATINE ' + AB[k] + ' · ANALYSE DE « ' + f.name.toUpperCase() + ' »…');
      try { const r = await TB.dj.load(k, await f.arrayBuffer(), f.name.replace(/\.[^.]+$/, '')); toast('PLATINE ' + AB[k] + ' · ' + (r.bpm ? fr(r.bpm, 2) + ' BPM' : 'TEMPO NON TROUVÉ') + ' · ' + fmtT(r.dur)); }
      catch (e) { toast('LECTURE IMPOSSIBLE : FORMAT NON PRIS EN CHARGE PAR CET APPAREIL'); }
    });
    const nm = h('div', { class: 'dj-nm' }, 'PLATINE ' + AB[k] + ' · VIDE'), bpm = h('div', { class: 'dj-bpm lcd' }, '—'), sub = h('div', { class: 'dj-sub' }, '');
    const load = key(84, 40, 'k_sel', 'k_sel_on', 'CHARGER', { aria: 'Charger un morceau sur la platine ' + AB[k] });
    // CHARGER : au choix, un fichier ou une boucle enregistrée (MÉMOIRE › BOUCLES)
    press(load, { tap: () => pop(load, async (p) => {
      p.classList.add('wide');
      p.append(h('div', { class: 'pop-t' }, 'CHARGER SUR LA PLATINE ' + AB[k]), h('div', { class: 'pop-row' }, pbtn('UN FICHIER (MP3, WAV…)', () => { UI.closePop(); file.click(); })));
      // SONGS (MÉMOIRE › SONGS) : le projet est remplacé, la platine passe en TAMBOUR (pads = les 16 patterns)
      const sbox = h('div', { class: 'pop-row' }); p.append(h('div', { class: 'pop-s' }, 'SONGS (LE LIVE DE TAMBOUR SUR CETTE PLATINE)'), sbox);
      let SL = []; try { SL = await TB.lib.list('song'); } catch (e) { /* rien */ }
      if (!SL.length) sbox.append(h('div', { class: 'pop-v' }, 'Aucun song : MÉMOIRE › SONGS pour en enregistrer.'));
      SL.slice(0, 24).forEach((x) => sbox.append(pbtn(x.name + (x.bpm ? ' · ' + x.bpm : ''), async () => { UI.closePop();
        try { await TB.lib.load('song', x.name); UI.kitRev++; CTRL.applyMutes(); CTRL.emit('state', 'all'); TB.dj.src(k, 3); toast('PLATINE ' + AB[k] + ' · SONG ' + x.name + ' · PADS = SES 16 PATTERNS'); } catch (e) { toast('CHARGEMENT IMPOSSIBLE : ' + e.message); } })));
      const box = h('div', {}); p.append(h('div', { class: 'pop-s' }, 'BOUCLES ENREGISTRÉES'), box);
      let L = []; try { L = await TB.boucles.list(); } catch (e) { /* rien */ }
      if (!L.length) { box.append(h('div', { class: 'pop-v' }, 'Aucune boucle : MÉMOIRE › BOUCLES pour en enregistrer pendant la lecture.')); return; }
      const row = h('div', { class: 'pop-row' }); box.append(row);
      L.slice(0, 24).forEach((b) => row.append(pbtn(b.name, async () => { UI.closePop(); const r = await TB.boucles.toDeck(k, b.id); if (r) toast('PLATINE ' + AB[k] + ' · ' + b.name); })));
    }) });
    const srcBox = h('div', { class: 'dj-src' });
    const play = key(52, 40, 'k_sel', 'k_sel_on', '▶', { icon: true, aria: 'Lecture platine ' + AB[k] }), cue = key(52, 40, 'k_sel', 'k_sel_on', 'CUE', { aria: 'Cue platine ' + AB[k] }),
      syn = key(60, 40, 'k_sel', 'k_sel_on', 'SYNC', { aria: 'SYNC : la platine ' + AB[k] + ' suit le tempo et les temps de TAMBOUR' }),
      fxk = key(48, 40, 'k_sel', 'k_sel_on', 'FX', { aria: 'Envoyer la platine ' + AB[k] + ' dans les effets STRAWBERRY / VANILLA' });
    press(fxk, { tap: () => { TB.dj.fx(k); toast('PLATINE ' + AB[k] + (TB.dj.deck(k).fx ? ' → EFFETS STRAWBERRY / VANILLA' : ' : SANS EFFETS')); } });
    press(play, { tap: () => CTRL.fire('djplay:' + k), id: 'djplay:' + k }); press(cue, { tap: () => CTRL.fire('djcue:' + k), id: 'djcue:' + k }); press(syn, { tap: () => CTRL.fire('djsync:' + k), id: 'djsync:' + k });
    const knob = (id, lab) => {
      const rot = h('div', { class: 'rotor' }, h('i')), kn = h('div', { class: 'k62' }, UI.img('knob.png', '', ''), rot), v = h('span', { class: 'kv' });
      drag(kn, () => id, { range: 170 });
      const el = h('div', { class: 'kfil' }, kn, h('div', {}, h('span', { class: 'kl' }, lab), v));
      let last = ''; el.sync = () => { const x = CTRL.get01(id), t = CTRL.text(id); if (t + x === last) return; last = t + x; rot.style.transform = 'rotate(' + (-135 + 270 * x).toFixed(1) + 'deg)'; v.textContent = t; };
      return el;
    };
    const kp = knob('dj:pitch:' + k, 'PITCH'), kv = knob('dj:vol:' + k, 'VOLUME');
    const modeBox = h('div', { class: 'dj-pm' });
    const pads = [], padBox = h('div', { class: 'dj-pads' }); let padConf = -1;
    for (let i = 0; i < 16; i++) {
      const b = h('button', { class: 'dj-pad', 'aria-label': 'Pad ' + (i + 1) + ' platine ' + AB[k] }, h('b', {}, String(i + 1)), h('span', {}, ''));
      // FX : la hauteur du doigt sur le pad règle l'intensité de l'effet (en haut = fort)
      b.addEventListener('pointermove', (e) => { if (D().pm !== 5 || !e.buttons) return; const r = b.getBoundingClientRect(); TB.pfx.set(i, null, clamp(1 - (e.clientY - r.top) / r.height)); });
      // PATTERNS : toucher = lancer (au lâcher), appui long = enregistrer le pattern en cours ici (deux appuis longs si le pad est plein)
      press(b, { down: () => { b._long = false; if (D().pm !== 3) CTRL.fire('djpad:' + k + ':' + i, true); },
        up: () => { if (D().pm === 3) { if (!b._long) CTRL.fire('djpad:' + k + ':' + i, true); return; } CTRL.fire('djpad:' + k + ':' + i, false); }, id: 'djpad:' + k + ':' + i,
        long: () => { b._long = true;
          if (D().pm === 3) { const full = !!TB.bank.list[i]; if (full && padConf !== i && TB.bank.slot !== i) { padConf = i; toast('PATTERN ' + (i + 1) + ' PLEIN · APPUI LONG ENCORE POUR REMPLACER'); return; } padConf = -1; TB.bank.store(i); toast('PATTERN EN COURS → ' + (i + 1)); return; } if (D().pm === 0 && D().cues[i] != null) { TB.dj.cueClear(k, i); toast('HOT CUE ' + (i + 1) + ' EFFACÉ'); } } });
      pads.push(b); padBox.append(b);
    }
    // COUCHES : la matrice 8×8 (rangée = piste, colonne = couche, 1 = BASE) ; toucher = ON / OFF selon LANCEMENT ; FILL tenu = couches « FILL »
    const lays = [], layGrid = h('div', { class: 'dj-lay' }), fillK = key(70, 30, 'k_sel', 'k_sel_on', 'FILL', { aria: 'Tenir pour jouer les couches FILL' });
    press(fillK, { down: () => { TB.couches.fill(true); fillK.setOn(true); }, up: () => { TB.couches.fill(false); fillK.setOn(false); } });
    for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) { const b = h('button', { class: 'dj-lc', 'aria-label': 'Piste ' + (r + 1) + ' couche ' + (q + 1) }, q ? '' : 'T' + (r + 1)); b.style.setProperty('--c', COLS[r]);
      press(b, { tap: () => { TB.couches.toggle(r, q); TB.save(); } }); lays.push(b); layGrid.append(b); }
    const layBox = h('div', { class: 'dj-layb' }, layGrid, fillK); layBox.style.display = 'none';
    // forme d'onde du morceau entier (dessinée une fois au chargement) : toucher = aller à cet endroit
    const ov = h('canvas', { class: 'dj-ov', width: 520, height: 26 }), ovx = ov.getContext('2d'); let ovImg = null, ovSig = '';
    ov.addEventListener('pointerdown', (e) => { const d = D(); if (!d.n) return; const r = ov.getBoundingClientRect(); TB.dj.seek(k, clamp((e.clientX - r.left) / r.width) * d.dur); });
    // BPM : saisie fine, TAP, flèches de calage ; l'avertissement apparaît quand le tempo n'a pas été trouvé
    const bv = h('span', { class: 'dj-bv' }, '—'), bwarn = h('span', { class: 'dj-bwarn' }, 'BPM NON TROUVÉ · TAP OU SAISIE');
    const bstep = (db) => () => { const d = D(); if (!d.n) return; TB.dj.setBpm(k, (d.bpm || 120) + db); };
    const bb = (t, fn) => { const b = h('button', { class: 'dj-bb', type: 'button' }, t); b.addEventListener('click', fn); return b; };
    // ◀ retenir le disque, ▶ le pousser : la platine ralentit ou accélère tant qu'on garde le doigt dessus
    const nud = (t, s, lab) => { const b = h('button', { class: 'dj-bb dj-nud', type: 'button', 'aria-label': lab }, t);
      const stop = () => { if (!b._on) return; b._on = 0; b.classList.remove('on'); TB.dj.bend(k, 0); };
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* rien */ } b._on = 1; b.classList.add('on'); TB.dj.bend(k, s); });
      b.addEventListener('pointerup', stop); b.addEventListener('pointercancel', stop); b.addEventListener('lostpointercapture', stop); return b; };
    const bpmRow = h('div', { class: 'dj-bpmrow' }, bb('−.1', bstep(-0.1)), bb('−.01', bstep(-0.01)), bv, bb('+.01', bstep(0.01)), bb('+.1', bstep(0.1)), bb('TAP', () => TB.dj.tap(k)), nud('◀', -1, 'Retenir le disque'), nud('▶', 1, 'Pousser le disque'), bwarn);
    const el = h('div', { class: 'dj-deck kb-scr' }, h('div', { class: 'dj-hd' }, h('span', { class: 'dj-l' }, AB[k]), h('div', { class: 'dj-id' }, nm, sub), bpm, load), ov,
      h('div', { class: 'dj-ctl' }, play, cue, syn, fxk, kp, kv), bpmRow, h('div', { class: 'dj-modes' }, srcBox, modeBox), padBox, layBox, file, h('div', { class: 'rglass' }));
    let sig = '';
    function drawOv(d) {
      const W = ov.width, H = ov.height, wf = d.wf; ovx.clearRect(0, 0, W, H);
      if (!wf) return;
      const img = ovx.createImageData(W, H), px = new Uint32Array(img.data.buffer);
      for (let x = 0; x < W; x++) {
        const b0 = Math.floor(x / W * wf.n), b1 = Math.max(b0 + 1, Math.floor((x + 1) / W * wf.n)); let a = 0, l = 0, m = 0, hh = 0;
        for (let b = b0; b < b1; b++) { if (wf.a[b] > a) a = wf.a[b]; l += wf.lo[b]; m += wf.mi[b]; hh += wf.hi[b]; }
        const mx = Math.max(l, m, hh, 1), c = (255 << 24) | (Math.round(hh / mx * 255) << 16) | (Math.round(m / mx * 220) << 8) | Math.round(l / mx * 255);
        const hgt = Math.round(a / 255 * (H - 2) / 2), cy = H >> 1;
        for (let y = cy - hgt; y <= cy + hgt; y++) px[y * W + x] = c;
      }
      ovImg = img;
    }
    return {
      el,
      sync() {
        const d = D(), I = TB.dj.info(k);
        const s = [d.n, d.name, d.src, d.pm, d.sync, TB.bank.slot, TB.bank.pending, TB.bank.list.map((x) => (x ? 1 : 0)).join(''), TB.pfx ? TB.pfx.on.join('') : '', TB.dj.kbTrack, Math.floor(performance.now() / 250) % 2, d.cues.map((c) => (c == null ? 0 : 1)).join(''), d.loop ? d.loop.i + ':' + (d.loop.roll ? 1 : 0) : -1, TB.dj.followed].join('|');
        if (s !== sig) {
          sig = s;
          nm.textContent = d.n ? d.name.toUpperCase() : 'PLATINE ' + AB[k] + ' · VIDE';
          srcBox.textContent = ''; srcBox.append(seg(SRCS, d.src, (v) => { TB.dj.src(k, v); if ((v === 1 || v === 2) && !TB.dj.inputOn) { toast(SRCS[v] + ' : OUVERTURE DE L’ENTRÉE USB…'); TB.dj.autoInput().then((r) => toast(r.ok ? 'ENTRÉE : ' + (r.label || 'PAR DÉFAUT').toUpperCase() + (r.ch === 1 ? ' · MONO : LE TIMECODE DEMANDE LA STÉRÉO' : '') : 'ENTRÉE REFUSÉE (' + r.err + ') · BRANCHEZ LA PLATINE EN USB ET AUTORISEZ LE MICRO')); } if (v === 3) toast('PLATINE ' + AB[k] + ' = TAMBOUR EN DIRECT · LE CROSSFADER RÈGLE SON NIVEAU · PADS = LES 16 PATTERNS'); }));
          modeBox.textContent = ''; modeBox.append(seg(PMODES, d.pm, (v) => CTRL.fire('djmode:' + k + ':' + v)));
          if (d.pm === 4) modeBox.append(seg([...Array(8)].map((_, j) => ({ n: 'T' + (j + 1), v: j })), TB.dj.kbTrack, (v) => { TB.dj.setKbTrack(v); sig = ''; }));
          padBox.classList.toggle('p16', d.pm >= 3); padBox.style.display = d.pm === 6 ? 'none' : ''; layBox.style.display = d.pm === 6 ? '' : 'none';
          const L = TB.bank.list, cur = TB.bank.slot, pnd = TB.bank.pending, bl = Math.floor(performance.now() / 250) % 2, PN = TB.pfx ? TB.pfx.names : [];
          pads.forEach((b, i) => {
            let t = '', on = false, col = '';
            b.style.display = i < 8 || d.pm >= 3 ? '' : 'none';
            if (d.pm === 3) { t = i === pnd ? 'ATTENTE' : L[i] ? 'PLEIN' : 'VIDE'; on = i === cur || (i === pnd && !!bl); col = L[i] ? COLS[i >> 1] : '#555'; b.style.opacity = L[i] || i === cur ? 1 : 0.55; }
            else if (d.pm === 4) { t = ''; on = false; col = '#46C35A'; b.style.opacity = 1; }
            else if (d.pm === 5) { t = PN[i] || ''; on = !!(TB.pfx && TB.pfx.on[i]); col = i < 8 ? '#E85CB4' : '#F5E6C8'; b.style.opacity = 1; }
            else if (d.pm === 0) { b.style.opacity = 1; t = d.cues[i] == null ? '' : fmtT(d.cues[i]); on = d.cues[i] != null; col = COLS[i]; }
            else if (d.pm === 1) { b.style.opacity = 1; t = lenTxt(TB.dj.LOOPS[i]); on = !!(d.loop && !d.loop.roll && d.loop.i === i); col = '#33C8D8'; }
            else { b.style.opacity = 1; t = lenTxt(TB.dj.ROLLS[i]); on = !!(d.loop && d.loop.roll && d.loop.i === i); col = '#F28C28'; }
            b.lastChild.textContent = t; b.classList.toggle('on', on); b.style.setProperty('--c', col);
          });
          if (d.wf && ovSig !== d.name + d.n) { ovSig = d.name + d.n; drawOv(d); }
          play.style.opacity = d.src ? 0.45 : 1; cue.style.opacity = d.src === 2 || d.src === 3 ? 0.45 : 1;
          if (d.src >= 2) { nm.textContent = d.src === 2 ? 'THRU · SON DE L’ENTRÉE (VRAI DISQUE)' : 'TAMBOUR EN DIRECT'; }
        }
        syn.setOn(!!d.sync); play.setOn(!!d.play); fxk.setOn(!!d.fx);
        if (d.pm === 6) { const A = TB.couches.all(), bl = Math.floor(performance.now() / 250) % 2;
          lays.forEach((b, j) => { const L = A[j >> 3][j & 7], q = j & 7, has = q === 0 || TB.couches.has(j >> 3, q), on = has && (L.at ? !!bl : !!L.want);
            if (b._s !== on + '' + has) { b._s = on + '' + has; b.classList.toggle('on', on); b.classList.toggle('has', has); } }); }
        const bt = I ? (I.tempo ? fr(I.tempo, 1) : '—') : '—'; if (bpm.textContent !== bt) bpm.textContent = bt;
        const st = d.src === 3 ? 'PATTERN ' + (TB.bank.slot >= 0 ? TB.bank.slot + 1 : '–') + (TB.bank.pending >= 0 ? ' → ' + (TB.bank.pending + 1) : '') + ' · ' + Math.round(TB.S.bpm * 10) / 10 + ' BPM · LANCEMENT ' + TB.dj.LAUNCH[TB.dj.launch] : d.src === 2 ? (TB.dj.inputOn ? 'ENTRÉE BRANCHÉE · VOLUME ET CROSSFADER ACTIFS' : (TB.dj.inputOpening ? 'OUVERTURE DE L’ENTRÉE USB…' : 'ENTRÉE FERMÉE · BRANCHEZ LA PLATINE EN USB')) : d.src === 1 && !TB.dj.inputOn ? (TB.dj.inputOpening ? 'OUVERTURE DE L’ENTRÉE USB…' : 'ENTRÉE FERMÉE · BRANCHEZ LA PLATINE EN USB') : I ? fmtT(I.pos) + ' / ' + fmtT(I.dur) + ' · ' + (d.bpm ? fr(d.bpm, 2) + ' BPM' : 'TEMPO ?') + ' · ' + (d.src ? 'VIT. ' + fr(I.speed * 100, 1) + ' %' : 'PITCH ' + (d.pitch >= 0 ? '+' : '') + fr(d.pitch * 100, 1) + ' %') : 'CHARGER UN MORCEAU';
        if (sub.textContent !== st) sub.textContent = st;
        kp.sync(); kv.sync();
        { const bd = D(); const bt2 = bd.bpm ? bd.bpm.toFixed(2) : '—'; if (bv.textContent !== bt2) bv.textContent = bt2; const wv2 = bd.n && !bd.bpm ? '' : 'none'; if (bwarn.style.display !== wv2) bwarn.style.display = wv2; }
        // position sur le morceau entier
        if (ovImg) { ovx.putImageData(ovImg, 0, 0); if (I) { const x = I.pos / I.dur * ov.width; ovx.fillStyle = '#fff'; ovx.fillRect(x - 1, 0, 2, ov.height); d.cues.forEach((c, i) => { if (c != null) { ovx.fillStyle = COLS[i]; ovx.fillRect(c / I.dur * ov.width, 0, 2, 7); } }); } }
      }
    };
  }

  // ---------- formes d'onde qui défilent (les deux platines), tête de lecture au milieu ----------
  function waves() {
    const W = 1108, H = 250, LH = 118, cv = h('canvas', { class: 'dj-cv', width: W, height: H }), cx = cv.getContext('2d');
    const img = cx.createImageData(W, H), px = new Uint32Array(img.data.buffer);
    let zoom = 6;   // secondes visibles
    const geo = [null, null];   // position de chaque platine dans la grande forme d'onde (mise à jour à chaque dessin)
    let drag = null;
    const toT = (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height, k = y < LH + 7 ? 0 : 1, g = geo[k]; return g ? { k, x, t: g.t0 + x / g.pps, pos: g.I.pos, pps: g.pps } : null; };
    // toucher la grande forme d'onde : un appui va à cet endroit, un glissé déplace la platine comme un doigt sur le disque
    cv.addEventListener('pointerdown', (e) => { const p = toT(e); if (!p) return; e.preventDefault(); drag = { k: p.k, x0: p.x, pos0: p.pos, pps: p.pps, moved: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* rien */ } });
    cv.addEventListener('pointermove', (e) => { if (!drag) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, dx = x - drag.x0; if (Math.abs(dx) > 3) drag.moved = true; if (drag.moved) TB.dj.seek(drag.k, drag.pos0 - dx / drag.pps); });
    const endDrag = (e) => { if (!drag) return; if (!drag.moved && e.type === 'pointerup') { const p = toT(e); if (p) TB.dj.seek(p.k, p.t); } drag = null; };
    cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
    cv.addEventListener('wheel', (e) => { zoom = clamp(zoom * (e.deltaY > 0 ? 1.15 : 1 / 1.15), 2, 24); e.preventDefault(); }, { passive: false });
    function lane(k, y0) {
      const d = TB.dj.deck(k), I = TB.dj.info(k), cy = y0 + LH / 2, bg = 0xFF0E0A07;
      for (let y = y0; y < y0 + LH; y++) px.fill(bg, y * W, y * W + W);
      if (!d.wf || !I) return null;
      const wf = d.wf, bps = TB.dj.BPS, pps = W / zoom, t0 = I.pos - W / 2 / pps;
      for (let x = 0; x < W; x++) {
        const b = Math.floor((t0 + x / pps) * bps); if (b < 0 || b >= wf.n) continue;
        const l = wf.lo[b], m = wf.mi[b], hh = wf.hi[b], mx = Math.max(l, m, hh, 1), a = wf.a[b] / 255;
        const past = x < W / 2 ? 0.55 : 1, r = Math.round(l / mx * 255 * past), g = Math.round(m / mx * 210 * past), bl = Math.round(hh / mx * 255 * past);
        const c = (255 << 24) | (bl << 16) | (g << 8) | r, hg = Math.round(a * (LH / 2 - 4));
        for (let y = cy - hg; y <= cy + hg; y++) px[y * W + x] = c;
      }
      return { d, I, pps, t0, cy, y0 };
    }
    function marks(L, k) {
      if (!L) return;
      const { d, pps, t0, y0 } = L, X = (t) => (t - t0) * pps;
      // grille des temps (un temps sur quatre plus marqué)
      if (d.bpm) {
        const bt = 60 / d.bpm, k0 = Math.ceil((t0 - d.b0) / bt), k1 = Math.floor((t0 + W / pps - d.b0) / bt);
        for (let n = k0; n <= k1; n++) { const x = X(d.b0 + n * bt); cx.fillStyle = n % 4 === 0 ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.22)'; cx.fillRect(x, y0, 1, 8); cx.fillRect(x, y0 + LH - 8, 1, 8); }
      }
      if (d.loop) { cx.fillStyle = d.loop.roll ? 'rgba(242,140,40,.22)' : 'rgba(51,200,216,.2)'; const a = X(d.loop.a), b = X(d.loop.b); cx.fillRect(a, y0, b - a, LH); cx.fillStyle = d.loop.roll ? '#F28C28' : '#33C8D8'; cx.fillRect(a, y0, 2, LH); cx.fillRect(b - 2, y0, 2, LH); }
      d.cues.forEach((c, i) => { if (c == null) return; const x = X(c); if (x < -20 || x > W + 20) return; cx.fillStyle = COLS[i]; cx.fillRect(x, y0, 2, LH); cx.fillRect(x, y0, 16, 14); cx.fillStyle = '#111'; cx.font = '700 11px ' + getComputedStyle(document.body).getPropertyValue('--lbl'); cx.fillText(String(i + 1), x + 4, y0 + 11); });
      cx.fillStyle = 'rgba(255,177,61,.9)'; cx.font = '800 13px ' + getComputedStyle(document.body).getPropertyValue('--lbl'); cx.fillText(AB[k] + (d.n ? ' · ' + d.name.toUpperCase().slice(0, 48) : ' · CHARGER UN MORCEAU'), 8, y0 + LH - 12);
    }
    return {
      el: cv, sig: '',
      draw() {
        const s = [0, 1].map((k) => { const d = TB.dj.deck(k), I = TB.dj.info(k); return I ? I.pos.toFixed(3) + d.n + d.cues.join() + (d.loop ? d.loop.a + ':' + d.loop.b : '') : '-'; }).join('|') + zoom;
        if (s === this.sig) return; this.sig = s;
        const A = lane(0, 0), B = lane(1, LH + 14);
        geo[0] = A; geo[1] = B;
        for (let y = LH; y < LH + 14; y++) px.fill(0xFF050403, y * W, y * W + W);
        cx.putImageData(img, 0, 0); marks(A, 0); marks(B, 1);
        cx.fillStyle = '#fff'; cx.fillRect(W / 2 - 1, 0, 2, H); cx.fillStyle = 'rgba(255,60,40,.9)'; cx.fillRect(W / 2 - 1, 0, 2, 6); cx.fillRect(W / 2 - 1, H - 6, 2, 6);
      }
    };
  }

  // ---------- entrée audio et timecode ----------
  function inputPop(anchor) {
    pop(anchor, (p) => {
      p.classList.add('wide');
      const body = h('div', {}), live = h('div', { class: 'pop-s dj-live' }, ''), routeEl = h('div', { class: 'pop-s' }, '');
      p.append(h('div', { class: 'pop-t' }, 'ENTRÉE · VINYLE TIMECODE'), live, routeEl, body);
      // app iPad : la route choisie par iOS (d'où vient l'entrée, où part la sortie), relue en direct
      const NP = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TambourNatif;
      let rT = 0;
      const route = async () => { if (!NP || !NP.audioRoute) return; try { const r = await NP.audioRoute(), nm2 = (l) => (l && l.length ? l.map((x) => x.name + ' (' + String(x.type || '').replace(/^AVAudioSessionPort/, '') + ')').join(', ') : '—').toUpperCase();
        routeEl.textContent = 'iOS · ENTRÉE ' + nm2(r.inputs) + ' · SORTIE ' + nm2(r.outputs) + (r.speakerRefused ? ' · iOS REFUSE LE HAUT-PARLEUR AVEC CETTE PLATINE : ÉCOUTE PAR UNE CARTE SON' : ''); } catch (e) { /* module natif absent */ } };
      const draw = async () => {
        body.textContent = '';
        const devs = await TB.dj.devices();
        const sel = h('select', { class: 'mem-in' }, h('option', { value: '' }, 'AUTOMATIQUE (PLATINE USB EN PRIORITÉ)'), ...devs.map((d) => h('option', { value: d.id }, d.label)));
        sel.value = prefs.dev && devs.some((d) => d.id === prefs.dev) ? prefs.dev : '';
        const go = async () => { prefs.dev = sel.value; savePrefs(); const r = await TB.dj.input(sel.value || 'auto'); toast(r.ok ? 'ENTRÉE BRANCHÉE' + (r.label ? ' : ' + r.label.toUpperCase() : '') + (r.ch === 1 ? ' · MONO : LE TIMECODE DEMANDE LES DEUX CANAUX (STÉRÉO)' : '') : 'ENTRÉE REFUSÉE (' + r.err + ')'); draw(); };
        body.append(h('div', { class: 'pop-row' }, sel, pbtn(TB.dj.inputOn ? 'REBRANCHER' : 'BRANCHER', go), TB.dj.inputOn ? pbtn('DÉBRANCHER', async () => { await TB.dj.input(false); draw(); }) : ''),
          h('div', { class: 'pop-s' }, TB.dj.inputOn ? 'EN COURS : ' + (TB.dj.inputLabel || 'ENTRÉE PAR DÉFAUT').toUpperCase() + ' · ' + (TB.dj.inputCh || '?') + ' CANAUX' : 'AUCUNE ENTRÉE OUVERTE'),
          h('div', { class: 'pop-s' }, 'TIMECODE : PORTEUSE ' + Math.round(TB.dj.f0) + ' HZ · SENS ' + (TB.dj.dir > 0 ? 'NORMAL' : 'INVERSÉ')),
          h('div', { class: 'pop-row' },
            pbtn('CALIBRER (VINYLE À 33 TOURS, PITCH À 0, 2 S)', () => { if (!TB.dj.inputOn) { toast('BRANCHEZ D’ABORD L’ENTRÉE'); return; } TB.dj.calibrate(0); toast('CALIBRAGE… LAISSEZ TOURNER LE VINYLE'); setTimeout(() => { prefs.f0 = TB.dj.f0; prefs.dir = TB.dj.dir; savePrefs(); draw(); }, 1800); }),
            pbtn('SERATO 1 KHZ', () => { TB.dj.carrier(1000); prefs.f0 = 1000; savePrefs(); draw(); }), pbtn('TRAKTOR 2 KHZ', () => { TB.dj.carrier(2000); prefs.f0 = 2000; savePrefs(); draw(); }),
            pbtn('INVERSER LE SENS', () => { TB.dj.carrier(0, -TB.dj.dir); prefs.dir = TB.dj.dir; savePrefs(); draw(); })),
          h('div', { class: 'pop-row' }, h('span', { class: 'pop-s' }, 'DÉMARRAGE INSTANTANÉ'),
            seg(['OUI', 'NON'], TB.dj.instant ? 0 : 1, (v) => { TB.dj.setInstant(v === 0); prefs.inst = v === 0 ? 1 : 0; savePrefs(); })),
          h('div', { class: 'pop-s' }, 'PASSEZ LA PLATINE A OU B EN « VINYLE » : L’ENTRÉE S’OUVRE SEULE SUR LA PLATINE USB. ELLE DOIT ARRIVER EN STÉRÉO, SANS TRAITEMENT.'));
      };
      draw();
      const Q = ['PAS DE TIMECODE', 'MONO : VITESSE SEULEMENT, PAS DE MARCHE ARRIÈRE', 'STÉRÉO : AVANT ET ARRIÈRE'];
      const tick = () => { if (!p.isConnected) return;
        const kk = TB.dj.deck(0).src !== 1 && TB.dj.deck(1).src === 1 ? 1 : 0, d = TB.dj.deck(kk), db = d.lev > 0 ? 10 * Math.log10(d.lev) : -99;
        live.textContent = TB.dj.inputOn ? 'PLATINE ' + AB[kk] + ' · ' + Q[d.q | 0] + ' · ' + Math.round(Math.abs(d.hz || 0)) + ' HZ · NIVEAU ' + (db > -90 ? Math.round(db) + ' DB' : '—') + ' · VITESSE ' + fr((d.tc || 0) * 100, 1) + ' %' + (TB.dj.calibrating ? ' · CALIBRAGE…' : '') : 'ENTRÉE NON BRANCHÉE';
        const now = performance.now(); if (now - rT > 1500) { rT = now; route(); }
        setTimeout(tick, 120); };
      setTimeout(tick, 0);   // la bulle n'est dans la page qu'après sa construction
    });
  }

  // ---------- effets STRAWBERRY / VANILLA (à la place des formes d'onde, bouton EFFETS) ----------
  // toucher le NOM = allumer / éteindre sans changer le réglage ; appui long sur le nom = choisir l'effet de la case ;
  // la BARRE : la hauteur du doigt règle l'intensité et allume l'effet, lâcher l'éteint (sauf HOLD)
  function fxPanel() {
    const F = () => TB.dj.FX, N = TB.pfx.names, cols = [];
    const block = (b) => {
      const row = h('div', { class: 'djfx-row' });
      for (let j = 0; j < 8; j++) {
        const k = b * 8 + j, nm = h('button', { class: 'djfx-nm' }, ''), fill = h('i'), bar = h('div', { class: 'djfx-bar' }, fill);
        press(nm, { tap: () => { if (F().slot[k] >= 0) TB.dj.FX.set(k, !F().on[k]); }, long: () => pop(nm, (p) => {
          p.classList.add('wide'); p.append(h('div', { class: 'pop-t' }, 'CASE ' + (j + 1) + ' · ' + (b ? 'VANILLA' : 'STRAWBERRY')));
          const r = h('div', { class: 'pop-row' }); N.forEach((n, e) => r.append(pbtn(n, () => { TB.dj.FX.place(k, e); UI.closePop(); }, F().slot[k] === e ? 'on' : '')));
          r.append(pbtn('VIDE', () => { TB.dj.FX.place(k, -1); UI.closePop(); })); p.append(r); }) });
        let dn = false;
        const setY = (e) => { const r = bar.getBoundingClientRect(); TB.dj.FX.set(k, 1, clamp(1 - (e.clientY - r.top) / r.height)); };
        bar.addEventListener('pointerdown', (e) => { if (F().slot[k] < 0) return; e.preventDefault(); dn = true; try { bar.setPointerCapture(e.pointerId); } catch (x) { /* rien */ } setY(e); });
        bar.addEventListener('pointermove', (e) => { if (dn) setY(e); });
        const up = () => { if (!dn) return; dn = false; if (!F().hold) TB.dj.FX.set(k, 0); };
        bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
        cols.push({ k, nm, fill }); row.append(h('div', { class: 'djfx-c' }, nm, bar));
      }
      return h('div', { class: 'djfx-b ' + (b ? 'van' : 'str') }, h('div', { class: 'djfx-t' }, b ? 'VANILLA' : 'STRAWBERRY'), row);
    };
    const hold = key(80, 34, 'k_sel', 'k_sel_on', 'HOLD', { aria: 'Garder les effets allumés au lâcher' }), kill = key(80, 34, 'k_sel', 'k_sel_on', 'COUPER', { aria: 'Éteindre tous les effets DJ' });
    press(hold, { tap: () => TB.dj.FX.setHold(!F().hold) }); press(kill, { tap: () => TB.dj.FX.kill() });
    const el = h('div', { class: 'djfx' }, block(0), block(1), h('div', { class: 'djfx-side' }, hold, kill, h('div', { class: 'djfx-n' }, 'FX SUR UNE PLATINE = SA SOURCE PASSE ICI')));
    let sig = '';
    return { el, sync() {
      const f = F(), s = f.slot.join() + '|' + f.on.join('') + '|' + f.x.map((x) => Math.round(x * 50)).join() + '|' + f.hold;
      if (s === sig) return; sig = s; hold.setOn(!!f.hold);
      cols.forEach((c) => { const e = f.slot[c.k]; c.nm.textContent = e >= 0 ? N[e] : '—'; c.nm.classList.toggle('on', !!f.on[c.k]); c.fill.style.height = (f.x[c.k] * 100).toFixed(0) + '%'; c.fill.style.opacity = f.on[c.k] ? 1 : 0.3; });
    } };
  }
  function build() {
    if (prefs.f0 || prefs.dir) TB.dj.carrier(prefs.f0 || 0, prefs.dir || 0);
    if (prefs.curve != null) TB.dj.setCurve(prefs.curve);
    if (prefs.inst != null) TB.dj.setInstant(!!prefs.inst);
    const wv = waves(), A = deck(0), B = deck(1);
    const fp = fxPanel(); fp.el.style.display = 'none'; let fxView = false;
    const wbox = h('div', { class: 'kb-scr dj-wbox' }, wv.el, fp.el, h('div', { class: 'rglass' }));
    const fxV = key(96, 40, 'k_sel', 'k_sel_on', 'EFFETS', { aria: 'Afficher les effets STRAWBERRY / VANILLA à la place des formes d’onde' });
    press(fxV, { tap: () => { fxView = !fxView; fp.el.style.display = fxView ? '' : 'none'; wv.el.style.display = fxView ? 'none' : ''; fxV.setOn(fxView); } });
    // centre : TAMBOUR SUIT, écarts, crossfader, entrée
    const folBox = h('div', {}), meters = [0, 1].map((k) => h('div', { class: 'dj-m' }, h('b', {}, AB[k]), h('span', { class: 'dj-mt' }, '—'), h('i', { class: 'dj-mb' }, h('u'))));
    const xfT = h('div', { class: 'dj-xft' }), xfK = h('div', { class: 'dj-xfk' }), xf = h('div', { class: 'dj-xf', role: 'slider', 'aria-label': 'Crossfader' }, xfT, xfK);
    xf._tip = 'CROSSFADER · LEARN puis bougez le Mixfader (ou un fader du SMC) pour l’y brancher';
    const setX = (e) => { const r = xf.getBoundingClientRect(); CTRL.set01('dj:xf', clamp((e.clientX - r.left - 14) / (r.width - 28)), 'ui'); };
    let drg = false;
    xf.addEventListener('pointerdown', (e) => { e.preventDefault(); if (ST.learnMode) { MIDI.learnStart('dj:xf'); return; } drg = true; try { xf.setPointerCapture(e.pointerId); } catch (x) { /* rien */ } setX(e); });
    xf.addEventListener('pointermove', (e) => { if (drg) setX(e); });
    xf.addEventListener('pointerup', () => { drg = false; }); xf.addEventListener('pointercancel', () => { drg = false; });
    const curveBox = h('div', {}), lnBox = h('div', {}), hamK = key(96, 40, 'k_sel', 'k_sel_on', 'HAMSTER', { aria: 'Inverser le crossfader' });
    press(hamK, { tap: () => { TB.dj.ham(); toast(TB.dj.hamster ? 'CROSSFADER INVERSÉ (HAMSTER)' : 'CROSSFADER NORMAL'); } });
    const inK = key(96, 40, 'k_sel', 'k_sel_on', 'ENTRÉE', { aria: 'Entrée audio et timecode' });
    press(inK, { tap: () => inputPop(inK) });
    const mid = h('div', { class: 'dj-mid kb-scr' }, h('div', { class: 'kb-t' }, 'TAMBOUR SUIT'), folBox, ...meters,
      h('div', { class: 'kb-t' }, 'CROSSFADER'), xf, curveBox, hamK, h('div', { class: 'kb-t' }, 'LANCEMENT'), lnBox, fxV, inK, h('div', { class: 'rglass' }));
    const el = h('section', { class: 'scr dj hidden' }, wbox, h('div', { class: 'dj-row' }, A.el, mid, B.el));
    let cSig = '';
    return {
      el,
      frame() {
        if (fxView) fp.sync(); else wv.draw(); A.sync(); B.sync();
        const s = TB.dj.followed + '|' + TB.dj.curve + '|' + TB.dj.inputOn + '|' + TB.dj.hamster + '|' + TB.dj.launch;
        if (s !== cSig) {
          cSig = s;
          folBox.textContent = ''; folBox.append(seg([{ n: 'NON', v: -1 }, { n: 'A', v: 0 }, { n: 'B', v: 1 }], TB.dj.followed, (v) => { TB.dj.follow(v); if (v >= 0) toast('TAMBOUR SUIT LA PLATINE ' + AB[v] + ' : TEMPO ET TEMPS (LANCEZ ▶ POUR CALER LES TEMPS)'); }));
          curveBox.textContent = ''; curveBox.append(seg(['DOUCE', 'SCRATCH'], TB.dj.curve, (v) => { TB.dj.setCurve(v); prefs.curve = v; savePrefs(); }));
          inK.setOn(TB.dj.inputOn); hamK.setOn(!!TB.dj.hamster);
          lnBox.textContent = ''; const ln = h('select', { class: 'dj-sel', 'aria-label': 'Lancement des patterns' }, ...TB.dj.LAUNCH.map((n, j) => h('option', { value: j }, n))); ln.value = TB.dj.launch; ln.addEventListener('change', () => { TB.dj.setLaunch(+ln.value); toast('LANCEMENT DES PATTERNS : ' + TB.dj.LAUNCH[+ln.value]); }); lnBox.append(ln);
        }
        // écarts avec TAMBOUR : tempo (BPM) et phase (la barre glisse à droite si la platine est en avance)
        meters.forEach((m, k) => {
          const I = TB.dj.info(k), t = I ? (I.tempo ? (I.dBpm >= 0 ? '+' : '') + fr(I.dBpm, 2) + ' BPM' : '—') : '—';
          if (m.children[1].textContent !== t) m.children[1].textContent = t;
          const ph = I && I.dPh != null ? I.dPh : 0; m.children[2].firstChild.style.transform = 'translateX(' + (ph * 100).toFixed(1) + '%)';
          m.classList.toggle('ok', !!I && I.dPh != null && Math.abs(I.dPh) < 0.03 && Math.abs(I.dBpm) < 0.1);
        });
        xfK.style.left = 'calc(' + (TB.dj.xf * 100).toFixed(2) + '% - ' + (TB.dj.xf * 28 - 14 + 14).toFixed(1) + 'px + 0px)';
      }
    };
  }
  return { build };
})();
