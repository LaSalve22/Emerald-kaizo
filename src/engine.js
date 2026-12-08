// Moteur : carte, tuiles et sprites procéduraux, rendu, déplacements, entrées.
const T = 16, VW = 240, VH = 160, MW = 48, MH = 40;
const TILE = { GRASS: 0, ROAD: 1, SAND: 2, WATER: 3, TREE: 4, FLOWER: 5, QUAY: 6, HEDGE: 7 };

const BUILDINGS = [
  { id: 'home', name: 'Coloc Greenbull (chez toi)', x: 3, y: 5, w: 5, h: 4, door: 2, roof: '#b5523b', icon: 'home' },
  { id: 'greenbull', name: 'Incubateur Greenbull', x: 12, y: 3, w: 10, h: 6, door: 5, roof: '#1f6f5c', style: 'modern', icon: 'gb' },
  { id: 'mairie', name: 'Mairie, service urbanisme', x: 26, y: 3, w: 10, h: 6, door: 5, roof: '#47587a', style: 'mairie', icon: 'mairie' },
  { id: 'p_pins', name: 'Villa du chemin des Pins', x: 40, y: 5, w: 5, h: 4, door: 2, roof: '#9c4f2e' },
  { id: 'port', name: 'Agence du Port', x: 3, y: 14, w: 6, h: 5, door: 3, roof: '#2a6fb0', icon: 'agence' },
  { id: 'p_studio', name: 'Immeuble rue des Mouettes', x: 12, y: 12, w: 5, h: 7, door: 2, roof: '#7b6d8d', style: 'immeuble' },
  { id: 'cafe', name: 'Café du Commerce', x: 18, y: 14, w: 5, h: 5, door: 2, roof: '#a83232', style: 'store', icon: 'cafe' },
  { id: 'express', name: 'Immo Express', x: 26, y: 14, w: 5, h: 5, door: 2, roof: '#e08a1e', icon: 'agence' },
  { id: 'banque', name: "Crédit d'Oriane", x: 32, y: 13, w: 5, h: 6, door: 2, roof: '#34495e', style: 'banque', icon: 'banque' },
  { id: 'p_four', name: 'Maison de ville rue du Four', x: 40, y: 13, w: 4, h: 6, door: 1, roof: '#8e5a3c', style: 'immeuble' },
  { id: 'notaire', name: 'Étude de Maître Tardieu', x: 3, y: 22, w: 5, h: 6, door: 2, roof: '#5d4037', icon: 'notaire' },
  { id: 'compta', name: 'Cabinet Bilan, expert-comptable', x: 12, y: 23, w: 4, h: 5, door: 1, roof: '#6c3483', icon: 'compta' },
  { id: 'boulangerie', name: 'Boulangerie Fournil', x: 17, y: 23, w: 5, h: 5, door: 2, roof: '#c98f12', style: 'store', icon: 'pain' },
  { id: 'p_arcades', name: 'Résidence Les Arcades', x: 26, y: 21, w: 7, h: 7, door: 3, roof: '#a0603a', style: 'immeuble' },
  { id: 'brico', name: 'Brico Sud, matériaux et artisans', x: 33, y: 23, w: 4, h: 5, door: 1, roof: '#c0392b', icon: 'brico' },
  { id: 'p_pons', name: 'Maison Veuve Pons', x: 40, y: 23, w: 5, h: 5, door: 2, roof: '#6b6b5b', style: 'vieille' },
  { id: 's_a', name: 'Maison du quai Ouest', x: 3, y: 32, w: 5, h: 4, door: 2, roof: '#b0703a' },
  { id: 's_b', name: 'Maison des Tamaris', x: 12, y: 32, w: 5, h: 4, door: 2, roof: '#7a8a5a' },
  { id: 'eglise', name: 'Église Saint-Ondin (monument historique)', x: 17, y: 30, w: 6, h: 6, door: 3, roof: '#7d7d7d', style: 'eglise', noEnter: true },
  { id: 's_c', name: 'Maison de la Marine', x: 26, y: 32, w: 5, h: 4, door: 2, roof: '#9a5a6a' },
  { id: 'capitainerie', name: 'Capitainerie', x: 32, y: 32, w: 5, h: 4, door: 2, roof: '#2c6e91', noEnter: true },
  { id: 's_d', name: 'Maison du quai Est', x: 40, y: 32, w: 5, h: 4, door: 2, roof: '#6a7a9a' },
];
const BMAP = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));

