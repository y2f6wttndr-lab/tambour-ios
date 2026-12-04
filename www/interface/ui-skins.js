/* TAMBOUR·5 — interface : SKINS (v3, étape 3). Skins fournis : PHOTORÉALISTE GA-1, NUIT, PLAT ET LÉGER, CYBER.
 * Un skin perso = un skin de base + ses couleurs (fond, touches, touche allumée, texte, accent) + une image de fond facultative.
 * Rangés dans le grand stockage (document « skins ») ; le skin en cours est retenu par l'appareil ; un rôle peut avoir son skin.
 * Aperçu immédiat, sans redémarrer. Réglages : RÉGLAGES › SKIN.
 * Licence : GPL-3.0 (voir CREDITS.md).
 */
const SKIN = (() => {
  'use strict';
  const KEY = 'tambour5.skin', CL = ['sk-nuit', 'sk-plat', 'sk-cyber'];
  const BUILT = [
    { id: 'photo', n: 'PHOTORÉALISTE GA-1', base: '', d: 'Le skin d’origine : touches, potards et façade rendus en 3D.' },
    { id: 'nuit', n: 'NUIT', base: 'sk-nuit', d: 'La façade baissée, les écrans gardent leur éclat : pour la scène.' },
    { id: 'plat', n: 'PLAT ET LÉGER', base: 'sk-plat', d: 'Sans rendus photo ni reflets : le plus lisible et le plus léger pour les vieux iPad.' },
    { id: 'cyber', n: 'CYBER', base: 'sk-cyber', d: 'Nuit violette, touches cerclées de néon.' }
  ];
  const VARS = [['--sk-bg', 'FOND'], ['--sk-key', 'TOUCHES'], ['--sk-key-on', 'TOUCHE ALLUMÉE'], ['--sk-txt', 'TEXTE'], ['--sk-acc', 'ACCENT']];
  let mine = [], cur = 'photo';
  const all = () => BUILT.concat(mine), get = (id) => all().find((s) => s.id === id) || BUILT[0];
  const persist = () => TB.lib.doc.put('skins', mine).catch(() => {});
  function apply(id) {
    const S = get(id), R = document.documentElement; cur = S.id; try { localStorage.setItem(KEY, cur); } catch (e) { /* rien */ }
    CL.forEach((c) => R.classList.toggle(c, c === S.base));
    VARS.forEach(([v]) => R.style.removeProperty(v)); R.style.removeProperty('--sk-img'); R.style.removeProperty('--amb');
    if (S.vars) for (const v in S.vars) R.style.setProperty(v, S.vars[v]);
    if (S.vars && S.vars['--sk-acc']) R.style.setProperty('--amb', S.vars['--sk-acc']);
    if (S.img) R.style.setProperty('--sk-img', 'url(' + S.img + ')');
  }
  async function boot() {
    try { cur = localStorage.getItem(KEY) || 'photo'; } catch (e) { cur = 'photo'; }
    apply(cur);   // tout de suite (skins fournis), puis une seconde fois quand les skins perso sont lus
    try { const d = await TB.lib.doc.get('skins'); if (Array.isArray(d)) mine = d; } catch (e) { /* rien */ }
    apply(cur);
  }
  function copy(id, name) {
    const S = get(id), cs = getComputedStyle(document.documentElement), vars = Object.assign({}, S.vars || {});
    VARS.forEach(([v]) => { if (!vars[v]) vars[v] = cs.getPropertyValue(v).trim(); });
    const C = { id: 's' + Date.now().toString(36), n: String(name || S.n + ' (COPIE)').toUpperCase().slice(0, 28), base: S.base || 'sk-plat', d: 'Skin perso, copié de ' + S.n + '.', vars, img: S.img || '' };
    mine.push(C); persist(); return C;
  }
  function edit(id, o) { const S = mine.find((s) => s.id === id); if (!S) return; if (o.vars) S.vars = Object.assign({}, S.vars, o.vars); if (o.img != null) S.img = o.img; if (o.base) S.base = o.base; persist(); if (cur === id) apply(id); }
  function del(id) { mine = mine.filter((s) => s.id !== id); persist(); if (cur === id) apply('photo'); }
  setTimeout(boot, 0);
  return { BUILT, VARS, apply, copy, edit, del, list: all, get, cur: () => cur, isMine: (id) => mine.some((s) => s.id === id) };
})();
