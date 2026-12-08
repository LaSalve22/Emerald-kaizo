# Marchand de Biens : Édition Émeraude — document de conception (V1)

RPG de poche en pixel art 16 bits, façon console portable. On incarne un aspirant marchand de biens (MDB) sans argent, membre de l'incubateur Greenbull, qui arrive à Sainte-Ondine, petit port de la Côte d'Oriane (région imaginaire). Le but : trouver des affaires, se constituer un réseau, monter des opérations rentables et grandir jusqu'à la capitale, Verdance.

## Choix de conception validés

| Sujet | Choix |
|---|---|
| Plateforme | Jeu web (HTML/JS sans dépendance), sauvegarde locale |
| Ampleur V1 | 1 ville, 5 biens scénarisés + annonces générées (jeu libre) |
| Univers | Région 100 % imaginaire, incubateur Greenbull |
| Ton | Réaliste, avec humour et PNJ caricaturaux |
| Négociation | Duel au tour par tour (résistance du vendeur / crédibilité du joueur) |
| Réseau | Contacts à recruter, niveaux de confiance 1 à 5 |
| Badges | Aucun : la progression passe par le réseau, l'argent et la structure |
| Montages | Revente en l'état, rénovation, division en lots, division parcellaire |
| Fiscalité | Réaliste : TVA (exonérée, sur marge, sur prix total), frais de notaire réduits, IR ou IS |
| Financement | Investisseuse Greenbull, banque, courtière, crowdfunding, fonds propres |
| Structure | Sans statut → EI de marchand de biens → SAS → holding |
| Urbanisme | PLU par zone, DP, avis ABF, recours des tiers 2 mois, contentieux |
| Travaux | Mini-jeu de chantier : un artisan par lot, aléas, suivi |
| Temps | Calendrier jour par jour |
| Difficulté | Normal + mode Kaizo (marché baissier, taux en hausse, aléas ×2, faillite définitive) |
| Héros | Personnalisable (prénom, allure) |
| Rivaux | Hugo Lacombe (aspirant de la promo) et Gérard Massif (promoteur Bétonix, « boss ») |
| Objectif | 3 opérations dont une avec la SAS, puis Verdance et le Grand Hôtel Lumière ; jeu libre ensuite |

## Boucle d'une opération

1. **Sourcing** : annonces d'agences (Agence du Port, Immo Express), off-market (rumeurs, boulangère), annonces générées.
2. **Visite** (1 jour) : état, DPE, zone ; un artisan peut venir chiffrer les travaux, ce qui renforce l'argument « Chiffrage travaux ».
3. **Étude** : bilan prévisionnel par stratégie, avec le prix d'achat maximum pour 15 % et 20 % de marge (méthode du compte à rebours). Les stratégies de division ne s'ouvrent qu'après consultation du PLU en mairie.
4. **Négociation** : duel. L'offre est acceptée si elle dépasse le seuil courant du vendeur, `plancher + (prix affiché − plancher) × résistance restante`. Une offre trop basse fait perdre de la crédibilité ; à 0, le vendeur ferme la porte 14 jours.
5. **Compromis** chez le notaire : il fixe la stratégie et les conditions suspensives (financement, sauf si l'on a promis « sans condition de prêt » ; autorisation d'urbanisme purgée de recours). Délai : 90 jours, ou 150 avec une condition d'urbanisme. Prorogation possible.
6. **Levée des conditions** : demande de financement, plans de l'architecte ou bornage du géomètre (payés comptant), déclaration préalable (1 mois, 2 avec l'ABF), puis 2 mois de recours des tiers (le voisin procédurier peut attaquer).
7. **Acte** : l'apport est versé, l'enveloppe travaux est réservée. Le notaire est lent tant que sa confiance n'atteint pas 2.
8. **Chantier** : un artisan par lot (gros œuvre, électricité-plomberie, finitions, viabilisation). Selon l'artisan : prix, fiabilité et vitesse. Aléas possibles : absences, amiante ou poutre pourrie, hausse des matériaux, bonne surprise. Le suivi de chantier réduit les risques et relance les absents.
9. **Commercialisation** : par lot, avec agent (5 % ou 4 %) ou en direct (0 %, plus lent). Prix de −5 % à +10 % du marché. Précommercialisation possible dès 50 % du chantier. L'acquéreur peut voir son prêt refusé.
10. **Bilan réel** : prévu contre réel. La confiance des contacts impliqués monte d'un niveau.