// ---------- génération de la carte ----------
function rnd(seed) { let s = seed; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; }
const MAP = [];
const SOLID = [];
const DOORS = {};
(function buildMap() {
  const r = rnd(7);
  for (let y = 0; y < MH; y++) { MAP.push(new Array(MW).fill(TILE.GRASS)); SOLID.push(new Array(MW).fill(false)); }
  const set = (x, y, t) => { if (x >= 0 && y >= 0 && x < MW && y < MH) MAP[y][x] = t; };
  for (const yy of [9, 19, 20, 28]) for (let x = 2; x <= 45; x++) set(x, yy, TILE.ROAD);
  for (const xx of [10, 24, 38]) for (let y = 2; y <= 36; y++) set(xx, y, TILE.ROAD);
  for (let x = 0; x < MW; x++) { set(x, 36, TILE.QUAY); set(x, 37, TILE.SAND); set(x, 38, TILE.WATER); set(x, 39, TILE.WATER); }
  for (let y = 0; y < 36; y++) for (const x of [0, 1, 46, 47]) set(x, y, TILE.TREE);
  for (let x = 0; x < MW; x++) { set(x, 0, TILE.TREE); set(x, 1, TILE.TREE); }
  const occupied = (x, y) => BUILDINGS.some(b => x >= b.x - 1 && x <= b.x + b.w && y >= b.y - 1 && y <= b.y + b.h);
  for (let y = 2; y < 36; y++) for (let x = 2; x < 46; x++) {
    if (MAP[y][x] !== TILE.GRASS || occupied(x, y)) continue;
    const nearRoad = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => MAP[y + dy] && MAP[y + dy][x + dx] === TILE.ROAD);
    const v = r();
    if (!nearRoad && v < 0.1) set(x, y, TILE.TREE);
    else if (v > 0.9) set(x, y, TILE.FLOWER);
  }
  // jardin de la villa des Pins
  for (let x = 39; x <= 45; x++) { set(x, 2, TILE.FLOWER); }
  for (const [x, y] of [[39, 3], [45, 3], [39, 6], [45, 6]]) set(x, y, TILE.TREE);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = MAP[y][x];
    SOLID[y][x] = t === TILE.TREE || t === TILE.WATER || t === TILE.HEDGE;
  }
  for (const b of BUILDINGS) {
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) SOLID[y][x] = true;
    DOORS[(b.x + b.door) + ',' + (b.y + b.h - 1)] = b.id;
  }
})();

// ---------- dessin ----------
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}
function px(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }

