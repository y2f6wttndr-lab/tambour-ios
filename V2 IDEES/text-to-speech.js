/* moteur/text-to-speech.js */
self.TB_MODULES = self.TB_MODULES || {};

self.TB_MODULES.tts = {
  id: 'tts', n: 'TEXT TO SPEECH', court: 'TTS', pistes: 'synthe', root: 60,
  // ... (le reste du fichier reste identique à votre version)TB_MODULES.tts = {
  id: 'tts', n: 'TEXT TO SPEECH', court: 'TTS', pistes: 'synthe', root: 60,
  mix: { drive: 0.15, send: 0.25, level: 0.7 },
  
  defaults: () => ({
    text: 'a e i o u',    // Modifiable via TB.setParam(piste, 'text', 'votre texte')
    buzz: 0.8,            // Part de voix (onde en dents de scie)
    breath: 0.2,          // Part de souffle (bruit blanc pour les consonnes)
    formant_q: 0.7,       // Résonance du tractus vocal
    decay: 0.4,           // Durée de transition entre les phonèmes
    dist: 0.2             // Saturation (effet robot/radio)
  }),

  // Interface : sélecteur de phrases pour tester sans clavier + paramètres sonores
  labels: [['phrase', 'buzz', 'breath', 'formant_q'], ['decay', 'dist', 'level', 'send']],
  
  ui: (H) => ({
    phrase: H.en(['TEXTE LIBRE', 'A E I O U', 'BON JOUR', 'MOTEUR', 'SYNTH SEUR', 'RO BOT', 'A LER TE'], 'PHRASE'),
    buzz: H.lin(0, 1, 'VOIX', H.pct),
    breath: H.lin(0, 1, 'SOUFFLE', H.pct),
    formant_q: H.lin(0.1, 0.95, 'RÉSONANCE', H.pct),
    decay: H.lin(0.1, 1, 'DÉCLIN', (x) => H.sec(0.1 + x * 0.9)),
    dist: H.lin(0, 1, 'DISTORSION', H.pct)
  }),

  pages: (P) => [{ n: 'TRACTUS', k: ['phrase', 'buzz', 'breath', 'formant_q', 'decay', 'dist'] }],

  presets: {
    'PAROLE': { phrase: 1, buzz: 0.8, breath: 0.2, formant_q: 0.7, decay: 0.4, dist: 0.1 },
    'ROBOT': { phrase: 5, buzz: 0.9, breath: 0.0, formant_q: 0.9, decay: 0.2, dist: 0.8 },
    'FANTÔME': { phrase: 2, buzz: 0.3, breath: 0.7, formant_q: 0.5, decay: 0.8, dist: 0.0 }
  },

  // ---- MOTEUR DSP : Synthèse Formantique en temps réel ----
  // Lit le paramètre 'text', extrait les voyelles et module les filtres en conséquence.
  dsp: function (E) {
    const SR = E.SR, OS = 2; // Suréchantillonnage x2 pour la stabilité des filtres
    
    // Dictionnaire simplifié de formants (F1, F2) en Hz pour les voyelles
    const FORMANTS = {
      'a': { f1: 700, f2: 1200 }, 'e': { f1: 400, f2: 2000 },
      'i': { f1: 300, f2: 2500 }, 'o': { f1: 500, f2: 800 },
      'u': { f1: 300, f2: 700 }, ' ': { f1: 0, f2: 0 }
    };

    return {
      init(V) {
        return { 
          ph: 0, env: 1.0, step: 0, stepTime: 0, 
          f1: 700, f2: 1200, targetF1: 700, targetF2: 1200, 
          z1: 0, z2: 0, 
          phonemes: ['a'], phonemeDuration: 0.15
        };
      },

      noteOn(V, tr, leg) {
        const s = V.m || this.init(V);
        s.env = 1.0;
        s.step = 0;
        s.stepTime = 0;
        
        // Nettoyage et extraction des voyelles du texte (ignore les consonnes pour la stabilité du DSP)
        const rawText = (tr.p.text || 'a').toLowerCase();
        const cleanText = rawText.replace(/[^aeiou ]/g, '');
        s.phonemes = cleanText.length > 0 ? cleanText.split('') : ['a'];
        s.phonemeDuration = 0.1 + tr.p.decay * 0.4; // Durée par phonème
        
        const first = FORMANTS[s.phonemes[0]] || FORMANTS['a'];
        s.targetF1 = first.f1; s.targetF2 = first.f2;
        s.f1 = first.f1; s.f2 = first.f2;
      },

      noteOff(V, tr, dt) {
        const s = V.m;
        s.env = 0; // Le moteur principal gérera la release globale
      },

      ctrl(V, tr, dt) {
        const s = V.m, p = tr.p;
        
        // Avancer dans le texte au fil du temps
        s.stepTime += dt;
        if (s.stepTime >= s.phonemeDuration && s.step < s.phonemes.length - 1) {
          s.step++;
          s.stepTime = 0;
          const next = FORMANTS[s.phonemes[s.step]] || FORMANTS['a'];
          s.targetF1 = next.f1; s.targetF2 = next.f2;
        }
        
        // Lissage des transitions de formants (glissando vocalique naturel)
        const smooth = 15.0 * dt;
        s.f1 += (s.targetF1 - s.f1) * smooth;
        s.f2 += (s.targetF2 - s.f2) * smooth;
      },

      tick(V, tr, f) {
        const s = V.m, p = tr.p;
        const dt = Math.min(0.45, f / SR);
        let out = 0;
        
        // 1. Source : mélange de dent de scie (voix) et bruit blanc (souffle)
        s.ph += (V.freq / SR) / OS;
        if (s.ph >= 1) s.ph -= 1;
        
        const saw = 2.0 * s.ph - 1.0;
        const noise = (Math.random() * 2.0 - 1.0);
        const source = (saw * p.buzz + noise * p.breath) * 1.5 * s.env;

        // 2. Filtrage formantique suréchantillonné (2 pôles en cascade)
        for (let o = 0; o < OS; o++) {
          const srOS = SR * OS;
          const g1 = Math.min(0.5, 2 * Math.PI * s.f1 / srOS);
          const g2 = Math.min(0.5, 2 * Math.PI * s.f2 / srOS);
          const r = 1.0 - (p.formant_q * 0.85);

          // Formant 1 (Gorge / Bouche basse)
          const low1 = s.z1 + g1 * (source - s.z1);
          const band1 = s.z1 - low1;
          s.z1 = low1 + g1 * band1;
          const out1 = band1 * (1.0 + (1.0 - r) * 3.0);

          // Formant 2 (Cavité buccale / Langue)
          const low2 = s.z2 + g2 * (out1 - s.z2);
          const band2 = s.z2 - low2;
          s.z2 = low2 + g2 * band2;
          out += band2 * (1.0 + (1.0 - r) * 4.0);
        }
        
        out /= OS;
        
        // 3. Saturation douce (effet Talkbox / Radio)
        if (p.dist > 0.01) {
          const drive = 1.0 + p.dist * 15.0;
          out = Math.tanh(out * drive) / Math.sqrt(drive);
        }
        
        return out * 0.6;
      }
    };
  }
};

// Exposition globale pour que le moteur TAMBOUR·5 le trouve
if (typeof self !== 'undefined') {
  self.TB_MODULES = TB_MODULES;
}