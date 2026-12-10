// Moteur : scènes (ville, intérieurs), tuiles et sprites procéduraux, saisons, animations,
// déplacements fluides au delta-temps, défilement sub-pixel, particules.
const T = 16, MW = 76, MH = 40;
let VW = 288, VH = 192; // la vue s'adapte au format de l'écran (paysage 3:2, portrait jusqu'au 9:16)
const R = 3; // les décors fixes sont peints en 3× pour un rendu lisse et net
const TILE = { GRASS: 0, ROAD: 1, SAND: 2, WATER: 3, TREE: 4, FLOWER: 5, QUAY: 6, HEDGE: 7 };

const BUILDINGS = [
  { id: 'home', name: 'Coloc Greenbull (chez toi)', x: 3, y: 5, w: 5, h: 4, door: 2, roof: '#b5523b', icon: 'home', chimney: true },
  { id: 'greenbull', name: 'Incubateur Greenbull', x: 12, y: 3, w: 10, h: 6, door: 5, roof: '#1f6f5c', style: 'modern', icon: 'gb' },
  { id: 'mairie', name: 'Mairie, service urbanisme', x: 26, y: 3, w: 10, h: 6, door: 5, roof: '#47587a', style: 'mairie', icon: 'mairie' },
  { id: 'p_pins', name: 'Villa du chemin des Pins', x: 40, y: 5, w: 5, h: 4, door: 2, roof: '#9c4f2e', chimney: true },
  { id: 'port', name: 'Agence du Port', x: 3, y: 14, w: 6, h: 5, door: 3, roof: '#2a6fb0', icon: 'agence' },
  { id: 'p_studio', name: 'Immeuble rue des Mouettes', x: 12, y: 12, w: 5, h: 7, door: 2, roof: '#7b6d8d', style: 'immeuble' },
  { id: 'cafe', name: 'Café du Commerce', x: 18, y: 14, w: 5, h: 5, door: 2, roof: '#a83232', style: 'store', icon: 'cafe' },
  { id: 'express', name: 'Immo Express', x: 26, y: 14, w: 5, h: 5, door: 2, roof: '#e08a1e', icon: 'agence' },
  { id: 'banque', name: "Crédit d'Oriane", x: 32, y: 13, w: 5, h: 6, door: 2, roof: '#34495e', style: 'banque', icon: 'banque' },
  { id: 'p_four', name: 'Maison de ville rue du Four', x: 40, y: 13, w: 4, h: 6, door: 1, roof: '#8e5a3c', style: 'immeuble', chimney: true },
  { id: 'notaire', name: 'Étude de Maître Tardieu', x: 3, y: 22, w: 5, h: 6, door: 2, roof: '#5d4037', icon: 'notaire' },
  { id: 'compta', name: 'Cabinet Bilan, expert-comptable', x: 12, y: 23, w: 4, h: 5, door: 1, roof: '#6c3483', icon: 'compta' },
  { id: 'boulangerie', name: 'Boulangerie Fournil', x: 17, y: 23, w: 5, h: 5, door: 2, roof: '#c98f12', style: 'store', icon: 'pain', chimney: true },
  { id: 'p_arcades', name: 'Résidence Les Arcades', x: 26, y: 21, w: 7, h: 7, door: 3, roof: '#a0603a', style: 'immeuble' },
  { id: 'brico', name: 'Brico Sud, matériaux et artisans', x: 33, y: 23, w: 4, h: 5, door: 1, roof: '#c0392b', icon: 'brico' },
  { id: 'p_pons', name: 'Maison Veuve Pons', x: 40, y: 23, w: 5, h: 5, door: 2, roof: '#6b6b5b', style: 'vieille', chimney: true },
  { id: 's_a', name: 'Maison du quai Ouest', x: 3, y: 32, w: 5, h: 4, door: 2, roof: '#b0703a', chimney: true },
  { id: 's_b', name: 'Maison des Tamaris', x: 12, y: 32, w: 5, h: 4, door: 2, roof: '#7a8a5a' },
  { id: 'eglise', name: 'Église Saint-Ondin (monument historique)', x: 17, y: 30, w: 6, h: 6, door: 3, roof: '#7d7d7d', style: 'eglise', noEnter: true },
  { id: 's_c', name: 'Maison de la Marine', x: 26, y: 32, w: 5, h: 4, door: 2, roof: '#9a5a6a', chimney: true },
  { id: 'capitainerie', name: 'Capitainerie', x: 32, y: 32, w: 5, h: 4, door: 2, roof: '#2c6e91', noEnter: true },
  { id: 's_d', name: 'Maison du quai Est', x: 40, y: 32, w: 5, h: 4, door: 2, roof: '#6a7a9a' },
  // quartier des Salins (est)
  { id: 'p_phare', name: 'Résidence Le Phare', x: 47, y: 3, w: 5, h: 6, door: 2, roof: '#5b7d9a', style: 'immeuble' },
  { id: 'p_garage', name: 'Garage impasse des Salins', x: 54, y: 5, w: 4, h: 4, door: 1, roof: '#8a8f96', style: 'garage' },
  { id: 's_e', name: 'Maison des Salins', x: 64, y: 5, w: 5, h: 4, door: 2, roof: '#c06a3a', chimney: true },
  { id: 'p_t1', name: 'Immeuble quai des Pêcheurs', x: 47, y: 12, w: 4, h: 7, door: 1, roof: '#3f6f8f', style: 'immeuble' },
  { id: 'p_box', name: 'Parking des Salins', x: 54, y: 14, w: 6, h: 5, door: 2, roof: '#9a9a92', style: 'parking' },
  { id: 'p_local', name: 'Local commercial rue Neuve', x: 64, y: 14, w: 5, h: 5, door: 2, roof: '#2e8b6e', style: 'store' },
  { id: 'p_caves', name: 'Le Vieux Moulin (caves)', x: 47, y: 22, w: 5, h: 6, door: 2, roof: '#7a6a55', style: 'vieille' },
  { id: 'halle', name: 'Halle du marché des Salins', x: 54, y: 22, w: 7, h: 5, door: 3, roof: '#8e4b2a', style: 'halle', noEnter: true },
  { id: 's_f', name: 'Maison des Pins parasols', x: 64, y: 23, w: 5, h: 5, door: 2, roof: '#b5523b' },
  { id: 's_g', name: 'Maison de la Plage', x: 47, y: 32, w: 5, h: 4, door: 2, roof: '#4f8fb0', chimney: true },
  { id: 'phare', name: 'Phare des Salins', x: 70, y: 29, w: 3, h: 6, door: 1, roof: '#c0392b', style: 'phare', noEnter: true },
];
const BMAP = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));

// Décor fixe : bancs, lampadaires, fontaine, étal, buissons, boîte aux lettres
const DECOR = [
  { t: 'fountain', x: 22, y: 24, w: 2, h: 2 },
  { t: 'bench', x: 17, y: 21 }, { t: 'bench', x: 20, y: 21 }, { t: 'bench', x: 23, y: 29 },
  { t: 'lamp', x: 9, y: 10 }, { t: 'lamp', x: 23, y: 10 }, { t: 'lamp', x: 37, y: 10 }, { t: 'lamp', x: 9, y: 21 },
  { t: 'lamp', x: 25, y: 21 }, { t: 'lamp', x: 37, y: 21 }, { t: 'lamp', x: 9, y: 29 }, { t: 'lamp', x: 39, y: 29 },
  { t: 'stall', x: 8, y: 30 }, { t: 'mail', x: 8, y: 8 }, { t: 'bush', x: 2, y: 8 }, { t: 'bush', x: 11, y: 8 },
  { t: 'bush', x: 25, y: 8 }, { t: 'bush', x: 36, y: 8 }, { t: 'bush', x: 2, y: 18 }, { t: 'bush', x: 31, y: 18 },
  { t: 'crate', x: 37, y: 30 }, { t: 'crate', x: 38, y: 30 },
  { t: 'lamp', x: 53, y: 10 }, { t: 'lamp', x: 63, y: 10 }, { t: 'lamp', x: 53, y: 21 }, { t: 'lamp', x: 63, y: 29 },
  { t: 'bench', x: 56, y: 29 }, { t: 'bench', x: 59, y: 29 }, { t: 'stall', x: 61, y: 27 },
  { t: 'palm', x: 45, y: 34 }, { t: 'palm', x: 54, y: 34 }, { t: 'palm', x: 60, y: 34 }, { t: 'palm', x: 66, y: 34 },
  { t: 'palm', x: 69, y: 9 }, { t: 'bush', x: 60, y: 8 }, { t: 'bush', x: 70, y: 18 }, { t: 'crate', x: 68, y: 30 },
  { t: 'mail', x: 51, y: 20 },
];

const SEASONS = {
  hiver: { grass: ['#86b07a', '#77a06a', '#97bf8a'], tree: ['#2c5e3a', '#3a7347', '#5b8f64'], flower: ['#ffffff', '#cfd9ff', '#e8e8ff'], road: '#c9b998', part: 'mist', sky: 'rgba(190,210,235,.10)' },
  printemps: { grass: ['#74c552', '#62b141', '#8fd86c'], tree: ['#37973b', '#4db14a', '#86d872'], flower: ['#ff7eb6', '#ffd23f', '#ffffff', '#b48cff'], road: '#d2bb8e', part: 'petal', sky: 'rgba(255,236,250,.06)' },
  ete: { grass: ['#8cc54c', '#78b03d', '#a6d663'], tree: ['#2e8933', '#3fa13c', '#70c45c'], flower: ['#ff5a4e', '#ffd23f', '#ff9f1c', '#ffffff'], road: '#d9c08f', part: 'butterfly', sky: 'rgba(255,214,140,.08)' },
  automne: { grass: ['#a2b453', '#8c9f44', '#b9c766'], tree: ['#c4622d', '#e08a2e', '#f2b84b'], flower: ['#e07a2e', '#c9a227', '#a8452a'], road: '#cdb48a', part: 'leaf', sky: 'rgba(255,170,90,.08)' },
};
const seasonOf = month => [11, 0, 1].includes(month) ? 'hiver' : month <= 4 ? 'printemps' : month <= 7 ? 'ete' : 'automne';

// ---------- carte de la ville ----------
function rnd(seed) { let s = seed; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; }
const MAP = [], SOLID = [], DOORS = {}, TREES = [];
(function buildMap() {
  const r = rnd(7);
  for (let y = 0; y < MH; y++) { MAP.push(new Array(MW).fill(TILE.GRASS)); SOLID.push(new Array(MW).fill(false)); }
  const set = (x, y, t) => { if (x >= 0 && y >= 0 && x < MW && y < MH) MAP[y][x] = t; };
  for (const yy of [9, 19, 20, 28]) for (let x = 2; x <= MW - 3; x++) set(x, yy, TILE.ROAD);
  for (const xx of [10, 24, 38, 52, 62]) for (let y = 2; y <= 36; y++) set(xx, y, TILE.ROAD);
  for (let x = 0; x < MW; x++) { set(x, 36, TILE.QUAY); set(x, 37, TILE.SAND); set(x, 38, TILE.WATER); set(x, 39, TILE.WATER); }
  for (let y = 0; y < 36; y++) for (const x of [0, 1, MW - 2, MW - 1]) set(x, y, TILE.TREE);
  for (let x = 0; x < MW; x++) { set(x, 0, TILE.TREE); set(x, 1, TILE.TREE); }
  const inDecor = (x, y) => DECOR.some(d => x >= d.x - 1 && x <= d.x + (d.w || 1) && y >= d.y - 1 && y <= d.y + (d.h || 1));
  const occupied = (x, y) => BUILDINGS.some(b => x >= b.x - 1 && x <= b.x + b.w && y >= b.y - 1 && y <= b.y + b.h) || inDecor(x, y);
  for (let y = 2; y < 36; y++) for (let x = 2; x < MW - 2; x++) {
    if (MAP[y][x] !== TILE.GRASS || occupied(x, y)) continue;
    const nearRoad = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => MAP[y + dy] && MAP[y + dy][x + dx] === TILE.ROAD);
    const v = r();
    if (!nearRoad && v < 0.1) set(x, y, TILE.TREE);
    else if (v > 0.88) set(x, y, TILE.FLOWER);
  }
  for (let x = 39; x <= 45; x++) set(x, 2, TILE.FLOWER);
  for (const [x, y] of [[39, 3], [45, 3], [39, 6], [45, 6]]) set(x, y, TILE.TREE);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = MAP[y][x];
    SOLID[y][x] = t === TILE.TREE || t === TILE.WATER || t === TILE.HEDGE;
    if (t === TILE.TREE) TREES.push([x, y]);
  }
  for (const b of BUILDINGS) {
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) SOLID[y][x] = true;
    DOORS[(b.x + b.door) + ',' + (b.y + b.h - 1)] = b.id;
  }
  for (const d of DECOR) for (let y = d.y; y < d.y + (d.h || 1); y++) for (let x = d.x; x < d.x + (d.w || 1); x++) SOLID[y][x] = true;
})();

// ---------- dessin de base ----------
function shade(hex, k) {
  if (hex.length === 4) hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}
function px(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }

function drawGround(c, t, X, Y, x, y, S) {
  const r = rnd(x * 97 + y * 31 + 3);
  if (t === TILE.ROAD) {
    px(c, X, Y, T, T, S.road);
    for (let i = 0; i < 7; i++) { const a = r() * 14 | 0, b = r() * 14 | 0; px(c, X + a, Y + b, 3, 2, shade(S.road, -0.08)); px(c, X + a, Y + b, 3, 1, shade(S.road, 0.08)); }
    const up = MAP[y - 1] && MAP[y - 1][x] !== TILE.ROAD && MAP[y - 1][x] !== TILE.QUAY, dn = MAP[y + 1] && MAP[y + 1][x] !== TILE.ROAD && MAP[y + 1][x] !== TILE.QUAY;
    const lf = MAP[y][x - 1] !== undefined && MAP[y][x - 1] !== TILE.ROAD, rt = MAP[y][x + 1] !== undefined && MAP[y][x + 1] !== TILE.ROAD;
    if (up) px(c, X, Y, T, 1, shade(S.road, -0.25));
    if (dn) px(c, X, Y + 15, T, 1, shade(S.road, -0.25));
    if (lf) px(c, X, Y, 1, T, shade(S.road, -0.25));
    if (rt) px(c, X + 15, Y, 1, T, shade(S.road, -0.25));
    return;
  }
  if (t === TILE.SAND) {
    px(c, X, Y, T, T, '#ecd9a2');
    for (let i = 0; i < 6; i++) px(c, X + (r() * 15 | 0), Y + (r() * 15 | 0), 1, 1, '#d2bb7c');
    if (r() < 0.25) { px(c, X + 6, Y + 7, 3, 2, '#f6efe4'); px(c, X + 7, Y + 6, 1, 1, '#f6efe4'); }
    return;
  }
  if (t === TILE.QUAY) {
    px(c, X, Y, T, T, '#a9a8a0'); px(c, X, Y, T, 1, '#cbcac2');
    px(c, X + (y % 2 ? 4 : 11), Y, 1, 8, '#8d8c84'); px(c, X + (y % 2 ? 11 : 4), Y + 8, 1, 8, '#8d8c84'); px(c, X, Y + 8, T, 1, '#8d8c84');
    if (x % 6 === 3) { px(c, X + 6, Y + 3, 4, 5, '#5a5a58'); px(c, X + 6, Y + 3, 4, 1, '#77776f'); }
    return;
  }
  if (t === TILE.WATER) { px(c, X, Y, T, T, '#3d8fd1'); return; }
  // herbe en damier doux, touffes et cailloux
  const g = S.grass;
  px(c, X, Y, T, T, (x + y) % 2 ? g[0] : shade(g[0], 0.03));
  for (let i = 0; i < 5; i++) { const a = r() * 13 | 0, b = r() * 13 | 0; px(c, X + a, Y + b + 1, 1, 2, g[1]); px(c, X + a + 2, Y + b, 1, 3, g[1]); px(c, X + a + 1, Y + b, 1, 1, g[2]); }
  if (r() < 0.15) px(c, X + (r() * 13 | 0), Y + (r() * 13 | 0), 2, 1, '#b7b09a');
  if (t === TILE.FLOWER) {
    for (let i = 0; i < 4; i++) {
      const a = 2 + (r() * 11 | 0), b = 2 + (r() * 11 | 0), col = S.flower[(r() * S.flower.length) | 0];
      px(c, X + a, Y + b + 2, 1, 2, '#3f8a2b'); px(c, X + a - 1, Y + b, 3, 1, col); px(c, X + a, Y + b - 1, 1, 3, col); px(c, X + a, Y + b, 1, 1, '#fff3b0');
    }
  }
}

function drawTree(c, X, Y, S, sway, seed) {
  const tr = S.tree;
  px(c, X + 3, Y + 13, 11, 3, 'rgba(0,0,0,.2)');
  px(c, X + 6, Y + 9, 4, 6, '#6e4423'); px(c, X + 6, Y + 9, 1, 6, '#8a5a30');
  const o = sway;
  c.fillStyle = shade(tr[0], -0.15); c.beginPath(); c.arc(X + 8 + o, Y + 7, 7.5, 0, 7); c.fill();
  c.fillStyle = tr[0]; c.beginPath(); c.arc(X + 8 + o, Y + 6.5, 6.8, 0, 7); c.fill();
  c.fillStyle = tr[1]; c.beginPath(); c.arc(X + 7 + o, Y + 5.5, 4.8, 0, 7); c.fill();
  c.fillStyle = tr[2]; c.beginPath(); c.arc(X + 6 + o, Y + 4, 2.4, 0, 7); c.fill();
  if (seed % 5 === 0) { px(c, X + 10 + o, Y + 6, 2, 2, '#e8404a'); px(c, X + 5 + o, Y + 8, 2, 2, '#e8404a'); }
}

const ICONS = {
  home: (c, x, y) => { px(c, x + 2, y + 4, 8, 5, '#fff'); px(c, x + 1, y + 3, 10, 1, '#fff'); px(c, x + 3, y + 2, 6, 1, '#fff'); px(c, x + 5, y + 6, 2, 3, '#b5523b'); },
  gb: (c, x, y) => { px(c, x + 1, y + 2, 2, 2, '#f2c94c'); px(c, x + 9, y + 2, 2, 2, '#f2c94c'); px(c, x + 3, y + 3, 6, 5, '#f2c94c'); px(c, x + 4, y + 8, 4, 1, '#f2c94c'); px(c, x + 4, y + 4, 1, 1, '#174f42'); px(c, x + 7, y + 4, 1, 1, '#174f42'); },
  mairie: (c, x, y) => { px(c, x + 2, y + 2, 3, 6, '#2b4ea2'); px(c, x + 5, y + 2, 3, 6, '#fff'); px(c, x + 8, y + 2, 3, 6, '#d63a3a'); },
  agence: (c, x, y) => { px(c, x + 3, y + 1, 1, 9, '#fff'); px(c, x + 4, y + 2, 6, 4, '#fff'); px(c, x + 5, y + 3, 4, 2, '#d63a3a'); },
  cafe: (c, x, y) => { px(c, x + 2, y + 3, 6, 5, '#fff'); px(c, x + 8, y + 4, 2, 2, '#fff'); px(c, x + 3, y + 8, 5, 1, '#fff'); },
  banque: (c, x, y) => { px(c, x + 2, y + 2, 8, 1, '#f2c94c'); for (let i = 0; i < 3; i++) px(c, x + 3 + i * 3, y + 3, 1, 5, '#f2c94c'); px(c, x + 2, y + 8, 8, 1, '#f2c94c'); },
  notaire: (c, x, y) => { px(c, x + 3, y + 1, 6, 8, '#fff'); for (let i = 0; i < 3; i++) px(c, x + 4, y + 3 + i * 2, 4, 1, '#5d4037'); },
  compta: (c, x, y) => { px(c, x + 2, y + 2, 8, 7, '#fff'); px(c, x + 3, y + 3, 6, 2, '#6c3483'); px(c, x + 3, y + 6, 2, 2, '#6c3483'); px(c, x + 6, y + 6, 2, 2, '#6c3483'); },
  pain: (c, x, y) => { c.fillStyle = '#f2c94c'; c.beginPath(); c.ellipse(x + 6, y + 5, 5, 3, -0.4, 0, 7); c.fill(); px(c, x + 4, y + 4, 1, 1, '#a0601a'); px(c, x + 7, y + 3, 1, 1, '#a0601a'); },
  brico: (c, x, y) => { px(c, x + 2, y + 2, 7, 3, '#ddd'); px(c, x + 5, y + 5, 2, 5, '#8a5a2a'); },
};

function drawLighthouse(c, b) {
  const X = b.x * T, Y = b.y * T, W = b.w * T, H = b.h * T, cx = X + W / 2;
  c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(cx + 6, Y + H, W / 2 + 6, 5, 0, 0, 7); c.fill();
  px(c, X - 2, Y + H - 10, W + 4, 10, '#8d8c84'); px(c, X - 2, Y + H - 10, W + 4, 2, '#b5b4ac');
  const top = Y - 18, bot = Y + H - 10;
  for (let i = 0; i < 6; i++) {
    const y0 = top + 14 + i * (bot - top - 14) / 6, y1 = top + 14 + (i + 1) * (bot - top - 14) / 6;
    const w0 = 10 + i * 2.2, w1 = 10 + (i + 1) * 2.2;
    c.fillStyle = i % 2 ? '#f4f1ea' : '#c0392b';
    c.beginPath(); c.moveTo(cx - w0 / 2, y0); c.lineTo(cx + w0 / 2, y0); c.lineTo(cx + w1 / 2, y1); c.lineTo(cx - w1 / 2, y1); c.fill();
  }
  const g = c.createLinearGradient(cx - 12, 0, cx + 12, 0);
  g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.25)');
  c.fillStyle = g; c.beginPath(); c.moveTo(cx - 5, top + 14); c.lineTo(cx + 5, top + 14); c.lineTo(cx + 12.5, bot); c.lineTo(cx - 12.5, bot); c.fill();
  px(c, cx - 8, top + 10, 16, 4, '#2f3438');
  px(c, cx - 5, top + 2, 10, 8, '#ffe9a6'); px(c, cx - 5, top + 2, 2, 8, '#fff6d0');
  c.fillStyle = '#2f3438'; c.beginPath(); c.moveTo(cx - 7, top + 2); c.lineTo(cx, top - 6); c.lineTo(cx + 7, top + 2); c.fill();
  px(c, cx - 2, bot - 9, 4, 9, '#3d2617');
}