function drawTile(c, t, X, Y, x, y, frame) {
  const r = rnd(x * 97 + y * 31 + 3);
  if (t === TILE.WATER) {
    px(c, X, Y, T, T, '#3d8fd1');
    const o = (frame + x * 3 + y) % 8;
    px(c, X + o, Y + 4, 5, 1, '#8cc8f0'); px(c, X + ((o + 7) % 12), Y + 11, 4, 1, '#8cc8f0');
    return;
  }
  if (t === TILE.ROAD) {
    px(c, X, Y, T, T, '#cdb68c');
    c.fillStyle = '#b99f73';
    for (let i = 0; i < 4; i++) c.fillRect(X + ((i * 5 + (y % 2) * 3) % 16), Y + i * 4, 1, 3);
    px(c, X, Y + 7, T, 1, '#bfa77d');
    return;
  }
  if (t === TILE.SAND) { px(c, X, Y, T, T, '#ead9a0'); for (let i = 0; i < 5; i++) px(c, X + (r() * 15 | 0), Y + (r() * 15 | 0), 1, 1, '#d4bf80'); return; }
  if (t === TILE.QUAY) { px(c, X, Y, T, T, '#a9a9a2'); px(c, X, Y, T, 1, '#c9c9c2'); px(c, X + (y % 2 ? 4 : 11), Y, 1, T, '#8f8f88'); px(c, X, Y + 8, T, 1, '#8f8f88'); return; }
  // herbe
  px(c, X, Y, T, T, '#6cbd4d');
  for (let i = 0; i < 6; i++) { const a = r() * 14 | 0, b = r() * 14 | 0; px(c, X + a, Y + b, 1, 2, '#58a63c'); }
  if (t === TILE.FLOWER) {
    const cols = ['#f25c54', '#f7d154', '#ffffff', '#c06cf0'];
    for (let i = 0; i < 3; i++) { const a = 2 + (r() * 11 | 0), b = 2 + (r() * 11 | 0); px(c, X + a, Y + b, 2, 2, cols[(r() * 4) | 0]); px(c, X + a, Y + b + 2, 1, 1, '#3f8a2b'); }
  }
  if (t === TILE.TREE) {
    px(c, X + 6, Y + 10, 4, 5, '#7a4b28');
    c.fillStyle = '#2f7d32'; c.beginPath(); c.arc(X + 8, Y + 7, 7, 0, 7); c.fill();
    c.fillStyle = '#3f9a3c'; c.beginPath(); c.arc(X + 7, Y + 6, 5, 0, 7); c.fill();
    px(c, X + 5, Y + 3, 2, 2, '#62b85a');
    px(c, X + 3, Y + 14, 10, 1, 'rgba(0,0,0,.18)');
  }
}

const ICONS = {
  home: (c, x, y) => { px(c, x + 2, y + 4, 8, 5, '#fff'); px(c, x + 1, y + 3, 10, 1, '#fff'); px(c, x + 3, y + 2, 6, 1, '#fff'); px(c, x + 5, y + 6, 2, 3, '#b5523b'); },
  gb: (c, x, y) => { px(c, x + 1, y + 2, 2, 2, '#f2c94c'); px(c, x + 9, y + 2, 2, 2, '#f2c94c'); px(c, x + 3, y + 3, 6, 5, '#f2c94c'); px(c, x + 4, y + 8, 4, 1, '#f2c94c'); },
  mairie: (c, x, y) => { px(c, x + 2, y + 2, 3, 6, '#2b4ea2'); px(c, x + 5, y + 2, 3, 6, '#fff'); px(c, x + 8, y + 2, 3, 6, '#d63a3a'); },
  agence: (c, x, y) => { px(c, x + 3, y + 1, 1, 9, '#fff'); px(c, x + 4, y + 2, 6, 4, '#fff'); px(c, x + 5, y + 3, 4, 2, '#d63a3a'); },
  cafe: (c, x, y) => { px(c, x + 2, y + 3, 6, 5, '#fff'); px(c, x + 8, y + 4, 2, 2, '#fff'); px(c, x + 3, y + 8, 5, 1, '#fff'); },
  banque: (c, x, y) => { px(c, x + 2, y + 2, 8, 1, '#f2c94c'); for (let i = 0; i < 3; i++) px(c, x + 3 + i * 3, y + 3, 1, 5, '#f2c94c'); px(c, x + 2, y + 8, 8, 1, '#f2c94c'); },
  notaire: (c, x, y) => { px(c, x + 3, y + 1, 6, 8, '#fff'); for (let i = 0; i < 3; i++) px(c, x + 4, y + 3 + i * 2, 4, 1, '#5d4037'); },
  compta: (c, x, y) => { px(c, x + 2, y + 2, 8, 7, '#fff'); px(c, x + 3, y + 3, 6, 2, '#6c3483'); px(c, x + 3, y + 6, 2, 2, '#6c3483'); px(c, x + 6, y + 6, 2, 2, '#6c3483'); },
  pain: (c, x, y) => { c.fillStyle = '#f2c94c'; c.beginPath(); c.ellipse(x + 6, y + 5, 5, 3, -0.4, 0, 7); c.fill(); px(c, x + 4, y + 4, 1, 1, '#a0601a'); px(c, x + 7, y + 3, 1, 1, '#a0601a'); },
  brico: (c, x, y) => { px(c, x + 2, y + 2, 7, 3, '#ddd'); px(c, x + 5, y + 5, 2, 5, '#8a5a2a'); },
};

