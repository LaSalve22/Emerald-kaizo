// Visites : intérieur des biens en vue de dessus, constats à relever, plan coté.
// Légende des plans :  # mur · W fenêtre · E sortie · . parquet · , carrelage · : moquette · ~ faïence · = terrasse
// b lit · s canapé · t table · c chaise · k plan de travail · o cuisinière · f frigo · h douche · a baignoire · w WC
// l lavabo · B armoire · T télé · p plante · d chaudière · m commode · e escalier · x cartons · @ vendeur · 1-9 constats
const LAYOUTS = {
  studio: {
    g: ['#WW###WW###', '#kkfo#b:::#', '#,,,,#b::p#', '#,1,,.:::2#', '##.###:s::#', '#h~3#::s::#', '#l~~w:@:4T#', '#####E#####'],
    rooms: [['Cuisine', 7, 2.5, 2], ['Pièce de vie', 17, 7.5, 3], ["Salle d'eau", 4, 2.4, 6.9]],
  },
  arcades: {
    g: ['#WWW###WWW#WWW#', '#b..B#b..B#kfo#', '#b.1.#b...#,,,#', '##.####.###,4,#', '#.....p...,,,,#', '#ss.......,,c,#', '#ss.T.2...#~~a#', '#p.....@..#3lw#', '######E########'],
    rooms: [['Chambre 1', 11, 3, 2], ['Chambre 2', 11, 7.5, 2], ['Cuisine', 9, 12.5, 2.5], ['Séjour', 30, 5, 5.5], ['Salle de bains', 5, 12.5, 6.8]],
  },
  pons: {
    g: ['#WWW####WW#WWWW#', '#b..m#~wa#B...b#', '#b.1.#l3~#....b#', '##.#####.##.####', '#..............#', '#kko.#.ss..T...#', '#,,,,#.ss.2....#', '#,4,,.....@..d5#', '######E#########'],
    rooms: [['Chambre 1', 13, 3, 2], ['SDB', 6, 7.5, 1.5], ['Chambre 2', 13, 12.5, 2], ['Couloir', 9, 7.5, 4], ['Cuisine', 12, 2.5, 6], ['Séjour', 30, 10, 6]],
  },
  four: {
    g: ['#WW##WWWW##WW#', '#kko#....#B.b#', '#,,,#.1..#..b#', '#,2,.....#.3.#', '#,,,#.ss.#...#', '##.###ss.##.##', '#eee.......~~#', '#eee.@..4.~l5#', '######E#######'],
    rooms: [['Cuisine', 12, 2, 2.5], ['Salon', 22, 6.5, 2.5], ['Chambre', 14, 11, 3], ['Entrée, escalier', 18, 5, 6.5], ["Salle d'eau", 5, 11.5, 6.5]],
    note: 'Rez-de-chaussée. Les deux étages reprennent le même plan autour de l\'escalier central (≈ 45 m² par niveau).',
  },
  pins: {
    g: ['#WWWW##WWWW#WWW#', '#s..T#b...#kfo,#', '#s.1.#b.2.#,,,,#', '#....#..m.#,,,,#', '#....##.###,3,,#', '#..t...........#', '#..t...p...d4..#', '#=====.@.=5====#', '######E#########'],
    rooms: [['Salon', 26, 2.5, 2.5], ['Chambre', 14, 7.5, 2], ['Cuisine', 14, 12.5, 2.5], ['Séjour, entrée', 36, 7, 5.5], ['Terrasse', 0, 12, 7.2]],
  },
  box: {
    g: ['#######', '#xx_dB#', '#_1___#', '#___@2#', '#_3___#', '###E###'],
    rooms: [['Box fermé', 13, 3.5, 2.7]],
    note: 'Box en sous-sol, accès par la rampe du parking.',
  },
  caves: {
    g: ['#########', '#x_#_x#x#', '#_1#_2#_#', '#_______#', '#3_____@#', '####E####'],
    rooms: [['Cave 1', 8, 1.5, 1.7], ['Cave 2', 8, 4.5, 1.7], ['Cave 3', 8, 7.5, 1.7], ['Couloir commun', 0, 4.5, 3.7]],
  },
  chambre: {
    g: ['#WW#W##', '#b:::k#', '#b:1:o#', '#,2:::#', '#lw:@3#', '###E###'],
    rooms: [['Chambre', 11, 3.5, 2.7]],
    note: 'Sous les toits : la surface habitable (plus de 1,80 m de hauteur) dépasse 9 m², le minimum légal pour un logement.',
  },
  garage: {
    g: ['#W######', '#xx____#', '#_1__x_#', '#____2_#', '#3_@__d#', '####E###'],
    rooms: [['Garage', 22, 4, 2.7]],
  },
  t1: {
    g: ['#WW###WWW#', '#kfo#b..B#', '#,1,#b.2.#', '#,,,.....#', '#~3#.ss.T#', '#lhw.@.4.#', '####E#####'],
    rooms: [['Cuisine', 7, 2, 2.6], ['Chambre', 11, 6.5, 2.6], ['Séjour', 10, 6.5, 4.3], ["Salle d'eau", 4, 1.8, 5.6]],
  },
  local: {
    g: ['#WWW###WWW#', '#,,,,,,,,x#', '#,1,,,,,2x#', '#kkkk,,,,,#', '#,,,,,,,3,#', '#d4,,,@,,p#', '#####E#####'],
    rooms: [['Boutique', 34, 5.5, 1.6], ['Arrière-boutique', 11, 3, 4.6]],
    note: 'Vitrine sur rue. Pour en faire un logement : changement de destination (déclaration préalable).',
  },
};

