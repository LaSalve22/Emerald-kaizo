// Contenu du jeu : univers, personnages, biens, missions, quiz.
const REGION = "Côte d'Oriane";
const TOWN = 'Sainte-Ondine';
const CAPITAL = 'Verdance';
const SAVE_KEY = 'mdb-greenbull-save-v1';
const SAVE_MANUAL = 'mdb-greenbull-manual-v1';

// Palettes des sprites (peau, cheveux, haut, bas, chaussures, accessoire)
const PALS = {
  hero0: { skin: '#f1c49a', hair: '#3b2a20', shirt: '#2e8b6e', pants: '#2b3550', shoes: '#1d1d24', acc: '#f2c94c' },
  hero1: { skin: '#d9a273', hair: '#1c1c1c', shirt: '#c0392b', pants: '#3b3b48', shoes: '#1d1d24', acc: '#f2c94c' },
  hero2: { skin: '#f6d7bd', hair: '#c9772f', shirt: '#2f6fb3', pants: '#4a3f35', shoes: '#1d1d24', acc: '#f2c94c', long: true },
  marc: { skin: '#e8b88f', hair: '#8a8a8a', shirt: '#1f5f4b', pants: '#202830', shoes: '#111', acc: '#e7c35a' },
  sophie: { skin: '#f0c9a5', hair: '#6b3f1f', shirt: '#7d3c98', pants: '#2c2c3a', shoes: '#111', long: true },
  claire: { skin: '#f3d2b5', hair: '#e2c26b', shirt: '#ececec', pants: '#2a2f45', shoes: '#111', long: true },
  nadia: { skin: '#c98d62', hair: '#1a1210', shirt: '#d35400', pants: '#2d2d2d', shoes: '#111', long: true },
  lea: { skin: '#f0c9a5', hair: '#111', shirt: '#16a085', pants: '#333', shoes: '#111', long: true },
  paul: { skin: '#e6b48a', hair: '#5b4636', shirt: '#f39c12', pants: '#38506b', shoes: '#3a2a1a' },
  sandrine: { skin: '#f3d2b5', hair: '#b03a2e', shirt: '#e91e63', pants: '#222', shoes: '#111', long: true },
  kevin: { skin: '#e9be98', hair: '#e0b050', shirt: '#3498db', pants: '#1f2a44', shoes: '#fff' },
  tardieu: { skin: '#e8c3a0', hair: '#d8d8d8', shirt: '#2c2c2c', pants: '#2c2c2c', shoes: '#111' },
  bertrand: { skin: '#eac09a', hair: '#4a4a4a', shirt: '#34495e', pants: '#2c3e50', shoes: '#111' },
  juliette: { skin: '#f6d7bd', hair: '#5a2d0c', shirt: '#8e44ad', pants: '#222', shoes: '#111', long: true },
  cerfa: { skin: '#eec7a4', hair: '#9b9b9b', shirt: '#95a5a6', pants: '#555', shoes: '#111', long: true },
  momo: { skin: '#b9825a', hair: '#111', shirt: '#f1c40f', pants: '#2e4053', shoes: '#5a3a1a' },
  jojo: { skin: '#eab68c', hair: '#7a4a2a', shirt: '#7f8c8d', pants: '#5d6d7e', shoes: '#5a3a1a' },
  batiplus: { skin: '#e3b18a', hair: '#333', shirt: '#e67e22', pants: '#1c2833', shoes: '#111' },
  elecpro: { skin: '#f0c9a5', hair: '#2c1a0e', shirt: '#2980b9', pants: '#1c2833', shoes: '#111' },
  plombix: { skin: '#c98e62', hair: '#3a2a1a', shirt: '#16a085', pants: '#1c2833', shoes: '#111' },
  pinceau: { skin: '#f3d2b3', hair: '#d4a017', shirt: '#ecf0f1', pants: '#95a5a6', shoes: '#5a3a1a', long: true },
  toitures: { skin: '#d8a77f', hair: '#666', shirt: '#8e44ad', pants: '#2c3e50', shoes: '#111' },
  hugo: { skin: '#f0c9a5', hair: '#111', shirt: '#2c3e50', pants: '#7f8c8d', shoes: '#c0392b', acc: '#c0392b' },
  massif: { skin: '#e3a98a', hair: '#ddd', shirt: '#1b1b1b', pants: '#1b1b1b', shoes: '#111', acc: '#d4af37' },
  boulangere: { skin: '#f3d2b5', hair: '#a0522d', shirt: '#fdfdfd', pants: '#c0392b', shoes: '#111', long: true },
  vieux: { skin: '#e8c3a0', hair: '#eee', shirt: '#6d4c41', pants: '#3e2723', shoes: '#111' },
  ado: { skin: '#d9a273', hair: '#222', shirt: '#27ae60', pants: '#2c3e50', shoes: '#fff' },
  dame: { skin: '#f1c49a', hair: '#555', shirt: '#c0392b', pants: '#34495e', shoes: '#111', long: true },
  recours: { skin: '#e8c3a0', hair: '#ccc', shirt: '#556b2f', pants: '#3e3e3e', shoes: '#111' },
  vendeur: { skin: '#e9be98', hair: '#6b4a2a', shirt: '#8d6e63', pants: '#37474f', shoes: '#111' },
  vendeuse: { skin: '#f1c9a5', hair: '#3a2418', shirt: '#7f8c8d', pants: '#2c3e50', shoes: '#111', long: true },
  fille: { skin: '#f3d2b5', hair: '#a0703a', shirt: '#f1c40f', pants: '#34495e', shoes: '#fff', long: true },
};