## Formules (src/finance.js)

- Frais de notaire : 2,5 % (minimum 1 500 €) avec un statut pro, sinon 7,5 %.
- Divers (diagnostics, assurances) : 1 % du prix (minimum 800 €). Taxe foncière et assurance : 1 %/an au prorata du portage.
- Besoin de financement = prix + notaire + divers + travaux + frais engagés après l'achat.
- Intérêts = montant financé × taux × durée de portage / 365 (portage = durée du chantier + 120 jours de vente).
- Prix de revient (PR) = prix + notaire + travaux + frais annexes + divers + intérêts + frais de dossier + taxe foncière.
- TVA : exonérée (immeuble de plus de 5 ans) ; sur la marge pour un terrain à bâtir (`(prix terrain − quote-part du prix d'achat) / 6`) ; sur le prix total si les travaux remettent à neuf (`CA / 6 − travaux / 6`).
- Marge brute = CA − honoraires − TVA − PR ; ratio = marge / PR (cible ≥ 15 %).
- Impôt : EI ≈ 45 % (IR + cotisations, simplifié) ; SAS ou holding : IS 15 % jusqu'à 42 500 € de bénéfice annuel, 25 % au-delà.

## Financements

| Source | Couverture | Coût | Conditions | Délai |
|---|---|---|---|---|
| Claire, prêt | 100 % | 10 %/an | Marge ≥ 15 %, plafond selon la confiance (120 k€ à 1 M€) | 7 j |
| Claire, co-investissement | 100 % | 50 % de la marge | Idem | 7 j |
| Crédit d'Oriane | 90 % | Taux du marché (−0,25 pt par niveau de confiance), frais 1 % | SAS + 1 opération + marge ≥ 15 % | 21 j |
| Via Nadia (courtière) | 90 % | −0,4 pt, frais 2 % | Idem | 12 j |
| BriqueFund | 90 % | 10 %, frais 3 % | SAS + 1 opération + marge ≥ 12 % | 14 j |
| Fonds propres | — | — | Trésorerie suffisante | — |

## Biens de la V1 et leur leçon

| Bien | Leçon |
|---|---|
| Studio rue des Mouettes (69 k€) | Le rafraîchissement bat la revente en l'état et la rénovation lourde |
| T3 Les Arcades (139 k€, divorce) | Vendeur pressé : la vitesse paie, et Hugo rafle l'annonce au bout de 25 jours |
| Maison Pons (158 k€, off-market, succession) | Le off-market ; le piège de la TVA sur prix total en cas de remise à neuf ; option apporteur d'affaires |
| Maison rue du Four (215 k€, ABF) | La division en lots crée la valeur ; règle de stationnement du PLU ; avis de l'ABF |
| Villa des Pins (295 k€, boss Bétonix) | Division parcellaire, bornage, TVA sur marge du terrain, négociation contre le promoteur |

## Économie

- Départ : 0 €, réputation 5. Coloc à 500 €/mois à partir de février, plus les frais de structure (EI 40 €, SAS 180 €, holding 260 €).
- Faillite si la trésorerie passe sous −8 000 € au 1er du mois (−3 000 € en Kaizo).
- Indice du marché : +0,2 %/mois ± 0,5 % (Normal), −0,6 %/mois ± 0,8 % (Kaizo).
- Annonces générées : une chance sur deux chaque mois, dans 4 maisons du port.

## Suite prévue

- V2 : Verdance (capitale), copropriété, changement de destination, immeuble de rapport, enchères du Grand Hôtel Lumière.
- Trésorerie de la SAS séparée de la trésorerie perso (dividendes, rôle réel de la holding).
- Intérieurs de bâtiments en cartes, musique chiptune, graphismes retravaillés.
