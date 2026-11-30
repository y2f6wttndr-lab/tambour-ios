/* TAMBOUR·5 — interface : écran EFFETS (effets de jeu sur tout le mix, comme les Perform FX du Koala Sampler)
 * Deux pages de 8 barres : STRAWBERRY (CRUSH, PITCH, REVERB, STUTTER, FILTER, REVERSE, DIRTY, COMPRESSOR)
 *                          VANILLA (COMB, RING, CUTTER, TALKBOX, VIBROFLANGE, DUB, TEMPO DELAY, GATE).
 * Poser le doigt sur une barre lance l'effet, la hauteur du doigt le règle, lever le doigt l'arrête (sauf HOLD).
 * Plusieurs doigts = plusieurs effets à la fois. Les barres « à sections » (STUTTER, CUTTER, GATE, DUB, TEMPO DELAY) se calent sur le tempo ;
 * PITCH, FILTER et VIBROFLANGE ont deux effets autour du milieu. Tout ce qu'on joue ici s'enregistre en courbe (∿● ou ●).
 * Sur le SMC (page ■6 EFFETS) : carré = jouer (tenir), R = maintenir, M · S = sourdine · solo, molette = réglage, ◀ ▶ = STRAWBERRY / VANILLA, ⏩ = tout couper.
 * Licence : GPL-3.0 (voir CREDITS.md).
 */