const CONTACTS = {
  marc: { name: 'Marc Taurel', role: 'Coach Greenbull', where: 'greenbull', pal: 'marc' },
  sophie: { name: 'Sophie Merle', role: 'MDB confirmée (Greenbull)', where: 'greenbull', pal: 'sophie' },
  claire: { name: 'Claire Vidal', role: 'Investisseuse du réseau Greenbull', where: 'cafe', pal: 'claire' },
  nadia: { name: 'Nadia Benali', role: 'Courtière en crédit', where: 'cafe', pal: 'nadia' },
  lea: { name: 'Léa Costa', role: 'Architecte', where: 'cafe', pal: 'lea' },
  paul: { name: 'Paul Borne', role: 'Géomètre-expert', where: 'cafe', pal: 'paul' },
  sandrine: { name: 'Sandrine Lagarde', role: 'Agente, Agence du Port', where: 'port', pal: 'sandrine' },
  kevin: { name: 'Kévin Morel', role: 'Agent, Immo Express', where: 'express', pal: 'kevin' },
  tardieu: { name: 'Maître Tardieu', role: 'Notaire', where: 'notaire', pal: 'tardieu' },
  bertrand: { name: 'Bertrand Prudent', role: "Banquier, Crédit d'Oriane", where: 'banque', pal: 'bertrand' },
  juliette: { name: 'Juliette Bilan', role: 'Expert-comptable', where: 'compta', pal: 'juliette' },
  cerfa: { name: 'Mme Cerfa', role: "Service de l'urbanisme", where: 'mairie', pal: 'cerfa' },
  momo: { name: 'Momo Rénov', role: "Artisan tous corps d'état", where: 'brico', pal: 'momo',
    art: { mult: 1, fiab: 0.85, speed: 1, lots: ['go', 'so', 'fin', 'vrd'], react: 3, note: 'Polyvalent et fiable. Le bon réflexe pour débuter.' } },
  jojo: { name: 'Jojo Bricole', role: 'Artisan pas cher… et insaisissable', where: 'brico', pal: 'jojo',
    art: { mult: 0.8, fiab: 0.55, speed: 0.85, lots: ['go', 'so', 'fin'], react: 6, ghost: 0.4, note: 'Imbattable sur le prix… quand il répond.' } },
  batiplus: { name: 'Batiplus SARL', role: 'Entreprise générale', where: 'brico', pal: 'batiplus',
    art: { mult: 1.2, fiab: 0.97, speed: 1.15, lots: ['go', 'so', 'fin', 'vrd'], react: 4, note: 'Entreprise générale : délais tenus, assurance décennale béton.' } },
  elecpro: { name: "Élec'Pro", role: 'Électricité, plomberie', where: 'brico', pal: 'elecpro',
    art: { mult: 1.05, fiab: 0.95, speed: 1.2, lots: ['so'], react: 2, note: 'Électriciens consciencieux, toujours à l\'heure.' } },
  plombix: { name: 'Plombix', role: 'Plombier-chauffagiste', where: 'brico', pal: 'plombix',
    art: { mult: 0.95, fiab: 0.9, speed: 1.05, lots: ['so'], react: 2, note: 'Spécialiste salles de bains et pompes à chaleur (RGE).' } },
  pinceau: { name: 'Pinceau & Fils', role: 'Peintre, sols, finitions', where: 'brico', pal: 'pinceau',
    art: { mult: 0.9, fiab: 0.88, speed: 1.1, lots: ['fin'], react: 3, note: 'Finitions soignées à prix doux. Souvent complet au printemps.' } },
  toitures: { name: 'Toitures du Littoral', role: 'Couvreur, charpente, maçonnerie', where: 'brico', pal: 'toitures',
    art: { mult: 1.1, fiab: 0.93, speed: 0.95, lots: ['go'], react: 5, note: 'Charpente, toiture, ouvertures de murs porteurs. Sérieux, mais cher.' } },
};
const ARTISANS = ['momo', 'jojo', 'batiplus', 'elecpro', 'plombix', 'pinceau', 'toitures'];

const LOTS = {
  go: { name: 'Gros œuvre, démolition', share: 0.4 },
  so: { name: 'Électricité, plomberie', share: 0.35 },
  fin: { name: 'Finitions, peinture, sols', share: 0.25 },
  vrd: { name: 'Viabilisation (réseaux)', share: 1 },
};

