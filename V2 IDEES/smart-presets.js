/* moteur/smart-presets.js */
const TB_SMART = (() => {
  const pick = (typeof TB_STYLES !== 'undefined') ? TB_STYLES.pick : (a) => a[Math.floor(Math.random() * a.length)];
  const rr   = (typeof TB_STYLES !== 'undefined') ? TB_STYLES.rr   : (a, b) => a + Math.random() * (b - a);

  const THEMES = {
    lofi: {
      name: "Lo-Fi Hip Hop", tempo: 85, swing: 0.65, drumChar: 'lofi',
      drums: { kick: 'kick', snare: 'snare', hat: 'hat', perc: 'perc' },
      pad: 'sombre', fm: 'epiano', texture: { type: 'animal', style: 'machine', preset: 'CMOS BUG' }
    },
    cyberpunk: {
      name: "Cyberpunk / Synthwave", tempo: 110, swing: 0.5, drumChar: 'electro',
      drums: { kick: 'kick', snare: 'clap', hat: 'hat', perc: 'synth' },
      pad: 'supersaw', fm: 'basse', texture: { type: 'voice', style: 'robot', preset: 'ROBOT EN' }
    },
    organique: {
      name: "Ambiance Organique", tempo: 95, swing: 0.55, drumChar: 'acoustique',
      drums: { kick: 'tom', snare: 'rim', hat: 'snap', perc: 'foley' },
      pad: 'evolutive', fm: 'drone', texture: { type: 'animal', style: 'oiseau', preset: 'DOVE' }
    },
    cinematique: {
      name: "Cinématique Sombre", tempo: 70, swing: 0.5, drumChar: 'rond',
      drums: { kick: 'kick', snare: 'tom', hat: 'metal', perc: 'foley' },
      pad: 'drone', fm: 'cloche', texture: { type: 'voice', style: 'choeur', preset: 'WORD CHOIR' }
    },
    retro8bit: {
      name: "Retro 8-bit", tempo: 130, swing: 0.5, drumChar: 'sec',
      drums: { kick: 'kick', snare: 'snare', hat: 'hat', perc: 'metal' },
      pad: 'cristal', fm: 'orgue', texture: { type: 'animal', style: 'insecte', preset: 'CRICKET' }
    }
  };

  function generateKit(themeKey = 'random') {
    const key = themeKey === 'random' ? pick(Object.keys(THEMES)) : themeKey;
    const theme = THEMES[key];
    if (!theme) throw new Error(`Thème inconnu: ${themeKey}`);

    return {
      meta: { theme: key, name: theme.name, tempo: theme.tempo, swing: theme.swing },
      drums: theme.drums, drumChar: theme.drumChar,
      pad: { style: theme.pad, detune: rr(5, 15), width: rr(0.6, 0.9) },
      fm: { style: theme.fm, fb: rr(0.1, 0.4), vel: rr(0.6, 1.0) },
      texture: { ...theme.texture }
    };
  }

  return { THEMES, generateKit };
})();
if (typeof self !== 'undefined') self.TB_SMART = TB_SMART;
