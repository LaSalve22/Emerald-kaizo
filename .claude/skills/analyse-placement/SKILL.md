---
name: analyse-placement
description: Analyse financière structurée d'un produit de placement (action, ETF, obligation, SCPI, fonds d'assurance-vie, produit structuré, crypto) ou comparaison de plusieurs produits, pour un investisseur particulier français. Utiliser quand l'utilisateur demande « analyse cette action », « ce produit vaut-il le coup », « compare ces ETF », « trouve-moi un placement pour… », « fais un DCF », « screener », « analyse du dividende », « analyse SCPI », ou toute recherche de produit financier de placement.
---

# Analyse de placement — méthode d'analyste

Objectif : produire, pour chaque produit étudié, une **fiche d'analyse standardisée et notée sur 100**,
comparable d'une recherche à l'autre, adaptée au contexte fiscal français.

Les prompts de type « analyste Goldman Sachs / Morgan Stanley » qui circulent sur les réseaux sont
repris ici sous forme de **modules** (voir `references/modules.md`). Ce skill ajoute ce qui leur manque
en général : le profil de l'investisseur, la fiscalité française, des données sourcées et datées,
et une grille de notation fixe.

## Contexte investisseur

- Lire `profil-investisseur.md` à la racine du dépôt s'il existe (fichier local, non versionné :
  âge, situation, patrimoine existant, comptes, tolérance au risque).
- Sinon, s'appuyer sur ce que l'utilisateur a dit dans la conversation ou ses préférences.
- Tenir compte du patrimoine existant (ex. immobilier locatif déjà détenu → exposition immobilière et crédit).
- Si l'utilisateur précise autre chose (montant, horizon, enveloppe, tolérance au risque), cela prime.
- Si le montant, l'horizon ou l'objectif manquent et changent la réponse, poser **au plus 3 questions**
  en une fois ; sinon prendre les valeurs par défaut et l'écrire.

## Déroulé

1. **Cadrer** : produit(s) exact(s) (nom, ticker, ISIN), objectif (croissance, revenu, protection,
   diversification), horizon, montant, enveloppe envisagée (CTO, PEA, assurance-vie, PER).
2. **Collecter les données à jour** avec la recherche web (WebSearch) quand elle est disponible :
   cours, résultats récents, frais, DIC/KID, rapport annuel. **Chaque chiffre clé porte sa source et sa
   date.** Ne jamais inventer un chiffre : écrire « non trouvé » et le signaler.
   Si l'utilisateur détient déjà la ligne, regarder ses positions (outil Arya Wealth `list_all_holdings`
   s'il est connecté) avant de conclure.
3. **Choisir les modules** adaptés au type de produit dans `references/modules.md`
   (ex. action → modules 1 à 6 ; ETF → module 7 ; SCPI → module 9).
4. **Noter** avec `references/grille-notation.md` (5 critères, total /100).
5. **Fiscalité & enveloppe** : `references/fiscalite-fr.md` — dire dans quelle enveloppe loger le produit
   et l'impact net de fiscalité.
6. **Rendre la fiche** au format `references/fiche-template.md`. Pour une comparaison, ajouter un tableau
   côte à côte puis un classement.
7. **Avocat du diable** : terminer par les 3 meilleures raisons de NE PAS investir et le scénario
   qui ferait perdre de l'argent.

## Règles

- Répondre en français, chiffres au format français (1 234,56 €, 4,5 %).
- Séparer clairement **faits sourcés**, **estimations** (avec hypothèses) et **opinion**.
- Toujours raisonner en **rendement net de frais et d'impôts**, et en réel (après inflation) quand c'est pertinent.
- Signaler les drapeaux rouges sans adoucir : frais > 2 %/an, rendement « garanti » élevé,
  produit non régulé (vérifier liste noire AMF), effet de levier, illiquidité, concentration.
- Prendre en compte l'exposition existante (immobilier déjà lourd → une SCPI diversifie peu).
- Ne pas présenter la conclusion comme un conseil en investissement personnalisé : c'est une aide
  à la décision ; finir par une ligne le rappelant, sans paragraphe d'avertissement à rallonge.

## Affiner les recherches dans le temps

Après chaque analyse, proposer d'ajouter la fiche au journal `journal-analyses.md` (à la racine du
dépôt) : date, produit, note /100, décision, prix au moment de l'analyse. Aux analyses suivantes,
relire ce journal pour comparer avec les produits déjà notés et revoir les thèses passées
(« la thèse tient-elle toujours ? »).