// Constats : d = défaut à chiffrer, a = atout. poste = lot de travaux concerné, cout = ordre de grandeur.
const POIS = {
  studio: {
    1: { t: 'Cuisine des années 90', d: 'Façades jaunies, plan de travail gonflé près de l\'évier. À remplacer, mais les arrivées d\'eau sont bien placées.', poste: 'fin', cout: 3500, k: 'd' },
    2: { t: 'Simple vitrage', d: 'Menuiseries bois en simple vitrage, joints morts : c\'est une bonne partie du DPE F. Ça se change sans autorisation (pas d\'ABF ici).', poste: 'fin', cout: 3000, k: 'd' },
    3: { t: "Moisissures dans la salle d'eau", d: 'Pas de VMC, joints noircis. Il faudra une ventilation, sinon les acheteurs le verront tout de suite.', poste: 'so', cout: 1200, k: 'd' },
    4: { t: 'Tableau électrique', d: 'Tableau des années 80, sans différentiel 30 mA. Mise aux normes obligatoire pour vendre sereinement (diagnostic électricité).', poste: 'so', cout: 2200, k: 'd' },
  },
  arcades: {
    1: { t: 'Papier peint daté', d: 'Papier peint à fleurs dans les chambres. Juste de la peinture : rafraîchissement simple.', poste: 'fin', cout: 1800, k: 'd' },
    2: { t: 'Séjour traversant', d: 'Lumineux, double exposition, balcon. Un vrai argument de revente : mets-le en avant sur l\'annonce.', k: 'a' },
    3: { t: 'Salle de bains d\'origine', d: 'Baignoire et faïence beige des années 2000. Fonctionnelle, à moderniser si tu veux viser le haut du marché.', poste: 'so', cout: 4000, k: 'd' },
    4: { t: 'Cuisine équipée correcte', d: 'Électroménager récent, état correct. Rien d\'urgent.', k: 'a' },
  },
  pons: {
    1: { t: 'Fissure en escalier', d: 'Fissure en escalier sur le mur de la chambre : léger tassement ancien. À faire voir par un maçon, avec probablement des agrafes.', poste: 'go', cout: 6000, k: 'd' },
    2: { t: 'Parquet affaissé', d: 'Le parquet du séjour s\'enfonce près de la fenêtre : solives abîmées par l\'humidité.', poste: 'go', cout: 5000, k: 'd' },
    3: { t: 'Salle de bains années 70', d: 'Baignoire sabot, carrelage orange, plomberie en plomb. Tout est à refaire.', poste: 'so', cout: 8000, k: 'd' },
    4: { t: 'Fusibles en porcelaine', d: 'Électricité d\'origine, fils en tissu. Réfection complète obligatoire.', poste: 'so', cout: 9000, k: 'd' },
    5: { t: 'Traces d\'infiltration', d: 'Auréoles au plafond et seau sous la fuite : la toiture est à reprendre. C\'est le plus gros poste.', poste: 'go', cout: 18000, k: 'd' },
  },
  four: {
    1: { t: 'Tomettes anciennes', d: 'Belles tomettes en terre cuite : à conserver et à restaurer, c\'est du cachet qui se vend.', k: 'a' },
    2: { t: 'Cuisine à refaire', d: 'Évier en grès, pas de hotte, prises insuffisantes.', poste: 'so', cout: 6000, k: 'd' },
    3: { t: 'Fenêtres bois et ABF', d: 'Fenêtres bois à changer, mais en abords de monument : l\'ABF exigera du bois, avec petits bois. Compte 30 % de plus.', poste: 'fin', cout: 9000, k: 'd' },
    4: { t: 'Deux entrées possibles', d: 'Une porte sur rue et une sur cour : on peut créer des logements indépendants sans parties communes compliquées. Clé de la division !', k: 'a' },
    5: { t: "Une seule salle d'eau", d: 'Une seule salle d\'eau pour 140 m². Pour diviser, il faudra créer une salle d\'eau et des WC par logement.', poste: 'so', cout: 12000, k: 'd' },
  },
  pins: {
    1: { t: 'Séjour avec cheminée', d: 'Pièce de vie spacieuse, cheminée en état. Rien à faire.', k: 'a' },
    2: { t: 'Chambres saines', d: 'Peintures récentes, parquet en bon état.', k: 'a' },
    3: { t: 'Cuisine fonctionnelle', d: 'Cuisine simple mais propre. Un acquéreur la changera peut-être, toi non.', k: 'a' },
    4: { t: 'Chaudière fioul de 1995', d: 'Chaudière au fioul en fin de vie : c\'est elle qui plombe le DPE. Une pompe à chaleur ferait gagner une classe.', poste: 'so', cout: 12000, k: 'd' },
    5: { t: 'Le fond du jardin', d: '1 500 m² de terrain dont 600 m² le long du chemin, avec accès direct à la voie, au tout-à-l\'égout et à l\'électricité. Un terrain à bâtir dort ici.', k: 'a' },
  },
  box: {
    1: { t: 'Porte basculante manuelle', d: 'Ressorts fatigués, serrure faible. Une porte motorisée avec télécommande, c\'est ce que cherchent les acheteurs.', poste: 'so', cout: 1500, k: 'd' },
    2: { t: 'Pas d\'électricité', d: 'Aucune prise ni éclairage. Un petit raccordement au compteur des communs suffit.', poste: 'so', cout: 700, k: 'd' },
    3: { t: 'Box sec et large', d: 'Pas d\'humidité, 2,60 m de large : on y rentre une berline. Rare aux Salins.', k: 'a' },
  },
  caves: {
    1: { t: 'Voûtes en pierre saines', d: 'Les voûtes sont sèches, aucune fissure. Les acheteurs adorent le cachet.', k: 'a' },
    2: { t: 'Portes à changer', d: 'Portes en planches, sans serrure. Trois portes pleines avec cadenas et numéros.', poste: 'fin', cout: 900, k: 'd' },
    3: { t: 'Un seul lot au cadastre', d: 'Les trois caves forment un seul lot de copropriété. Pour les vendre séparément, il faut un modificatif du règlement de copropriété (géomètre + notaire).', k: 'a' },
  },
  chambre: {
    1: { t: 'Plus de 9 m² habitables', d: 'Mesure faite : 9,6 m² sous 1,80 m. C\'est un logement décent au sens de la loi : on peut le vendre comme studette.', k: 'a' },
    2: { t: 'Pas de douche', d: 'Juste un lavabo. Il faudra une douche, un WC broyeur et un chauffe-eau compact.', poste: 'so', cout: 4500, k: 'd' },
    3: { t: 'Velux et isolation', d: 'Velux qui fuit, aucune isolation sous la toiture : c\'est le DPE G. Isolation des rampants indispensable.', poste: 'fin', cout: 3500, k: 'd' },
  },
  garage: {
    1: { t: 'Sol en terre battue', d: 'Il faudra couler une dalle isolée avant tout : c\'est la base du futur logement.', poste: 'go', cout: 6000, k: 'd' },
    2: { t: 'Arrivée d\'eau à 3 m', d: 'Le réseau d\'eau passe juste derrière le mur : raccordement facile.', k: 'a' },
    3: { t: 'Porte de garage à remplacer', d: 'Pour un logement, la porte devient une baie vitrée : il faut l\'accord de la mairie (façade modifiée).', poste: 'go', cout: 4500, k: 'd' },
  },
  t1: {
    1: { t: 'Cuisine datée', d: 'Façades en chêne verni des années 90. Un coup de peinture et des poignées suffisent.', poste: 'fin', cout: 1800, k: 'd' },
    2: { t: 'Vue sur le port', d: 'Les bateaux depuis le lit. Argument de vente numéro un : fais de belles photos.', k: 'a' },
    3: { t: 'Joints noircis', d: 'Salle d\'eau saine mais joints à refaire et aération faible.', poste: 'fin', cout: 600, k: 'd' },
    4: { t: 'Sols usés', d: 'Moquette tachée dans le séjour. Un parquet stratifié change tout.', poste: 'fin', cout: 2400, k: 'd' },
  },
  local: {
    1: { t: 'Vitrine à transformer', d: 'Pour un logement, la vitrine devient une fenêtre avec allège : accord de la mairie nécessaire.', poste: 'go', cout: 6000, k: 'd' },
    2: { t: 'Hauteur sous plafond 3 m', d: 'Beaux volumes, lumière : un T2 très agréable une fois transformé.', k: 'a' },
    3: { t: 'Électricité commerciale', d: 'Tableau triphasé de boutique, à refaire entièrement pour un logement.', poste: 'so', cout: 5000, k: 'd' },
    4: { t: 'Point d\'eau existant', d: 'Arrivée et évacuation déjà là dans l\'arrière-boutique : la salle d\'eau ira ici.', k: 'a' },
  },
};

