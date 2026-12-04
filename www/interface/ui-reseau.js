/* TAMBOUR·5 — interface : TÉLÉCOMMANDE (v3, étape 5). Un iPad pilote un autre TAMBOUR par MIDI (câble, Bluetooth ou MIDI réseau Wi-Fi).
 * Les deux côtés connaissent la même table « TAMBOUR RÉSEAU », sur le canal 16 : rien à apprendre.
 *   contrôles (CC)  : niveaux, filtres, résonances, envois des 8 pistes, crossfader et platines, tempo, shuffle, effets DJ
 *   actions (notes) : lecture, enregistrement, métronome, annuler, sourdines, solos, les 16 patterns, platines, effets DJ, couches
 * Envoyer : le rôle TÉLÉCOMMANDE (ou NET.target) fait partir les gestes de l'écran PERSO vers la sortie choisie, sans jouer ici.
 * Recevoir : RÉGLAGES › MIDI › TÉLÉCOMMANDE REÇUE (canal 16).
 * Licence : GPL-3.0 (voir CREDITS.md).
 */
const NET = (() => {
  'use strict';
  const CH = 15;   // canal 16
  const CC = {}, NOTE = {};
  const cc = (id, n) => { CC[id] = n; }, nt = (id, n) => { NOTE[id] = n; };
  for (let i = 0; i < 8; i++) { cc('lvl:' + i, 1 + i); cc('cut:' + i, 9 + i); cc('res:' + i, 17 + i); cc('send:' + i, 25 + i); }
  cc('dj:xf', 33); cc('dj:vol:0', 34); cc('dj:vol:1', 35); cc('dj:pitch:0', 36); cc('dj:pitch:1', 37); cc('bpm', 38); cc('shuf', 39); cc('grv', 40);
  for (let k = 0; k < 16; k++) cc('djfxx:' + k, 41 + k);            // intensité des cases STRAWBERRY / VANILLA
  ['playstop', 'rec', 'metro', 'undo'].forEach((a, k) => nt(a, k));
  for (let i = 0; i < 8; i++) { nt('mute:' + i, 4 + i); nt('solo:' + i, 12 + i); }
  for (let k = 0; k < 16; k++) nt('seqslot:' + k, 20 + k);
  nt('djplay:0', 36); nt('djplay:1', 37); nt('djcue:0', 38); nt('djcue:1', 39); nt('djsync:0', 40); nt('djsync:1', 41);
  for (let k = 0; k < 16; k++) nt('djfx:' + k, 42 + k);              // case d'effet DJ : marche / arrêt
  for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) if (60 + i * 8 + k < 128) nt('lay:' + i + ':' + k, 60 + i * 8 + k);
  const ccId = Object.fromEntries(Object.entries(CC).map(([a, b]) => [b, a])), ntId = Object.fromEntries(Object.entries(NOTE).map(([a, b]) => [b, a]));
  let target = '';   // clé de la sortie MIDI vers l'iPad piloté ('' = on joue ici)
  const can = (id) => id in CC || id in NOTE;
  function out() { return (MIDI.outs || []).find((o) => o.key === target || o.name === target); }
  // ---- envoi ----
  function send(id, v) {
    const o = out(); if (!o) return false;
    try {
      if (id in CC) o.port.send([0xB0 | CH, CC[id], Math.round(Math.max(0, Math.min(1, v == null ? 1 : v)) * 127)]);
      else if (id in NOTE) { const on = v !== false && v !== 0; o.port.send([on ? 0x90 | CH : 0x80 | CH, NOTE[id], on ? 100 : 0]); }
      else return false;
    } catch (e) { return false; }
    return true;
  }
  // ---- réception (appelé par midi.js) : true = message pris ----
  function recv(data) {
    if (!ST.netIn || (data[0] & 15) !== CH) return false;
    const st = data[0] & 0xF0, d1 = data[1] | 0, d2 = data[2] | 0;
    if (st === 0xB0 && ccId[d1]) { apply(ccId[d1], d2 / 127); return true; }
    if ((st === 0x90 || st === 0x80) && ntId[d1]) { act(ntId[d1], st === 0x90 && d2 > 0); return true; }
    return false;
  }
  function apply(id, v) {
    if (id.startsWith('djfxx:')) { TB.dj.FX.set(+id.split(':')[1], 1, v); return; }
    CTRL.set01(id, v, 'midi');
  }
  function act(id, on) {
    if (id.startsWith('djfx:')) { if (on) { const k = +id.split(':')[1]; TB.dj.FX.set(k, !TB.dj.FX.on[k]); } return; }
    if (id.startsWith('lay:')) { if (on) { const [, i, k] = id.split(':'); TB.couches.toggle(+i, +k); } return; }
    if (on) CTRL.fire(id, true); else if (/^(recv)$/.test(id)) CTRL.fire(id, false);
  }
  // en TÉLÉCOMMANDE, chaque geste (sur n'importe quel écran) part aussi vers l'iPad piloté ; ici le son est coupé
  const o1 = CTRL.set01, o2 = CTRL.fire;
  CTRL.set01 = function (id, x, src) { const r = o1.apply(this, arguments); if (target && src !== 'midi' && id in CC) send(id, x); return r; };
  CTRL.fire = function (id, on) { const r = o2.apply(this, arguments); if (target && id in NOTE) send(id, on === false ? false : true); return r; };
  function setTarget(k) { target = k || ''; ST.netOut = target; if (TB.ctx) { if (target) TB.ctx.suspend().catch(() => {}); else TB.ctx.resume().catch(() => {}); } CTRL.emit('state', 'net'); }
  return { CC, NOTE, can, send, recv, get target() { return target; }, setTarget, get remote() { return !!target; } };
})();