function drawBuilding(c, b) {
  if (b.style === 'phare') return drawLighthouse(c, b);
  const X = b.x * T, Y = b.y * T, W = b.w * T, H = b.h * T;
  const wallRows = b.style === 'immeuble' ? b.h - 1 : b.style === 'eglise' ? 3 : 2;
  const roofH = H - wallRows * T;
  const wall = b.style === 'modern' ? '#a6d6df' : b.style === 'vieille' ? '#d8cbb0' : b.style === 'mairie' ? '#efe4cc' : '#f5e9ce';
  px(c, X + 4, Y + H - 1, W, 4, 'rgba(0,0,0,.22)');
  // toit : tuiles en quinconce, faîtage éclairé, avant-toit sombre
  px(c, X, Y, W, roofH, b.roof);
  for (let yy = 2; yy < roofH - 2; yy += 4) {
    px(c, X, Y + yy + 3, W, 1, shade(b.roof, -0.2));
    for (let xx = (yy / 4) % 2 ? 0 : 4; xx < W; xx += 8) px(c, X + xx, Y + yy, 1, 3, shade(b.roof, -0.12));
  }
  px(c, X, Y, W, 2, shade(b.roof, 0.3)); px(c, X, Y + 2, W, 1, shade(b.roof, 0.12));
  px(c, X - 1, Y + roofH - 2, W + 2, 2, shade(b.roof, -0.38));
  px(c, X, Y, 2, roofH, shade(b.roof, 0.08)); px(c, X + W - 2, Y, 2, roofH, shade(b.roof, -0.2));
  if (b.style === 'vieille') for (let i = 0; i < 7; i++) px(c, X + 4 + (i * 11) % (W - 6), Y + 4 + (i * 7) % Math.max(4, roofH - 6), 3, 2, '#55554a');
  { const g = c.createLinearGradient(0, Y, 0, Y + roofH); g.addColorStop(0, 'rgba(255,248,225,.24)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(20,10,30,.22)'); c.fillStyle = g; c.fillRect(X, Y, W, roofH); }
  if (b.style === 'halle') {
    for (let i = 0; i < b.w; i++) { px(c, X + i * T + 7, Y + roofH, 2, H - roofH, '#5e3a1a'); }
    px(c, X, Y + roofH, W, H - roofH, 'rgba(40,25,15,.25)');
    const cols = ['#e8404a', '#f2c94c', '#6fbf4a', '#ff9f1c', '#2a6fb0'];
    for (let i = 0; i < b.w - 1; i++) {
      const sx = X + i * T + 10, sy = Y + roofH + 4;
      px(c, sx, sy + 8, 12, 8, '#8a5a30'); px(c, sx, sy + 8, 12, 2, '#a8703e');
      for (let j = 0; j < 3; j++) { c.fillStyle = cols[(i + j) % 5]; c.beginPath(); c.arc(sx + 3 + j * 3, sy + 7, 1.6, 0, 7); c.fill(); }
    }
    return;
  }
  if (b.chimney) { const cx = X + W - 22; px(c, cx, Y - 6, 7, 10, '#8a5040'); px(c, cx - 1, Y - 7, 9, 2, '#5e3328'); px(c, cx + 1, Y - 5, 2, 8, '#a8644f'); }
  // façade
  px(c, X, Y + roofH, W, H - roofH, wall);
  for (let yy = Y + roofH + 3; yy < Y + H - 2; yy += 5) px(c, X, yy, W, 1, shade(wall, -0.04));
  px(c, X, Y + roofH, W, 1, shade(wall, -0.25));
  px(c, X, Y + H - 3, W, 3, shade(wall, -0.3));
  { const g = c.createLinearGradient(X, 0, X + W, 0); g.addColorStop(0, 'rgba(255,236,200,.16)'); g.addColorStop(1, 'rgba(10,20,40,.14)'); c.fillStyle = g; c.fillRect(X, Y + roofH, W, H - roofH); }
  const doorX = X + b.door * T, doorY = Y + H - T;
  if (b.style === 'garage' || b.style === 'parking') {
    const wallC = b.style === 'parking' ? '#c9c7bd' : '#e8dcc0';
    px(c, X, Y + roofH, W, H - roofH, wallC);
    px(c, X, Y + H - 3, W, 3, shade(wallC, -0.3));
    const dx = b.style === 'parking' ? doorX - T / 2 : doorX - 2, dw = b.style === 'parking' ? 2 * T : T + 4;
    px(c, dx, doorY - 6, dw, T + 6, '#3a3f44');
    for (let yy = doorY - 5; yy < doorY + T - 1; yy += 3) { px(c, dx + 1, yy, dw - 2, 2, '#9aa3ab'); px(c, dx + 1, yy + 2, dw - 2, 1, '#6f777e'); }
    if (b.style === 'parking') {
      px(c, X + 6, Y + roofH + 4, 14, 14, '#2a6fb0'); px(c, X + 9, Y + roofH + 7, 2, 9, '#fff'); px(c, X + 11, Y + roofH + 7, 4, 2, '#fff'); px(c, X + 15, Y + roofH + 8, 1, 3, '#fff'); px(c, X + 11, Y + roofH + 11, 4, 2, '#fff');
      for (let i = 0; i < 3; i++) px(c, X + W - 40 + i * 12, Y + roofH + 6, 8, 4, '#4e5a66');
    } else { px(c, X + W - 14, Y + roofH + 5, 10, 8, '#4e3e30'); px(c, X + W - 13, Y + roofH + 6, 8, 6, '#8fc7e6'); }
    return;
  }
  for (let row = 0; row < wallRows; row++) {
    const wy = Y + roofH + row * T;
    for (let col = 0; col < b.w; col++) {
      const wx = X + col * T;
      if (col === b.door && row === wallRows - 1) continue;
      if (col === b.door && row === wallRows - 2 && b.icon) continue;
      if (b.style === 'modern') { px(c, wx + 1, wy + 2, 14, 12, '#4d97b4'); px(c, wx + 2, wy + 3, 5, 10, '#8fd0e6'); px(c, wx + 3, wy + 4, 2, 4, '#d4f1fb'); px(c, wx + 8, wy + 2, 1, 12, '#3d7f97'); continue; }
      if (b.style === 'eglise') { if (col % 2 === 1) { px(c, wx + 4, wy + 1, 8, 13, '#5a5a6a'); c.fillStyle = '#5a5a6a'; c.beginPath(); c.arc(wx + 8, wy + 3, 4, 0, 7); c.fill(); px(c, wx + 5, wy + 3, 3, 5, '#c94f4f'); px(c, wx + 8, wy + 3, 3, 5, '#e3b23c'); px(c, wx + 5, wy + 8, 3, 5, '#4f7fc9'); px(c, wx + 8, wy + 8, 3, 5, '#5fae5f'); } continue; }
      px(c, wx + 3, wy + 2, 10, 11, '#4e3e30');
      px(c, wx + 4, wy + 3, 8, 9, b.style === 'vieille' ? '#7d8a8f' : '#8fc7e6');
      px(c, wx + 4, wy + 3, 3, 4, '#dff2fc'); px(c, wx + 9, wy + 8, 2, 2, '#b6def2');
      px(c, wx + 7, wy + 3, 1, 9, '#4e3e30'); px(c, wx + 4, wy + 7, 8, 1, '#4e3e30');
      px(c, wx + 2, wy + 13, 12, 2, shade(wall, -0.35));
      if (b.style === 'vieille') { px(c, wx + 1, wy + 2, 2, 11, '#6b8e5a'); px(c, wx + 13, wy + 2, 2, 11, '#6b8e5a'); }
      else if (row === wallRows - 1 && (col + b.x) % 3 === 0) { px(c, wx + 3, wy + 13, 10, 2, '#7a4a2a'); px(c, wx + 4, wy + 12, 2, 1, '#e8404a'); px(c, wx + 8, wy + 12, 2, 1, '#f2c94c'); px(c, wx + 11, wy + 12, 1, 1, '#e8404a'); }
    }
  }
  if (b.style === 'store') { for (let i = 0; i < b.w * 4; i++) { px(c, X + i * 4, Y + roofH, 4, 5, i % 2 ? '#fff' : b.roof); px(c, X + i * 4, Y + roofH + 5, 4, 1, i % 2 ? '#ddd' : shade(b.roof, -0.3)); } }
  // porte
  px(c, doorX + 2, doorY + 1, 12, 15, '#3d2617');
  px(c, doorX + 3, doorY + 2, 10, 14, b.style === 'modern' ? '#2f7f6a' : '#7b4a2a');
  px(c, doorX + 4, doorY + 3, 3, 5, b.style === 'modern' ? '#8fd0e6' : '#94603a'); px(c, doorX + 9, doorY + 3, 3, 5, b.style === 'modern' ? '#8fd0e6' : '#94603a');
  px(c, doorX + 10, doorY + 9, 1, 2, '#f2c94c');
  px(c, doorX + 1, doorY + 15, 14, 1, '#8a8a82');
  if (b.icon) {
    const sx = doorX + 2, sy = doorY - T + 3;
    px(c, sx - 1, sy - 1, 14, 12, '#2a2a2a');
    px(c, sx, sy, 12, 10, b.style === 'modern' ? '#1f6f5c' : shade(b.roof, -0.2));
    ICONS[b.icon](c, sx, sy);
  }
  if (b.style === 'mairie') {
    px(c, X + W / 2 - 1, Y - 14, 1, 16, '#555');
    c.fillStyle = '#fff'; c.beginPath(); c.arc(X + W / 2, Y + 14, 6, 0, 7); c.fill();
    px(c, X + W / 2, Y + 10, 1, 4, '#333'); px(c, X + W / 2, Y + 14, 3, 1, '#333');
  }
  if (b.style === 'eglise') {
    const cx = X + W / 2;
    c.fillStyle = '#6a6a6a'; c.beginPath(); c.moveTo(cx - 11, Y + 6); c.lineTo(cx, Y - 28); c.lineTo(cx + 11, Y + 6); c.fill();
    c.fillStyle = '#868686'; c.beginPath(); c.moveTo(cx - 11, Y + 6); c.lineTo(cx, Y - 28); c.lineTo(cx - 2, Y + 6); c.fill();
    px(c, cx - 1, Y - 36, 2, 9, '#d4af37'); px(c, cx - 4, Y - 33, 8, 2, '#d4af37');
  }
  if (b.style === 'modern') { px(c, X + 4, Y + 4, W - 8, 10, '#174f42'); px(c, X + 8, Y + 7, 66, 4, '#f2c94c'); px(c, X + 8, Y + 6, 66, 1, '#ffe08a'); }
}

function drawDecor(c, d, S) {
  const X = d.x * T, Y = d.y * T;
  if (d.t === 'fountain') {
    px(c, X + 1, Y + 26, 30, 5, 'rgba(0,0,0,.2)');
    c.fillStyle = '#a7a7a0'; c.beginPath(); c.ellipse(X + 16, Y + 18, 15, 11, 0, 0, 7); c.fill();
    c.fillStyle = '#c9c9c2'; c.beginPath(); c.ellipse(X + 16, Y + 16, 15, 10, 0, 0, 7); c.fill();
    c.fillStyle = '#4fa3d9'; c.beginPath(); c.ellipse(X + 16, Y + 16, 12, 7.5, 0, 0, 7); c.fill();
    px(c, X + 14, Y + 6, 4, 10, '#b5b5ad'); px(c, X + 12, Y + 5, 8, 2, '#d0d0c8');
  }
  if (d.t === 'bench') { px(c, X + 1, Y + 6, 14, 3, '#8a5a30'); px(c, X + 1, Y + 3, 14, 2, '#a8703e'); px(c, X + 2, Y + 9, 2, 4, '#3a3a3a'); px(c, X + 12, Y + 9, 2, 4, '#3a3a3a'); px(c, X + 1, Y + 13, 14, 2, 'rgba(0,0,0,.15)'); }
  if (d.t === 'lamp') { px(c, X + 7, Y + 2, 2, 13, '#2f3438'); px(c, X + 5, Y, 6, 4, '#2f3438'); px(c, X + 6, Y + 1, 4, 2, '#ffe9a6'); px(c, X + 5, Y + 14, 6, 2, '#2f3438'); px(c, X + 4, Y + 15, 9, 1, 'rgba(0,0,0,.2)'); }
  if (d.t === 'stall') { px(c, X, Y + 5, 16, 9, '#8a5a30'); for (let i = 0; i < 4; i++) px(c, X + i * 4, Y, 4, 5, i % 2 ? '#fff' : '#2a6fb0'); px(c, X + 2, Y + 6, 3, 3, '#e8404a'); px(c, X + 6, Y + 6, 3, 3, '#f2c94c'); px(c, X + 10, Y + 6, 3, 3, '#6fbf4a'); }
  if (d.t === 'mail') { px(c, X + 6, Y + 6, 2, 9, '#555'); px(c, X + 3, Y + 2, 8, 5, '#f2c94c'); px(c, X + 4, Y + 3, 6, 1, '#3a3a3a'); }
  if (d.t === 'bush') { c.fillStyle = shade(S.tree[0], -0.1); c.beginPath(); c.arc(X + 8, Y + 9, 6.5, 0, 7); c.fill(); c.fillStyle = S.tree[1]; c.beginPath(); c.arc(X + 7, Y + 8, 4.5, 0, 7); c.fill(); px(c, X + 5, Y + 5, 2, 2, S.tree[2]); }
  if (d.t === 'palm') {
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(X + 10, Y + 15, 8, 2.5, 0, 0, 7); c.fill();
    c.strokeStyle = '#8a6a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(X + 8, Y + 15); c.quadraticCurveTo(X + 6, Y + 2, X + 10, Y - 12); c.stroke();
    c.strokeStyle = '#6e5230'; c.lineWidth = 1; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(X + 5.5, Y + 12 - i * 4); c.lineTo(X + 9.5, Y + 11 - i * 4); c.stroke(); }
    c.fillStyle = '#2e8b3a';
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; c.beginPath(); c.ellipse(X + 10 + Math.cos(a) * 7, Y - 12 + Math.sin(a) * 3.5, 8, 2.4, a, 0, 7); c.fill(); }
    c.fillStyle = '#4fae4a'; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; c.beginPath(); c.ellipse(X + 10 + Math.cos(a) * 5, Y - 13 + Math.sin(a) * 2.5, 5, 1.4, a, 0, 7); c.fill(); }
    c.fillStyle = '#6b4a2a'; c.beginPath(); c.arc(X + 9, Y - 10, 1.6, 0, 7); c.arc(X + 11.5, Y - 10.5, 1.6, 0, 7); c.fill();
  }
  if (d.t === 'crate') { px(c, X + 2, Y + 3, 12, 11, '#a8703e'); px(c, X + 2, Y + 3, 12, 1, '#c8915a'); px(c, X + 2, Y + 8, 12, 1, '#7a4a2a'); px(c, X + 7, Y + 3, 1, 11, '#7a4a2a'); }
}

function drawSign(c, b, t) {
  const X = (b.x + b.door - 1) * T + 2, Y = (b.y + b.h - 1) * T + 1;
  const w = Math.round(Math.sin(t / 300) * 0.6);
  px(c, X + 5, Y + 6, 2, 9, '#6b4a2a');
  px(c, X + w, Y, 12, 8, '#d63a3a'); px(c, X + 1 + w, Y + 1, 10, 6, '#fff');
  px(c, X + 2 + w, Y + 2, 8, 1, '#d63a3a'); px(c, X + 2 + w, Y + 4, 6, 1, '#d63a3a');
}