const GENERIC_POIS = {
  bon: [{ t: 'Bon état général', d: 'Rien à signaler : propre et entretenu.', k: 'a' }, { t: 'Peintures récentes', d: 'Refaites il y a peu.', k: 'a' }, { t: 'Belle exposition', d: 'La lumière entre bien.', k: 'a' }, { t: 'Rangements', d: 'Placards intégrés, appréciés des acheteurs.', k: 'a' }, { t: 'Chauffage récent', d: 'Radiateurs à inertie récents.', k: 'a' }],
  rafraichir: [{ t: 'Peintures fatiguées', d: 'Traces et fissures fines dans les peintures.', poste: 'fin', cout: 2000, k: 'd' }, { t: 'Sols usés', d: 'Lino décollé, à remplacer.', poste: 'fin', cout: 2500, k: 'd' }, { t: 'Belle exposition', d: 'La lumière entre bien.', k: 'a' }, { t: 'Cuisine datée', d: 'Façades à changer.', poste: 'fin', cout: 2500, k: 'd' }, { t: 'Prises à revoir', d: 'Quelques prises sans terre.', poste: 'so', cout: 800, k: 'd' }],
  renover: [{ t: 'Électricité vétuste', d: 'Tableau à fusibles, pas de terre.', poste: 'so', cout: 7000, k: 'd' }, { t: 'Salle de bains à refaire', d: 'Tout est à reprendre, plomberie comprise.', poste: 'so', cout: 7000, k: 'd' }, { t: 'Sols à refaire', d: 'Moquettes et lino sur tout l\'appartement.', poste: 'fin', cout: 4000, k: 'd' }, { t: 'Cloison à abattre', d: 'Ouvrir la cuisine sur le séjour changerait tout.', poste: 'go', cout: 3500, k: 'd' }, { t: 'Belle hauteur sous plafond', d: 'Un atout pour la revente.', k: 'a' }],
  gros: [{ t: 'Toiture', d: 'Infiltrations visibles.', poste: 'go', cout: 15000, k: 'd' }, { t: 'Électricité', d: 'Hors d\'usage.', poste: 'so', cout: 9000, k: 'd' }, { t: 'Plomberie en plomb', d: 'À remplacer entièrement.', poste: 'so', cout: 6000, k: 'd' }, { t: 'Fissures', d: 'Mur fissuré.', poste: 'go', cout: 5000, k: 'd' }, { t: 'Humidité', d: 'Salpêtre en bas des murs.', poste: 'go', cout: 4000, k: 'd' }],
};

const layoutKey = id => LAYOUTS[id] ? id : (() => { const p = PDEF(id); return p.surface < 40 ? 'studio' : p.terrain > 0 || p.surface >= 85 ? 'pons' : 'arcades'; })();
function poisFor(id) {
  if (POIS[id]) return POIS[id];
  const p = PDEF(id), L = LAYOUTS[layoutKey(id)], list = GENERIC_POIS[p.etat] || GENERIC_POIS.bon;
  const n = L.g.join('').replace(/[^1-9]/g, '').length, out = {};
  for (let i = 1; i <= n; i++) out[i] = list[(i - 1) % list.length];
  return out;
}