const PROFILES = {
  investisseur: { label: 'Investisseur lassé de la gestion', weak: ['dvf', 'dpe'], resist: ['ecoute'],
    hint: 'Il raisonne en rendement : parle-lui chiffres.' },
  succession: { label: 'Succession, trois héritiers', weak: ['rapide', 'ecoute', 'travaux'], resist: ['dvf', 'ancrage'],
    hint: 'Les héritiers veulent solder vite, sans se fâcher entre eux.' },
  divorce: { label: 'Divorce en cours', weak: ['rapide', 'dvf'], resist: ['ecoute'],
    hint: 'Il faut vendre vite pour partager.' },
  mutation: { label: 'Mutation professionnelle', weak: ['rapide', 'travaux'], resist: [],
    hint: 'Elle part dans deux mois : la date compte plus que le prix.' },
  retraite: { label: 'Couple de retraités', weak: ['ecoute', 'travaux'], resist: ['ancrage', 'dvf'],
    hint: 'Attachés à leur maison : le respect avant tout.' },
};

const MOVES = {
  ecoute: { name: 'Écoute active', pp: 3, desc: 'Comprendre la motivation du vendeur. Regagne de la crédibilité.' },
  dvf: { name: 'Comparables DVF', pp: 2, desc: 'Les ventes réelles du quartier (base publique DVF).' },
  travaux: { name: 'Chiffrage travaux', pp: 2, desc: 'Un chiffrage précis des travaux. Nécessite une visite.' },
  dpe: { name: 'Argument DPE', pp: 1, desc: 'Une passoire F ou G est interdite à la location (G depuis 2025).' },
  rapide: { name: 'Achat rapide, sans prêt', pp: 1, desc: 'Signer vite et sans condition de prêt. Puissant mais risqué.' },
  ancrage: { name: 'Offre d\'ancrage basse', pp: 1, desc: 'Gros impact, mais peut vexer le vendeur.' },
  agent: { name: "Appui de l'agent", pp: 1, desc: "L'agent (confiance 2+) défend ton offre." },
  // négociation avec l'agent du bien
  question: { name: "Questionner l'agent", pp: 2, desc: 'Il connaît le vendeur : il révèle son profil.', tags: [['+', 'profil du vendeur'], ['+', 'crédibilité']] },
  financement: { name: 'Preuve de financement', pp: 1, desc: 'Un dossier solide rassure l\'agent et le vendeur.', tags: [['+', 'fort si tu as un financeur']] },
  promesse: { name: 'Promettre le mandat de revente', pp: 1, desc: 'Gros effet, mais tu devras revendre par lui.', tags: [['+', 'gros effet'], ['−', 'revente par cet agent']] },
  honoraires: { name: "Partager l'effort sur les honoraires", pp: 1, desc: 'L\'agent rogne sa commission : le plancher baisse.', tags: [['+', 'plancher −1,5 %'], ['−', '12 de crédibilité']] },
};

// ---------- carrière ----------
const TITLES = ['Débutant', 'Apprenti marchand', 'Marchand confirmé', 'Investisseur aguerri', 'Promoteur local', "Notable d'Oriane"];
const SKILLS = {
  nego: { name: 'Négociation', ranks: ["+1 utilisation d'« Écoute active » et de « Questionner l'agent »", '+10 % d\'impact pour tous tes arguments', '+15 de crédibilité maximale'] },
  reseau: { name: 'Réseau', ranks: ['+1 de confiance à chaque nouvelle rencontre', "« Appui de l'agent » dès la confiance 1", 'Honoraires de revente −0,5 point'] },
  fin: { name: 'Financement', ranks: ['Taux bancaire −0,2 point', 'Plafond de Claire +20 %', 'Frais de dossier −50 %'] },
};
const BADGES = [
  { id: 'accord', name: 'Premier accord', desc: 'Obtenir un accord sur un prix.' },
  { id: 'compromis', name: 'Premier compromis', desc: 'Signer un compromis chez le notaire.' },
  { id: 'acte', name: 'Propriétaire', desc: "Signer l'acte d'achat d'un bien." },
  { id: 'revente', name: 'Première revente', desc: 'Solder une opération.' },
  { id: 'marge20', name: 'Belle marge', desc: 'Solder une opération à plus de 20 % de marge.' },
  { id: 'nego15', name: 'Négociateur', desc: 'Acheter 15 % ou plus sous le prix affiché.' },
  { id: 'agent', name: 'Par la bande', desc: "Obtenir un accord en négociant avec l'agent." },
  { id: 'fees', name: 'Honoraires négociés', desc: "Faire baisser la commission d'un agent sur un mandat de vente." },
  { id: 'reseau8', name: 'Carnet d\'adresses', desc: 'Rencontrer 8 professionnels.' },
  { id: 'budget', name: 'Chantier maîtrisé', desc: 'Finir un chantier sans dépasser le budget prévu.' },
  { id: 'sas', name: 'Société', desc: 'Créer ta SAS de marchand de biens.' },
  { id: 'hugo', name: 'Revanche', desc: 'Battre Hugo en duel de savoir.' },
  { id: 'kaizo', name: 'Survivant Kaizo', desc: 'Tenir un an en mode Kaizo.' },
];