// ---------- personnages : petits héros dessinés en vectoriel (boîte 16×20) ----------
// dir : 0 bas, 1 haut, 2 gauche, 3 droite · frame : 0 repos, 1 pas gauche, 2 pas droit
function rrect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function ell(c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
// Personnage adulte (≈ 5 têtes de haut) : silhouette élancée, vêtements de ville,
// visage sobre. Les pieds restent en bas de la tuile (Y + 19) ; la tête dépasse au-dessus.
function drawChar(c, X, Y, pal, dir, frame, blink) {
  const ol = 'rgba(30,22,30,.85)';
  const cx = X + 8, foot = Y + 18.9;
  const bob = frame ? -0.35 : 0, y0 = Y + bob;
  const sk = pal.skin, hr = pal.hair, sh = pal.shirt, pa = pal.pants, fem = !!pal.long;
  const shoe = pal.shoes || '#1d1d24';
  const step = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 0.45; c.strokeStyle = ol;
  ell(c, cx, foot + 0.3, 4.6, 1.4, 'rgba(10,20,30,.28)');
  const poly = (pts, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); c.stroke(); };
  // repères verticaux
  const yHip = y0 + 10.2, yWaist = y0 + 9.2, ySh = y0 + 1.6, yNeck = y0 + 0.4, hy = y0 - 3.1;
  const side = dir >= 2, f = dir === 2 ? -1 : 1;
  const hx = cx + (side ? f * 0.25 : 0);
  const backHair = () => {
    c.fillStyle = shade(hr, -0.12); c.beginPath();
    if (!side) { c.moveTo(hx - 2.8, hy - 0.5); c.quadraticCurveTo(hx - 3.2, ySh + 1.5, hx - 2.4, ySh + 2.6); c.lineTo(hx + 2.4, ySh + 2.6); c.quadraticCurveTo(hx + 3.2, ySh + 1.5, hx + 2.8, hy - 0.5); }
    else { c.moveTo(hx - f * 0.5, hy - 2); c.quadraticCurveTo(hx - f * 3.4, hy + 1, hx - f * 2.6, ySh + 2.6); c.lineTo(hx - f * 0.6, ySh + 2.2); c.lineTo(hx, hy); }
    c.closePath(); c.fill(); c.stroke();
  };
  if (fem && dir !== 1) backHair();
  // ----- jambes (pantalon droit) -----
  const legF = (x, lift, col) => { poly([x - 1.15, yHip, x + 1.15, yHip, x + 1.0, foot - 0.9 - lift, x - 0.95, foot - 0.9 - lift], col); };
  if (!side) {
    const l = step > 0 ? 0.9 : 0, r = step < 0 ? 0.9 : 0;
    legF(cx - 1.35, l, pa); legF(cx + 1.35, r, pa);
    c.fillStyle = shade(pa, -0.25); c.fillRect(cx - 0.2, yHip + 0.4, 0.4, 3);
    ell(c, cx - 1.45, foot - 0.5 - l, 1.35, 0.75, shoe); ell(c, cx + 1.45, foot - 0.5 - r, 1.35, 0.75, shoe);
  } else {
    const st = step * 1.6;
    const legS = (dx, col) => { poly([cx - 1.1, yHip, cx + 1.1, yHip, cx + dx + 0.95, foot - 0.8, cx + dx - 0.95, foot - 0.8], col); ell(c, cx + dx + f * 0.7, foot - 0.45, 1.6, 0.7, shoe); };
    legS(-st * f, shade(pa, -0.22)); legS(st * f, pa);
  }
  // ----- bras arrière (profil) -----
  const armCol = shade(sh, -0.1);
  const armF = (x0, x1, yEnd, col) => {
    c.strokeStyle = ol; c.lineWidth = 2.1; c.beginPath(); c.moveTo(x0, ySh + 0.9); c.lineTo(x1, yEnd); c.stroke();
    c.strokeStyle = col; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, ySh + 0.9); c.lineTo(x1, yEnd); c.stroke();
    c.lineWidth = 0.45; c.strokeStyle = ol; ell(c, x1, yEnd + 0.75, 0.62, 0.8, sk);
  };
  if (side) armF(cx - f * 0.4, cx - f * 0.4 - step * f * 1.1, y0 + 9.6, shade(sh, -0.3));
  // ----- buste -----
  const g = c.createLinearGradient(0, ySh, 0, yHip);
  g.addColorStop(0, shade(sh, 0.15)); g.addColorStop(1, shade(sh, -0.15));
  if (!side) {
    const shw = fem ? 3.3 : 4.1, ww = fem ? 2.3 : 2.9, hw = fem ? 2.9 : 2.8;
    c.fillStyle = g; c.beginPath();
    c.moveTo(cx - shw, ySh + 0.8); c.quadraticCurveTo(cx - shw, ySh, cx - shw + 1.2, ySh);
    c.lineTo(cx + shw - 1.2, ySh); c.quadraticCurveTo(cx + shw, ySh, cx + shw, ySh + 0.8);
    c.lineTo(cx + ww, yWaist); c.lineTo(cx + hw, yHip + 0.4); c.lineTo(cx - hw, yHip + 0.4); c.lineTo(cx - ww, yWaist); c.closePath(); c.fill(); c.stroke();
    if (dir === 0) {
      if (!fem) {
        // veste ouverte : chemise claire, revers, cravate ou col ouvert
        poly([cx - 1.3, ySh, cx + 1.3, ySh, cx + 0.9, y0 + 7.6, cx - 0.9, y0 + 7.6], '#eeebe4');
        if (pal.acc) poly([cx - 0.35, ySh + 0.5, cx + 0.35, ySh + 0.5, cx + 0.45, y0 + 6.6, cx, y0 + 7.3, cx - 0.45, y0 + 6.6], pal.acc);
        c.fillStyle = shade(sh, -0.2);
        c.beginPath(); c.moveTo(cx - 1.3, ySh); c.lineTo(cx - 0.9, y0 + 7.6); c.lineTo(cx - 2, y0 + 3.4); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(cx + 1.3, ySh); c.lineTo(cx + 0.9, y0 + 7.6); c.lineTo(cx + 2, y0 + 3.4); c.closePath(); c.fill();
        ell(c, cx, y0 + 8.4, 0.22, 0.22, shade(sh, -0.45));
      } else {
        // chemisier à encolure en V, ceinture fine
        poly([cx - 1.1, ySh, cx + 1.1, ySh, cx, y0 + 3.6], sk);
        if (pal.acc) ell(c, cx, y0 + 2.9, 0.35, 0.35, pal.acc);
      }
    }
    c.fillStyle = shade(pa, -0.35); c.fillRect(cx - hw + 0.1, yHip - 0.3, hw * 2 - 0.2, 0.7);
  } else {
    // profil : buste plus étroit, léger avant du torse
    c.fillStyle = g; c.beginPath();
    c.moveTo(cx - 1.9, ySh + 0.4); c.quadraticCurveTo(cx - 1.9, ySh - 0.1, cx - 0.6, ySh - 0.1);
    c.lineTo(cx + 0.8, ySh - 0.1); c.quadraticCurveTo(cx + 2.1 * 1, ySh + 0.2, cx + 2.2, ySh + 2.4);
    c.lineTo(cx + 1.8, yWaist); c.lineTo(cx + 1.9, yHip + 0.4); c.lineTo(cx - 1.9, yHip + 0.4); c.lineTo(cx - 1.8, yWaist); c.closePath();
    if (f < 0) { c.save(); c.translate(cx * 2, 0); c.scale(-1, 1); c.fill(); c.stroke(); c.restore(); } else { c.fill(); c.stroke(); }
    c.fillStyle = shade(pa, -0.35); c.fillRect(cx - 1.8, yHip - 0.3, 3.6, 0.7);
  }
  // ----- bras avant -----
  if (!side) {
    const shw = fem ? 3.0 : 3.8;
    armF(cx - shw, cx - shw - 0.5, y0 + 9.4 + step * 0.5, armCol);
    armF(cx + shw, cx + shw + 0.5, y0 + 9.4 - step * 0.5, armCol);
  } else armF(cx + f * 0.3, cx + f * 0.3 + step * f * 1.3, y0 + 9.6, armCol);
  // ----- cou -----
  c.fillStyle = shade(sk, -0.12); c.fillRect(cx - 0.75 + (side ? f * 0.3 : 0), yNeck - 0.6, 1.5, ySh - yNeck + 0.8);
  // ----- cheveux arrière (longs) : derrière le buste, sauf vue de dos -----
  if (fem && dir === 1) backHair();
  // ----- tête (ovale, mâchoire marquée) -----
  const sg = c.createRadialGradient(hx - 0.8, hy - 0.8, 0.4, hx, hy, 3.2);
  sg.addColorStop(0, shade(sk, 0.1)); sg.addColorStop(1, shade(sk, -0.12));
  c.fillStyle = sg; c.beginPath();
  c.moveTo(hx - 2.25, hy - 0.4);
  c.bezierCurveTo(hx - 2.35, hy - 3.6, hx + 2.35, hy - 3.6, hx + 2.25, hy - 0.4);
  c.bezierCurveTo(hx + 2.2, hy + 1.6, hx + 1.2, hy + 2.75, hx, hy + 2.8);
  c.bezierCurveTo(hx - 1.2, hy + 2.75, hx - 2.2, hy + 1.6, hx - 2.25, hy - 0.4);
  c.closePath(); c.fill(); c.stroke();
  if (side) { // nez de profil + oreille
    c.fillStyle = sk; c.beginPath(); c.moveTo(hx + f * 2.15, hy - 0.2); c.lineTo(hx + f * 2.85, hy + 0.9); c.lineTo(hx + f * 2.1, hy + 1.1); c.closePath(); c.fill();
    ell(c, hx - f * 0.6, hy + 0.2, 0.55, 0.8, shade(sk, -0.15));
  } else if (dir === 0) { ell(c, hx - 2.3, hy + 0.2, 0.4, 0.7, shade(sk, -0.12)); ell(c, hx + 2.3, hy + 0.2, 0.4, 0.7, shade(sk, -0.12)); }
  // ----- cheveux -----
  c.fillStyle = hr; c.beginPath();
  if (dir === 1) {
    c.moveTo(hx - 2.4, hy + (fem ? 2.6 : 0.9)); c.bezierCurveTo(hx - 2.7, hy - 4, hx + 2.7, hy - 4, hx + 2.4, hy + (fem ? 2.6 : 0.9));
    c.quadraticCurveTo(hx, hy + (fem ? 3.4 : 1.6), hx - 2.4, hy + (fem ? 2.6 : 0.9));
  } else if (dir === 0) {
    if (fem) { c.moveTo(hx - 2.55, hy + 1.6); c.bezierCurveTo(hx - 2.9, hy - 4, hx + 2.9, hy - 4, hx + 2.55, hy + 1.6); c.quadraticCurveTo(hx + 2, hy - 1.4, hx - 0.4, hy - 1.7); c.quadraticCurveTo(hx - 2, hy - 1.2, hx - 2.55, hy + 1.6); }
    else { c.moveTo(hx - 2.4, hy - 0.1); c.bezierCurveTo(hx - 2.6, hy - 3.9, hx + 2.6, hy - 3.9, hx + 2.4, hy - 0.1); c.lineTo(hx + 2.1, hy - 1.2); c.quadraticCurveTo(hx + 0.4, hy - 2.1, hx - 0.9, hy - 1.6); c.lineTo(hx - 2.1, hy - 1.1); }
  } else {
    c.moveTo(hx + f * 1.9, hy - 1.4); c.bezierCurveTo(hx + f * 2.4, hy - 3.9, hx - f * 2.9, hy - 3.8, hx - f * 2.5, hy + (fem ? 2.4 : 0.4));
    c.lineTo(hx - f * 1.2, hy + (fem ? 2 : 0.5)); c.quadraticCurveTo(hx - f * 0.6, hy - 1.2, hx + f * 1.9, hy - 1.4);
  }
  c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = shade(hr, 0.3); c.lineWidth = 0.35; c.beginPath(); c.arc(hx - 0.5, hy - 1.6, 1.6, Math.PI * 1.15, Math.PI * 1.6); c.stroke();
  c.strokeStyle = ol; c.lineWidth = 0.45;
  // ----- visage sobre -----
  if (dir === 1) return;
  const eyeC = '#2a1e1c', brow = shade(hr, -0.25);
  const eye = ex => {
    if (blink) { c.strokeStyle = eyeC; c.lineWidth = 0.3; c.beginPath(); c.moveTo(ex - 0.45, hy + 0.15); c.lineTo(ex + 0.45, hy + 0.15); c.stroke(); }
    else { ell(c, ex, hy + 0.1, 0.5, 0.3, '#f4efe8'); ell(c, ex + (side ? f * 0.15 : 0), hy + 0.1, 0.27, 0.3, eyeC); }
    c.strokeStyle = brow; c.lineWidth = 0.32; c.beginPath(); c.moveTo(ex - 0.6, hy - 0.7); c.lineTo(ex + 0.6, hy - 0.8); c.stroke();
  };
  if (dir === 0) {
    eye(hx - 0.95); eye(hx + 0.95);
    c.strokeStyle = shade(sk, -0.3); c.lineWidth = 0.3; c.beginPath(); c.moveTo(hx, hy + 0.3); c.lineTo(hx - 0.25, hy + 1.1); c.lineTo(hx + 0.15, hy + 1.2); c.stroke();
    c.strokeStyle = fem ? '#a5524a' : shade(sk, -0.38); c.lineWidth = fem ? 0.4 : 0.3; c.beginPath(); c.moveTo(hx - 0.6, hy + 1.85); c.quadraticCurveTo(hx, hy + 2.0, hx + 0.6, hy + 1.85); c.stroke();
  } else {
    eye(hx + f * 1.3);
    c.strokeStyle = shade(sk, -0.38); c.lineWidth = 0.3; c.beginPath(); c.moveTo(hx + f * 1.5, hy + 1.85); c.lineTo(hx + f * 2.0, hy + 1.8); c.stroke();
  }
  c.strokeStyle = ol; c.lineWidth = 0.45;
}

function charCanvas(palKey, dir = 0, scale = 4) {
  const cv = document.createElement('canvas');
  cv.width = 16 * scale; cv.height = 26 * scale;
  const c = cv.getContext('2d'); c.scale(scale, scale);
  drawChar(c, 0, 6, PALS[palKey] || PALS.vendeur, dir, 0, false);
  return cv;
}