const FLOORS = '.,:~=_';
const FURN = 'bstcokfhawlBTpdmex';
const DIRT = { bon: 0, rafraichir: 1, renover: 2, gros: 3 };
const WALLPAPER = ['#efe6cf', '#e0cc9c', '#cdb88e', '#b9a682'];

function floorAt(g, x, y) {
  const ch = g[y][x];
  if (FLOORS.includes(ch)) return ch;
  const n = {};
  for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) { const c = (g[y + dy] || '')[x + dx]; if (c && FLOORS.includes(c)) n[c] = (n[c] || 0) + 1; }
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '.';
}

function drawFloor(c, f, X, Y, x, y, dirt) {
  const r = rnd(x * 41 + y * 17 + 5);
  if (f === '.') {
    const base = dirt >= 2 ? '#9c7046' : '#c08a55';
    px(c, X, Y, T, T, base);
    for (let i = 0; i < 4; i++) { px(c, X, Y + i * 4 + 3, T, 1, shade(base, -0.18)); px(c, X + ((i * 7 + y * 5 + x * 3) % 16), Y + i * 4, 1, 3, shade(base, -0.18)); px(c, X + 2, Y + i * 4 + 1, 5, 1, shade(base, 0.08)); }
  } else if (f === ',') {
    px(c, X, Y, T, T, '#dcd6c6'); px(c, X, Y, T, 1, '#b9b3a3'); px(c, X, Y, 1, T, '#b9b3a3'); px(c, X + 8, Y, 1, T, '#c8c2b2'); px(c, X, Y + 8, T, 1, '#c8c2b2');
    if ((x + y) % 2) px(c, X + 1, Y + 1, 7, 7, '#e7e1d1');
  } else if (f === ':') {
    const base = dirt >= 1 ? '#7d6a86' : '#8f7aa0';
    px(c, X, Y, T, T, base);
    for (let i = 0; i < 10; i++) px(c, X + (r() * 16 | 0), Y + (r() * 16 | 0), 1, 1, shade(base, r() < 0.5 ? -0.15 : 0.12));
  } else if (f === '~') {
    px(c, X, Y, T, T, dirt >= 2 ? '#e8a45c' : '#cfe8ee');
    for (let i = 0; i < 16; i += 4) { px(c, X + i, Y, 1, T, dirt >= 2 ? '#c98440' : '#a9ccd6'); px(c, X, Y + i, T, 1, dirt >= 2 ? '#c98440' : '#a9ccd6'); }
  } else if (f === '=') {
    px(c, X, Y, T, T, '#b88a5e');
    for (let i = 0; i < 16; i += 4) px(c, X, Y + i, T, 1, '#8f6640');
  } else px(c, X, Y, T, T, '#a4a4a0');
  // salissures selon l'état
  if (dirt && r() < 0.18 * dirt) { c.fillStyle = 'rgba(70,50,30,.22)'; c.beginPath(); c.ellipse(X + 3 + r() * 10, Y + 3 + r() * 10, 2 + r() * 3, 1.5 + r() * 2, 0, 0, 7); c.fill(); }
  if (dirt >= 2 && r() < 0.1) { px(c, X + (r() * 12 | 0), Y + (r() * 12 | 0), 3, 1, 'rgba(40,30,20,.35)'); }
}

function drawWall(c, g, x, y, X, Y, dirt, win, renovated) {
  const below = (g[y + 1] || '')[x];
  const face = below && below !== '#' && below !== 'W' && below !== 'E';
  if (!face) {
    px(c, X, Y, T, T, '#3b3040'); px(c, X, Y, T, 2, '#55485c');
    return;
  }
  const wp = renovated ? '#f4f1ea' : WALLPAPER[dirt];
  px(c, X, Y, T, 4, '#3b3040'); px(c, X, Y + 3, T, 1, '#55485c');
  px(c, X, Y + 4, T, 12, wp);
  if (!renovated && dirt >= 1) for (let i = 2; i < 16; i += 5) px(c, X + i, Y + 5, 1, 9, shade(wp, -0.07));
  if (!renovated && dirt === 2) for (let i = 1; i < 16; i += 6) { px(c, X + i, Y + 7, 2, 2, '#c98f5a'); px(c, X + i + 3, Y + 11, 2, 2, '#b86a4a'); }
  px(c, X, Y + 14, T, 2, renovated ? '#d9d4c9' : '#8a6a4a');
  if (win) {
    px(c, X + 2, Y + 4, 12, 9, '#f3efe6');
    px(c, X + 3, Y + 5, 10, 7, '#8fcbef'); px(c, X + 3, Y + 9, 10, 3, '#a9d98a');
    px(c, X + 4, Y + 6, 3, 2, '#e2f4ff'); px(c, X + 8, Y + 5, 1, 7, '#f3efe6');
    px(c, X + 1, Y + 12, 14, 2, '#e8e2d4');
    if (!renovated && dirt >= 1) { px(c, X + 3, Y + 5, 1, 7, 'rgba(120,90,60,.5)'); }
  }
  if (!renovated && dirt >= 2 && (x * 7 + y) % 3 === 0) { px(c, X + 6, Y + 5, 1, 2, '#6a5a48'); px(c, X + 7, Y + 7, 1, 2, '#6a5a48'); px(c, X + 6, Y + 9, 1, 3, '#6a5a48'); }
  if (!renovated && dirt === 3 && (x + y) % 2 === 0) { c.fillStyle = 'rgba(80,90,60,.35)'; c.beginPath(); c.ellipse(X + 8, Y + 6, 6, 3, 0, 0, 7); c.fill(); }
}