function drawBuilding(c, b) {
  const X = b.x * T, Y = b.y * T, W = b.w * T, H = b.h * T;
  const wallRows = b.style === 'immeuble' ? b.h - 1 : b.style === 'eglise' ? 3 : 2;
  const roofH = H - wallRows * T;
  const wall = b.style === 'modern' ? '#a6d6df' : b.style === 'vieille' ? '#d8cbb0' : b.style === 'mairie' ? '#efe4cc' : '#f3e7cb';
  // ombre portée
  px(c, X + 3, Y + H - 2, W, 3, 'rgba(0,0,0,.2)');
  // toit
  px(c, X, Y, W, roofH, b.roof);
  for (let yy = 3; yy < roofH; yy += 4) px(c, X, Y + yy, W, 1, shade(b.roof, -0.18));
  px(c, X, Y, W, 2, shade(b.roof, 0.25));
  px(c, X - 1, Y + roofH - 2, W + 2, 2, shade(b.roof, -0.35));
  if (b.style === 'vieille') for (let i = 0; i < 6; i++) px(c, X + 4 + i * 11 % (W - 6), Y + 4 + (i * 7) % (roofH - 6), 3, 2, '#55554a');
  // murs
  px(c, X, Y + roofH, W, H - roofH, wall);
  px(c, X, Y + roofH, W, 1, shade(wall, -0.2));
  px(c, X, Y + H - 2, W, 2, shade(wall, -0.25));
  const doorX = X + b.door * T, doorY = Y + H - T;
  for (let row = 0; row < wallRows; row++) {
    const wy = Y + roofH + row * T;
    for (let col = 0; col < b.w; col++) {
      const wx = X + col * T;
      if (col === b.door && row === wallRows - 1) continue;
      if (col === b.door && row === wallRows - 2 && b.icon) continue;
      if (b.style === 'modern') { px(c, wx + 1, wy + 2, 14, 12, '#5fa8c4'); px(c, wx + 2, wy + 3, 4, 10, '#8fd0e6'); px(c, wx + 8, wy + 2, 1, 12, '#3d7f97'); continue; }
      if (b.style === 'eglise') { if (col % 2 === 1) { px(c, wx + 5, wy + 2, 6, 11, '#5a5a6a'); px(c, wx + 6, wy + 3, 4, 4, '#c94f4f'); px(c, wx + 6, wy + 7, 4, 4, '#4f7fc9'); } continue; }
      px(c, wx + 3, wy + 3, 10, 9, '#5a4a3a');
      px(c, wx + 4, wy + 4, 8, 7, b.style === 'vieille' ? '#7d8a8f' : '#9fd1ea');
      px(c, wx + 4, wy + 4, 3, 3, '#d6eef9');
      px(c, wx + 7, wy + 4, 1, 7, '#5a4a3a');
      if (b.style === 'vieille') { px(c, wx + 2, wy + 3, 1, 9, '#6b8e5a'); px(c, wx + 13, wy + 3, 1, 9, '#6b8e5a'); }
    }
  }
  if (b.style === 'store') { for (let i = 0; i < b.w * 4; i++) px(c, X + i * 4, Y + roofH, 4, 5, i % 2 ? '#fff' : b.roof); }
  // porte
  px(c, doorX + 3, doorY + 2, 10, 14, '#4a2f1d');
  px(c, doorX + 4, doorY + 3, 8, 13, b.style === 'modern' ? '#2f7f6a' : '#7b4a2a');
  px(c, doorX + 10, doorY + 9, 1, 2, '#f2c94c');
  px(c, doorX + 2, doorY + 15, 12, 1, '#8a8a82');
  if (b.icon) {
    const sx = doorX + 2, sy = doorY - T + 3;
    px(c, sx - 1, sy - 1, 14, 12, '#2a2a2a');
    px(c, sx, sy, 12, 10, b.style === 'modern' ? '#1f6f5c' : shade(b.roof, -0.2));
    ICONS[b.icon](c, sx, sy);
  }
  if (b.style === 'mairie') {
    px(c, X + W / 2 - 1, Y - 12, 1, 14, '#555');
    px(c, X + W / 2, Y - 12, 4, 5, '#2b4ea2'); px(c, X + W / 2 + 4, Y - 12, 4, 5, '#fff'); px(c, X + W / 2 + 8, Y - 12, 4, 5, '#d63a3a');
    c.fillStyle = '#fff'; c.beginPath(); c.arc(X + W / 2, Y + 14, 6, 0, 7); c.fill();
    px(c, X + W / 2, Y + 10, 1, 4, '#333'); px(c, X + W / 2, Y + 14, 3, 1, '#333');
  }
  if (b.style === 'eglise') {
    const cx = X + W / 2;
    c.fillStyle = '#6a6a6a'; c.beginPath(); c.moveTo(cx - 10, Y + 6); c.lineTo(cx, Y - 26); c.lineTo(cx + 10, Y + 6); c.fill();
    px(c, cx - 1, Y - 34, 2, 9, '#d4af37'); px(c, cx - 4, Y - 31, 8, 2, '#d4af37');
  }
  if (b.style === 'modern') { px(c, X + 4, Y + 4, W - 8, 8, '#174f42'); px(c, X + 8, Y + 6, 60, 4, '#f2c94c'); }
}