// États du bien
const ETATS = {
  bon: { label: 'Bon état', dmg: 4 },
  rafraichir: { label: 'À rafraîchir', dmg: 14 },
  renover: { label: 'À rénover', dmg: 22 },
  gros: { label: 'Gros travaux', dmg: 28 },
};

// Biens de la V1. Prix au m² = valeur de marché dans l'état de sortie.
const PROPS = {
  studio: {
    name: 'Studio rue des Mouettes', short: 'Studio des Mouettes', building: 'p_studio', agency: 'port',
    type: 'Studio au 2e étage', surface: 28, terrain: 0, etat: 'rafraichir', dpe: 'F', zone: 'UA', abf: false,
    ask: 69000, floor: 0.85, seller: { name: 'M. Garnier', profile: 'investisseur', pal: 'vendeur' }, expire: 60,
    visite: "Cuisine des années 90, moquette fatiguée, fenêtres simple vitrage. La structure est saine. Le locataire est parti, l'appartement est vide.",
    strats: [
      { id: 'revente', label: "Revente en l'état", days: 0, units: [{ label: 'Studio', surface: 28, m2: 2350 }], tva: 'exo' },
      { id: 'rafraichir', label: 'Rafraîchissement + revente', travauxM2: 350, days: 25, lots: ['fin'],
        units: [{ label: 'Studio rafraîchi', surface: 28, m2: 3300 }], tva: 'exo' },
      { id: 'renov', label: 'Rénovation complète + revente', travauxM2: 900, days: 60, lots: ['go', 'so', 'fin'],
        units: [{ label: 'Studio rénové', surface: 28, m2: 3450 }], tva: 'exo' },
    ],
  },
  arcades: {
    name: 'T3 résidence Les Arcades', short: 'T3 Les Arcades', building: 'p_arcades', agency: 'express',
    type: 'T3 au 1er étage avec balcon', surface: 68, terrain: 0, etat: 'bon', dpe: 'D', zone: 'UB', abf: false,
    ask: 139000, floor: 0.82, seller: { name: 'M. Lemaire', profile: 'divorce', pal: 'vendeur' }, expire: 25,
    visite: "Appartement propre, déco datée. Le vendeur répète qu'il « faut que ça aille vite ». Les prix DVF de la résidence tournent autour de 2 250 €/m².",
    strats: [
      { id: 'revente', label: "Revente en l'état", days: 0, units: [{ label: 'T3', surface: 68, m2: 2250 }], tva: 'exo' },
      { id: 'rafraichir', label: 'Rafraîchissement + revente', travauxM2: 300, days: 25, lots: ['fin'],
        units: [{ label: 'T3 rafraîchi', surface: 68, m2: 2550 }], tva: 'exo' },
    ],
  },
  pons: {
    name: 'Maison Veuve Pons', short: 'Maison Pons', building: 'p_pons', agency: null, offMarket: true,
    type: 'Maison de 95 m² sur 300 m² de terrain', surface: 95, terrain: 300, etat: 'gros', dpe: 'G', zone: 'UB', abf: false,
    ask: 158000, floor: 0.8, seller: { name: 'Famille Pons', profile: 'succession', pal: 'dame' },
    visite: "Toiture à reprendre, électricité d'origine, salle de bain des années 70. Le terrain est joli et la rue calme. Les trois héritiers vivent loin.",
    strats: [
      { id: 'revente', label: "Revente en l'état (marchand de liste)", days: 0, units: [{ label: 'Maison', surface: 95, m2: 1750 }], tva: 'exo' },
      { id: 'renov', label: 'Rénovation complète + revente', travauxM2: 850, days: 120, lots: ['go', 'so', 'fin'],
        units: [{ label: 'Maison rénovée', surface: 95, m2: 3000 }], tva: 'exo' },
      { id: 'lourde', label: 'Remise à neuf lourde (+ de 2/3 du second œuvre)', travauxM2: 1250, days: 150, lots: ['go', 'so', 'fin'],
        units: [{ label: 'Maison « neuve »', surface: 95, m2: 3150 }], tva: 'totale' },
    ],
  },
  four: {
    name: 'Maison de ville rue du Four', short: 'Maison rue du Four', building: 'p_four', agency: 'express',
    type: 'Maison de ville de 140 m² sur 3 niveaux', surface: 140, terrain: 0, etat: 'renover', dpe: 'E', zone: 'UA', abf: true,
    ask: 215000, floor: 0.88, seller: { name: 'Mme Ferrand', profile: 'mutation', pal: 'dame' },
    visite: "Trois niveaux de 45 m² environ, un escalier central, deux entrées possibles. La façade donne sur l'église : on est aux abords d'un monument historique, l'ABF sera consulté.",
    strats: [
      { id: 'revente', label: "Revente en l'état", days: 0, units: [{ label: 'Maison', surface: 140, m2: 1650 }], tva: 'exo' },
      { id: 'renov', label: 'Rénovation en maison familiale', travauxM2: 800, days: 120, lots: ['go', 'so', 'fin'],
        units: [{ label: 'Maison rénovée', surface: 140, m2: 2450 }], tva: 'exo' },
      { id: 'lots2', label: 'Division en 2 appartements', needsPLU: true, urba: 'DP', travauxM2: 950, days: 140, lots: ['go', 'so', 'fin'],
        extras: [{ label: 'Plans de Léa (architecte)', amount: 2000, when: 'avant', who: 'lea' }, { label: 'Création des compteurs', amount: 6000, when: 'apres' }],
        units: [{ label: 'T3 rez-de-chaussée', surface: 70, m2: 3150 }, { label: 'T3 étage', surface: 70, m2: 3150 }], tva: 'exo' },
      { id: 'lots3', label: 'Division en 3 appartements', needsPLU: true, urba: 'DP', travauxM2: 1050, days: 160, lots: ['go', 'so', 'fin'],
        extras: [{ label: 'Plans de Léa (architecte)', amount: 2500, when: 'avant', who: 'lea' }, { label: 'Création des compteurs', amount: 9000, when: 'apres' },
          { label: 'Garage voisin (1 place exigée par le PLU)', amount: 15000, when: 'apres' }],
        units: [{ label: 'T2 rez-de-chaussée', surface: 45, m2: 3600 }, { label: 'T2 1er étage', surface: 45, m2: 3600 }, { label: 'T3 duplex + garage', surface: 50, m2: 3400 }], tva: 'exo' },
    ],
  },
  pins: {
    name: 'Villa du chemin des Pins', short: 'Villa des Pins', building: 'p_pins', agency: 'port', boss: true,
    type: 'Maison de 110 m² sur 1 500 m² de terrain', surface: 110, terrain: 1500, etat: 'bon', dpe: 'D', zone: 'UB', abf: false,
    ask: 295000, floor: 0.9, seller: { name: 'M. et Mme Roux', profile: 'retraite', pal: 'vieux' },
    visite: "Belle maison entretenue au milieu d'un immense jardin. Le fond de parcelle, 600 m² le long du chemin, pourrait devenir un terrain à bâtir. Un 4×4 noir aux couleurs de Bétonix est garé devant.",
    strats: [
      { id: 'revente', label: "Revente en l'état", days: 0, units: [{ label: 'Villa + 1 500 m²', surface: 110, m2: 2750 }], tva: 'exo' },
      { id: 'parcel', label: 'Division parcellaire (terrain à bâtir de 600 m²)', needsPLU: true, urba: 'DPdiv', travauxFixe: 14000, days: 40, lots: ['vrd'],
        extras: [{ label: 'Bornage du géomètre', amount: 2800, when: 'avant', who: 'paul' }],
        units: [{ label: 'Maison sur 900 m²', surface: 110, m2: 2600 }, { label: 'Terrain à bâtir de 600 m²', fixe: 95000, terrain: true }], tva: 'marge_terrain' },
    ],
  },
};