function drawFurn(c, g, ch, x, y, X, Y, dirt) {
  const up = (g[y - 1] || '')[x], dn = (g[y + 1] || '')[x];
  const sh = () => px(c, X + 1, Y + 13, 14, 3, 'rgba(0,0,0,.18)');
  switch (ch) {
    case 'b': sh();
      px(c, X + 1, Y, 14, T, '#7b4a2a');
      if (up !== 'b') { px(c, X + 2, Y + 1, 12, 15, '#f4f1ea'); px(c, X + 3, Y + 2, 10, 4, '#ffffff'); px(c, X + 3, Y + 6, 10, 1, '#dcd7cc'); }
      else { px(c, X + 2, Y, 12, 15, dirt >= 2 ? '#8a8f6a' : '#5f8fc9'); px(c, X + 2, Y, 12, 2, dirt >= 2 ? '#a2a882' : '#7ba6db'); }
      break;
    case 's': sh();
      px(c, X + 1, Y + 1, 14, 14, '#6b3f7a'); px(c, X + 1, Y + 1, 4, 14, '#55305f'); px(c, X + 5, Y + 2, 9, 12, '#8d5aa0');
      if (up !== 's') px(c, X + 5, Y + 2, 9, 1, '#a979bc');
      break;
    case 't': sh();
      px(c, X + 1, Y + 2, 14, 11, '#8a5a30'); px(c, X + 1, Y + 2, 14, 2, '#a8703e');
      if (up !== 't') { px(c, X + 5, Y + 5, 3, 3, '#f4f1ea'); px(c, X + 6, Y + 6, 1, 1, '#c0392b'); }
      break;
    case 'c': px(c, X + 4, Y + 4, 8, 8, '#a8703e'); px(c, X + 4, Y + 4, 8, 2, '#7b4a2a'); break;
    case 'k': sh(); px(c, X, Y + 1, T, 15, dirt >= 1 ? '#d8c27a' : '#e9e4d8'); px(c, X, Y + 1, T, 5, '#9d9a93'); px(c, X, Y + 5, T, 1, '#6e6b66'); px(c, X + 7, Y + 7, 1, 8, '#b9b3a3'); px(c, X + 5, Y + 9, 1, 2, '#555'); px(c, X + 9, Y + 9, 1, 2, '#555');
      if ((x + y) % 2) { px(c, X + 3, Y + 2, 6, 3, '#c9d6dc'); px(c, X + 10, Y + 1, 1, 3, '#bbb'); }
      break;
    case 'o': sh(); px(c, X, Y + 1, T, 15, '#2c2c30'); px(c, X + 1, Y + 2, 14, 5, '#3c3c42');
      for (const [a, b] of [[3, 3], [9, 3]]) { px(c, X + a, Y + b, 4, 3, '#555'); px(c, X + a + 1, Y + b + 1, 2, 1, '#888'); }
      px(c, X + 2, Y + 8, 12, 6, '#1d1d20'); px(c, X + 3, Y + 9, 10, 1, '#666'); break;
    case 'f': sh(); px(c, X + 1, Y, 14, T, '#f1f1ee'); px(c, X + 1, Y + 6, 14, 1, '#c7c7c2'); px(c, X + 12, Y + 2, 1, 3, '#999'); px(c, X + 12, Y + 8, 1, 5, '#999'); px(c, X + 3, Y + 2, 4, 2, '#f2c94c'); break;
    case 'h': px(c, X + 1, Y + 1, 14, 14, '#eef6f8'); px(c, X + 2, Y + 2, 12, 12, '#dbe9ee'); c.fillStyle = 'rgba(150,200,230,.35)'; c.fillRect(X + 1, Y + 1, 2, 14);
      px(c, X + 7, Y + 7, 2, 2, '#888'); px(c, X + 6, Y + 2, 4, 2, '#bbb'); break;
    case 'a': px(c, X + 1, Y + 1, 14, 14, dirt >= 2 ? '#e7a96b' : '#f4f8fa'); px(c, X + 3, Y + 3, 10, 10, dirt >= 2 ? '#d98d4f' : '#cfe7f2'); px(c, X + 7, Y + 2, 2, 2, '#aaa'); break;
    case 'w': px(c, X + 4, Y + 1, 8, 5, '#f1f1ee'); c.fillStyle = '#f7f7f4'; c.beginPath(); c.ellipse(X + 8, Y + 10, 5, 5.5, 0, 0, 7); c.fill(); c.fillStyle = '#cfe7f2'; c.beginPath(); c.ellipse(X + 8, Y + 10, 3, 3.5, 0, 0, 7); c.fill(); break;
    case 'l': px(c, X + 2, Y + 1, 12, 3, '#cfd8dc'); c.fillStyle = '#f7f7f4'; c.beginPath(); c.ellipse(X + 8, Y + 8, 6, 4.5, 0, 0, 7); c.fill(); c.fillStyle = '#cfe7f2'; c.beginPath(); c.ellipse(X + 8, Y + 8, 4, 2.8, 0, 0, 7); c.fill(); px(c, X + 7, Y + 3, 2, 2, '#999'); break;
    case 'B': sh(); px(c, X + 1, Y, 14, 15, '#5d4037'); px(c, X + 2, Y + 1, 12, 13, '#795548');
      for (let i = 0; i < 3; i++) { px(c, X + 2, Y + 4 + i * 4, 12, 1, '#4e342e'); for (let j = 0; j < 5; j++) px(c, X + 3 + j * 2, Y + 1 + i * 4, 1, 3, ['#c0392b', '#2980b9', '#f2c94c', '#27ae60', '#ecf0f1'][(j + i + x) % 5]); }
      break;
    case 'T': px(c, X + 2, Y + 9, 12, 6, '#5d4037'); px(c, X + 1, Y + 1, 14, 9, '#1b1b1f'); px(c, X + 2, Y + 2, 12, 7, '#2b3a55'); break;
    case 'p': px(c, X + 5, Y + 10, 6, 5, '#b5523b'); px(c, X + 5, Y + 10, 6, 1, '#d17a5e');
      c.fillStyle = dirt >= 2 ? '#8a7a3a' : '#3f8f3a'; c.beginPath(); c.arc(X + 8, Y + 6, 5, 0, 7); c.fill(); c.fillStyle = dirt >= 2 ? '#a8963f' : '#5fb35a'; c.beginPath(); c.arc(X + 6, Y + 5, 2.5, 0, 7); c.fill(); break;
    case 'd': sh(); px(c, X + 2, Y, 12, 15, dirt >= 1 ? '#d9d2bf' : '#f1f1ee'); px(c, X + 3, Y + 2, 10, 4, '#bdb6a3'); px(c, X + 5, Y + 9, 6, 2, '#c0392b'); px(c, X + 4, Y + 15, 2, 1, '#777'); px(c, X + 10, Y + 15, 2, 1, '#777'); break;
    case 'm': sh(); px(c, X + 1, Y + 2, 14, 12, '#8a5a30'); px(c, X + 1, Y + 2, 14, 2, '#a8703e'); px(c, X + 2, Y + 7, 12, 1, '#5e3a1a'); px(c, X + 7, Y + 5, 2, 1, '#f2c94c'); px(c, X + 7, Y + 10, 2, 1, '#f2c94c'); break;
    case 'e': px(c, X, Y, T, T, '#7b4a2a'); for (let i = 0; i < 4; i++) { px(c, X, Y + i * 4, T, 3, '#a8703e'); px(c, X, Y + i * 4, T, 1, '#c8915a'); } px(c, X + 14, Y, 2, T, '#3b2a1a'); break;
    case 'x': sh(); px(c, X + 2, Y + 4, 12, 10, '#c8915a'); px(c, X + 2, Y + 4, 12, 2, '#a8703e'); px(c, X + 7, Y + 4, 2, 10, '#e0c08a'); break;
  }
}