const EFFETS = (() => {
  'use strict';
  const { h, key, press, toast, clamp } = UI;
  const BH = 540, PAD = 14;
  const bars = [];

  function bar(n) {
    const fill = h('div', { class: 'fxb-fill' }), mark = h('div', { class: 'fxb-mark' }), secs = h('div', { class: 'fxb-secs' });
    const name = h('div', { class: 'fxb-name' }), val = h('div', { class: 'fxb-val' }), led = h('i', { class: 'fxb-led' }), hi = h('span', { class: 'fxb-hi' }), lo = h('span', { class: 'fxb-lo' });
    const glass = h('div', { class: 'fxb-glass lcd' }, secs, fill, mark, hi, lo, h('div', { class: 'glare' }));
    const el = h('div', { class: 'fxb', role: 'slider' }, h('div', { class: 'fxb-top' }, led, val), glass, name);
    const B = { n, el, k: -1, sig: '' };
    el._tip = () => { const k = (ST.pfxPage | 0) * 8 + n, d = PARAMS.PFX[k]; return d.n + ' · ' + (d.t === 'bi' ? 'haut : ' + d.hi + ', bas : ' + d.lo : d.t === 'st' ? 'sections calées sur le tempo' : 'plus haut = plus fort') + '\nDoigt posé = effet, hauteur = réglage, doigt levé = arrêt (sauf HOLD) · SMC page EFFETS : carré ' + (n + 1) + ' = jouer, R = maintenir, molette ' + (n + 1) + ' = réglage'; };
    const kOf = () => (ST.pfxPage | 0) * 8 + n;
    const yToX = (e) => { const r = glass.getBoundingClientRect(); return clamp(1 - (e.clientY - r.top - PAD * UI.scale) / (r.height - 2 * PAD * UI.scale)); };
    let pid = null;
    glass.style.touchAction = 'none';
    glass.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || pid != null) return; e.preventDefault(); e.stopPropagation();
      try { glass.setPointerCapture(e.pointerId); } catch (x) { /* rien */ }
      const k = kOf();
      // effet maintenu (HOLD) : un toucher l'arrête
      if (PFXC.isLatched(k) && TB.pfx.on[k]) { PFXC.latch(k); return; }
      pid = e.pointerId; B.k = k; PFXC.press(k, yToX(e));
    });
    glass.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; PFXC.move(B.k, yToX(e)); });
    const end = (e) => { if (e.pointerId !== pid) return; pid = null; PFXC.release(B.k); };
    glass.addEventListener('pointerup', end); glass.addEventListener('pointercancel', end);
    glass.addEventListener('contextmenu', (e) => e.preventDefault());
    B.frame = () => {
      const k = kOf(), d = PARAMS.PFX[k], on = !!TB.pfx.on[k], x = TB.pfx.x[k], lat = PFXC.isLatched(k);
      const sig = k + '|' + on + '|' + x.toFixed(3) + '|' + lat;
      if (sig === B.sig) return; const pageChanged = B.k0 !== k; B.sig = sig; B.k0 = k;
      if (pageChanged) {
        name.textContent = d.n; secs.textContent = ''; hi.textContent = d.t === 'bi' ? '▲ ' + d.hi : ''; lo.textContent = d.t === 'bi' ? '▼ ' + d.lo : '';
        el.classList.toggle('bi', d.t === 'bi'); el.classList.toggle('st', d.t === 'st');
        if (d.t === 'st') d.L.forEach((l, j) => secs.append(h('div', { class: 'fxb-sec', style: `bottom:${(j / d.L.length * 100).toFixed(2)}%;height:${(100 / d.L.length).toFixed(2)}%` }, h('span', {}, l))));
      }
      el.classList.toggle('on', on); el.classList.toggle('held', lat);
      const y = (x * 100).toFixed(2);
      if (d.t === 'bi') { const a = Math.min(x, 0.5), b = Math.max(x, 0.5); fill.style.bottom = (a * 100).toFixed(2) + '%'; fill.style.height = ((b - a) * 100).toFixed(2) + '%'; }
      else { fill.style.bottom = '0'; fill.style.height = y + '%'; }
      mark.style.bottom = y + '%';
      val.textContent = PARAMS.pfxText(k, x);
      if (d.t === 'st') [...secs.children].forEach((s, j) => s.classList.toggle('cur', j === Math.min(d.L.length - 1, Math.floor(x * d.L.length))));
    };
    return B;
  }

  function build() {
    const pg = [key(130, 44, 'k_sel', 'k_sel_on', 'STRAWBERRY', { aria: 'Page STRAWBERRY' }), key(130, 44, 'k_sel', 'k_sel_on', 'VANILLA', { aria: 'Page VANILLA' })];
    pg.forEach((b, k) => press(b, { tap: () => CTRL.fire('pfxpage:' + k), long: () => UI.menu(b, 'pfxpage:' + k) }));
    const hold = key(86, 44, 'k_sel', 'k_sel_on', 'HOLD', { aria: 'HOLD : les effets restent lancés après le relâché' });
    press(hold, { tap: () => CTRL.fire('pfxhold'), long: () => UI.menu(hold, 'pfxhold') });
    const kill = key(120, 44, 'k_sel', 'k_sel_on', 'TOUT COUPER', { aria: 'Arrêter tous les effets de jeu' });
    press(kill, { tap: () => CTRL.fire('pfxkill'), long: () => UI.menu(kill, 'pfxkill') });
    const info = h('div', { class: 'fx-info lcd' }, h('span', {}, ''), h('div', { class: 'glare' }));
    const help = h('div', { class: 'fx-help' }, 'DOIGT POSÉ = EFFET · HAUTEUR = RÉGLAGE · PLUSIEURS DOIGTS À LA FOIS', h('br'), 'SMC : CARRÉ = JOUER · R = MAINTENIR · MOLETTE = RÉGLAGE');
    const head = h('div', { class: 'fx-head' }, ...pg, hold, kill, info, help);
    const row = h('div', { class: 'fx-bars' });
    for (let n = 0; n < 8; n++) { const B = bar(n); bars.push(B); row.append(B.el); }
    const el = h('section', { class: 'scr fx' }, head, row);
    let last = '';
    return {
      el,
      frame() {
        pg[0].setOn(!(ST.pfxPage | 0)); pg[1].setOn((ST.pfxPage | 0) === 1); hold.setOn(!!ST.pfxHold);
        el.classList.toggle('vanilla', (ST.pfxPage | 0) === 1);
        const act = TB.pfx.on.map((o, k) => (o ? TB.pfx.names[k] : null)).filter(Boolean).join(' + ') || 'AUCUN EFFET';
        if (act !== last) { last = act; info.firstChild.textContent = act; }
        for (const B of bars) B.frame();
      },
      enter() { for (const B of bars) B.sig = ''; }
    };
  }
  return { build };
})();