function drawSign(c, b) { // panneau « À VENDRE »
  const X = (b.x + b.door - 1) * T + 2, Y = (b.y + b.h - 1) * T + 1;
  px(c, X + 5, Y + 6, 2, 9, '#6b4a2a');
  px(c, X, Y, 12, 8, '#fff'); px(c, X, Y, 12, 8, '#d63a3a'); px(c, X + 1, Y + 1, 10, 6, '#fff');
  px(c, X + 2, Y + 2, 8, 1, '#d63a3a'); px(c, X + 2, Y + 4, 6, 1, '#d63a3a');
}

// Personnage 16×16 : pal = palette, dir = 0 bas 1 haut 2 gauche 3 droite, step = 0/1
function drawChar(c, X, Y, pal, dir, step) {
  const o = 'rgba(20,16,24,.9)';
  const legOff = step ? 1 : 0;
  px(c, X + 3, Y + 14, 10, 2, 'rgba(0,0,0,.22)');
  // contour
  px(c, X + 3, Y, 10, 8, o); px(c, X + 2, Y + 7, 12, 6, o); px(c, X + 4, Y + 12, 8, 3, o);
  // jambes
  if (dir < 2) {
    px(c, X + 5, Y + 11, 2, 3 - (step ? 1 : 0), pal.pants); px(c, X + 9, Y + 11, 2, 3 - (step ? 0 : 1), pal.pants);
    px(c, X + 5, Y + 14 - (step ? 1 : 0), 2, 1, pal.shoes); px(c, X + 9, Y + 14 - (step ? 0 : 1), 2, 1, pal.shoes);
  } else {
    px(c, X + 6 - legOff, Y + 11, 2, 3, pal.pants); px(c, X + 8 + legOff, Y + 11, 2, 3, shade(pal.pants, -0.2));
    px(c, X + 6 - legOff, Y + 14, 2, 1, pal.shoes); px(c, X + 8 + legOff, Y + 14, 2, 1, pal.shoes);
  }
  // corps
  px(c, X + 4, Y + 7, 8, 5, pal.shirt);
  px(c, X + 4, Y + 7, 8, 1, shade(pal.shirt, 0.2));
  if (dir < 2) { px(c, X + 3, Y + 8, 1, 3, pal.shirt); px(c, X + 12, Y + 8, 1, 3, pal.shirt); px(c, X + 3, Y + 11, 1, 1, pal.skin); px(c, X + 12, Y + 11, 1, 1, pal.skin); }
  else { const ax = dir === 2 ? 7 : 8; px(c, X + ax, Y + 8 + (step ? 1 : 0), 1, 3, shade(pal.shirt, -0.15)); }
  if (pal.acc && dir === 0) px(c, X + 7, Y + 8, 2, 3, pal.acc); // cravate / badge
  // tête
  px(c, X + 4, Y + 1, 8, 6, pal.skin);
  px(c, X + 4, Y, 8, 2, pal.hair);
  if (dir === 1) px(c, X + 4, Y + 1, 8, 6, pal.hair);
  else if (dir === 0) { px(c, X + 4, Y + 1, 1, 3, pal.hair); px(c, X + 11, Y + 1, 1, 3, pal.hair); px(c, X + 6, Y + 4, 1, 1, '#1a1a1a'); px(c, X + 9, Y + 4, 1, 1, '#1a1a1a'); px(c, X + 7, Y + 6, 2, 1, shade(pal.skin, -0.2)); }
  else if (dir === 2) { px(c, X + 9, Y + 1, 3, 4, pal.hair); px(c, X + 5, Y + 4, 1, 1, '#1a1a1a'); }
  else { px(c, X + 4, Y + 1, 3, 4, pal.hair); px(c, X + 10, Y + 4, 1, 1, '#1a1a1a'); }
  if (pal.long && dir !== 0) px(c, X + 4, Y + 5, 8, 3, pal.hair);
  if (pal.long && dir === 0) { px(c, X + 3, Y + 2, 1, 5, pal.hair); px(c, X + 12, Y + 2, 1, 5, pal.hair); }
}