function buildInterior(id) {
  const key = layoutKey(id), L = LAYOUTS[key], g = L.g, p = PDEF(id), ps = G.s.props[id];
  const renovated = !!(ps.o && ps.o.worksDone && ps.o.ch);
  const dirt = renovated ? 0 : DIRT[p.etat] || 0;
  const w = g[0].length, h = g.length;
  const cv = document.createElement('canvas'); cv.width = w * T * R; cv.height = h * T * R;
  const c = cv.getContext('2d'); c.scale(R, R);
  const pois = poisFor(id), spots = [];
  let seller = null, exit = null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = g[y][x], X = x * T, Y = y * T;
    if (ch === '#' || ch === 'W') { drawWall(c, g, x, y, X, Y, dirt, ch === 'W', renovated); continue; }
    if (ch === 'E') { drawFloor(c, floorAt(g, x, y), X, Y, x, y, 0); px(c, X + 1, Y, 14, 10, '#3d2617'); px(c, X + 2, Y + 1, 12, 9, '#7b4a2a'); px(c, X + 3, Y + 10, 10, 5, '#8a3a3a'); px(c, X + 4, Y + 11, 8, 3, '#a85050'); exit = [x, y]; continue; }
    drawFloor(c, floorAt(g, x, y), X, Y, x, y, dirt);
    if (FURN.includes(ch)) drawFurn(c, g, ch, x, y, X, Y, dirt);
    if (ch === '@') seller = [x, y];
    if (/[1-9]/.test(ch)) spots.push({ n: +ch, x, y, ...pois[ch] });
  }
  // toiles d'araignée dans les coins si le bien est délabré
  if (dirt >= 2) for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) {
    if (g[y][x] !== '#' && g[y][x] !== 'W' && g[y - 1][x] === '#' && g[y][x - 1] === '#' && (x + y) % 2 === 0) {
      c.strokeStyle = 'rgba(230,230,230,.5)'; c.lineWidth = 0.5; c.beginPath();
      for (let i = 1; i <= 3; i++) { c.moveTo(x * T, y * T + 4 + i * 2); c.lineTo(x * T + 4 + i * 2, y * T + 4); }
      c.moveTo(x * T, y * T + 4); c.lineTo(x * T + 7, y * T + 11); c.stroke();
    }
  }
  const windows = [];
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) if (g[y][x] === 'W' && !'#WE'.includes(g[y + 1][x])) windows.push([x, y]);
  const solid = (x, y) => x < 0 || y < 0 || x >= w || y >= h || '#WE'.includes(g[y][x]) || FURN.includes(g[y][x]);
  const spotAt = (x, y) => spots.find(s => s.x === x && s.y === y);
  const scene = {
    id: 'int', key, w, h, base: cv, bg: '#1a1420', pid: id, spots, seller, exit, renovated, dirt,
    isSolid: solid,
    door: (x, y, d) => (g[y] && g[y][x] === 'E' && d === 0) ? 'exit' : null,
    label: (fx, fy, d, x, y) => {
      if (g[fy] && g[fy][fx] === 'E') return 'Sortie';
      const s = spotAt(fx, fy) || spotAt(x, y);
      return s ? (IV.found.has(s.n) ? s.t : 'A : examiner') : '';
    },
    inspect: (x, y) => { const s = spotAt(x, y); return s ? inspectSpot(s) : null; },
    over: (ctx, t) => drawInteriorOver(ctx, t, scene, windows),
  };
  return scene;
}