// Petits biens du quartier des Salins : de quoi démarrer avec peu d'apport
Object.assign(PROPS, {
  box: {
    name: 'Box fermé, parking des Salins', short: 'Box des Salins', building: 'p_box', agency: 'express',
    type: 'Box fermé de 13 m² en sous-sol', surface: 13, terrain: 0, etat: 'rafraichir', dpe: 'NC', zone: 'UB', abf: false, small: true,
    ask: 16000, floor: 0.82, seller: { name: 'M. Navarro', profile: 'investisseur', pal: 'vendeur' }, expire: 45,
    visite: 'Box en sous-sol, porte basculante manuelle qui grince, pas de prise électrique. Le quartier manque cruellement de stationnement.',
    strats: [
      { id: 'revente', label: "Revente en l'état", days: 0, units: [{ label: 'Box', fixe: 16500 }], tva: 'exo' },
      { id: 'porte', label: 'Porte motorisée + électricité, revente', travauxFixe: 2200, days: 12, lots: ['so'], units: [{ label: 'Box motorisé', fixe: 21500 }], tva: 'exo' },
    ],
  },
  caves: {
    name: 'Lot de 3 caves, Le Vieux Moulin', short: 'Caves du Moulin', building: 'p_caves', agency: 'port',
    type: '3 caves voûtées, 24 m² au total', surface: 24, terrain: 0, etat: 'rafraichir', dpe: 'NC', zone: 'UA', abf: false, small: true,
    ask: 10500, floor: 0.8, seller: { name: 'Famille Brun', profile: 'succession', pal: 'vieux' }, expire: 60,
    visite: 'Trois caves voûtées en pierre, sèches, desservies par un couloir commun. Les voisins de la résidence en cherchent toujours une.',
    strats: [
      { id: 'revente', label: "Revente en bloc, en l'état", days: 0, units: [{ label: 'Lot de 3 caves', fixe: 11000 }], tva: 'exo' },
      { id: 'decoupe', label: 'Vente à la découpe (3 lots)', travauxFixe: 900, days: 10, lots: ['fin'],
        extras: [{ label: 'Modificatif du règlement de copropriété (géomètre)', amount: 1400, when: 'apres' }],
        units: [{ label: 'Cave n°1', fixe: 5500 }, { label: 'Cave n°2', fixe: 5500 }, { label: 'Cave n°3', fixe: 5500 }], tva: 'exo' },
    ],
  },
  chambre: {
    name: 'Chambre de bonne, résidence Le Phare', short: 'Chambre du Phare', building: 'p_phare', agency: 'port',
    type: 'Chambre de bonne de 11 m² au 5e', surface: 11, terrain: 0, etat: 'renover', dpe: 'G', zone: 'UB', abf: false, small: true,
    ask: 26000, floor: 0.82, seller: { name: 'Mme Leroy', profile: 'investisseur', pal: 'vendeuse' }, expire: 50,
    visite: 'Sous les toits, un lavabo et un WC sur le palier. Plus de 9 m² habitables : on peut en faire une vraie studette, très demandée par les saisonniers.',
    strats: [
      { id: 'revente', label: "Revente en l'état", days: 0, units: [{ label: 'Chambre de bonne', surface: 11, m2: 2300 }], tva: 'exo' },
      { id: 'studette', label: 'Rénovation en studette équipée', travauxM2: 1000, days: 30, lots: ['so', 'fin'], units: [{ label: 'Studette rénovée', surface: 11, m2: 4000 }], tva: 'exo' },
    ],
  },
  garage: {
    name: 'Garage impasse des Salins', short: 'Garage des Salins', building: 'p_garage', agency: 'express',
    type: 'Garage de 22 m² avec fenêtre sur cour', surface: 22, terrain: 0, etat: 'gros', dpe: 'NC', zone: 'UB', abf: false, small: true,
    ask: 34000, floor: 0.82, seller: { name: 'M. Castel', profile: 'retraite', pal: 'vieux' }, expire: 55,
    visite: "Un garage sec, avec une fenêtre et l'eau à proximité. Le PLU permettrait peut-être d'en faire un logement (changement de destination).",
    strats: [
      { id: 'revente', label: "Revente en l'état", days: 0, units: [{ label: 'Garage', fixe: 36000 }], tva: 'exo' },
      { id: 'studio', label: 'Transformation en studio (changement de destination)', needsPLU: true, urba: 'DP', travauxM2: 1300, days: 60, lots: ['go', 'so', 'fin'],
        extras: [{ label: 'Création du compteur et raccordements', amount: 3500, when: 'apres' }],
        units: [{ label: 'Studio de 22 m²', surface: 22, m2: 3700 }], tva: 'exo' },
    ],
  },
  t1: {
    name: 'T1 quai des Pêcheurs', short: 'T1 des Pêcheurs', building: 'p_t1', agency: 'express',
    type: 'T1 de 32 m² au 3e, vue sur le port', surface: 32, terrain: 0, etat: 'rafraichir', dpe: 'E', zone: 'UB', abf: false, small: true,
    ask: 76000, floor: 0.85, seller: { name: 'Mme Garcia', profile: 'mutation', pal: 'vendeuse' }, expire: 35,
    visite: "Bel appartement lumineux, vue sur les bateaux. Peintures et sols fatigués, cuisine datée. La vendeuse part travailler à l'étranger.",
    strats: [
      { id: 'revente', label: "Revente en l'état", days: 0, units: [{ label: 'T1', surface: 32, m2: 2350 }], tva: 'exo' },
      { id: 'rafraichir', label: 'Rafraîchissement + revente', travauxM2: 320, days: 20, lots: ['fin'], units: [{ label: 'T1 rafraîchi', surface: 32, m2: 2900 }], tva: 'exo' },
    ],
  },
  local: {
    name: 'Local commercial rue Neuve', short: 'Local rue Neuve', building: 'p_local', agency: 'port',
    type: 'Ancienne mercerie de 45 m² en rez-de-chaussée', surface: 45, terrain: 0, etat: 'renover', dpe: 'F', zone: 'UB', abf: false, small: true,
    ask: 52000, floor: 0.84, seller: { name: 'M. Faure', profile: 'divorce', pal: 'vendeur' }, expire: 60,
    visite: 'Boutique vide depuis trois ans, vitrine sur rue, arrière-boutique avec un point d\'eau. Les commerces ferment, mais les logements manquent.',
    strats: [
      { id: 'revente', label: "Revente en l'état (local)", days: 0, units: [{ label: 'Local commercial', fixe: 53000 }], tva: 'exo' },
      { id: 'logement', label: 'Transformation en T2 (changement de destination)', needsPLU: true, urba: 'DP', travauxM2: 1050, days: 80, lots: ['go', 'so', 'fin'],
        extras: [{ label: 'Création du compteur et raccordements', amount: 3000, when: 'apres' }],
        units: [{ label: 'T2 de 45 m²', surface: 45, m2: 2650 }], tva: 'exo' },
    ],
  },
});

