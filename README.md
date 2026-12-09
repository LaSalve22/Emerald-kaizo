# Marchand de Biens : Édition Émeraude

RPG façon console portable moderne (portraits illustrés, dialogues en surcouche, ville en rendu HD) : un aspirant marchand de biens avec 2 000 € en poche, membre de l'incubateur Greenbull, débarque à Sainte-Ondine. Réseau, négociation en duels, compromis avec conditions suspensives au choix, précommercialisation sur plans, financement, urbanisme, chantier avec mini-jeux, revente et marge.

## Jouer

Ouvrir `index.html` dans un navigateur (aucune installation).

- Flèches ou ZQSD : se déplacer · Espace ou Entrée : A · Échap ou X : B (maintenir pour courir) · M : menu
- Sur mobile : croix directionnelle et boutons à l'écran.

## Structure

| Fichier | Rôle |
|---|---|
| `index.html` | Coque de la console, styles, chargement des scripts |
| `src/finance.js` | Calculs MDB : notaire, TVA, IS, bilan, compte à rebours |
| `src/data.js` | Personnages, biens, missions, quiz |
| `src/store.js` | Sauvegarde sur le compte claude.ai (stockage local en secours) |
| `src/fx.js` | Vibrations (téléphone, manette), secousses d'écran, manette de jeu |
| `src/engine.js` | Scènes (ville, intérieurs), tuiles et sprites dessinés en code, saisons, animations, déplacements fluides |
| `src/interior.js` | Visites : intérieurs des biens, constats à relever, vendeur, plan coté |
| `src/works.js` | Postes de travaux, options de valorisation (DPE), annuaire des artisans, devis |
| `src/ui.js` | Dialogues, menus, panneaux |
| `src/minigames.js` | Mini-jeux de chantier (démolition, raccordements, peinture, tranchée), 3 jours chacun |
| `assets/p`, `assets/bg` | Portraits illustrés et 8 décors réalistes plein écran (port, place, rue, Salins, café, notaire, chantier, salon), générés avec Higgsfield |
| `src/battle.js` | Duels de négociation et quiz du rival |
| `src/game.js` | Temps, échéancier, compromis, acte, chantier, ventes |
| `src/places.js` | Lieux, PNJ, menus, écran titre |
| `docs/GDD.md` | Document de conception |

## Tests

```
node tests/finance.test.js   # cohérence des bilans de chaque bien
node tests/smoke.js          # navigateur : titre, ville, incubateur (Playwright)
node tests/autoplay.js       # partie automatique : 2 opérations complètes (Playwright)
node tests/save.js           # sauvegarde en ligne simulée, rechargement de la partie (Playwright)
node tests/visit.js          # visite d'un bien : constats, vendeur, plan, options, devis, sortie (Playwright)
node tests/v3.js             # petits biens, intérieurs atteignables, conditions suspensives, précommercialisation, mini-jeux (Playwright)
```