function drawInteriorOver(c, t, sc, windows) {
  // rayons de soleil par les fenêtres, poussière qui danse dedans
  for (const [x, y] of windows) {
    const X = x * T, Y = (y + 1) * T, a = 0.07 + Math.sin(t / 1600 + x) * 0.025;
    c.fillStyle = `rgba(255,240,190,${a})`;
    c.beginPath(); c.moveTo(X + 2, Y); c.lineTo(X + 14, Y); c.lineTo(X + 24, Y + 40); c.lineTo(X + 8, Y + 40); c.fill();
    for (let i = 0; i < 4; i++) {
      const ph = ((t / 4000) + i / 4 + x * 0.13) % 1;
      c.fillStyle = `rgba(255,250,220,${0.6 * Math.sin(ph * Math.PI)})`;
      c.fillRect(X + 6 + ph * 12 + Math.sin(t / 700 + i) * 2, Y + 4 + ph * 30, 1, 1);
    }
  }
  // marqueurs des constats
  for (const s of sc.spots) {
    const X = s.x * T, Y = s.y * T;
    if (IV.found.has(s.n)) {
      c.fillStyle = s.k === 'a' ? 'rgba(80,200,120,.9)' : 'rgba(242,201,76,.95)';
      c.fillRect(X + 12, Y + 1, 3, 3);
    } else {
      const b = Math.round(Math.sin(t / 220 + s.n) * 1.5);
      const glow = 0.35 + Math.sin(t / 300 + s.n) * 0.2;
      c.fillStyle = `rgba(255,240,150,${glow})`; c.beginPath(); c.arc(X + 8, Y + 9, 5, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.fillRect(X + 7, Y + 4 + b, 2, 1); c.fillRect(X + 9, Y + 5 + b, 1, 2); c.fillRect(X + 8, Y + 7 + b, 1, 1); c.fillRect(X + 8, Y + 9 + b, 1, 1);
    }
  }
}

// ---------- déroulé d'une visite ----------
const IV = { active: null, found: new Set() };

async function visite(id) {
  const ps = G.s.props[id], p = PDEF(id);
  const first = !ps.visited;
  if (first) await G.advance(1);
  if (G.s.over) return;
  if (first) G.xp(15, 'première visite');
  ps.visited = true;
  if (!ps.constats) ps.constats = { found: [], total: 0 };
  const town = { x: E.player.x, y: E.player.y, dir: E.player.dir, npcs: E.npcs };
  UI.scene(null);
  IV.found = new Set(ps.constats.found);
  await E.transition(() => {
    const sc = buildInterior(id);
    ps.constats.total = sc.spots.length;
    E.setScene(sc, sc.exit[0], sc.exit[1] - 1, 1, []);
    if (sc.seller && !sc.renovated && ['listed', 'accord'].includes(ps.status)) E.addNpc({ id: 'seller', x: sc.seller[0], y: sc.seller[1], pal: p.seller.pal || 'vendeur', dir: 0 });
    IV.active = { id, town, sc };
  });
  UI.locEl.textContent = ''; UI.locEl.classList.remove('on');
  if (first) await UI.say(null, `Visite : ${p.type}. Promène-toi et examine les points qui brillent avec A : chaque constat relevé rendra ton chiffrage plus solide. Menu : plan du bien. Sors par la porte en bas.`);
  else UI.toast(`${IV.found.size}/${ps.constats.total} constats relevés · Menu : plan du bien`);
}

async function inspectSpot(s) {
  const ps = G.s.props[IV.active.id];
  const isNew = !IV.found.has(s.n);
  IV.found.add(s.n);
  ps.constats.found = [...IV.found];
  if (isNew) { FX.find(); E.burst('spark', 8); }
  const cout = s.poste ? ` Poste : ${LOTS[s.poste].name.toLowerCase()}, ordre de grandeur ${eur(s.cout)}.` : '';
  await UI.say(s.k === 'a' ? `Atout : ${s.t}` : `Constat : ${s.t}`, s.d + cout);
  if (isNew && IV.found.size === ps.constats.total) { FX.win(); UI.toast('Visite complète : tous les constats sont relevés !'); }
}

async function sellerTalk() {
  const id = IV.active.id, p = PDEF(id), ps = G.s.props[id], pr = PROFILES[p.seller.profile];
  const lines = {
    investisseur: "Je l'ai loué douze ans. Entre les impayés et la nouvelle loi sur le DPE, j'en ai assez. Faites-moi une offre sérieuse, chiffrée.",
    succession: "Ma mère a vécu ici cinquante ans… Mes frères et moi habitons loin. On veut juste que ça se règle proprement, et vite.",
    divorce: "Vous voyez les cartons ? On doit avoir vendu avant le jugement. Je n'ai pas le temps de faire des travaux.",
    mutation: "Je commence mon nouveau poste à Lyon dans deux mois. Ce qui compte pour moi, c'est la date de signature.",
    retraite: "Cette maison, c'est trente ans de souvenirs. On veut s'installer en appartement, près de nos petits-enfants. Et le promoteur qui tourne autour… il ne nous plaît pas.",
  };
  await UI.say(p.seller.name, lines[p.seller.profile] || "Prenez votre temps, regardez tout.");
  if (!ps.rapport) {
    ps.rapport = true; G.addTrust && FX.tick();
    await UI.say(null, `Tu as créé un lien avec ${p.seller.name}. Profil : ${pr.label.toLowerCase()}. ${pr.hint} (Bonus de crédibilité au début de la négociation.)`);
  }
}

async function endVisit() {
  const v = IV.active; if (!v) return;
  const ps = G.s.props[v.id], p = PDEF(v.id);
  const b = BMAP[p.building];
  await E.transition(() => {
    E.setScene(Town.scene(), v.town.x, v.town.y, 0, v.town.npcs);
    IV.active = null;
  });
  const d = v.sc.spots.filter(s => s.k === 'd'), found = d.filter(s => IV.found.has(s.n));
  ps.constats.missed = d.length - found.length;
  const tot = found.reduce((a, s) => a + (s.cout || 0), 0);
  await UI.panel(`Compte rendu de visite : ${p.short}`, `
    <div class="kpi ${ps.constats.missed ? 'mid' : 'ok'}"><span>Constats relevés</span><b>${IV.found.size} / ${v.sc.spots.length}</b><span>${ps.constats.missed ? `${ps.constats.missed} défaut(s) non vu(s) : risque de mauvaises surprises en chantier` : 'Visite complète : ton chiffrage est solide'}</span></div>
    <ul class="units">${v.sc.spots.map(s => `<li>${IV.found.has(s.n) ? (s.k === 'a' ? '✔ Atout' : '⚠ Défaut') : '· Non examiné'} : ${IV.found.has(s.n) ? `<b>${esc(s.t)}</b>${s.cout ? ` (≈ ${eur(s.cout)})` : ''}` : '…'}</li>`).join('')}</ul>
    <p>Défauts chiffrés : <b>${eur(tot)}</b>. ${b ? '' : ''}Ouvre le dossier pour voir le <b>plan</b>, les <b>travaux possibles</b> et <b>demander des devis</b> aux artisans de ton réseau.</p>`);
}

// facteur de l'argument « Chiffrage travaux » en négociation
G.travauxArg = ps => {
  if (!ps.constats) return ps.devis ? 1.35 : 1;
  const ratio = ps.constats.total ? ps.constats.found.length / ps.constats.total : 0.5;
  const quotes = ps.quotes && Object.values(ps.quotes).some(q => Object.keys(q).length);
  return 0.7 + 0.5 * ratio + (quotes || ps.devis ? 0.25 : 0);
};

// ---------- plan coté (SVG) ----------
const PLAN_COL = { '.': '#e9d3b0', ',': '#e6e3dc', ':': '#d8cde2', '~': '#cfe8ee', '=': '#e3cdb3', '_': '#ddd' };
function planSVG(id) {
  const key = layoutKey(id), L = LAYOUTS[key], g = L.g, p = PDEF(id), ps = G.s.props[id];
  const found = new Set((ps.constats && ps.constats.found) || []);
  const pois = poisFor(id);
  const S = 22, w = g[0].length, h = g.length;
  let s = `<svg class="plan" viewBox="-4 -4 ${w * S + 8} ${h * S + 8}" role="img" aria-label="Plan de ${esc(p.name)}">`;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = g[y][x];
    if (ch === '#' || ch === 'W') continue;
    s += `<rect x="${x * S}" y="${y * S}" width="${S + 0.5}" height="${S + 0.5}" fill="${PLAN_COL[floorAt(g, x, y)]}"/>`;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = g[y][x], X = x * S, Y = y * S;
    if (ch === '#') s += `<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="#2d2438"/>`;
    if (ch === 'W') s += `<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="#2d2438"/><rect x="${X + 3}" y="${Y + S / 2 - 3}" width="${S - 6}" height="6" fill="#8fcbef" stroke="#fff" stroke-width="1"/>`;
    if (ch === 'E') s += `<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="#2d2438"/><path d="M${X + 2} ${Y} A${S - 4} ${S - 4} 0 0 0 ${X + S - 2} ${Y + S - 4}" fill="none" stroke="#f2c94c" stroke-width="1.5"/><text x="${X + S / 2}" y="${Y + S + 1}" class="pt" text-anchor="middle">entrée</text>`;
    if (FURN.includes(ch)) s += `<rect x="${X + 3}" y="${Y + 3}" width="${S - 6}" height="${S - 6}" rx="3" fill="#fff" stroke="#9a8fa8" stroke-width="1"/>`;
    if (ch === 'e') s += `<path d="M${X + 3} ${Y + 6}h${S - 6}M${X + 3} ${Y + 11}h${S - 6}M${X + 3} ${Y + 16}h${S - 6}" stroke="#9a8fa8"/>`;
  }
  for (const [n, m2, rx, ry] of L.rooms) s += `<text x="${rx * S}" y="${ry * S}" class="pr" text-anchor="middle">${esc(n)}</text>${m2 ? `<text x="${rx * S}" y="${ry * S + 13}" class="pm" text-anchor="middle">${m2} m²</text>` : ''}`;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = g[y][x];
    if (!/[1-9]/.test(ch)) continue;
    const P = pois[ch], f = found.has(+ch);
    const col = !f ? '#9a8fa8' : P.k === 'a' ? '#27ae60' : '#e67e22';
    s += `<circle cx="${x * S + S / 2}" cy="${y * S + S / 2}" r="7" fill="${col}"><title>${f ? esc(P.t) : 'Non examiné'}</title></circle><text x="${x * S + S / 2}" y="${y * S + S / 2 + 4}" text-anchor="middle" class="pn">${f ? ch : '?'}</text>`;
  }
  s += '</svg>';
  const legend = `<p class="muted">${L.note ? esc(L.note) + ' ' : ''}Surface : ${p.surface} m²${p.terrain ? ` · terrain ${p.terrain.toLocaleString('fr-FR')} m²` : ''}. Pastilles : <span style="color:#e67e22">●</span> défaut · <span style="color:#27ae60">●</span> atout · <span style="color:#9a8fa8">●</span> non examiné.</p>`;
  return s + legend + (p.terrain >= 1000 ? parcelSVG(p) : '') + (id === 'four' ? `<p class="muted">Division possible : un logement par niveau, l'escalier central desservant les étages, et la seconde entrée sur cour pour le rez-de-chaussée.</p>` : '');
}
function parcelSVG(p) {
  return `<svg class="plan" viewBox="0 0 300 160" role="img" aria-label="Plan de la parcelle">
    <rect x="5" y="5" width="290" height="150" fill="#cfe5b0" stroke="#2d2438" stroke-width="2"/>
    <rect x="30" y="30" width="70" height="50" fill="#e9d3b0" stroke="#2d2438" stroke-width="2"/><text x="65" y="60" text-anchor="middle" class="pr">Villa 110 m²</text>
    <line x1="180" y1="5" x2="180" y2="155" stroke="#c0392b" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="90" y="125" text-anchor="middle" class="pm">Lot A : maison sur 900 m²</text>
    <text x="238" y="75" text-anchor="middle" class="pr">Lot B</text><text x="238" y="90" text-anchor="middle" class="pm">terrain à bâtir 600 m²</text>
    <rect x="180" y="150" width="115" height="8" fill="#9a9a92"/><text x="238" y="148" text-anchor="middle" class="pt">chemin des Pins (accès, réseaux)</text>
  </svg>`;
}
