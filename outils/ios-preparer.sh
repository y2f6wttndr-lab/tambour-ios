#!/bin/bash
# Prépare le projet iOS (régénéré à chaque compilation) : module natif TAMBOUR, Info.plist.
# Usage : bash outils/ios-preparer.sh [avec|sans]   (« sans » : sans le module natif Link / MIDI réseau, si sa compilation échoue)
set -euo pipefail
MODE="${1:-avec}"
if [ "$MODE" = "sans" ]; then
  node -e "const f='package.json',j=require('./'+f);delete j.dependencies['tambour-natif'];require('fs').writeFileSync(f,JSON.stringify(j,null,2))"
  rm -rf node_modules/tambour-natif
else
  # LinkKit (Ableton) dans le module natif, avec la carte de module qui le rend visible depuis Swift
  rm -rf plugins/tambour-natif/LinkKit.xcframework
  cp -R LinkKit.xcframework plugins/tambour-natif/
  for H in plugins/tambour-natif/LinkKit.xcframework/*/Headers; do
    printf 'module LinkKit {\n  header "ABLLink.h"\n  header "ABLLinkUtils.h"\n  header "ABLLinkSettingsViewController.h"\n  export *\n}\n' > "$H/module.modulemap"
  done
fi
npm install --no-audit --no-fund
rm -rf ios
npx cap add ios
npx cap sync ios
P=ios/App/App/Info.plist
plutil -replace CFBundleDisplayName -string "TAMBOUR" "$P"
plutil -replace UIBackgroundModes -json '["audio"]' "$P"
plutil -replace UIRequiresFullScreen -bool YES "$P"
plutil -replace UIStatusBarHidden -bool YES "$P"
plutil -replace UIViewControllerBasedStatusBarAppearance -bool NO "$P"
plutil -replace NSBluetoothAlwaysUsageDescription -string "TAMBOUR utilise le Bluetooth pour les contrôleurs MIDI." "$P"
plutil -replace NSMicrophoneUsageDescription -string "TAMBOUR écoute l'entrée audio (platine USB et vinyle timecode) pour le module DJ." "$P"
# Dossier TAMBOUR visible dans l'app Fichiers et dans Finder / iTunes
plutil -replace UIFileSharingEnabled -bool YES "$P"
plutil -replace LSSupportsOpeningDocumentsInPlace -bool YES "$P"
# Ableton Link et MIDI réseau : réseau local (Wi-Fi)
plutil -replace NSLocalNetworkUsageDescription -string "TAMBOUR se synchronise avec les autres appareils du Wi-Fi (Ableton Link, MIDI réseau)." "$P"
plutil -replace NSBonjourServices -json '["_apple-midi._udp"]' "$P"
plutil -lint "$P"