// Bâtiments vides pour les annonces générées (jeu libre)
const SLOTS = ['s_a', 's_b', 's_c', 's_d', 's_e', 's_f', 's_g'];

const PLU = {
  UA: "Zone UA (centre ancien) : construction à l'alignement, hauteur limitée à R+2. Stationnement : 1 place par logement créé au-delà du 2e. Aux abords de l'église, l'Architecte des Bâtiments de France (ABF) donne son avis et l'instruction prend un mois de plus.",
  UB: 'Zone UB (pavillonnaire) : emprise au sol de 40 % maximum, recul de 4 m depuis la voie. La division en terrain à bâtir est possible avec une déclaration préalable si aucune voie commune n\'est créée.',
};

const MISSIONS = {
  m1: { title: "Te présenter à l'incubateur Greenbull", desc: "Marc t'attend à l'incubateur, au nord du village." },
  m2: { title: 'Réseau : rencontrer 3 professionnels', desc: 'Le Café du Commerce, Brico Sud et les agences sont pleins de pros. Présente-toi.' },
  m3: { title: 'Apport d\'affaires : un T2 pour Sophie', desc: "Sophie cherche un T2 à rénover à moins de 110 000 €. Demande à Immo Express, puis présente-lui le bien à l'incubateur." },
  m4: { title: "S'immatriculer comme marchand de biens", desc: 'Au Cabinet Bilan, Juliette peut créer ton entreprise individuelle (EI). Elle te donne droit aux frais de notaire réduits.' },
  m5: { title: 'Première opération : acheter, valoriser, revendre', desc: "Trouve un bien, fais ton bilan, négocie, signe le compromis, finance-toi et revends-le avec une marge." },
  m6: { title: 'Créer ta SAS de marchand de biens', desc: 'Les banques et les plateformes de crowdfunding prêtent à une société, pas à un débutant en nom propre.' },
  m7: { title: 'Objectif de ville : 3 opérations avec ta SAS', desc: `Boucle 3 opérations (dont une avec ta SAS) pour être prêt à partir à ${CAPITAL}.` },
};

