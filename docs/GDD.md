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

- Départ : 2 000 €, réputation 5. Coloc à 500 €/mois à partir de février, plus les frais de structure (EI 40 €, SAS 180 €, holding 260 €).
- Faillite si la trésorerie passe sous −8 000 € au 1er du mois (−3 000 € en Kaizo).
- Indice du marché : +0,2 %/mois ± 0,5 % (Normal), −0,6 %/mois ± 0,8 % (Kaizo).
- Annonces générées : une chance sur deux chaque mois, dans 4 maisons du port.

## Visites, travaux et devis (V1.1)

- **Visite** : on entre dans le bien (vue de dessus). Les points qui brillent sont des constats à examiner avec A : défauts chiffrés par lot (gros œuvre, second œuvre, finitions) ou atouts. Le vendeur est sur place : lui parler révèle son profil et réduit sa résistance de départ en négociation.
- **Effet des constats** : l'argument « Chiffrage travaux » vaut 0,7 + 0,5 × (constats relevés / total), +0,25 avec un devis. Chaque défaut non relevé augmente de 40 % le risque d'aléa de gros œuvre en chantier.
- **Plan** : plan coté par pièce (m²), pastilles des constats, parcelle et découpage pour la division parcellaire.
- **Options** : isolation (−2 classes DPE), fenêtres (−1, +30 % en secteur ABF), chauffage (−1), cuisine (+2 %), home staging (+1,5 %, ventes 30 % plus rapides). Chaque classe de DPE gagnée : +2 % de prix. Options figées à l'acte, intégrées au besoin de financement.
- **Devis** : demande par lot à un artisan du réseau, réponse sous quelques jours (Jojo répond une fois sur deux…). Prix ferme au lancement du chantier ; sans devis, l'artisan facture en régie (0 à 20 % de plus, 6 fois sur 10).
- **Artisans** : Momo, Jojo, Batiplus, Élec'Pro, Plombix, Pinceau & Fils, Toitures du Littoral (réputation 10).

## V3 : petits biens, conditions suspensives, précommercialisation, mini-jeux

- Carte agrandie (76 × 40 tuiles) avec le quartier des Salins à l'est : phare, halle, petits biens.
- Petits biens disponibles dès le départ : box de parking, lot de caves (découpe en 3), chambre de bonne ; puis T1, garage (changement de destination, DP), local commercial (transformation en logement, DP).
- Compromis : le joueur coche ses conditions suspensives (financement, urbanisme purgé, diagnostics, précommercialisation 50 %, délai allongé). Chaque condition baisse la probabilité d'acceptation selon le profil du vendeur ; refus = contre-offre à +2 % ou retrait de conditions.
- Sans condition d'urbanisme, l'acte peut avoir lieu avant la purge : chantier bloqué tant que l'autorisation n'est pas purgée ; en cas de refus, bascule vers une stratégie sans autorisation.
- Diagnostics : 10 jours après le compromis, risque de découverte selon l'état (10 à 70 %) ; renégociation (75 % d'accord), retrait sans pénalité ou surcoût intégré aux travaux.
- Précommercialisation sur plans dès le compromis : un acquéreur réserve avec 9 à 12 % de remise (6 à 9 % après l'acte). La part réservée améliore le financement (marge minimale −3 points, délai de réponse −30 %, bonus d'acceptation banque et crowdfunding).
- Mini-jeux de chantier (« Mettre la main à la pâte ») : démolition, raccordements, peinture, tranchée. Chaque séance fait passer 3 jours ; un score ≥ 85 % économise 3 % du lot, < 25 % coûte 1,5 % de reprise.
- Rendu : ville dessinée en haute définition, personnages en pixel art LPC (tenues de ville, coiffures et barbes variées, personnes âgées, artisans en tenue de chantier), marche animée sur 8 images, silhouette vectorielle adulte en secours, ombres et nuages, tilt-shift ; dialogues en surcouche avec portraits illustrés ; décors de négociation et de chantier illustrés.

## Ressenti

