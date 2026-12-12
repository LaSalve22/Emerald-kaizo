# Marchand de Biens : Édition Émeraude

RPG façon console portable moderne (portraits illustrés, dialogues en surcouche, ville en rendu HD) : un aspirant marchand de biens avec 2 000 € en poche, membre de l'incubateur Greenbull, débarque à Sainte-Ondine. Réseau, négociation en duels, compromis avec conditions suspensives au choix, précommercialisation sur plans, financement, urbanisme, chantier avec mini-jeux, revente et marge.

## Jouer

Ouvrir `index.html` dans un navigateur (aucune installation).

- Flèches ou ZQSD : se déplacer · Espace ou Entrée : A · Échap ou X : B (maintenir pour courir) · M : menu
- Sur mobile : croix directionnelle et boutons à l'écran.

## Jouer sur iPhone

Le jeu est hébergé gratuitement par GitHub Pages : https://lasalve22.github.io/Emerald-kaizo/
(activation une seule fois : dépôt GitHub → Settings → Pages → « Deploy from a branch », choisir la branche du jeu et le dossier « / (root) »).

Sur l'iPhone, ouvrir l'adresse dans Safari → bouton Partager → « Sur l'écran d'accueil ».
Le jeu s'ouvre alors en plein écran comme une appli, fonctionne hors connexion (`sw.js`)
et garde la sauvegarde sur le téléphone. Après une modification des fichiers du jeu,
relancer `python3 tools/build_sw.py` pour mettre à jour le cache hors connexion.

## Structure

| Fichier | Rôle |
|---|---|
| `index.html` | Coque de la console, styles, chargement des scripts |
| `src/finance.js` | Calculs MDB : notaire, TVA, IS, bilan, compte à rebours |
| `src/data.js` | Personnages, biens, missions, quiz |
| `src/store.js` | Sauvegarde sur le compte claude.ai (stockage local en secours) |
| `src/fx.js` | Vibrations (téléphone, manette), secousses d'écran, manette de jeu |
| `src/audio.js` | Musique et sons synthétisés en direct (Web Audio) : morceau par lieu, ambiances, effets, bips de dialogue |
| `src/engine.js` | Scènes (ville, intérieurs), tuiles et sprites dessinés en code, saisons, jour et nuit, météo, animations, déplacements fluides, mesure des performances (`index.html?fps`) |
| `src/interior.js` | Visites : intérieurs des biens, constats à relever, vendeur, plan coté |
| `src/works.js` | Postes de travaux, options de valorisation (DPE), annuaire des artisans, devis |
| `src/ui.js` | Dialogues, menus, panneaux |
| `src/minigames.js` | Mini-jeux de chantier (démolition, raccordements, peinture, tranchée), 3 jours chacun |
| `assets/p`, `assets/bg` | Portraits illustrés et 8 décors réalistes plein écran (port, place, rue, Salins, café, notaire, chantier, salon), générés avec Higgsfield |
| `src/battle.js` | Duels de négociation et quiz du rival |
| `src/game.js` | Temps, échéancier, compromis, acte, chantier, ventes |
| `src/places.js` | Lieux, PNJ et leurs routines, horloge, événements de quartier, menus, écran titre animé |
| `assets/chars` | Planches de marche des personnages (4 directions × 9 images), assemblées depuis la banque LPC et recolorées selon les palettes de `src/data.js` |
| `tools/build_chars.py` | Régénère `assets/chars` : `python3 tools/build_chars.py <dépôt Universal-LPC-Spritesheet-Character-Generator>` |
| `docs/GDD.md` | Document de conception |

## Crédits des personnages

Les sprites des personnages viennent du [Liberated Pixel Cup](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator)
(licences CC-BY-SA 3.0 / GPL 3.0, certaines aussi OGA-BY 3.0). Ils ont été assemblés et recolorés pour le jeu ;
ces planches modifiées sont redistribuées sous les mêmes licences. Auteurs et sources de chaque calque :
`assets/chars/CREDITS.csv`.

## Tests

```
node tests/finance.test.js   # cohérence des bilans de chaque bien
node tests/smoke.js          # navigateur : titre, ville, incubateur (Playwright)
node tests/autoplay.js       # partie automatique : 2 opérations complètes (Playwright)
node tests/save.js           # sauvegarde en ligne simulée, rechargement de la partie (Playwright)
node tests/visit.js          # visite d'un bien : constats, vendeur, plan, options, devis, sortie (Playwright)
node tests/lot1.js           # iPhone simulé : son, tutoriel, toucher-pour-aller, célébration, négociation, 3 emplacements (Playwright)
node tests/lot2.js           # négociation avec un agent, honoraires, promesse de mandat, XP/niveaux/compétences/badges, Carrière, historique (Playwright)
node tests/lot3.js           # iPhone simulé : horloge, nuit et lumières, météo, routines, rumeur, vide-maison, coucher, voyage rapide depuis le plan, titre animé (Playwright)
node tests/v3.js             # petits biens, intérieurs atteignables, conditions suspensives, précommercialisation, mini-jeux (Playwright)
```
