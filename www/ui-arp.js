/* interface/ui-arp.js (à inclure dans le HTML si vous le créez) */
const ARP_CTRL = (() => {
  let arp = null;
  let currentKit = null;

  // 1. Générer et appliquer un preset intelligent
  function applySmartPreset(theme = 'random') {
    currentKit = TB_SMART.generateKit(theme);
    
    // Mise à jour du tempo global (adaptez 'Moteur.setBPM' à votre fonction réelle)
    if (typeof Moteur !== 'undefined' && Moteur.setBPM) {
      Moteur.setBPM(currentKit.meta.tempo);
    }

    // Afficher un toast de confirmation
    UI.toast(`Mode: ${currentKit.meta.name} (${currentKit.meta.tempo} BPM)`);
    
    return currentKit;
  }

  // 2. Démarrer/Arrêter l'arpégiateur sur une piste spécifique (ex: piste FM ou Nappe)
  function toggleArp(pisteCible = 2) { // 2 = exemple de piste FM
    if (arp && arp.isPlaying) {
      arp.stop();
      UI.toast("Arpège OFF");
      return;
    }

    if (!currentKit) applySmartPreset('cyberpunk'); // Fallback par défaut

    // Récupérer un accord depuis les styles (ex: accord de la nappe)
    const padStyle = TB_STYLES.NSTY[currentKit.pad.style];
    const intervals = TB_STYLES.pick(padStyle.r.chord); // ex: [0, 4, 7]
    const rootNote = 48; // C3
    const chord = intervals.map(i => rootNote + i);

    arp = new TB_ARPEGGIATOR({
      chord: chord,
      pattern: 'upDown',
      octaves: 2,
      rate: (60000 / currentKit.meta.tempo) / 4, // Noires
      swing: currentKit.meta.swing,
      callback: (note, step) => {
        // APPEL AU MOTEUR AUDIO ICI
        // Adaptez "Moteur.triggerNote" au nom réel de votre fonction de déclenchement
        if (typeof Moteur !== 'undefined' && Moteur.triggerNote) {
          Moteur.triggerNote(pisteCible, note, currentKit.fm.vel);
        }
      }
    });

    arp.start();
    UI.toast(`Arpège ON: ${currentKit.meta.name}`);
  }

  return { applySmartPreset, toggleArp };
})();