// Portrait agrandi pour les écrans de duel
function charCanvas(palKey, dir = 0, scale = 4) {
  const cv = document.createElement('canvas');
  cv.width = 16 * scale; cv.height = 16 * scale;
  const tmp = document.createElement('canvas'); tmp.width = 16; tmp.height = 16;
  drawChar(tmp.getContext('2d'), 0, 0, PALS[palKey] || PALS.vendeur, dir, 0);
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(tmp, 0, 0, 16 * scale, 16 * scale);
  return cv;
}

// ---------- état du monde ----------
const E = {
  cv: null, ctx: null, base: null, frame: 0,
  player: { x: 5, y: 9, px: 5 * T, py: 9 * T, dir: 0, moving: false, step: 0, pal: 'hero0' },
  npcs: [],
  held: new Set(),
  forSale: new Set(),
  isBlocked: () => false, onDoor: null, onTalk: null, onStep: null, onLocation: null,
};

E.init = function (canvas) {
  E.cv = canvas; E.ctx = canvas.getContext('2d'); E.ctx.imageSmoothingEnabled = false;
  E.base = document.createElement('canvas'); E.base.width = MW * T; E.base.height = MH * T;
  const c = E.base.getContext('2d');
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) drawTile(c, MAP[y][x], x * T, y * T, x, y, 0);
  for (const b of BUILDINGS) drawBuilding(c, b);
  requestAnimationFrame(E.loop);
};

E.npcAt = (x, y) => E.npcs.find(n => n.visible !== false && n.x === x && n.y === y);
E.solid = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || SOLID[y][x] || !!E.npcAt(x, y) || (E.player.x === x && E.player.y === y);
const DIRS = [[0, 1], [0, -1], [-1, 0], [1, 0]];

E.facing = () => { const [dx, dy] = DIRS[E.player.dir]; return [E.player.x + dx, E.player.y + dy]; };

E.update = function () {
  const p = E.player;
  const busy = E.isBlocked();
  const run = E.held.has('b');
  if (p.moving) {
    const sp = run ? 4 : 2;
    const tx = p.x * T, ty = p.y * T;
    p.px += Math.sign(tx - p.px) * Math.min(sp, Math.abs(tx - p.px));
    p.py += Math.sign(ty - p.py) * Math.min(sp, Math.abs(ty - p.py));
    if (p.px === tx && p.py === ty) { p.moving = false; E.onStep && E.onStep(p.x, p.y); }
  }
  if (!p.moving && !busy) {
    const order = ['down', 'up', 'left', 'right'];
    const k = [...E.held].reverse().find(h => order.includes(h));
    if (k) {
      const d = order.indexOf(k);
      p.dir = d;
      const [dx, dy] = DIRS[d];
      const nx = p.x + dx, ny = p.y + dy;
      const door = DOORS[nx + ',' + ny];
      if (door && d === 1) { E.held.delete(k); E.onDoor && E.onDoor(door); }
      else if (!E.solid(nx, ny)) { p.x = nx; p.y = ny; p.moving = true; p.step ^= 1; }
    }
  }
  // PNJ qui flânent
  for (const n of E.npcs) {
    if (n.moving) {
      const tx = n.x * T, ty = n.y * T;
      n.px += Math.sign(tx - n.px); n.py += Math.sign(ty - n.py);
      if (n.px === tx && n.py === ty) n.moving = false;
    } else if (n.wander && !busy && Math.random() < 0.008) {
      const d = (Math.random() * 4) | 0; const [dx, dy] = DIRS[d];
      const nx = n.x + dx, ny = n.y + dy;
      n.dir = d;
      if (Math.abs(nx - n.hx) <= n.wander && Math.abs(ny - n.hy) <= n.wander && !E.solid(nx, ny) && !DOORS[nx + ',' + ny]) { n.x = nx; n.y = ny; n.moving = true; n.step ^= 1; }
    }
  }
  // libellé du lieu devant soi
  const [fx, fy] = E.facing();
  E.onLocation && E.onLocation(p.dir === 1 ? DOORS[fx + ',' + fy] : null);
};