const QUIZ = [
  { q: "Frais de notaire d'un MDB qui s'engage à revendre sous 5 ans ?", a: ['Environ 2,5 à 3 %', 'Environ 7,5 %', '0 %'], ok: 0 },
  { q: "Revente d'un terrain à bâtir acheté à un particulier : quelle TVA ?", a: ['Aucune', 'TVA sur la marge', 'TVA sur le prix total'], ok: 1 },
  { q: 'Délai de recours des tiers contre un permis ou une DP ?', a: ["2 mois à partir de l'affichage", '10 jours', '1 an'], ok: 0 },
  { q: "Taux réduit d'impôt sur les sociétés d'une PME ?", a: ["15 % jusqu'à 42 500 € de bénéfice", '5,5 % sur tout', '33 %'], ok: 0 },
  { q: 'Une SAS qui dépose un permis de construire…', a: ['doit passer par un architecte', 'peut faire seule sous 150 m²', "n'a pas de règle"], ok: 0 },
  { q: 'Le délai de rétractation de 10 jours (SRU) protège…', a: ["l'acquéreur non professionnel", 'le vendeur', 'le marchand de biens'], ok: 0 },
  { q: 'Quel document fixe les règles de construction de la commune ?', a: ['Le cadastre', 'Le PLU', 'Le DPE'], ok: 1 },
  { q: 'Base publique des prix de vente réels ?', a: ['DVF', 'SeLoger', 'Le PLU'], ok: 0 },
  { q: 'Un logement classé G au DPE, depuis 2025…', a: ['ne peut plus être loué en nouveau bail', 'ne peut plus être vendu', 'ne change rien'], ok: 0 },
  { q: 'Le « compte à rebours » d\'un MDB, c\'est…', a: ["partir du prix de revente pour trouver le prix d'achat max", 'le délai du compromis', 'le délai de recours'], ok: 0 },
  { q: 'Marge généralement visée par un MDB ?', a: ['3 à 5 % du prix de revient', '15 à 20 % du prix de revient', '50 % du prix de vente'], ok: 1 },
  { q: "Condition suspensive clé quand on achète pour diviser ?", a: ['Obtenir une autorisation d\'urbanisme purgée de recours', 'Avoir un locataire', 'Obtenir un DPE A'], ok: 0 },
  { q: 'Qui borne un terrain pour une division parcellaire ?', a: ['Le notaire', 'Le géomètre-expert', "L'architecte"], ok: 1 },
  { q: "Aux abords d'un monument historique, une DP…", a: ['est instruite un mois de plus (avis ABF)', 'est interdite', 'est accordée d\'office'], ok: 0 },
  { q: "Une rénovation qui remet l'immeuble « à neuf »…", a: ['peut rendre la vente soumise à la TVA sur le prix total', 'supprime les frais de notaire', 'ne change rien fiscalement'], ok: 0 },
];

