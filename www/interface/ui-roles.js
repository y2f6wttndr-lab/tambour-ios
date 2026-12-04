/* TAMBOUR·5 — interface : RÔLES (v3, étape 1). Un rôle = ce que montre cet iPad : les pages de la barre du bas, les boutons
 * MÉMOIRE / DJ / PADS, l'écran de départ, le mode ÉCO. Rôles fournis (copiables) et rôles perso, rangés dans le grand stockage
 * (document « roles ») ; le rôle en cours est retenu par l'appareil (localStorage) et repris au démarrage.
 * Choisir : RÉGLAGES › RÔLE, ou appui long sur l'afficheur BPM.
 * Licence : GPL-3.0 (voir CREDITS.md).
 */
const ROLE = (() => {
  'use strict';
  const KEY = 'tambour5.role';
  const ALL = ['mix', 'edit', 'seq', 'pas', 'clav', 'fx', 'morph', 'reg'];
  // start : une page (mix, edit…) ou un écran à part (dj, pads)
  const BUILT = [
    { id: 'rythme', n: 'BOÎTE À RYTHMES', d: 'Tout TAMBOUR : 8 pistes, SMC, toutes les pages.', pages: ALL, keys: ['mem', 'dj', 'pads'], start: 'mix', eco: 0 },
    { id: 'sampler', n: 'SAMPLER', d: '16 pads × 4 banques, édition, clavier.', pages: ['edit', 'clav', 'fx', 'reg'], keys: ['mem', 'pads'], start: 'pads', eco: 0 },
    { id: 'padsxy', n: 'PADS + XY', d: 'Pads (patterns, couches) et effets STRAWBERRY / VANILLA de l’écran DJ.', pages: ['fx', 'reg'], keys: ['mem', 'dj'], start: 'dj', eco: 0 },
    { id: 'dj', n: 'DJ', d: '2 platines, formes d’onde, pads, crossfader, entrée timecode / THRU.', pages: ['mix', 'reg'], keys: ['mem', 'dj'], start: 'dj', eco: 0 },
    { id: 'perso', n: 'MON INTERFACE', d: 'Votre interface (écran PERSO), avec la barre réduite à RÉGLAGES.', pages: ['reg'], keys: ['mem', 'perso'], start: 'perso', eco: 0 },
    { id: 'telecommande', n: 'TÉLÉCOMMANDE', d: 'Aucun son ici : vos gestes (écran PERSO et tous les écrans) pilotent un autre TAMBOUR par MIDI (câble, Bluetooth, MIDI réseau), sur le canal 16.', pages: ['mix', 'reg'], keys: ['perso'], start: 'perso', eco: 1, remote: 1 },
    { id: 'clavier', n: 'CLAVIER', d: 'Clavier, arpège, gamme, et l’édition du son.', pages: ['edit', 'clav', 'reg'], keys: ['mem'], start: 'clav', eco: 0 }
  ];
  let mine = [], cur = 'rythme', ready = false;
  const all = () => BUILT.concat(mine);
  const get = (id) => all().find((r) => r.id === id) || BUILT[0];
  const curId = () => cur;
  const isMine = (id) => mine.some((r) => r.id === id);

  async function boot() {
    try { cur = localStorage.getItem(KEY) || 'rythme'; } catch (e) { cur = 'rythme'; }
    try { const d = await TB.lib.doc.get('roles'); if (Array.isArray(d)) mine = d; } catch (e) { /* pas de stockage */ }
    ready = true; apply(cur, { boot: true });
  }
  const persist = () => { TB.lib.doc.put('roles', mine).catch(() => {}); };

  function apply(id, opt = {}) {
    const R = get(id); cur = R.id; try { localStorage.setItem(KEY, cur); } catch (e) { /* rien */ }
    ST.rolePages = R.pages.slice();
    const tabs = document.querySelectorAll('.pgk');
    tabs.forEach((b, k) => { b.style.display = R.pages.includes(ALL[k]) ? '' : 'none'; });
    const show = (sel, on) => { const e = document.querySelector(sel); if (e) e.style.display = on ? '' : 'none'; };
    show('.memk', R.keys.includes('mem')); show('.djk:not(.padk):not(.persok)', R.keys.includes('dj')); show('.padk', R.keys.includes('pads')); show('.persok', R.keys.includes('perso'));
    // ÉCO : se règle au démarrage du son (il faut relancer)
    if (!!R.eco !== !!TB.eco.on) {
      TB.eco.set(!!R.eco);
      if (!opt.boot) UI.toast('RÔLE ' + R.n + ' : MODE ÉCO ' + (R.eco ? 'ALLUMÉ' : 'ÉTEINT') + ' AU PROCHAIN DÉMARRAGE (RÉGLAGES › AUDIO › RELANCER)');
    }
    if (R.skin && typeof SKIN !== 'undefined') SKIN.apply(R.skin);
    if (typeof NET !== 'undefined') { const outs = (typeof MIDI !== 'undefined' && MIDI.outs) || []; NET.setTarget(R.remote ? (ST.netOut && outs.some((o) => o.key === ST.netOut) ? ST.netOut : outs[0] ? outs[0].key : '') : '');
      if (R.remote && !NET.target && !opt.boot) UI.toast('TÉLÉCOMMANDE : AUCUNE SORTIE MIDI · RÉGLAGES › MIDI'); }
    if (R.ui && typeof PERSO !== 'undefined' && UI.screens.perso) UI.screens.perso.use(R.ui);
    if (R.start === 'dj' || R.start === 'pads' || R.start === 'perso') UI.show(R.start);
    else if (PAGES.LIST.includes(R.start)) PAGES.go(R.start, { quiet: true });
    if (!opt.boot) UI.toast('RÔLE : ' + R.n);
    CTRL.emit('state', 'role');
  }
  function copy(id, name) {
    const R = get(id), n = String(name || R.n + ' (COPIE)').toUpperCase().slice(0, 28);
    const C = Object.assign({}, R, { id: 'r' + Date.now().toString(36), n, d: 'Rôle perso, copié de ' + R.n + '.', pages: R.pages.slice(), keys: R.keys.slice() });
    mine.push(C); persist(); return C;
  }
  function edit(id, o) { const R = mine.find((r) => r.id === id); if (!R) return; Object.assign(R, o); persist(); if (cur === id) apply(id, { boot: true }); }
  function del(id) { mine = mine.filter((r) => r.id !== id); persist(); if (cur === id) apply('rythme'); }
  // pages visibles pour le défilement (SMC ◀ ▶ des pages, ⏪ ■n)
  const pageOK = (id) => !ST.rolePages || ST.rolePages.includes(id);
  return { ALL, BUILT, boot, apply, copy, edit, del, list: all, get, cur: curId, isMine, pageOK, get ready() { return ready; } };
})();