E.interact = function () {
  if (E.player.moving) return;
  const [fx, fy] = E.facing();
  const door = DOORS[fx + ',' + fy];
  if (door) return E.onDoor && E.onDoor(door);
  const n = E.npcAt(fx, fy);
  if (n) { n.dir = [1, 0, 3, 2][E.player.dir]; return E.onTalk && E.onTalk(n); }
};

E.render = function () {
  const c = E.ctx, p = E.player;
  const cx = Math.max(0, Math.min(MW * T - VW, p.px + 8 - VW / 2));
  const cy = Math.max(0, Math.min(MH * T - VH, p.py + 8 - VH / 2));
  c.drawImage(E.base, cx | 0, cy | 0, VW, VH, 0, 0, VW, VH);
  // eau animée
  const f = (E.frame / 20) | 0;
  for (let y = 38; y < MH; y++) for (let x = (cx / T) | 0; x <= ((cx + VW) / T | 0) && x < MW; x++) {
    const X = x * T - cx, Y = y * T - cy;
    if (Y > VH || Y < -T) continue;
    drawTile(c, TILE.WATER, Math.round(X), Math.round(Y), x, y, f);
  }
  for (const id of E.forSale) { const b = BMAP[id]; c.save(); c.translate(-Math.round(cx), -Math.round(cy)); drawSign(c, b); c.restore(); }
  const ents = [...E.npcs.filter(n => n.visible !== false), p].sort((a, b) => a.py - b.py);
  for (const e of ents) {
    const pal = PALS[e.pal] || PALS.vendeur;
    const walking = e.moving ? e.step : 0;
    drawChar(c, Math.round(e.px - cx), Math.round(e.py - cy - 3), pal, e.dir, walking);
    if (e.mark) { px(c, Math.round(e.px - cx) + 6, Math.round(e.py - cy) - 13, 4, 7, '#f2c94c'); px(c, Math.round(e.px - cx) + 7, Math.round(e.py - cy) - 12, 2, 3, '#b03030'); px(c, Math.round(e.px - cx) + 7, Math.round(e.py - cy) - 8, 2, 1, '#b03030'); }
  }
};

E.loop = function () {
  E.frame++;
  E.update();
  E.render();
  requestAnimationFrame(E.loop);
};

E.addNpc = function (o) {
  const n = Object.assign({ dir: 0, step: 0, moving: false, wander: 0 }, o);
  n.px = n.x * T; n.py = n.y * T; n.hx = n.x; n.hy = n.y;
  E.npcs.push(n); return n;
};

// Déplacement scripté d'un PNJ vers une case (pour les scènes)
E.walkNpc = function (n, path) {
  return new Promise(res => {
    let i = 0;
    const tick = () => {
      if (n.moving) return requestAnimationFrame(tick);
      if (i >= path.length) return res();
      const [dx, dy] = path[i++];
      n.dir = DIRS.findIndex(d => d[0] === dx && d[1] === dy);
      n.x += dx; n.y += dy; n.moving = true; n.step ^= 1;
      requestAnimationFrame(tick);
    };
    tick();
  });
};
