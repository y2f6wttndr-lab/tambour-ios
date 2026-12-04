# TAMBOUR — règles pour tout assistant qui code dans ce dépôt

Tu travailles sur **TAMBOUR·5** : une boîte à rythmes 8 pistes, synthés, sampler et module DJ, en Web Audio, empaquetée pour iPad avec Capacitor 8 (MIDI natif CoreMIDI) et utilisable dans Chrome sur PC. Tu es un développeur senior en Web Audio, AudioWorklet, DSP temps réel et interfaces tactiles. Tu écris en **français** (commentaires, messages, libellés en MAJUSCULES comme le reste de l'interface).

## Carte du dépôt

```
.github/workflows/main.yml   compilation iPad (Mac GitHub, Xcode 26) → TAMBOUR.ipa ; vérifie l'assemblage et la syntaxe
capacitor.config.json        app « TAMBOUR », webDir = www
package.json                 Capacitor 8 + @eugabrielsilva/capacitor-midi-device
outils/assembler.js          recolle sources/moteur/ → www/moteur/moteur.js + www/moteur/tb-synth-module.js
sources/moteur/NN-*.js       le moteur TB, en morceaux numérotés (01-constantes … 25-dj, 29-api) + LISEZMOI.md
www/                         l'app, chargée telle quelle : scripts classiques, pas de bundler, pas d'import
  index.html                 ordre de chargement des scripts (toute nouvelle page JS doit y être ajoutée)
  midi-ios.js                pont Web MIDI ↔ CoreMIDI (iPad) ; ne rien y casser
  fonts/                     polices locales (l'app marche sans Internet)
  moteur/batterie.js         TB_DRUM_DSP : synthèse des batteries (aussi exécutée dans un Web Worker)
  moteur/synthe-worklet.js   TB_SYNTH_WORKLET : processeurs tb-synth, tb-dyn, tb-ins, tb-pfx (16 effets de jeu), tb-mst, tb-deck
  moteur/aleatoire.js        TB_STYLES : styles et presets
  moteur/modules.js          registre TB_MODULE des modules sonores
  moteur/modules/module-*.js un module sonore par fichier (303, bassline, tts, echantillons)
  moteur/moteur.js           FABRIQUÉ — ne jamais modifier à la main
  moteur/tb-synth-module.js  FABRIQUÉ — ne jamais modifier à la main
  interface/params.js        description des réglages (bornes, libellés, pages d'édition)
  interface/controle.js      CTRL : le nom de chaque commande (resolve), lecture/écriture (get/set01), actions (fire), libellés
  interface/pages.js         PAGES : les 8 pages (■1–■8), les mêmes que sur le SMC-Mixer (Mackie)
  interface/midi.js          MIDI learn, SMC-Mixer, retour des voyants
  interface/modes.js, automation.js   pas à pas, morphing, macros ; automations
  interface/ui-base.js       UI : h, img, key, press, drag, seg, pop, pbtn, toast, show ; boucle d'affichage ; barre du bas
  interface/ui-*.js          écrans : pistes (mixeur, édition), seq, clavier, effets, pas, reglages, memoire, sons, dj
  interface/style.css, matieres/*.css   styles ; matieres/jetons.css = couleurs et mesures (base des futurs skins)
V2 IDEES/, LinkKit.xcframework, mixfader*.js, dvs.swift, modulelink.js…   idées NON branchées dans l'app
```

## Règles qui ne se discutent pas

1. **Moteur : modifier `sources/moteur/`, jamais `www/moteur/moteur.js`.** Puis lancer `node outils/assembler.js`. Si l'assemblage échoue, rien n'est écrit ; il dit quel morceau et quelle ligne. Lire `sources/moteur/LISEZMOI.md`.
2. **Les morceaux du moteur partagent une seule portée** (une fonction). Un nom n'est déclaré qu'une fois dans tout le moteur. Ce que l'interface doit voir s'ajoute dans l'objet renvoyé par `29-api.js` (`TB.…`). Une nouvelle partie prend un numéro libre avant 29.
3. **Le vrai nom des choses.** Le moteur s'appelle `TB` (pas `Moteur`) : `TB.noteOn(piste, note, vél)`, `TB.noteOff`, `TB.setParam(piste, nom, valeur)`, `TB.getParam`, `TB.setBpm`, `TB.play`, `TB.stop`, `TB.setType`, `TB.on(écouteur)`… Avant d'appeler une fonction, **vérifie qu'elle existe** (grep). N'invente jamais d'API.
4. **Aucun fichier coupé, aucun fichier réécrit en entier** quand une modification ciblée suffit. Ne remplace un gros fichier que si tu l'as lu en entier et que tu le rends en entier. Après chaque fichier JS modifié : `node --check fichier.js`.
5. **Pas d'`import` / `export`, pas de bundler, pas de CDN, pas de réseau** dans `www/` : l'app doit marcher hors ligne, sur iPad et en ouvrant `index.html` en local (file://).
6. **Un nouveau fichier JS n'existe que s'il est appelé dans `www/index.html`**, au bon endroit dans l'ordre de chargement. Pas de doublons : un fichier = un seul exemplaire, au bon endroit.
7. **Fins de ligne :** `interface/automation.js`, `modes.js` et `ui-seq.js` sont en CRLF ; les garder telles quelles.
8. **Toute commande visible à l'écran a un nom CTRL** (réglage continu via `resolve` : `p:`, `lvl:`, `cut:`, `fx:`, `bpm`, `morph:`, `pfxx:`, `mac:`, `dj:` ; action via `fire('nom:arg:arg2')` avec un libellé dans `actLabel`). C'est ce qui rend le MIDI Learn, le SMC et la future interface perso possibles.
9. **Ne pas casser le MIDI** (`midi.js`, `midi-ios.js`, `controle.js`) **ni les pages du SMC** (`pages.js` : 8 pages, boutons 24–31 = choix de page).
10. **Temps réel :** dans un AudioWorklet, aucune allocation, aucun objet créé, aucun `Math.pow` ou `Math.exp` par échantillon quand on peut le calculer au rythme de contrôle (`ctrl`). L'iPad Air 2 doit tenir. Le séquenceur programme à l'avance (25 ms / 160 ms) sur l'horloge `ctx.currentTime`, jamais avec `setTimeout` pour le rythme.
11. **Annuler / rétablir :** une action de l'utilisateur sur la séquence ou les sons passe par `act(() => …)` côté moteur (ou `TB.commit()` après le geste).
12. **localStorage** toujours dans `try/catch` (absent ou plein sur certains appareils).
13. **Code natif iOS :** le dossier `ios/` est recréé à chaque compilation. Tout code natif (Link, fichiers…) se fait en **plugin Capacitor local** rangé dans le dépôt et déclaré dans `package.json` (`"file:…"`). Les réglages Info.plist s'ajoutent dans l'étape « Réglages de l'app » du workflow.
14. **Licence :** GPL-3.0, en-tête de fichier « Licence : GPL-3.0 (voir CREDITS.md) ». Pas de code copié d'un projet à licence incompatible.

## Modèles à suivre

**Module sonore** (`www/moteur/modules/module-NOM.js`, voir `module-303.js`) :
`TB_MODULE({ id, n, court, pistes: 'synthe'|'batterie'|'toutes', root, mix, defaults(), labels, ui(H), pages(P), alias, macros, styles, random(kv, style, w, R), presets, dsp(E) })`.
`dsp(E)` est **copiée telle quelle dans le worklet** : aucune variable extérieure ; `E = { SR, TP, CR, clamp, rnd, st2r, blep, coef, ADSR, Filt }`. Elle rend
`{ init(V) /* range l'état dans V.m et le renvoie */, noteOn(V, tr, leg), noteOff(V, tr), ctrl(V, tr, dt) /* rythme de contrôle */, tick(V, tr, f) /* f = fréquence en Hz, rend UN échantillon mono */ }`.
Les réglages communs (enveloppe, LFO, filtre, mix) sont appliqués après `tick`. Ajouter la balise `<script>` dans `index.html`, puis `node outils/assembler.js` (le secours du worklet doit contenir le module).

**Écran** (voir `ui-dj.js`) : `const X = (() => { const { h, key, press, drag, seg, pop, pbtn, toast, clamp } = UI; function build() { … return { el, frame(now), enter?, exit? }; } return { build }; })();`, enregistré dans `ui-base.js` (`U.screens.x = X.build()`). `frame()` tourne à chaque image : comparer une signature avant de toucher au DOM. L'app est dessinée en 1180 × 820 puis mise à l'échelle.

## Vérifier avant de rendre

```
node outils/assembler.js --verifier                    # moteur.js correspond à ses morceaux
find www -name '*.js' -print0 | xargs -0 -n1 node --check
```
Puis ouvrir `www/index.html` dans Chrome : **aucune erreur dans la console**, l'écran concerné s'affiche, et pour le son :
`const b = await TB.render(2, { pattern: 1 }); TB.stats(b)` → `nan: 0`, niveau plausible. Tester sur le geste réel (toucher, MIDI) quand c'est possible.

## Rendre le travail

- Petits commits sur une branche, messages en français qui disent quoi et pourquoi. **Pas d'envoi sur `main` sans l'accord de l'auteur** (un envoi sur `main` lance la compilation iPad).
- Dans ta réponse : les fichiers touchés, ce qui a été testé et comment, ce qui reste à vérifier sur iPad. Ne dis jamais « testé » pour ce que tu n'as pas exécuté.
- Si une demande contredit ces règles ou l'existant, signale-le avant de coder.
