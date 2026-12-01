/* BASSLINE — module de synthèse pour lignes de basse et riffs.
 * Basé sur l'architecture du TB-303, optimisé pour le groove et les graves.
 * Ajouts majeurs : Sous-oscillateur sinusoïdal (1 octave en dessous), 
 * enveloppes plus percutantes par défaut, et macros/presets orientés "Bass".
 * Oscillateur principal scie ou carré (BLEP sans repliement), filtre 4 pôles saturé,
 * résonance avec passe-haut dans la boucle de retour, ACCENT, SLIDE, DISTORSION.
 * Licence : GPL-3.0 (voir CREDITS.md).
 */
TB_MODULE({
  id: 'bassline', n: 'BASSLINE', court: 'BASS', pistes: 'basse', root: 36,
  mix: { drive: 0.15, send: 0.1, level: 0.75 },
  defaults: () => ({ wave: 0, acut: 0.25, ares: 0.45, envm: 0.5, adec: 0.28, acc: 0.6, sub: 0.6, dist: 0.15, glide: 0.05, vmode: 2, poly: 1, prio: 0,
    atk: 0.002, dec: 1.2, sus: 0.4, rel: 0.015, vel: 0.2, cut: 20000, res: 0, ftype: 0, gain: 1.1 }),
  labels: [['wave', 'acut', 'ares', 'envm'], ['adec', 'acc', 'sub', 'dist']],
  ui: (H) => ({
    wave: H.en(['SCIE', 'CARRÉ'], 'ONDE'),
    acut: H.lin(0, 1, 'CUTOFF', (x) => H.hz(30 * Math.pow(2, x * 8.2))),
    ares: H.lin(0, 1, 'RÉSONANCE', H.pct), envm: H.lin(0, 1, 'ENV MOD', H.pct),
    adec: H.lin(0, 1, 'DECAY', (x) => H.sec(0.12 * Math.pow(14, x))), acc: H.lin(0, 1, 'ACCENT', H.pct),
    sub: H.lin(0, 1, 'SUB OSC', H.pct), dist: H.lin(0, 1, 'DISTORSION', H.pct), glide: H.lin(0, 0.3, 'SLIDE', H.sec)
  }),
  pages: (P) => [{ n: 'PRINCIPAL', k: ['wave', 'acut', 'ares', 'envm', 'adec', 'acc', 'sub', 'dist'] },
    { n: 'AMPLI · JEU', k: ['atk', 'dec', 'sus', 'rel', 'vel', 'vmode', 'tune', 'gain'] }, { n: 'MODULATION', k: P.MOD }, { n: 'MIX', k: P.MIX }],
  alias: { cut: 'acut', res: 'ares' },
  macros: [
    { n: 'CUTOFF', d: [['acut', 0.1, 0.75]] }, 
    { n: 'RÉSO', d: [['ares', 0.2, 0.9]] }, 
    { n: 'PUNCH', d: [['envm', 0.2, 0.8], ['adec', 0.1, 0.5]] }, 
    { n: 'SUB', d: [['sub', 0.4, 1.0]] }, 
    { n: 'SATUR', d: [['dist', 0.1, 0.8]] }
  ],
  styles: { 
    funk: { n: 'Funk / Slap' }, 
    driving: { n: 'Driving 8th' }, 
    deep: { n: 'Deep Sub' }, 
    plucky: { n: 'Plucky Tech' }, 
    growl: { n: 'Growl Bass' } 
  },
  random(kv, style, w, R) {
    const p = kv.p, u = (a, b) => a + R() * (b - a), j = (x, d) => Math.max(0, Math.min(1, x + (R() * 2 - 1) * d * (w || 1)));
    const S = {
      funk: { acut: 0.35, ares: 0.4, envm: 0.45, adec: 0.2, acc: 0.7, sub: 0.8, dist: 0.1, wave: 1 },
      driving: { acut: 0.22, ares: 0.55, envm: 0.5, adec: 0.35, acc: 0.65, sub: 0.6, dist: 0.25, wave: 0 },
      deep: { acut: 0.15, ares: 0.2, envm: 0.25, adec: 0.5, acc: 0.3, sub: 1.0, dist: 0.05, wave: 0 },
      plucky: { acut: 0.45, ares: 0.5, envm: 0.8, adec: 0.15, acc: 0.8, sub: 0.4, dist: 0.2, wave: 0 },
      growl: { acut: 0.38, ares: 0.75, envm: 0.7, adec: 0.45, acc: 0.75, sub: 0.3, dist: 0.6, wave: 0 }
    }[style] || null;
    
    if (S) { 
      for (const k in S) p[k] = k === 'wave' ? (R() < 0.8 ? S.wave : 1 - S.wave) : j(S[k], 0.15); 
    } else {
      Object.assign(p, { wave: R() < 0.65 ? 0 : 1, acut: u(0.1, 0.5), ares: u(0.2, 0.8), envm: u(0.2, 0.9), adec: u(0.1, 0.6), acc: u(0.3, 0.9), sub: u(0.3, 0.9), dist: R() < 0.5 ? u(0, 0.5) : u(0, 0.2) });
    }
    p.glide = u(0.03, 0.08); kv.style = style || '';
    return kv;
  },
  presets: {
    'FUNK SLAP': { wave: 1, acut: 0.38, ares: 0.45, envm: 0.5, adec: 0.18, acc: 0.75, sub: 0.8, dist: 0.1, glide: 0.04 },
    'DRIVING 8TH': { wave: 0, acut: 0.25, ares: 0.6, envm: 0.55, adec: 0.32, acc: 0.7, sub: 0.6, dist: 0.25, glide: 0.06 },
    'DEEP SUB': { wave: 0, acut: 0.12, ares: 0.25, envm: 0.2, adec: 0.55, acc: 0.3, sub: 1.0, dist: 0.05, glide: 0.08 },
    'PLUCKY TECH': { wave: 0, acut: 0.48, ares: 0.55, envm: 0.85, adec: 0.12, acc: 0.85, sub: 0.4, dist: 0.2, glide: 0.03 },
    'GROWL BASS': { wave: 0, acut: 0.4, ares: 0.8, envm: 0.75, adec: 0.45, acc: 0.8, sub: 0.3, dist: 0.65, glide: 0.1 }
  },

  // ---- le son, dans le worklet (texte autonome : n'utilise que E) ----
  dsp: function (E) {
    const SR = E.SR, blep = E.blep, OS = 2;
    return {
      init(V) { 
        V.m = { ph: 0, ph_sub: 0, z1: 0, z2: 0, z3: 0, z4: 0, hp: 0, fe: 0, wow: 0, ac: 0, g: 0.1, k: 0, hpk: 0.02, dr: 1, dn: 1 }; 
        return V.m; 
      },
      noteOn(V, tr, leg) {
        const s = V.m || this.init(V), ac = V.vel > 0.85 ? 1 : 0;
        if (!leg || !s.fe) { 
          s.ac = ac; s.fe = 1; 
          if (ac) s.wow = Math.min(1.6, s.wow * 0.65 + 1); 
        }
      },
      noteOff() {},
      ctrl(V, tr, dt) {
        const s = V.m || this.init(V), p = tr.p;
        const dec = s.ac ? 0.15 : 0.12 * Math.pow(14, p.adec);   // decay court et percutant pour la basse
        s.fe *= Math.exp(-dt / (dec * 0.32)); s.wow *= Math.exp(-dt / 0.45);
        const oct = p.envm * s.fe * 4.8 + (s.ac ? p.acc * (s.fe * 2.2 + s.wow * 0.9) : 0) + (V.mCut || 0) * 4 + 0.35 * (V.semi - 48) / 12;
        const fc = Math.min(30 * Math.pow(2, p.acut * 8.2 + oct), SR * 0.42);
        s.g = 1 - Math.exp(-2 * Math.PI * fc / (SR * OS));
        s.k = Math.min(0.99, Math.max(0, p.ares + (V.mRes || 0) * 0.5)) * 4.1;
        s.hpk = 1 - Math.exp(-2 * Math.PI * 140 / (SR * OS));
        const d = 1 + p.dist * 10; s.dr = d; s.dn = 1 / Math.tanh(d);
      },
      tick(V, tr, f) {
        const s = V.m, p = tr.p, dt = Math.min(0.45, f / SR);
        
        // Phases des oscillateurs
        let q = s.ph + dt; if (q >= 1) q -= 1; s.ph = q;
        let q_sub = s.ph_sub + dt * 0.5; if (q_sub >= 1) q_sub -= 1; s.ph_sub = q_sub; // 1 octave en dessous
        
        // Oscillateur principal (BLEP anti-repliement)
        let x;
        if (p.wave | 0) { let r = q + 0.5; if (r >= 1) r -= 1; x = ((2 * q - 1 - blep(q, dt)) - (2 * r - 1 - blep(r, dt))) * 0.85; }
        else x = 2 * q - 1 - blep(q, dt);
        
        const g = s.g, k = s.k;
        // Filtre 4 pôles saturé, suréchantillonné ×2, avec passe-haut dans la boucle de résonance
        for (let o = 0; o < OS; o++) {
          s.hp += s.hpk * (s.z4 - s.hp);
          const u = Math.tanh(1.15 * (x - k * (s.z4 - s.hp)));
          s.z1 += g * (u - s.z1); s.z2 += g * (s.z1 - s.z2); s.z3 += g * (s.z2 - s.z3); s.z4 += g * (s.z3 - s.z4);
        }
        
        let y = s.z4 * (1 + k * 0.32) * (1 + (s.ac ? p.acc * 0.85 : 0));
        
        // Ajout du sous-oscillateur sinusoïdal (propre et solide dans les graves)
        if (p.sub > 0.001) {
          y += Math.sin(2 * Math.PI * q_sub) * p.sub * 0.8; // 0.8 pour éviter la saturation prématurée
        }
        
        // Distorsion de sortie
        if (p.dist > 0.001) y = Math.tanh(y * s.dr) * s.dn * (0.55 + 0.45 / Math.sqrt(s.dr));
        
        return y * 0.95;
      }
    };
  }
});
