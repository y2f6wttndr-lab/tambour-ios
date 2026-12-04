# TAMBOUR sur iPad — compilation gratuite depuis Windows

Chaîne complète : **GitHub Actions** (un Mac gratuit compile l'app) → fichier **TAMBOUR.ipa** → **Sideloadly** sur Windows (signe avec ton identifiant Apple gratuit et installe sur l'iPad). Pas de Mac, pas de Xcode, pas de Node à installer sur ton PC.

```
tambour-ios/
├── .github/workflows/ios.yml   ← la compilation sur le Mac de GitHub
├── capacitor.config.json       ← nom, identifiant de l'app, dossier web
├── package.json                ← Capacitor 8 + module MIDI natif
├── .gitignore
└── www/
    ├── index.html              ← page de test MIDI/son (à remplacer par TAMBOUR)
    └── midi-ios.js             ← pont Web MIDI pour iPad (à garder)
```

---

## 1. Créer le dépôt GitHub (une seule fois)

1. Sur github.com : **New repository** → nom `tambour-ios` → **Public** (en privé, les minutes Mac comptent ×10 et le quota gratuit fond vite).
2. Sur la page du dépôt vide : **uploading an existing file** → glisse `package.json`, `capacitor.config.json`, `.gitignore`, `LISEZMOI-iOS.md` et le dossier `www` → **Commit changes**.
3. Le workflow, à part (les dossiers qui commencent par un point passent mal en glisser-déposer) : **Add file → Create new file**, tape le nom `.github/workflows/ios.yml`, colle le contenu du fichier `ios.yml`, **Commit changes**.

> Conseil : fais la première compilation avec la page de test seule. Ça valide toute la chaîne et le MIDI avant d'y mettre TAMBOUR.

## 2. Mettre TAMBOUR dedans

1. Copie tous les fichiers de l'interface TAMBOUR (HTML, JS, CSS, sons, images) dans `www/`.
2. La page d'entrée doit s'appeler `index.html`. Pour garder la page de test, renomme-la d'abord `midi-test.html`.
3. Dans le `<head>` de TAMBOUR, **avant** ses propres scripts :
   ```html
   <script src="midi-ios.js"></script>
   ```
4. Mets les bibliothèques en local dans `www/` plutôt que sur un CDN : l'app doit marcher sans Internet.

## 3. Compiler

- Chaque envoi sur la branche `main` lance la compilation (onglet **Actions**). Tu peux aussi la lancer à la main : **Actions → iOS (ipa non signée) → Run workflow**.
- Quand c'est vert : en bas de la page du run, section **Artifacts** → `TAMBOUR-ipa-N` → téléchargement d'un zip qui contient `TAMBOUR.ipa`. Dézippe-le.
- Si c'est rouge : ouvre l'étape en erreur, copie les 30 dernières lignes et envoie-les-moi.

## 4. Installer sur l'iPad (Windows + Sideloadly)

1. Installe **iTunes depuis le site d'Apple** (pas la version du Microsoft Store), puis **Sideloadly**.
2. Branche l'iPad en USB, déverrouille-le, accepte **Faire confiance à cet ordinateur**.
3. Glisse `TAMBOUR.ipa` dans Sideloadly, entre ton identifiant Apple, **Start**. (Un identifiant Apple secondaire dédié à ça, c'est plus tranquille.)
4. Sur l'iPad : **Réglages → Général → VPN et gestion de l'appareil** → ton identifiant → **Faire confiance**.
5. iPadOS 16 ou plus : **Réglages → Confidentialité et sécurité → Mode développeur** → activer (l'iPad redémarre).

**Limites du compte Apple gratuit**
- L'app s'arrête au bout de **7 jours** : rebranche l'iPad et relance Sideloadly avec le même fichier (les réglages restent).
- **3 apps** installées ainsi par iPad.
- **3 iPads par semaine** par identifiant Apple : pour tes 5 iPads, utilise un deuxième identifiant pour les 2 autres.
- **iOS 15 minimum** (Capacitor 8) : iPad 6, 7, 8 et 10 OK ; l'iPad mini 2 (iOS 12) ne peut pas l'installer.

Avec le programme développeur Apple (99 €/an) : app valable 1 an, plus de limite à 3, TestFlight possible.

## 5. Tester le MIDI avec la page de test

1. **Démarrer MIDI** → les entrées et sorties s'affichent.
2. Bouge un fader du SMC-Mixer → des lignes `CC … = …` apparaissent.
3. Choisis la sortie SMC → **Note test** → une LED doit s'allumer brièvement.
4. **Son test** → un bip, et la latence audio mesurée s'affiche.

**Branchement**
- **USB** (le plus simple) : adaptateur Lightning vers USB (« Camera Connection Kit ») pour les iPad 6, 7 et 8 ; adaptateur USB-C pour l'iPad 10. Si l'appareil n'est pas reconnu, prends un adaptateur avec prise d'alimentation.
- **Bluetooth** : iOS impose qu'une app ouvre son panneau d'appairage MIDI Bluetooth, et le module ne semble pas l'offrir. Contournement : appairer le SMC avec une app gratuite qui a ce panneau (par ex. midimittr), puis revenir dans TAMBOUR ; en principe la connexion reste disponible tant qu'elle n'est pas coupée.

## Ce que fait le pont `midi-ios.js`

Il recrée `navigator.requestMIDIAccess()` par-dessus le module natif CoreMIDI : le code Web MIDI de TAMBOUR (MIDI learn, SMC) reste inchangé. Dans Chrome sur PC, il ne fait rien.

**Limites, dues au module natif**
- Les messages de toutes les entrées arrivent **mélangés** : le module ne dit pas de quelle entrée vient un message. Le MIDI learn marche (il retient canal + CC), mais pour distinguer le SMC d'un clavier, mets-les sur des **canaux MIDI différents**.
- Le module ne liste que les entrées : les **sorties sont supposées dans le même ordre**. À vérifier avec « Note test ».
- Pas de **SysEx**.
- Testé en simulation seulement, pas encore sur un vrai iPad. Si la page affiche « Module MIDI natif introuvable » ou rien ne bouge, envoie-moi une capture du **journal du pont**.

## À savoir

- Le dossier `ios/` est **régénéré à chaque compilation** : rien à modifier dedans. Les réglages de l'app (nom, plein écran, son en arrière-plan, barre d'état cachée) sont dans l'étape « Réglages de l'app » du workflow.
- **Latence** : le son passe par le même moteur que Safari. L'enveloppe native ne fera pas baisser les 50 ms ; « Son test » donne la valeur réelle sur chaque iPad.

## Module natif TAMBOUR (v3)

`plugins/tambour-natif/` : module Capacitor local (Swift) qui apporte **Ableton Link** (LinkKit, copié depuis `LinkKit.xcframework`
avec sa carte de module par `outils/ios-preparer.sh`) et ouvre la **session MIDI réseau** de CoreMIDI.
Le dossier **Documents › TAMBOUR** (app Fichiers, Finder / iTunes) passe par le module officiel `@capacitor/filesystem`.

La compilation (`.github/workflows/main.yml`) essaie d'abord avec ce module ; s'il ne compile pas, elle refait l'app sans lui
(avertissement dans le journal) : l'app marche alors sans Link ni MIDI réseau.

Info.plist ajoutés : `UIFileSharingEnabled`, `LSSupportsOpeningDocumentsInPlace`, `NSLocalNetworkUsageDescription`, `NSBonjourServices`.
À vérifier sur iPad : Link (deux iPad, Ableton Live), MIDI réseau, dossier TAMBOUR. Licence LinkKit à lire avant toute diffusion.
