/* TAMBOUR·5 — interface : ABLETON LINK (v3, étape 2). Dans l'app iPad seulement (module natif TambourNatif, LinkKit).
 * Une trentaine de fois par seconde : le tempo suit la session Link (et un changement de tempo ici part vers les autres),
 * le séquenceur se cale sur les temps et la mesure (quantum 4, 8 ou 16 temps), et, si la synchro lecture / arrêt est
 * activée dans les réglages Link, ▶ et ■ sont partagés. Un décalage (ms) compense la latence de chaque iPad.
 * Sur PC (Chrome), le module natif n'existe pas : LINK reste « indisponible ici », tout le reste marche.
 * Réglages : RÉGLAGES › SYNCHRO. Le voyant de l'afficheur BPM montre LINK et le nombre d'appareils.
 * Licence : GPL-3.0 (voir CREDITS.md).
 */
const LINK = (() => {
  'use strict';
  const P = () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TambourNatif) || window.TAMBOUR_LINK_ESSAI || null;
  const L = { on: false, st: null, sent: 0, wasPlaying: false, linkPlaying: false, timer: 0, quantum: 4, offset: 0, err: '' };
  try { const o = JSON.parse(localStorage.getItem('tambour5.link') || '{}'); L.quantum = o.quantum || 4; L.offset = o.offset || 0; L.on = !!o.on; } catch (e) { /* rien */ }
  const keep = () => { try { localStorage.setItem('tambour5.link', JSON.stringify({ quantum: L.quantum, offset: L.offset, on: L.on })); } catch (e) { /* rien */ } };
  const wrap = (x, q) => { x = ((x % q) + q) % q; return x > q / 2 ? x - q : x; };

  async function enable(on) {
    const p = P(); if (!p) { L.err = 'Link n’existe que dans l’app iPad'; return false; }
    try { await p.linkEnable({ on: !!on, quantum: L.quantum }); } catch (e) { L.err = String(e.message || e); return false; }
    L.on = !!on; L.sent = TB.S.bpm; keep(); clearInterval(L.timer); if (L.on) L.timer = setInterval(tick, 33); else L.st = null;
    CTRL.emit('state', 'link'); return true;
  }
  async function tick() {
    const p = P(); if (!p || !L.on) return;
    let s; try { s = await p.linkState(); } catch (e) { return; } L.st = s;
    if (!s || !s.active || !s.enabled) return;
    // ---- tempo, dans les deux sens ----
    const bpm = TB.S.bpm;
    if (Math.abs(bpm - L.sent) > 0.004) { L.sent = bpm; p.linkSetTempo({ bpm }); }
    else if (s.tempo && Math.abs(s.tempo - bpm) > 0.004) { TB.setBpm(s.tempo); L.sent = s.tempo; }
    // ---- lecture / arrêt partagés (option des réglages Link) ----
    if (s.startStop) {
      if (s.playing !== L.linkPlaying) { L.linkPlaying = s.playing; if (s.playing && !TB.playing) CTRL.fire('play'); else if (!s.playing && TB.playing) CTRL.fire('stop'); }
      else if (TB.playing !== L.wasPlaying) p.linkSetPlaying({ playing: TB.playing });
    }
    L.wasPlaying = TB.playing; if (!s.startStop) L.linkPlaying = s.playing;
    // ---- temps et mesure : on rattrape l'écart de phase avec la session (quand il y a quelqu'un d'autre) ----
    const b = TB.transport.beat();
    if (b == null || !(s.peers > 0)) return;
    const q = L.quantum, beatSec = 60 / TB.S.bpm, lp = s.phase + L.offset / 1000 / beatSec, diff = wrap(lp - (b % q), q);
    if (Math.abs(diff) < 0.015) return;
    TB.transport.shift(-diff * beatSec * (Math.abs(diff) > 0.25 ? 1 : 0.5));
  }
  async function settings() { const p = P(); if (!p) return false; try { await p.linkSettings(); return true; } catch (e) { return false; } }
  function setQuantum(q) { L.quantum = q; keep(); if (L.on) enable(true); }
  function setOffset(ms) { L.offset = Math.max(-200, Math.min(200, ms | 0)); keep(); }
  async function midiNet(on) { const p = P(); if (!p) return null; try { return await p.midiNetwork(on == null ? {} : { on }); } catch (e) { return null; } }
  // reprise au démarrage si Link était allumé
  setTimeout(() => { if (L.on && P()) enable(true); }, 1500);
  return {
    enable, settings, setQuantum, setOffset, midiNet, tick,
    get available() { return !!P(); }, get on() { return L.on; }, get state() { return L.st; }, get quantum() { return L.quantum; }, get offset() { return L.offset; }, get err() { return L.err; },
    // texte court pour le voyant de l'afficheur BPM
    get badge() { const s = L.st; if (!L.on || !s || !s.enabled) return ''; return 'LINK ' + (s.peers | 0); }
  };
})();
