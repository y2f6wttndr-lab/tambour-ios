# 🎹 TAMBOUR iOS — Documentation Complète

## 📖 Vue d'ensemble

**Tambour** est une interface d'enveloppe numérique (EDM) iOS pour iPad, développée avec **Capacitor 8** et **CoreMIDI** (le module MIDI natif iOS).

### 🎯 Objectif

- Créer une interface tamboir complète pour iPad
- Support du MIDI natif (learn, SMC)
- Synthétiseur (module 303, synths, etc.)
- Automatisation

### 🛠️ Technologies

- **Frontend**: Capacitor 8 (iOS Web App)
- **MIDI**: CoreMIDI (module natif iOS)
- **Build**: Xcode 16, macOS 15 (GitHub Actions)

---

## 📁 Structure du Projet

### 1. `www/` - Fichiers d'interface



www/
├── index.html              ← Page d'accueil
├── midi-ios.js            ← Pont Web MIDI
├── interface/
│   ├── *.js               ← UI (clavier, modes, séquenceurs)
│   └── *.css              ← Styles
├── moteur/
│   ├── *.js               ← Moteurs de synth
│   └── moteur.js          ← Moteur principal
├── img/                   ← Images
├── matieres/             ← Matrices de notes
├── textures/             ← Textures
├── automation.js         ← Automation
├── controle.js           ← Logique
└── styles.css            ← Styles
