/* TAMBOUR·5 — interface : MÉMOIRE (bouton de la barre du haut)
 * SONS : enregistrer le son d'une piste sous un nom, le recharger sur une piste du même type, le supprimer.
 *        La bibliothèque est commune à tous les projets de ce navigateur (et part avec l'export du projet).
 * SÉQUENCES : 16 emplacements (pas, courbes, gamme, transposition, shuffle). JOUER charge la séquence (à la mesure suivante
 *        pendant la lecture) ; la séquence en cours garde ses modifications quand on change. ENREGISTRER copie la séquence
 *        en cours dans un emplacement ; VIDER le libère.
 * Licence : GPL-3.0 (voir CREDITS.md).
 */
const MEM = (() => {
  'use strict';
  const { h, pop, pbtn, seg, toast, clamp } = UI;
  const KEY = 'tambour5.sons.v1';
  const TYPES = { drum: 'BATTERIE', voix: 'VOIX', fm: 'FM', animal: 'ANIMAUX', nappe: 'NAPPES' };
  let lib = null;
  function load() { if (lib) return lib; try { lib = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { lib = {}; } return lib; }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(lib)); return true; } catch (e) { toast('MÉMOIRE DU NAVIGATEUR PLEINE : EXPORTEZ LE PROJET'); return false; } }
  const names = (type) => Object.keys(load()[type] || {});
  function saveSound(i, name) {
    const kv = TB.voice.get(i), t = kv.type; load();
    (lib[t] || (lib[t] = {}))[name] = kv; store();
  }
  function loadSound(i, name) { const kv = TB.S.kit.v[i], o = (load()[kv.type] || {})[name]; if (!o) return false; const ok = TB.voice.set(i, o); if (ok) { TB.S.kit.v[i].preset = name; TB.save(); CTRL.emit('all'); } return ok; }
  function delSound(type, name) { load(); if (lib[type]) { delete lib[type][name]; store(); } }
  function merge(o) { if (!o || typeof o !== 'object') return; load(); for (const t in o) { if (!TYPES[t]) continue; lib[t] = Object.assign(lib[t] || {}, o[t]); } store(); }
  function freeName(i) {
    const kv = TB.S.kit.v[i], base = kv.preset || (kv.style ? kv.style.toUpperCase() : TB.NAMES[i]);
    const ex = new Set(names(kv.type)); let n = 1, nm = String(base).toUpperCase().slice(0, 18);
    while (ex.has(nm + ' ' + n)) n++; return nm + ' ' + n;
  }

  let tab = 0, mode = 0, track = null, delMode = false, confirmK = -1;
  function open(anchor) {
    if (track == null) track = ST.sel;
    pop(anchor, (p) => {
      p.classList.add('wide', 'xwide', 'mem');
      let sig = '';
      const body = h('div', { class: 'mem-b' });
      const head = h('div', { class: 'pop-row' }, h('span', { class: 'pop-t' }, 'MÉMOIRE'), seg(['SONS', 'SÉQUENCES'], tab, (v) => { tab = v; draw(); }));
      p.append(head, body);
      function draw() {
        body.textContent = ''; sig = '';
        if (tab === 0) drawSons(); else drawSeqs();
      }
      // ---- sons ----
      function drawSons() {
        const i = track, kv = TB.S.kit.v[i], list = names(kv.type);
        body.append(h('div', { class: 'pop-s' }, 'PISTE'), seg([...Array(8)].map((_, k) => ({ n: 'T' + (k + 1) + ' ' + TB.NAMES[k], v: k })), i, (v) => { track = v; delMode = false; draw(); }));
        const inp = h('input', { class: 'mem-in', type: 'text', maxlength: '24', value: freeName(i), 'aria-label': 'Nom du son' });
        inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') doSave(); });
        const doSave = () => {
          const nm = (inp.value || '').trim().toUpperCase().slice(0, 24); if (!nm) { toast('DONNEZ UN NOM AU SON'); return; }
          const ex = names(kv.type).includes(nm); saveSound(i, nm); TB.S.kit.v[i].preset = nm; TB.save();
          toast((ex ? 'SON REMPLACÉ : ' : 'SON ENREGISTRÉ : ') + nm); draw();
        };
        body.append(h('div', { class: 'pop-s' }, 'ENREGISTRER LE SON DE T' + (i + 1) + ' ' + TB.NAMES[i] + ' (' + TYPES[kv.type] + ')'),
          h('div', { class: 'pop-row' }, inp, pbtn('ENREGISTRER', doSave)));
        body.append(h('div', { class: 'pop-s' }, 'MES SONS ' + TYPES[kv.type] + ' (' + list.length + ')' + (list.length ? (delMode ? ' · TOUCHEZ UN SON POUR LE SUPPRIMER' : ' · TOUCHEZ POUR CHARGER SUR T' + (i + 1)) : '')));
        if (!list.length) body.append(h('div', { class: 'pop-v' }, 'Aucun son enregistré pour ce type de piste. Les sons enregistrés se rechargent sur toutes les pistes du même type (BATTERIE : T1 à T4).'));
        else {
          const grid = h('div', { class: 'mem-grid' });
          for (const nm of list.sort()) grid.append(pbtn(nm, () => {
            if (delMode) { delSound(kv.type, nm); toast('SON SUPPRIMÉ : ' + nm); draw(); return; }
            if (loadSound(i, nm)) { CTRL.audition(i); toast('T' + (i + 1) + ' ← ' + nm); draw(); }
          }, (delMode ? 'warn ' : '') + (kv.preset === nm ? 'on' : '')));
          body.append(grid, h('div', { class: 'pop-row' }, pbtn(delMode ? 'TERMINER' : 'SUPPRIMER…', () => { delMode = !delMode; draw(); }, delMode ? 'on' : '')));
        }
        body.append(h('div', { class: 'mem-n' }, 'Les sons sont gardés dans ce navigateur pour tous les projets. RÉGLAGES → MÉMOIRE → EXPORTER emporte aussi cette bibliothèque.'));
      }
      // ---- séquences ----
      const cells = [];
      function drawSeqs() {
        cells.length = 0;
        body.append(h('div', { class: 'pop-row' }, h('span', { class: 'pop-s' }, 'TOUCHER UN EMPLACEMENT POUR'),
          seg(['JOUER', 'ENREGISTRER ICI', 'VIDER'], mode, (v) => { mode = v; confirmK = -1; })));
        const grid = h('div', { class: 'slots' });
        for (let k = 0; k < 16; k++) {
          const b = h('button', { class: 'slot' }, h('b', {}, String(k + 1)), h('span', {}, ''));
          UI.press(b, { tap: () => tapSlot(k) });
          grid.append(b); cells.push(b);
        }
        body.append(grid);
        body.append(h('div', { class: 'pop-row' }, h('span', { class: 'pop-s' }, 'UN EMPLACEMENT VIDE DEVIENT'),
          seg(['UNE COPIE DE LA SÉQUENCE EN COURS', 'UNE SÉQUENCE VIDE'], TB.S.bankNew | 0, (v) => { TB.S.bankNew = v; TB.save(); })));
        body.append(h('div', { class: 'mem-n' }, 'Pendant la lecture, la séquence change à la mesure suivante. Les 16 touches les plus graves du CLAVIER (et d’un clavier MIDI) jouent aussi ces séquences. La séquence en cours garde ses modifications quand on passe à une autre.'));
      }
      function tapSlot(k) {
        const full = !!TB.bank.list[k];
        if (mode === 0) { TB.bank.load(k, false); CTRL.applyMutes(); toast(TB.playing ? 'SÉQUENCE ' + (k + 1) + ' À LA MESURE SUIVANTE' : 'SÉQUENCE ' + (k + 1) + (full ? '' : (TB.S.bankNew ? ' (NOUVELLE, VIDE)' : ' (COPIE)'))); return; }
        if (mode === 1) {
          if (full && confirmK !== k && TB.bank.slot !== k) { confirmK = k; toast('EMPLACEMENT ' + (k + 1) + ' PLEIN · TOUCHEZ ENCORE POUR REMPLACER'); return; }
          confirmK = -1; TB.bank.store(k); toast('SÉQUENCE EN COURS → EMPLACEMENT ' + (k + 1)); return;
        }
        if (!full) return;
        if (confirmK !== k) { confirmK = k; toast('TOUCHEZ ENCORE POUR VIDER L’EMPLACEMENT ' + (k + 1)); return; }
        confirmK = -1; TB.bank.clear(k); toast('EMPLACEMENT ' + (k + 1) + ' VIDÉ');
      }
      const tick = (now) => {
        if (!p.isConnected) return; requestAnimationFrame(tick);
        if (tab !== 1 || !cells.length) return;
        const L = TB.bank.list, cur = TB.bank.slot, pend = TB.bank.pending, bl = Math.floor(now / 250) % 2;
        const s = cur + '|' + pend + '|' + bl + '|' + L.map((x) => (x ? 1 : 0)).join('');
        if (s === sig) return; sig = s;
        cells.forEach((b, k) => {
          const x = L[k], len = x ? Math.max(...x.t.map((T) => T.len)) : 0, nAu = x ? x.t.reduce((a, T) => a + (T.au ? Object.keys(T.au).length : 0), 0) : 0;
          b.classList.toggle('full', !!x); b.classList.toggle('cur', k === cur); b.classList.toggle('pend', k === pend && !!bl);
          b.lastChild.textContent = k === pend ? 'ATTENTE' : x ? len + ' PAS' + (nAu ? ' · ∿' + nAu : '') : 'VIDE';
        });
      };
      requestAnimationFrame(tick);
      draw();
    });
  }
  return { open, lib: () => load(), merge, saveSound, loadSound, names };
})();