const TIPS = [
  ["Mme Fourcade", 'dame', "Le marché, mon petit, c'est comme le pain : ce qui se vend vite, c'est ce qui est au bon prix."],
  ['Théo', 'ado', "Mon père dit que les vrais bons plans ne passent jamais par les agences. Ça se passe à la boulangerie !"],
  ['M. Aubert', 'vieux', "Ici, au centre, tout ce qui touche à la façade passe par l'ABF, à cause de l'église. Ça rallonge les délais !"],
  ['Inès', 'fille', "Je suis saisonnière au port. Je cherche un petit studio à acheter, mais il n'y a rien ! Les petites surfaces partent en une semaine."],
  ['M. Navarro', 'vendeur', "Aux Salins, tout le monde cherche une place de parking. Un box, ça se revend toujours."],
  ['Mme Fourcade', 'dame', "On dit que M. Recours, rue des Lilas, attaque tous les permis du quartier. Méfie-toi des voisins !"],
];

// ---------- routines des habitants (lot 3) ----------
// Chaque créneau : [heure de début en minutes, bâtiment devant lequel se tenir, décalage en cases, activité].
// L'activité 'maison' : le PNJ rentre et disparaît derrière sa porte. Les répliques dépendent de l'activité.
const ROUTINES = [
  { name: 'Mme Fourcade', pal: 'dame', tips: [0, 5], slots: [[0, 's_a', 0, 'maison'], [450, 'halle', -1, 'marché'], [690, 'boulangerie', 1, 'pain'], [840, 'cafe', -2, 'place'], [1110, 's_a', 0, 'maison']] },
  { name: 'Théo', pal: 'ado', tips: [1], slots: [[0, 's_b', 0, 'maison'], [500, 'boulangerie', -1, 'pain'], [630, 'cafe', 1, 'café'], [900, 'capitainerie', 0, 'quai'], [1200, 's_b', 0, 'maison']] },
  { name: 'M. Aubert', pal: 'vieux', tips: [2], slots: [[0, 's_c', 0, 'maison'], [480, 'mairie', 2, 'mairie'], [720, 'cafe', 2, 'café'], [960, 'eglise', -3, 'église'], [1170, 's_c', 0, 'maison']] },
  { name: 'Inès', pal: 'fille', tips: [3], slots: [[0, 's_d', 0, 'maison'], [460, 'capitainerie', 2, 'quai'], [780, 'cafe', 0, 'café'], [1020, 's_g', 1, 'plage'], [1290, 'capitainerie', -1, 'quai'], [1410, 's_d', 0, 'maison']] },
  { name: 'M. Navarro', pal: 'vendeur', tips: [4], slots: [[0, 's_e', 0, 'maison'], [480, 'p_box', 0, 'parking'], [720, 'halle', 2, 'marché'], [1000, 'p_local', 0, 'rue Neuve'], [1200, 's_e', 0, 'maison']] },
];
const ROUTINE_LINES = {
  'marché': ["Les tomates ont pris vingt centimes. Tout augmente, sauf ma retraite !", "Au marché, on apprend plus sur le quartier qu'à la mairie."],
  'pain': ["La boulangère m'a gardé une tradition. Faut arriver avant midi, sinon plus rien.", "Ça sent bon le pain chaud, hein ?"],
  'place': ["Je m'assois toujours ici l'après-midi. On voit tout le monde passer.", "La fontaine, c'est le cœur de Sainte-Ondine."],
  'café': ["Le patron du café sait tout avant tout le monde. Écoute les rumeurs !", "Un petit noir et les nouvelles du port, c'est ma routine."],
  'quai': ["Les bateaux rentrent vers six heures. Après, le quai se vide.", "Le soir, avec le phare, le port est magnifique."],
  'mairie': ["J'attends mon rendez-vous à l'urbanisme. Ils sont lents mais ils sont là.", "Un permis de construire, ici, c'est deux mois si tout va bien."],
  'église': ["L'église est classée. Les façades autour aussi, ou presque.", "Mon grand-père a refait la toiture du clocher, en 1962."],
  'plage': ["Fin de journée à la plage, rien de mieux.", "Les maisons du front de mer ne se vendent jamais. Ou alors en famille."],
  'parking': ["Je regarde si un box s'est libéré. Ça part en une journée ici.", "Un box à 15 000 €, loué 90 € par mois : fais le calcul."],
  'rue Neuve': ["Le local de la rue Neuve est vide depuis des mois. Dommage, l'emplacement est bon.", "La rue Neuve, c'est l'avenir des Salins, crois-moi."],
};
const NIGHT_LINES = ["Il se fait tard ! Je rentre, demain on se lève tôt.", "Le port la nuit, c'est calme. Juste le phare et les mouettes endormies."];
// rumeurs à conséquence : {b} = nom court du bien, {s} = nom du vendeur
const RUMEURS_BIENS = [
  "Tu savais ? Chez {s}, c'est le divorce. Il paraît que « {b} » doit se vendre vite, quitte à lâcher du prix.",
  "Chez {s}, on part en maison de retraite le mois prochain. La famille veut vendre « {b} » sans traîner.",
  "On dit que {s} a déjà signé pour un achat à Montpellier. Pour « {b} », c'est pressé !",
];