- Déplacements au delta-temps (pas de 175 ms, 105 ms en courant), demi-tour sur place, enchaînement continu, croix tactile glissante, manette de jeu.
- Ville animée : 4 saisons, eau, bateaux, mouettes, nuages, fumées, fontaine, drapeau, pétales, feuilles, papillons.
- Vibrations (Android, manettes) et secousses d'écran : collision, porte, coups en négociation, accord, argent, faillite. Réglables dans Options.

## Négocier avec les agents (lot 2)

- Sur un bien d'agence visité, on peut négocier avec le vendeur **ou** avec l'agent (Sandrine, Kévin), depuis le bien ou l'agence. Délais de rappel distincts : un échec avec l'un laisse tenter l'autre.
- Coups propres à l'agent : questionner l'agent (révèle le profil du vendeur, sans quoi les arguments de profil ne portent pas), preuve de financement, promesse du mandat de revente (engagement suivi : trahie → confiance −2), partage de l'effort sur les honoraires (plancher −1,5 %). Sa confiance abaisse le plancher et sa résistance de départ.
- Mandat de vente : honoraires négociables (exclusivité, tous les lots, fidélité, ultimatum risqué), taux enregistré par lot et appliqué à l'acte.

## Carrière et dialogues (lot 2)

- XP sur chaque étape (contact, visite, accord, compromis, acte, revente, objectifs, duels, mini-jeux), niveaux à 120·(n−1)^1,5 XP, titres, 1 point de compétence par niveau.
- Compétences : Négociation, Réseau, Financement (3 rangs chacune), branchées sur les formules existantes.
- 13 badges, note A–E de chaque opération soldée (marge, écart à la prévision, budget travaux, durée).
- Choix avec conséquences affichées, mémoire des PNJ (ton de la première rencontre, négos, promesses, duels), historique des conversations dans le Journal, humeur des portraits.

## Ville vivante et finition (lot 3)

- Heure du jour : la journée commence à 8 h, une minute de jeu passe toutes les 0,4 s en ville (rien ne bouge pendant un dialogue ou un menu), entrer dans un lieu prend 15 min. À 22 h, Marc propose de rentrer dormir (jour suivant, 8 h). Heure et météo dans le bandeau.
- Lumière : aube rosée, golden hour, nuit bleutée ; fenêtres qui s'allument une à une entre 18 h 40 et 21 h et s'éteignent après minuit, halos des lampadaires, faisceau du phare renforcé.
- Météo du jour, déterministe et pondérée par saison : soleil, ciel voilé, pluie (traits obliques, éclaboussures, ambiance sonore), brume matinale sur le port (dissipée vers 11 h). Option « Météo et nuit » pour les appareils lents.
- Routines des 5 habitants (marché, boulangerie, café, mairie, quai, plage…), trajets à pied, retour chez soi la nuit (Inès reste sur le quai jusqu'à 23 h 30), répliques selon le lieu et l'heure.
- Événements de quartier, au plus un par jour : rumeur au café (le bien passe en vendeur pressé : plancher −4 %, noté au journal), nouveau panneau « À vendre » signalé, vide-maison (chiner : confiance d'un contact ou tuyau DVF, XP). Repère « ! » sur la carte.
- Écran titre vivant : panoramique, reflets sur l'eau, mouettes, passants LPC sur le quai, teinte selon l'heure réelle, carte « Continuer » (titre, niveau, date, trésorerie, biens).
- Voyage rapide : le plan liste tes biens en cours (offre acceptée, compromis, acquis, travaux, en vente) avec la durée du trajet ; un toucher sur la liste ou sur un rond jaune t'amène devant la porte (une demi-minute de jeu par case, 5 min au moins) et ouvre le menu du bien. Même raccourci « Y aller » dans « Mes biens et bilans ».
- Performances : compteur `?fps`, halos et brume en images mises en cache, pluie sans allocation, allègement automatique sous 40 images/s, sprites et décors chargés progressivement.

## Suite prévue

- V2 : Verdance (capitale), copropriété, changement de destination, immeuble de rapport, enchères du Grand Hôtel Lumière.
- Trésorerie de la SAS séparée de la trésorerie perso (dividendes, rôle réel de la holding).
- Intérieurs de bâtiments en cartes, musique chiptune, graphismes retravaillés.