// ---------- scène de la ville ----------
const Town = { base: null, season: null };
Town.build = season => {
  const S = SEASONS[season];
  Town.season = season;
  const cv = document.createElement('canvas'); cv.width = MW * T * R; cv.height = MH * T * R;
  const c = cv.getContext('2d'); c.scale(R, R);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = MAP[y][x];
    drawGround(c, t === TILE.TREE ? TILE.GRASS : t, x * T, y * T, x, y, S);
  }
  // touches de lumière et d'ombre façon peinture, pour casser la grille des tuiles
  const r = rnd(11);
  for (let i = 0; i < 420; i++) {
    const x = r() * MW * T, y = r() * 36 * T, rad = 18 + r() * 70, light = r() < 0.5;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, light ? 'rgba(255,248,200,.11)' : 'rgba(10,50,30,.10)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // écume au bord de l'eau
  for (let x = 0; x < MW; x++) { px(c, x * T, 37 * T + 13, T, 3, '#d9ecf2'); }
  for (const d of DECOR) drawDecor(c, d, S);
  for (const b of BUILDINGS) {
    if (b.style !== 'phare') {
      c.save(); c.shadowColor = 'rgba(12,24,34,.42)'; c.shadowBlur = 9 * R; c.shadowOffsetX = 5 * R; c.shadowOffsetY = 5 * R;
      c.fillStyle = b.roof; c.fillRect(b.x * T, b.y * T + 2, b.w * T, b.h * T - 2); c.restore();
    }
    drawBuilding(c, b);
  }
  Town.base = cv;
};
Town.scene = () => ({
  id: 'town', w: MW, h: MH, bg: '#2f7d32',
  get base() { return Town.base; },
  isSolid: (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || SOLID[y][x],
  door: (x, y, d) => d === 1 ? DOORS[x + ',' + y] || null : null,
  label: (x, y, d) => { const id = d === 1 && DOORS[x + ',' + y]; return id ? BMAP[id].name : ''; },
  under: drawTownUnder, over: drawTownOver,
});

const BOATS = [{ x: 6 * T, y: 38 * T + 4, c: '#e8404a' }, { x: 21 * T, y: 38 * T + 10, c: '#2a6fb0' }, { x: 34 * T, y: 38 * T + 3, c: '#f2c94c' },
  { x: 49 * T, y: 38 * T + 8, c: '#ffffff' }, { x: 58 * T, y: 38 * T + 2, c: '#16a085' }, { x: 67 * T, y: 38 * T + 9, c: '#e67e22' }];
const GULLS = [{ x: 0, y: 0, v: 0.03, ph: 0 }, { x: 0, y: 0, v: 0.025, ph: 2 }];
function drawTownUnder(c, t, view) {
  const S = SEASONS[Town.season];
  // eau animée, reflets, scintillements
  const x0 = Math.max(0, (view.x / T | 0) - 1), x1 = Math.min(MW - 1, ((view.x + view.w) / T | 0) + 1);
  if (view.y + view.h > 37 * T) {
    for (let y = 38; y < MH; y++) for (let x = x0; x <= x1; x++) {
      const X = x * T, Y = y * T;
      px(c, X, Y, T, T, y === 38 ? '#4a9be0' : '#3a86cc');
      const o = ((t / 140 + x * 5 + y * 3) | 0) % 16;
      px(c, X + o, Y + 4, 5, 1, '#8cc8f0'); px(c, X + ((o + 9) % 16), Y + 11, 4, 1, '#7dbde8');
      if (((t / 90 + x * 13 + y * 7) | 0) % 47 === 0) { px(c, X + 7, Y + 6, 2, 2, '#fff'); }
    }
    const fo = Math.round(Math.sin(t / 600) * 1.5);
    for (let x = x0; x <= x1; x++) px(c, x * T, 38 * T - 1 + fo, T, 2, 'rgba(255,255,255,.7)');
    for (const b of BOATS) {
      const by = b.y + Math.sin(t / 700 + b.x) * 1.6;
      px(c, b.x + 1, by + 9, 20, 3, 'rgba(0,40,80,.3)');
      px(c, b.x, by + 4, 22, 5, b.c); px(c, b.x + 2, by + 8, 18, 2, shade(b.c, -0.3)); px(c, b.x, by + 4, 22, 1, shade(b.c, 0.4));
      px(c, b.x + 10, by - 10, 1, 14, '#5a4030');
      c.fillStyle = '#fafafa'; c.beginPath(); c.moveTo(b.x + 11, by - 10); c.lineTo(b.x + 11, by + 2); c.lineTo(b.x + 19 + Math.sin(t / 500) * 1.5, by + 2); c.fill();
    }
  }
  // arbres qui ondulent au vent
  for (const [x, y] of TREES) {
    if (x * T < view.x - T || x * T > view.x + view.w || y * T < view.y - T || y * T > view.y + view.h) continue;
    const sway = Math.round(Math.sin(t / 1100 + x * 0.7 + y * 0.3) * 0.7);
    drawTree(c, x * T, y * T, S, sway, x * 7 + y);
  }
  // jet de la fontaine
  const fx = 23 * T, fy = 24 * T + 4;
  for (let i = 0; i < 6; i++) {
    const ph = ((t / 700) + i / 6) % 1;
    const a = (i / 6) * Math.PI * 2;
    const r = ph * 10, h = Math.sin(ph * Math.PI) * 9;
    px(c, Math.round(fx + Math.cos(a) * r), Math.round(fy - h + Math.sin(a) * r * 0.5), 2, 2, ph > 0.8 ? '#bfe3f7' : '#e6f6ff');
  }
  px(c, fx - 1, fy - 6 - Math.round(Math.sin(t / 120)), 2, 6, '#e6f6ff');
  // drapeau de la mairie
  const mx = BMAP.mairie.x * T + BMAP.mairie.w * T / 2, my = BMAP.mairie.y * T - 14;
  for (let i = 0; i < 12; i++) {
    const wy = Math.round(Math.sin(t / 220 + i * 0.6) * 1.2);
    px(c, mx + i, my + wy, 1, 5, i < 4 ? '#2b4ea2' : i < 8 ? '#fff' : '#d63a3a');
  }
  // fumée des cheminées
  for (const b of BUILDINGS) if (b.chimney) {
    const cx = b.x * T + b.w * T - 19, cy = b.y * T - 8;
    for (let k = 0; k < 4; k++) {
      const ph = ((t / 1800) + k / 4) % 1;
      const r = 1.5 + ph * 3.5;
      c.fillStyle = `rgba(235,235,240,${(1 - ph) * 0.55})`;
      c.beginPath(); c.arc(cx + Math.sin(ph * 6 + k) * 3 + ph * 6, cy - ph * 22, r, 0, 7); c.fill();
    }
  }
  for (const id of E.forSale) drawSign(c, BMAP[id], t);
}

function drawTownOver(c, t, view) {
  // ombres de nuages qui glissent sur la ville
  const S = SEASONS[Town.season];
  if (!Town.cloud) {
    const cc = document.createElement('canvas'); cc.width = 256; cc.height = 128;
    const x = cc.getContext('2d');
    for (const [ox, oy, r] of [[90, 64, 60], [150, 58, 52], [190, 70, 40], [60, 72, 36]]) {
      const g = x.createRadialGradient(ox, oy, 0, ox, oy, r);
      g.addColorStop(0, 'rgba(8,20,34,.13)'); g.addColorStop(1, 'rgba(8,20,34,0)');
      x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    }
    Town.cloud = cc;
  }
  for (let i = 0; i < 5; i++) {
    const cx = ((t / 90 + i * 260) % (MW * T + 300)) - 150, cy = 60 + i * 120 + Math.sin(t / 5000 + i) * 20;
    c.drawImage(Town.cloud, cx - 128, cy - 64, 256, 128);
  }
  // mouettes
  const noGull = E.env.weather === 'pluie' || lightAt(E.env.min).night > 0.5;
  for (const g of noGull ? [] : GULLS) {
    const ph = (t * g.v / 100 + g.ph) % 1;
    const gx = view.x - 30 + ph * (view.w + 60), gy = view.y + 20 + g.ph * 18 + Math.sin(t / 700 + g.ph) * 8;
    const flap = Math.sin(t / 110 + g.ph * 3) > 0;
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(gx + 8, gy + 40, 5, 1);
    c.fillStyle = '#fafafa'; c.fillRect(gx, gy, 2, 1); c.fillRect(gx + 2, gy + 1, 1, 1); c.fillRect(gx + 3, gy + (flap ? -1 : 1), 2, 1); c.fillRect(gx + 5, gy + 1, 1, 1); c.fillRect(gx + 6, gy, 2, 1);
  }
  // faisceau du phare
  const ph = BMAP.phare, lx = ph.x * T + ph.w * T / 2, ly = ph.y * T - 12;
  if (lx > view.x - 200 && lx < view.x + view.w + 200) {
    const a = t / 1400, len = 150;
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(lx, ly, 2, lx, ly, len);
    g.addColorStop(0, 'rgba(255,240,170,.35)'); g.addColorStop(1, 'rgba(255,240,170,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(lx, ly); c.arc(lx, ly, len, a - 0.16, a + 0.16); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,240,170,.5)'; c.beginPath(); c.arc(lx, ly, 6 + Math.sin(t / 300), 0, 7); c.fill();
    c.restore();
  }
  // lumière d'ambiance de la saison
  c.fillStyle = S.sky; c.fillRect(view.x, view.y, view.w, view.h);
  drawAtmos(c, t, view);
}

// ---------- heure du jour, météo, éclairage de nuit ----------
// E.env est tenu à jour par le jeu : { min: minutes depuis minuit, weather: 'clair'|'nuageux'|'pluie'|'brume' }
const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// nuit : 0 le jour, 1 en pleine nuit ; or : lumière dorée de fin de journée ; aube : rose du matin
function lightAt(min) {
  const m = ((min % 1440) + 1440) % 1440;
  const night = m >= 720 ? smooth(1140, 1290, m) : 1 - smooth(330, 450, m);
  const gold = smooth(1020, 1110, m) * (1 - smooth(1170, 1240, m));
  const dawn = smooth(330, 400, m) * (1 - smooth(420, 500, m));
  return { night, gold, dawn };
}
// halo chaud réutilisé (une seule image, dessinée en « lighter »)
let GLOW = null;
function glowSprite() {
  if (GLOW) return GLOW;
  GLOW = document.createElement('canvas'); GLOW.width = GLOW.height = 64;
  const x = GLOW.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,214,140,.85)'); g.addColorStop(0.25, 'rgba(255,190,110,.42)'); g.addColorStop(1, 'rgba(255,170,80,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return GLOW;
}
let FOG = null;
function fogSprite() {
  if (FOG) return FOG;
  FOG = document.createElement('canvas'); FOG.width = 256; FOG.height = 64;
  const x = FOG.getContext('2d');
  for (const [ox, oy, r] of [[60, 34, 34], [120, 30, 42], [190, 36, 36]]) {
    const g = x.createRadialGradient(ox, oy, 0, ox, oy, r);
    g.addColorStop(0, 'rgba(236,242,248,.55)'); g.addColorStop(1, 'rgba(236,242,248,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 64);
  }
  return FOG;
}
// fenêtres de toutes les façades, calculées une fois (mêmes positions que drawBuilding)
let WINDOWS = null;
function windowsList() {
  if (WINDOWS) return WINDOWS;
  WINDOWS = [];
  const r = rnd(77);
  for (const b of BUILDINGS) {
    if (['phare', 'halle', 'garage', 'parking'].includes(b.style)) continue;
    const wallRows = b.style === 'immeuble' ? b.h - 1 : b.style === 'eglise' ? 3 : 2;
    const roofH = (b.h - wallRows) * T;
    for (let row = 0; row < wallRows; row++) for (let col = 0; col < b.w; col++) {
      if (col === b.door && row === wallRows - 1) continue;
      if (col === b.door && row === wallRows - 2 && b.icon) continue;
      if (b.style === 'eglise' && col % 2 !== 1) continue;
      const wx = (b.x + col) * T, wy = b.y * T + roofH + row * T;
      const w = b.style === 'modern' ? [wx + 1, wy + 2, 14, 12] : b.style === 'eglise' ? [wx + 5, wy + 3, 6, 10] : [wx + 4, wy + 3, 8, 9];
      // chaque fenêtre s'allume à son heure (entre 18 h 40 et 21 h) ; un tiers reste éteint
      WINDOWS.push({ r: w, on: 1120 + r() * 140, off: r() < 0.33, church: b.style === 'eglise' });
    }
  }
  return WINDOWS;
}
function drawAtmos(c, t, view) {
  if (FX.prefs.weather === false) return;
  const env = E.env, L = E.light(env.min), wz = env.weather;
  const rain = wz === 'pluie', vx = view.x, vy = view.y, vw = view.w, vh = view.h;
  // brume matinale au-dessus du port, qui se dissipe vers 11 h
  if (wz === 'brume' && !E.lowfx) {
    const a = 1 - smooth(600, 690, env.min);
    if (a > 0 && vy + vh > 26 * T) {
      c.globalAlpha = a * 0.9; const f = fogSprite();
      for (let i = 0; i < 9; i++) {
        const fx = ((t / 120 + i * 190) % (MW * T + 400)) - 200, fy = 28 * T + (i % 4) * 44 + Math.sin(t / 3000 + i) * 6;
        if (fx > vx - 300 && fx < vx + vw + 50) c.drawImage(f, fx, fy, 320, 80);
      }
      c.globalAlpha = 1;
    }
  }
  // assombrissement (multiplication) : nuit bleutée, soir doré, ciel de pluie gris
  let R = 255, Gc = 255, B = 255;
  const mix = (r, g, b, k) => { R += (r - R) * k; Gc += (g - Gc) * k; B += (b - B) * k; };
  if (L.dawn) mix(255, 214, 220, L.dawn * 0.5);
  if (L.gold) mix(255, 196, 140, L.gold * 0.55);
  if (rain || wz === 'nuageux') mix(196, 204, 216, rain ? 0.8 : 0.35);
  if (L.night) mix(58, 72, 140, L.night * 0.92);
  if (R < 254 || Gc < 254 || B < 254) {
    c.save(); c.globalCompositeOperation = 'multiply';
    c.fillStyle = `rgb(${R | 0},${Gc | 0},${B | 0})`; c.fillRect(vx, vy, vw, vh); c.restore();
  }
  // lumières : fenêtres, lampadaires, phare
  const lit = L.night > 0.05 ? L.night : 0;
  if (lit || L.gold > 0.6) {
    const ws = windowsList(), m = env.min < 720 ? env.min + 1440 : env.min;
    const gs = glowSprite();
    for (const w of ws) {
      const [x, y, ww, hh] = w.r;
      if (w.off || x > vx + vw || x + ww < vx || y > vy + vh || y + hh < vy) continue;
      // les fenêtres s'éteignent peu à peu après minuit
      const k = smooth(w.on, w.on + 20, m) * (1 - smooth(w.on + 330, w.on + 360, m));
      if (k <= 0) continue;
      c.globalAlpha = k * 0.92; c.fillStyle = w.church ? '#ffcf7a' : '#ffd88a'; c.fillRect(x, y, ww, hh);
      c.globalAlpha = k * 0.5; c.fillStyle = '#fff3c4'; c.fillRect(x + 1, y + 1, Math.max(1, ww / 3 | 0), Math.max(1, hh / 3 | 0));
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const w of ws) {
      const [x, y, ww, hh] = w.r;
      if (w.off || x > vx + vw + 20 || x + ww < vx - 20 || y > vy + vh + 20 || y + hh < vy - 20) continue;
      const k = smooth(w.on, w.on + 20, m) * (1 - smooth(w.on + 330, w.on + 360, m)) * lit;
      if (k <= 0.02) continue;
      c.globalAlpha = k * 0.35; c.drawImage(gs, x + ww / 2 - 14, y + hh / 2 - 12, 28, 28);
    }
    if (lit) for (const d of DECOR) {
      if (d.t !== 'lamp') continue;
      const X = d.x * T + 8, Y = d.y * T + 2;
      if (X < vx - 40 || X > vx + vw + 40 || Y < vy - 40 || Y > vy + vh + 50) continue;
      const fl = 0.94 + Math.sin(t / 90 + d.x) * 0.03 + (rain ? Math.sin(t / 37 + d.y) * 0.03 : 0);
      c.globalAlpha = lit * fl; c.drawImage(gs, X - 26, Y - 14, 52, 52);
      c.globalAlpha = lit * 0.55 * fl; c.drawImage(gs, X - 14, Y + 6, 28, 18);
    }
    if (lit) {
      const ph = BMAP.phare, lx = ph.x * T + ph.w * T / 2, ly = ph.y * T - 12;
      if (lx > vx - 260 && lx < vx + vw + 260) {
        const a = t / 1400, len = 230;
        const g = c.createRadialGradient(lx, ly, 2, lx, ly, len);
        g.addColorStop(0, 'rgba(255,240,170,.55)'); g.addColorStop(1, 'rgba(255,240,170,0)');
        c.globalAlpha = lit; c.fillStyle = g; c.beginPath(); c.moveTo(lx, ly); c.arc(lx, ly, len, a - 0.2, a + 0.2); c.closePath(); c.fill();
        c.drawImage(gs, lx - 20, ly - 20, 40, 40);
      }
    }
    c.restore(); c.globalAlpha = 1;
  }
  // pluie : traits obliques calculés (aucune allocation par image), petites éclaboussures
  if (rain) {
    const n = E.lowfx ? 70 : 150, H = vh + 30;
    c.strokeStyle = lit > 0.5 ? 'rgba(190,205,240,.45)' : 'rgba(225,235,250,.55)'; c.lineWidth = 0.7;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const sx = (i * 97.3) % (vw + 40), sp = 0.16 + ((i * 37) % 10) / 100;
      const yy = ((i * 53.7 + t * sp) % H) - 15, xx = sx - yy * 0.25 + ((vx * 0.6) % 40);
      c.moveTo(vx + xx, vy + yy); c.lineTo(vx + xx - 1.6, vy + yy + 6);
    }
    c.stroke();
    c.fillStyle = 'rgba(230,240,255,.5)';
    for (let i = 0; i < n / 3; i++) {
      const ph = ((t / 420 + i * 0.37) % 1);
      if (ph > 0.25) continue;
      const x = vx + (i * 71.3 + Math.floor(t / 420 + i * 0.37) * 31) % vw, y = vy + (i * 43.1 + Math.floor(t / 420 + i * 0.37) * 17) % vh;
      c.fillRect(x - ph * 6, y, 1, 1); c.fillRect(x + ph * 6, y, 1, 1);
    }
  }
}

// ---------- particules ----------
const PARTS = [];
function spawn(p) { if (PARTS.length < (E.lowfx ? 60 : 140)) PARTS.push(Object.assign({ vx: 0, vy: 0, life: 1000, age: 0, size: 1 }, p)); }
function updateParts(dt, view) {
  const season = Town.season;
  if (E.scene && E.scene.id === 'town') {
    // pas de papillons sous la pluie ni la nuit
    const kind = (E.env.weather === 'pluie' || lightAt(E.env.min).night > 0.4) ? 'none' : SEASONS[season].part;
    if (kind === 'leaf' && Math.random() < dt * 0.004) spawn({ kind, x: view.x + Math.random() * view.w, y: view.y - 4, vx: 0.012, vy: 0.02, life: 6000, col: SEASONS.automne.tree[(Math.random() * 3) | 0] });
    if (kind === 'petal' && Math.random() < dt * 0.003) spawn({ kind, x: view.x + Math.random() * view.w, y: view.y - 4, vx: 0.015, vy: 0.016, life: 7000, col: '#ffc4dd' });
    if (kind === 'butterfly' && Math.random() < dt * 0.0006) spawn({ kind, x: view.x + Math.random() * view.w, y: view.y + Math.random() * view.h, vx: 0.01, vy: 0, life: 9000, col: ['#ffd23f', '#ff7eb6', '#ffffff'][(Math.random() * 3) | 0] });
    if (kind === 'mist' && Math.random() < dt * 0.002) spawn({ kind, x: view.x + Math.random() * view.w, y: view.y + Math.random() * view.h, vx: 0.004, vy: -0.001, life: 4000, col: '#ffffff' });
  }
  for (let i = PARTS.length - 1; i >= 0; i--) {
    const p = PARTS[i];
    p.age += dt;
    if (p.age > p.life) { PARTS.splice(i, 1); continue; }
    if (p.kind === 'leaf' || p.kind === 'petal') { p.x += (p.vx + Math.sin(p.age / 400) * 0.02) * dt; p.y += p.vy * dt; }
    else if (p.kind === 'butterfly') { p.x += Math.sin(p.age / 700) * 0.03 * dt; p.y += Math.cos(p.age / 300) * 0.02 * dt; }
    else { p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt; }
  }
}
function drawParts(c, t) {
  for (const p of PARTS) {
    const a = 1 - p.age / p.life;
    if (p.kind === 'leaf' || p.kind === 'petal') { c.globalAlpha = Math.min(1, a * 2); px(c, Math.round(p.x), Math.round(p.y), 2, Math.sin(p.age / 150) > 0 ? 2 : 1, p.col); }
    else if (p.kind === 'butterfly') { const f = Math.sin(p.age / 60) > 0; px(c, Math.round(p.x) - (f ? 2 : 1), Math.round(p.y), f ? 2 : 1, 2, p.col); px(c, Math.round(p.x) + 1, Math.round(p.y), f ? 2 : 1, 2, p.col); px(c, Math.round(p.x), Math.round(p.y), 1, 2, '#333'); }
    else if (p.kind === 'mist') { c.globalAlpha = 0.08 * Math.sin(a * Math.PI); c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, 14, 0, 7); c.fill(); }
    else if (p.kind === 'dust') { c.globalAlpha = a * 0.7; px(c, Math.round(p.x), Math.round(p.y), p.size, p.size, p.col || '#e9dcc0'); }
    else if (p.kind === 'coin') { c.globalAlpha = Math.min(1, a * 3); px(c, Math.round(p.x), Math.round(p.y), 3, 3, '#f2c94c'); px(c, Math.round(p.x), Math.round(p.y), 1, 1, '#fff6c8'); px(c, Math.round(p.x) + 2, Math.round(p.y) + 2, 1, 1, '#b8860b'); }
    else if (p.kind === 'spark') { c.globalAlpha = a; px(c, Math.round(p.x), Math.round(p.y), 1, 1, p.col || '#fff'); }
    c.globalAlpha = 1;
  }
}

// ---------- moteur ----------
const E = {
  cv: null, ctx: null, S: 3, scene: null, t: 0, last: 0,
  player: { x: 5, y: 9, rx: 5 * T, ry: 9 * T, dir: 0, moving: false, t: 0, fx: 5, fy: 9, alt: 0, turn: 0, bumpCd: 0, pal: 'hero0' },
  npcs: [], pins: [], held: new Set(), order: [], forSale: new Set(),
  env: { min: 600, weather: 'clair' }, lowfx: false,
  isBlocked: () => false, onDoor: null, onTalk: null, onStep: null, onLocation: null, onInspect: null,
};
E.light = lightAt;
const DIRS = [[0, 1], [0, -1], [-1, 0], [1, 0]];
const DIRKEYS = ['down', 'up', 'left', 'right'];

E.init = function (canvas) {
  E.cv = canvas; E.ctx = canvas.getContext('2d');
  const resize = () => {
    const w = canvas.clientWidth || 288, h = canvas.clientHeight || 192;
    // au téléphone on zoome : au moins 1,7 px d'écran par pixel de jeu, 288 px de large au maximum
    VW = Math.round(Math.max(176, Math.min(288, w / 1.7)));
    VH = Math.round(Math.max(120, Math.min(MH * T, VW * h / w)));
    const S = Math.max(2, Math.min(8, w * (window.devicePixelRatio || 1) / VW));
    if (Math.abs(S - E.S) > 0.01 || canvas.width !== Math.round(VW * S) || canvas.height !== Math.round(VH * S)) { E.S = S; canvas.width = Math.round(VW * S); canvas.height = Math.round(VH * S); E.vig = null; }
  };
  E.resizeObs = new ResizeObserver(resize); E.resizeObs.observe(canvas); resize();
  if (!Town.base) Town.build('hiver');
  E.scene = Town.scene();
  requestAnimationFrame(E.loop);
};

E.zoom = 0;
E.zoomIn = () => { E.zoom = performance.now(); };
E.setSeason = s => { if (s !== Town.season) Town.build(s); };
E.setScene = (scene, x, y, dir, npcs) => {
  E.scene = scene;
  const scr = E.cv && E.cv.parentElement; if (scr) scr.classList.toggle('tilt', scene.id === 'town');
  const p = E.player;
  Object.assign(p, { x, y, rx: x * T, ry: y * T, moving: false, t: 0, dec: null, e: 0 });
  E.cam = null; E.auto = null; E.zoom = 0;
  if (dir != null) p.dir = dir;
  E.npcs = npcs || [];
};

E.npcAt = (x, y) => E.npcs.find(n => n.visible !== false && n.x === x && n.y === y);
E.solid = (x, y) => E.scene.isSolid(x, y) || !!E.npcAt(x, y);
E.facing = () => { const [dx, dy] = DIRS[E.player.dir]; return [E.player.x + dx, E.player.y + dy]; };

E.press = k => { if (DIRKEYS.includes(k)) { E.auto = null; E.order = E.order.filter(o => o !== k); E.order.push(k); E.player.turnHeld = 0; } E.held.add(k); };
E.release = k => { E.held.delete(k); E.order = E.order.filter(o => o !== k); };
E.clearInput = () => { E.held.clear(); E.order = []; E.auto = null; };

// ---------- toucher pour se déplacer : chemin le plus court (parcours en largeur sur les cases) ----------
// Toucher une porte (ou un bâtiment) : on y va et on entre. Un PNJ ou un objet : on s'en approche et on interagit.
E.auto = null;
E.goTo = function (tx, ty, tries = 0) {
  const sc = E.scene, p = E.player, tx0 = tx, ty0 = ty;
  if (!sc || tx < 0 || ty < 0 || tx >= sc.w || ty >= sc.h) return false;
  const anyDoor = (x, y) => [0, 1, 2, 3].some(d => sc.door(x, y, d));
  let doorKey = anyDoor(tx, ty) ? tx + ',' + ty : null;
  if (!doorKey && sc.id === 'town' && typeof BUILDINGS !== 'undefined') {
    const b = BUILDINGS.find(b => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h);
    const k = b && Object.keys(DOORS).find(k => DOORS[k] === b.id);
    if (k) doorKey = k;
  }
  // un PNJ est dessiné une case au-dessus de ses pieds : on accepte le toucher sur sa tête
  const npc = !doorKey && (E.npcAt(tx, ty) || E.npcAt(tx, ty + 1));
  if (npc) { tx = npc.x; ty = npc.y; }
  const solidT = !doorKey && E.solid(tx, ty);
  if (!doorKey && !solidT && tx === p.x && ty === p.y) return false;
  const W = sc.w, start = p.y * W + p.x, prev = new Map([[start, -1]]), q = [start];
  let goal = null;
  for (let qi = 0; qi < q.length && qi < 6000 && !goal; qi++) {
    const cur = q[qi], cx = cur % W, cy = (cur / W) | 0;
    for (let d = 0; d < 4; d++) {
      const nx = cx + DIRS[d][0], ny = cy + DIRS[d][1], key = ny * W + nx;
      if (doorKey && nx + ',' + ny === doorKey && sc.door(nx, ny, d)) { goal = { at: cur, last: d, door: true }; break; }
      if (solidT && nx === tx && ny === ty) { goal = { at: cur, face: d, act: true }; break; }
      if (prev.has(key) || nx < 0 || ny < 0 || nx >= W || ny >= sc.h) continue;
      if (sc.door(nx, ny, d) || E.solid(nx, ny)) continue;
      prev.set(key, cur);
      if (!doorKey && !solidT && nx === tx && ny === ty) { goal = { at: key }; break; }
      q.push(key);
    }
  }
  if (!goal) { FX.bump(); return false; }
  const steps = [];
  for (let k = goal.at; prev.get(k) !== -1; k = prev.get(k)) {
    const pk = prev.get(k), dx = (k % W) - (pk % W), dy = ((k / W) | 0) - ((pk / W) | 0);
    steps.unshift(DIRS.findIndex(v => v[0] === dx && v[1] === dy));
  }
  if (goal.door) steps.push(goal.last);
  E.order = [];
  E.auto = { steps, face: goal.face, act: goal.act, run: steps.length > 9, tx, ty, t0: E.t, goal: [tx0, ty0], tries };
  return true;
};
// chemin de case en case pour un PNJ (sans passer par les portes ; les passants ne bloquent pas le calcul)
E.path = function (fx, fy, tx, ty) {
  const sc = E.scene, W = sc.w;
  if (fx === tx && fy === ty) return [];
  const start = fy * W + fx, goal = ty * W + tx, prev = new Map([[start, -1]]), q = [start];
  for (let qi = 0; qi < q.length && qi < 4000; qi++) {
    const cur = q[qi];
    if (cur === goal) break;
    const cx = cur % W, cy = (cur / W) | 0;
    for (let d = 0; d < 4; d++) {
      const nx = cx + DIRS[d][0], ny = cy + DIRS[d][1], key = ny * W + nx;
      if (prev.has(key) || sc.isSolid(nx, ny) || sc.door(nx, ny, 1)) continue;
      prev.set(key, cur); q.push(key);
    }
  }
  if (!prev.has(goal)) return null;
  const steps = [];
  for (let k = goal; prev.get(k) !== -1; k = prev.get(k)) {
    const pk = prev.get(k), dx = (k % W) - (pk % W), dy = ((k / W) | 0) - ((pk / W) | 0);
    steps.unshift(DIRS.findIndex(v => v[0] === dx && v[1] === dy));
  }
  return steps;
};
// envoie un PNJ vers une case ; il y marche tout seul, puis flâne autour
E.sendNpc = function (n, tx, ty) {
  const steps = E.path(n.x, n.y, tx, ty);
  if (!steps) return false;
  n.route = steps; n.goal = [tx, ty]; n.wait = 0;
  return true;
};
const wantKey = () => E.order[E.order.length - 1] || (E.auto && E.auto.steps.length ? DIRKEYS[E.auto.steps[0]] : null);

function startMove(p, d, carry, fromRest) {
  const [dx, dy] = DIRS[d];
  const nx = p.x + dx, ny = p.y + dy;
  const door = E.scene.door(nx, ny, d);
  if (door) { E.clearInput(); E.zoomIn(); FX.door(); E.onDoor && E.onDoor(door); return false; }
  if (E.solid(nx, ny)) {
    if (p.bumpCd <= 0) { FX.bump(); p.bumpCd = 380; p.squash = 120; }
    return false;
  }
  p.fx = p.x; p.fy = p.y; p.x = nx; p.y = ny; p.moving = true; p.t = carry || 0; p.alt ^= 1;
  if (typeof Snd !== 'undefined') Snd.sfx('step', E.scene.id === 'int');
  // démarrage depuis l'arrêt : légère accélération ; sinon vitesse constante d'une case à l'autre
  p.easeIn = !!fromRest; p.dec = null; p.e = 0;
  return true;
}

// progression visuelle d'un pas (0 → 1) : accélération au départ, décélération uniforme à l'arrêt
function stepEase(p) {
  if (p.dec) { const u = Math.min(1, p.dec.u); return p.dec.e0 + p.dec.r * (2 * u - u * u); }
  const t = Math.min(1, p.t);
  if (!p.easeIn) return t;
  // accélération uniforme sur la première moitié de case, puis vitesse de croisière (pas d'à-coup)
  const tr = t * 1.25; return tr < 0.5 ? tr * tr : tr - 0.25;
}

E.update = function (dt) {
  const p = E.player;
  const busy = E.isBlocked();
  const run = E.held.has('b') || !!(E.auto && E.auto.run && !E.order.length);
  // un pas réussi consomme une étape du trajet automatique ; un pas bloqué l'annule
  const go = (d, carry, rest) => {
    const auto = !E.order.length && E.auto;
    const ok = startMove(p, d, carry, rest);
    if (auto && E.auto) {
      if (ok) E.auto.steps.shift();
      else { // un passant barre la route : on recalcule le chemin (3 essais)
        const a = E.auto; E.auto = null;
        if (a.tries < 3) E.goTo(a.goal[0], a.goal[1], a.tries + 1);
      }
    }
    return ok;
  };
  const dur = run ? 110 : 180;
  p.bumpCd -= dt; if (p.squash) p.squash = Math.max(0, p.squash - dt);
  if (p.moving) {
    const k0 = wantKey();
    // touche relâchée en cours de pas : on finit la case en ralentissant au lieu de s'arrêter net
    if (!k0 && !p.dec && p.t >= 0.3 && p.t < 0.9) { const e0 = stepEase(p); p.dec = { e0, r: 1 - e0, u: 0 }; }
    if (p.dec) {
      p.dec.u += dt / (dur * 2 * Math.max(0.05, p.dec.r));
      if (k0 && p.dec.u < 1) { // nouvelle pression pendant le freinage : on repart
        const e = stepEase(p); p.dec = null; p.easeIn = false; p.t = e;
      } else if (p.dec.u >= 1) p.t = 1;
    } else p.t += dt / (dur * (p.easeIn ? 1.25 : 1));
    if (p.t >= 1) {
      const carry = p.dec ? 0 : p.t - 1;
      p.moving = false; p.dec = null; p.rx = p.x * T; p.ry = p.y * T; p.e = 0;
      if (run) for (let i = 0; i < 2; i++) spawn({ kind: 'dust', x: p.rx + 6 + Math.random() * 4, y: p.ry + 16, vx: (Math.random() - 0.5) * 0.02, vy: -0.01, life: 300, size: 2 });
      const sc = E.scene;
      E.onStep && E.onStep(p.x, p.y);
      const k = wantKey();
      if (k && !busy && E.scene === sc) { p.dir = DIRKEYS.indexOf(k); go(p.dir, Math.min(carry, 0.5)); }
    }
    if (p.moving) {
      const e = p.e = stepEase(p);
      p.rx = (p.fx + (p.x - p.fx) * e) * T; p.ry = (p.fy + (p.y - p.fy) * e) * T;
    }
  }
  if (!p.moving && !busy) {
    const k = wantKey();
    if (k) {
      const d = DIRKEYS.indexOf(k);
      if (!E.order.length) { p.dir = d; go(d, 0, true); }
      else if (d !== p.dir && !p.turnHeld) { p.dir = d; p.turnHeld = 1; p.turn = 70; }
      else if (p.turn > 0) p.turn -= dt;
      else go(d, 0, true);
    } else if (E.auto) {
      // arrivé : on se tourne vers la cible et on interagit
      const a = E.auto; E.auto = null;
      if (a.face != null) p.dir = a.face;
      if (a.act && window.press) window.press('a');
    }
  }
  // PNJ
  for (const n of E.npcs) {
    if (n.moving) {
      n.t += dt / (n.dur || 260);
      if (n.t >= 1) { n.moving = false; n.e = 0; n.rx = n.x * T; n.ry = n.y * T; }
      else { const e = n.e = n.t * n.t * (3 - 2 * n.t); n.rx = (n.fx + (n.x - n.fx) * e) * T; n.ry = (n.fy + (n.y - n.fy) * e) * T; }
    } else if (n.route && n.route.length && !busy) {
      // routine : un pas vers la destination ; si quelqu'un barre la route, on patiente puis on recalcule
      const d = n.route[0], nx = n.x + DIRS[d][0], ny = n.y + DIRS[d][1];
      if (E.solid(nx, ny) || (p.x === nx && p.y === ny)) {
        n.wait += dt;
        if (n.wait > 900) { n.wait = 0; if (!E.sendNpc(n, n.goal[0], n.goal[1])) n.route = null; }
      } else {
        n.route.shift(); n.dir = d; n.wait = 0;
        Object.assign(n, { fx: n.x, fy: n.y, x: nx, y: ny, moving: true, t: 0, alt: n.alt ^ 1, dur: 300 });
        if (!n.route.length) { n.hx = nx; n.hy = ny; n.route = null; n.onArrive && n.onArrive(n); }
      }
    } else if (n.wander && !busy && Math.random() < dt * 0.0006) {
      const d = (Math.random() * 4) | 0; const [dx, dy] = DIRS[d];
      const nx = n.x + dx, ny = n.y + dy;
      n.dir = d;
      if (Math.abs(nx - n.hx) <= n.wander && Math.abs(ny - n.hy) <= n.wander && !E.solid(nx, ny) && !(p.x === nx && p.y === ny) && !E.scene.door(nx, ny, 1)) {
        Object.assign(n, { fx: n.x, fy: n.y, x: nx, y: ny, moving: true, t: 0, alt: n.alt ^ 1 });
      }
    }
  }
  const [fx, fy] = E.facing();
  E.onLocation && E.onLocation(E.scene.label ? E.scene.label(fx, fy, p.dir, p.x, p.y) : '');
};

E.interact = function () {
  if (E.player.moving) return;
  const [fx, fy] = E.facing();
  const door = E.scene.door(fx, fy, E.player.dir);
  if (door) { E.zoomIn(); FX.door(); return E.onDoor && E.onDoor(door); }
  const n = E.npcAt(fx, fy);
  if (n) { n.dir = [1, 0, 3, 2][E.player.dir]; FX.tick(); return E.onTalk && E.onTalk(n); }
  if (E.scene.inspect) return E.scene.inspect(fx, fy) || E.scene.inspect(E.player.x, E.player.y);
};

function frameOf(e) { return e.moving ? (e.t < 0.5 ? (e.alt ? 1 : 2) : 0) : 0; }
// Personnages LPC (Liberated Pixel Cup, CC-BY-SA 3.0 — voir assets/chars/CREDITS.csv) :
// planche de marche 4 directions × 9 images de 64 px, construite par tools/build_chars.py.
// Tant que l'image n'est pas chargée (ou si elle manque), on dessine la silhouette vectorielle.
const SPRITES = {};
const LPC_ROW = [2, 0, 1, 3]; // nos directions bas/haut/gauche/droite -> lignes LPC
// chargement progressif : d'abord les héros et les habitants, le reste quand le navigateur souffle
setTimeout(() => {
  ['hero0', 'hero1', 'hero2', 'dame', 'ado', 'vieux', 'fille', 'vendeur'].forEach(k => PALS[k] && spriteOf(k));
  const rest = Object.keys(PALS).filter(k => k !== 'me' && !SPRITES[k]);
  const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
  const next = () => { const k = rest.shift(); if (!k) return; spriteOf(k); idle(next); };
  idle(next);
  // décors des lieux (cafés, notaire…) préchargés en tâche de fond
  ['place', 'cafe', 'rue', 'salon', 'notaire', 'chantier', 'salins'].forEach((k, i) => setTimeout(() => { const im = new Image(); im.decoding = 'async'; im.src = 'assets/bg/' + k + '.webp'; }, 1500 + i * 400));
}, 0);
function spriteOf(key) {
  let im = SPRITES[key];
  if (!im) { im = SPRITES[key] = new Image(); im.decoding = 'async'; im.src = 'assets/chars/' + key + '.png'; }
  return im.complete && im.naturalWidth ? im : null;
}
// Chaque image utilisée est agrandie une fois au plus proche voisin (pixels nets) puis dessinée
// avec lissage : plus de pixels qui « dansent » quand le personnage se déplace d'un demi-pixel.
const FRAMES = new Map();
function frameCanvas(im, key, row, col) {
  const k = Math.max(2, Math.min(5, Math.ceil(E.S / 2)));
  const id = key + '|' + row + '|' + col + '|' + k;
  let cv = FRAMES.get(id);
  if (!cv) {
    if (FRAMES.size > 700) FRAMES.clear();
    cv = document.createElement('canvas'); cv.width = cv.height = 64 * k;
    const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(im, col * 64, row * 64, 64, 64, 0, 0, 64 * k, 64 * k);
    FRAMES.set(id, cv);
  }
  return cv;
}
let SHADOW = null;
function shadowSprite() {
  if (SHADOW) return SHADOW;
  SHADOW = document.createElement('canvas'); SHADOW.width = 64; SHADOW.height = 24;
  const x = SHADOW.getContext('2d'), g = x.createRadialGradient(32, 12, 2, 32, 12, 30);
  g.addColorStop(0, 'rgba(12,18,28,.42)'); g.addColorStop(0.6, 'rgba(12,18,28,.2)'); g.addColorStop(1, 'rgba(12,18,28,0)');
  x.fillStyle = g; x.save(); x.scale(1, 0.4); x.fillRect(0, -18, 64, 64); x.restore();
  return SHADOW;
}
function drawPerson(c, key, pal, X, Y, e, blink) {
  const sk = key === 'me' ? (E.player.pal || 'hero0') : key;
  const im = spriteOf(sk);
  if (!im) return drawChar(c, X, Y, pal, e.dir, frameOf(e), blink);
  // l'image de marche suit la distance parcourue : 8 images pour deux cases, sans glissement des pieds
  const prog = e.moving ? Math.min(e.e != null ? e.e : e.t || 0, 0.999) : 0;
  const col = e.moving ? 1 + Math.floor(((e.alt ? 1 : 0) + prog) * 4) % 8 : 0;
  const fr = frameCanvas(im, sk, LPC_ROW[e.dir], col);
  // ombre douce, un peu plus petite quand le pied est levé
  const lift = e.moving ? Math.abs(Math.sin(((e.alt ? 1 : 0) + prog) * Math.PI)) : 0;
  c.globalAlpha = 1 - lift * 0.15;
  c.drawImage(shadowSprite(), X + 8 - 6.5 + lift * 0.6, Y + 17.6, 13 - lift * 1.2, 3.6);
  c.globalAlpha = 1;
  // respiration discrète à l'arrêt (ancrée aux pieds)
  const h = e.moving ? 32 : 32 * (1 + Math.sin(E.t / 720 + (e.x || 0) * 1.7 + (e.y || 0)) * 0.012);
  const sm = c.imageSmoothingEnabled, q = c.imageSmoothingQuality;
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(fr, X - 8, Y + 19.3 - 31 * h / 32 - 0.7, 32, h);
  c.imageSmoothingEnabled = sm; c.imageSmoothingQuality = q;
}

E.render = function (dt) {
  const ctx = E.ctx, S = E.S, sc = E.scene, p = E.player, t = E.t;
  const sw = sc.w * T, sh = sc.h * T;
  // caméra qui suit en douceur, avec une légère avance dans le sens de la marche
  const [ldx, ldy] = DIRS[p.dir], lead = p.moving ? 10 : 0;
  const tx = p.rx + 8 + ldx * lead, ty = p.ry + 8 + ldy * lead;
  if (!E.cam || E.cam.sc !== sc) E.cam = { sc, x: tx, y: ty };
  const kf = 1 - Math.exp(-dt / 110);
  E.cam.x += (tx - E.cam.x) * kf; E.cam.y += (ty - E.cam.y) * kf;
  // le joueur ne sort jamais d'une zone centrale, même en courant
  E.cam.x = Math.max(p.rx + 8 - 28, Math.min(p.rx + 8 + 28, E.cam.x));
  E.cam.y = Math.max(p.ry + 8 - 22, Math.min(p.ry + 8 + 22, E.cam.y));
  let camX = sw <= VW ? (sw - VW) / 2 : Math.max(0, Math.min(sw - VW, E.cam.x - VW / 2));
  let camY = sh <= VH ? (sh - VH) / 2 : Math.max(0, Math.min(sh - VH, E.cam.y - VH / 2));
  const [sx, sy] = FX.offset(dt);
  camX += sx; camY += sy;
  const view = { x: camX, y: camY, w: VW, h: VH };
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = sc.bg || '#000'; ctx.fillRect(0, 0, W, H);
  // petit zoom cinématique en passant une porte
  let Z = 1;
  if (E.zoom) { const k = Math.min(1, (performance.now() - E.zoom) / 260); Z = 1 + 0.12 * k * k; if (k >= 1 && performance.now() - E.zoom > 900) E.zoom = 0; }
  ctx.setTransform(S * Z, 0, 0, S * Z, -camX * S * Z - (Z - 1) * W / 2, -camY * S * Z - (Z - 1) * H / 2);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  // décor fixe (peint en 3×) : seulement la partie visible
  const vx = Math.max(0, Math.floor(camX) - 1), vy = Math.max(0, Math.floor(camY) - 1);
  const vw = Math.min(sw - vx, VW + 3), vh = Math.min(sh - vy, VH + 3);
  if (vw > 0 && vh > 0) ctx.drawImage(sc.base, vx * R, vy * R, vw * R, vh * R, vx, vy, vw, vh);
  sc.under && sc.under(ctx, t, view);
  // trajet du toucher-pour-se-déplacer : pointillés et cible
  if (E.auto && E.auto.steps.length) {
    let x = p.x, y = p.y;
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    E.auto.steps.forEach((d, i) => {
      x += DIRS[d][0]; y += DIRS[d][1];
      const pulse = 0.6 + 0.4 * Math.sin(t / 160 - i * 0.6);
      ctx.globalAlpha = 0.35 + 0.45 * pulse; ctx.beginPath(); ctx.arc(x * T + 8, y * T + 9, 1.3, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
    const r = 4 + Math.sin(t / 200) * 1.2;
    ctx.strokeStyle = 'rgba(242,201,76,.9)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(E.auto.tx * T + 8, E.auto.ty * T + 10, r + 2, r, 0, 0, 7); ctx.stroke();
  }
  // personnages, triés par profondeur
  const ents = [...E.npcs.filter(n => n.visible !== false), p].sort((a, b) => a.ry - b.ry);
  const blinkOn = ((t / 3200) % 1) > 0.965;
  for (const e of ents) {
    const key = e === p ? p.pal : e.pal, pal = PALS[key] || PALS.vendeur;
    const X = e.rx, Y = e.ry - 4;
    if (e === p && p.squash) { ctx.save(); ctx.translate(X + 8, Y + 20); ctx.scale(1.06, 0.94); drawPerson(ctx, key, pal, -8, -20, e, false); ctx.restore(); }
    else drawPerson(ctx, key, pal, X, Y, e, blinkOn && !e.moving);
    if (e.mark || e.emote) {
      const ch = e.emote || '!';
      const bx = X + 8, by = Y - 13 + Math.sin(t / 150) * 0.8;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2d3b55'; ctx.lineWidth = 0.8;
      rrect(ctx, bx - 5, by - 5, 10, 9, 3); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx - 1.5, by + 4); ctx.lineTo(bx, by + 6.5); ctx.lineTo(bx + 1.5, by + 4); ctx.fill();
      ctx.fillStyle = ch === '!' ? '#d63a3a' : '#2d3b55';
      ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(ch, bx, by);
    }
  }
  // repères d'événements de quartier (rumeur au café, nouveau panneau)
  if (sc.id === 'town' && E.pins) for (const pin of E.pins) {
    const bx = pin.x * T + 8, by = pin.y * T + 2 + Math.sin(t / 180) * 1.5;
    ctx.fillStyle = '#f2c94c'; ctx.strokeStyle = '#2d3b55'; ctx.lineWidth = 0.8;
    rrect(ctx, bx - 5, by - 5, 10, 10, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2d3b55'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', bx, by + 0.5);
  }
  // effets au-dessus : particules, nuages, ambiance
  drawParts(ctx, t);
  sc.over && sc.over(ctx, t, view);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // étalonnage : lumière chaude en haut à gauche, fraîcheur en bas à droite
  if (!E.vig || E.vig.w !== W || E.vig.id !== sc.id) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.64);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, sc.id === 'town' ? 'rgba(10,10,30,.26)' : 'rgba(0,0,0,.5)');
    const l = ctx.createLinearGradient(0, 0, W, H);
    l.addColorStop(0, 'rgba(255,214,150,.22)'); l.addColorStop(0.5, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(60,70,160,.16)');
    E.vig = { g, l, w: W, id: sc.id };
  }
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = E.vig.l; ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.fillStyle = E.vig.g; ctx.fillRect(0, 0, W, H);
  if (E.fadeA > 0) { ctx.fillStyle = `rgba(10,8,16,${E.fadeA})`; ctx.fillRect(0, 0, W, H); }
  E.view = { x: camX, y: camY };
};

E.loop = function (now) {
  const dt = Math.min(50, E.last ? now - E.last : 16);
  E.last = now; E.t += dt;
  FX.pollPad(k => window.press && window.press(k), k => window.release && window.release(k));
  E.update(dt);
  E.onFrame && E.onFrame(dt);
  updateParts(dt, E.view ? { x: E.view.x, y: E.view.y, w: VW, h: VH } : { x: 0, y: 0, w: VW, h: VH });
  const r0 = performance.now();
  E.render(dt);
  perf(dt, performance.now() - r0);
  requestAnimationFrame(E.loop);
};

// mesure des performances : compteur (?fps dans l'adresse) et allègement automatique des effets
const PERF = { n: 0, acc: 0, ren: 0, low: 0, fps: 60, el: null };
function perf(dt, ren) {
  PERF.n++; PERF.acc += dt; PERF.ren += ren;
  if (PERF.acc < 1000) return;
  PERF.fps = PERF.n * 1000 / PERF.acc;
  const ms = PERF.ms = PERF.ren / PERF.n;
  // sous 40 images/s pendant 3 s d'affilée (onglet visible) : moins de particules, pas de brume
  if (!document.hidden && PERF.fps < 40) { if (++PERF.low >= 3 && !E.lowfx) E.lowfx = true; } else PERF.low = 0;
  if (E.showFps) {
    if (!PERF.el) { PERF.el = document.createElement('div'); PERF.el.className = 'fps'; document.body.appendChild(PERF.el); }
    PERF.el.textContent = `${PERF.fps.toFixed(0)} i/s · rendu ${ms.toFixed(1)} ms${E.lowfx ? ' · éco' : ''}`;
  }
  PERF.n = 0; PERF.acc = 0; PERF.ren = 0;
}
E.perf = PERF;
E.showFps = /[?&]fps\b/.test(location.search);

E.addNpc = function (o) {
  const n = Object.assign({ dir: 0, alt: 0, moving: false, wander: 0, t: 0 }, o);
  n.rx = n.x * T; n.ry = n.y * T; n.hx = n.x; n.hy = n.y; n.fx = n.x; n.fy = n.y;
  E.npcs.push(n); return n;
};

// Déplacement scripté d'un PNJ (scènes)
E.walkNpc = function (n, path) {
  return new Promise(res => {
    let i = 0;
    const tick = () => {
      if (n.moving) return requestAnimationFrame(tick);
      if (i >= path.length) return res();
      const [dx, dy] = path[i++];
      n.dir = DIRS.findIndex(d => d[0] === dx && d[1] === dy);
      Object.assign(n, { fx: n.x, fy: n.y, x: n.x + dx, y: n.y + dy, moving: true, t: 0, alt: n.alt ^ 1, dur: 200 });
      requestAnimationFrame(tick);
    };
    tick();
  });
};

// Pièces qui jaillissent (gain d'argent), étincelles
E.burst = (kind, n = 10) => {
  const p = E.player;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    spawn({ kind, x: p.rx + 7, y: p.ry - 2, vx: Math.cos(a) * 0.05, vy: -0.08 - Math.random() * 0.06, g: 0.00035, life: 900, col: '#fff7c0' });
  }
};

// Fondu au noir entre deux scènes (porte, entrée dans un bien)
E.fadeA = 0;
E.transition = fn => new Promise(res => {
  const anim = (to, ms) => new Promise(r => {
    const from = E.fadeA, t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / ms); E.fadeA = from + (to - from) * k; if (k < 1) requestAnimationFrame(step); else r(); };
    requestAnimationFrame(step);
  });
  (async () => { await anim(1, 220); await fn(); E.vig = null; await anim(0, 260); res(); })();
});
