// Lot 3 sur iPhone simulé : heure du jour, nuit et lumières, météo, routines des habitants,
// événements de quartier (rumeur, vide-maison), écran titre animé, migration, performances.
// Lancer : node tests/lot3.js [dossier-captures]
const { chromium, devices } = require('playwright');
const path = require('path');
const out = process.argv[2] || '.';
const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
const shot = (p, n) => p.screenshot({ path: path.join(out, n) });

(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  const fail = m => { console.log('ÉCHEC :', m, errs); process.exit(1); };
  await p.goto(url);
  await p.waitForTimeout(600);
  await p.tap('text=Nouvelle partie'); await p.waitForTimeout(300);
  await p.fill('#nm', 'Ondine'); await p.tap('.go');
  for (let i = 0; i < 10; i++) { await p.tap('.ab .a'); await p.waitForTimeout(110); }
  await p.waitForTimeout(400);

  // 1. horloge : avance en ville, s'arrête pendant un dialogue, repart à 8 h le lendemain
  const m0 = await p.evaluate(() => G.s.min);
  await p.waitForTimeout(2000);
  const m1 = await p.evaluate(() => G.s.min);
  console.log('horloge :', m0.toFixed(1), '→', m1.toFixed(1), '· HUD :', await p.textContent('#hud'));
  if (!(m1 - m0 > 3 && m1 - m0 < 8)) fail('horloge qui n\'avance pas au bon rythme');
  p.evaluate(() => { UI.say('Test', 'Pause'); });
  await p.waitForTimeout(300);
  const m2 = await p.evaluate(() => G.s.min); await p.waitForTimeout(1200);
  const m3 = await p.evaluate(() => G.s.min);
  if (Math.abs(m3 - m2) > 0.01) fail('horloge qui tourne pendant un dialogue');
  await p.tap('.dlg'); await p.waitForTimeout(300);
  await p.evaluate(async () => { const s0 = UI.say; UI.say = async () => {}; G.s.min = 900; await G.advance(1); UI.say = s0; });
  if (await p.evaluate(() => Math.floor(G.s.min)) !== 480) fail('le jour suivant ne commence pas à 8 h');

  // 2. météo stable pour un même jour
  const w = await p.evaluate(() => [G.weather(40), G.weather(40), G.weather(41), [...Array(120)].map((_, i) => G.weather(i)).reduce((a, x) => (a[x] = (a[x] || 0) + 1, a), {})]);
  console.log('météo :', JSON.stringify(w));
  if (w[0] !== w[1]) fail('météo instable');
  if (!w[3].pluie || !w[3].clair) fail('météo sans variété');

  // 3. routines : à 7 h 30 Mme Fourcade est chez elle, à 12 h elle marche jusqu'à la boulangerie
  await p.evaluate(() => { G.s.min = 420; spawnTownsfolk(); });
  const home = await p.evaluate(() => { const n = E.npcs.find(n => n.ri === 0); return { vis: n.visible, act: n.act }; });
  if (home.vis !== false) fail('Mme Fourcade dehors en pleine nuit : ' + JSON.stringify(home));
  await p.evaluate(() => { G.s.min = 700; E.env.min = 700; });
  let arrived = null;
  for (let i = 0; i < 80 && !arrived; i++) {
    await p.waitForTimeout(250);
    arrived = await p.evaluate(() => { const n = E.npcs.find(n => n.ri === 0); return n.visible && !n.route && !n.moving && n.act === 'pain' ? [n.x, n.y] : null; });
  }
  console.log('Mme Fourcade arrivée à la boulangerie :', arrived);
  if (!arrived) fail('routine non suivie');
  const tgt = await p.evaluate(() => spotOf('boulangerie', 1));
  if (Math.abs(arrived[0] - tgt[0]) + Math.abs(arrived[1] - tgt[1]) > 2) fail('mauvaise destination');
  const line = await p.evaluate(async () => { let t = ''; const s0 = UI.say; UI.say = async (w, x) => { t = w + ' : ' + x; }; await talk(E.npcs.find(n => n.ri === 0)); UI.say = s0; return t; });
  console.log('réplique de routine :', line);
  if (!/pain|boulang|tradition/i.test(line)) fail('réplique hors contexte');
  // toutes les destinations de routine sont atteignables
  const bad = await p.evaluate(() => { const r = []; ROUTINES.forEach(R => R.slots.forEach(sl => { const [x, y] = spotOf(sl[1], sl[2]); if (!E.path(5, 9, x, y)) r.push(R.name + ' ' + sl[1]); })); return r; });
  if (bad.length) fail('destinations inaccessibles : ' + bad);

  // 4. nuit : lumières des lampadaires (pixels plus clairs près d'un lampadaire que dans la rue sombre)
  await p.evaluate(() => { G.s.min = 1380; E.env.min = 1380; E.env.weather = 'clair'; G.s.sleepAsk = G.s.day; E.setScene(Town.scene(), 9, 12, 1, E.npcs); });
  await p.waitForTimeout(600);
  const lum = await p.evaluate(() => {
    const c = E.ctx, S = E.S, v = E.view, L = (x, y) => { const d = c.getImageData(Math.round((x - v.x) * S), Math.round((y - v.y) * S), 1, 1).data; return d[0] + d[1] + d[2]; };
    return { lamp: L(9 * 16 + 8, 10 * 16 + 10), dark: L(9 * 16 + 8 + 60, 10 * 16 + 40), night: E.light(1380).night };
  });
  console.log('nuit :', JSON.stringify(lum));
  if (!(lum.lamp > lum.dark + 60)) fail('pas de halo de lampadaire la nuit');
  await shot(p, 'l3-01-nuit.png');
  await p.evaluate(() => { G.s.min = 1100; E.env.min = 1100; });
  await p.waitForTimeout(300); await shot(p, 'l3-02-soir.png');
  await p.evaluate(() => { G.s.min = 600; E.env.min = 600; E.env.weather = 'pluie'; G.weather = () => E.env.weather; });
  await p.waitForTimeout(300); await shot(p, 'l3-03-pluie.png');
  await p.evaluate(() => { G.s.min = 520; E.env.min = 520; E.env.weather = 'brume'; E.setScene(Town.scene(), 20, 36, 0, E.npcs); });
  await p.waitForTimeout(500); await shot(p, 'l3-04-brume.png');

  // 5. performances : nuit + pluie ajoutent moins de 3 ms de rendu par image
  // (Chromium sans carte graphique plafonne les images/s : on mesure le temps de rendu du jeu)
  await p.evaluate(() => { FX.prefs.weather = false; E.lowfx = false; });
  await p.waitForTimeout(2300);
  const base = await p.evaluate(() => E.perf.ms);
  await p.evaluate(() => { FX.prefs.weather = true; G.s.min = 1380; E.env.min = 1380; E.env.weather = 'pluie'; E.lowfx = false; });
  await p.waitForTimeout(2300);
  const ms = await p.evaluate(() => E.perf.ms);
  console.log('rendu sans effets :', base.toFixed(2), 'ms · nuit + pluie :', ms.toFixed(2), 'ms ·', (await p.evaluate(() => E.perf.fps)).toFixed(0), 'i/s');
  if (ms > base + 3) fail('effets trop coûteux');

  // 6. rumeur au café : le bien passe en vendeur pressé, noté au journal, plancher plus bas
  const rum = await p.evaluate(async () => {
    G.s.ev = null; G.s.day = Math.max(G.s.day, 5);
    const ev = G.quartier('rumeur');
    const s0 = UI.say; let said = ''; UI.say = async (w, t) => { said += t; };
    const ch0 = UI.choose; let first = true;
    UI.choose = async (q, opts) => { if (!first) return -1; first = false; return opts.findIndex(o => o && (o.label || o).toString().includes('rumeurs')); };
    await PLACES.cafe();
    UI.say = s0; UI.choose = ch0;
    return { id: ev.id, rumor: G.s.props[ev.id].rumor, said, log: G.s.journal[0].t, heard: G.s.ev.heard };
  });
  console.log('rumeur :', JSON.stringify(rum));
  if (!rum.rumor || !/Rumeur/.test(rum.log) || !rum.heard) fail('rumeur sans effet');

  // 7. vide-maison : PNJ marqué, chiner donne XP et un tuyau
  const vide = await p.evaluate(async () => {
    G.s.ev = null; G.quartier('vide'); E.setScene(Town.scene(), 20, 30, 0, E.npcs); spawnEventNpc();
    const n = E.npcs.find(n => n.id === 'vide');
    const xp0 = G.s.xp, s0 = UI.say, c0 = UI.choose; UI.say = async () => {}; UI.choose = async () => 0;
    await talk(n); UI.say = s0; UI.choose = c0;
    return { found: !!n, done: G.s.ev.done, xp: G.s.xp - xp0, mark: n.mark };
  });
  console.log('vide-maison :', JSON.stringify(vide));
  if (!vide.found || !vide.done || vide.xp < 10) fail('vide-maison');

  // 8. coucher à 22 h : SMS de Marc, retour à la coloc, jour suivant
  const d0 = await p.evaluate(() => { G.s.min = 1318; G.s.sleepAsk = -1; E.env.weather = 'clair'; return G.s.day; });
  await p.waitForSelector('.dlg', { timeout: 4000 }).catch(() => fail('pas de SMS de coucher'));
  await shot(p, 'l3-05-coucher.png');
  await p.tap('.dlg'); await p.waitForTimeout(250); await p.tap('.dlg').catch(() => {}); await p.waitForTimeout(400);
  await p.tap('.choose .it[data-i="0"]'); await p.waitForTimeout(1500);
  for (let i = 0; i < 6 && await p.$('.dlg'); i++) { await p.tap('.dlg').catch(() => {}); await p.waitForTimeout(250); }
  const after = await p.evaluate(() => ({ day: G.s.day, min: Math.floor(G.s.min), x: E.player.x, y: E.player.y }));
  console.log('après la nuit :', JSON.stringify(after));
  if (after.day !== d0 + 1 || after.min < 480 || after.min > 490) fail('coucher');

  // 9. ancienne sauvegarde sans heure : migrée
  const mig = await p.evaluate(() => { const s = JSON.parse(JSON.stringify(G.s)); delete s.min; delete s.ev; const k = G.s; G.s = s; G.migrate(); const r = [G.s.min, G.s.ev]; G.s = k; return r; });
  if (mig[0] !== 480 || mig[1] !== null) fail('migration ' + mig);
  // 9b. voyage rapide vers ses biens depuis le plan et depuis « Mes biens »
  const ops = await p.evaluate(() => {
    const ids = Object.keys(G.s.props).filter(k => PROPS[k] && ['listed', 'hidden'].includes(G.s.props[k].status)).slice(0, 2);
    Object.assign(G.s.props[ids[0]], { status: 'compromis', deal: G.s.props[ids[0]].ask, c: { fin: { status: 'pending' }, conds: [] } }); Object.assign(G.s.props[ids[1]], { status: 'accord', deal: G.s.props[ids[1]].ask });
    E.setScene(Town.scene(), 5, 9, 0, E.npcs);
    G.s.min = 600; E.env.min = 600; G.s.sleepAsk = G.s.day;
    G.run(panelCarte);
    return ids.map(k => [k, PDEF(k).building]);
  });
  await p.waitForTimeout(600);
  const btns = await p.$$eval('.goto [data-go]', l => l.map(b => b.innerText.replace(/\s+/g, ' ')));
  console.log('raccourcis du plan :', btns);
  if (btns.length !== 2) fail('liste des biens sur le plan');
  await shot(p, 'l3-07-plan.png');
  await p.tap(`.goto [data-go="${ops[0][0]}"]`); await p.waitForTimeout(1400);
  const t1 = await p.evaluate(b => { const [x, y] = spotOf(b, 0); return { at: E.player.x === x && E.player.y === y, min: G.s.min, panel: !!document.querySelector('.panel .carte'), menu: !!document.querySelector('.choose, .dlg') }; }, ops[0][1]);
  console.log('voyage par la liste :', JSON.stringify(t1));
  if (!t1.at || t1.min < 605 || t1.panel || !t1.menu) fail('voyage rapide (liste)');
  await shot(p, 'l3-08-arrivee.png');
  await p.evaluate(() => { UI.stack.slice().reverse().forEach(l => l.el.remove()); UI.stack.length = 0; document.querySelectorAll('.scene').forEach(x => x.remove()); G.busy = 0; E.setScene(Town.scene(), 5, 9, 0, E.npcs); G.run(panelCarte); });
  await p.waitForTimeout(600);
  // toucher le rond jaune du second bien sur l'image du plan
  await p.evaluate(b => {
    const img = document.querySelector('.carte'), r = img.getBoundingClientRect(), B = BMAP[b], k = 760 / (MW * 16);
    const x = r.left + (B.x + B.w / 2) * 16 * k * r.width / 760, y = r.top + (B.y + B.h / 2) * 16 * k * r.width / 760;
    img.dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y, bubbles: true }));
  }, ops[1][1]);
  await p.waitForTimeout(1400);
  const t2 = await p.evaluate(b => { const [x, y] = spotOf(b, 0); return E.player.x === x && E.player.y === y; }, ops[1][1]);
  console.log('voyage par le rond jaune :', t2);
  if (!t2) fail('voyage rapide (rond jaune)');
  await p.evaluate(() => { UI.stack.slice().reverse().forEach(l => l.el.remove()); UI.stack.length = 0; document.querySelectorAll('.scene').forEach(x => x.remove()); G.busy = 0; E.setScene(Town.scene(), 5, 9, 0, E.npcs); G.run(panelOps); });
  await p.waitForTimeout(500);
  await p.tap(`.card2 [data-go="${ops[0][0]}"]`); await p.waitForTimeout(1400);
  const t3 = await p.evaluate(b => { const [x, y] = spotOf(b, 0); return E.player.x === x && E.player.y === y; }, ops[0][1]);
  console.log('voyage depuis Mes biens :', t3);
  if (!t3) fail('voyage rapide (Mes biens)');
  await p.evaluate(() => { UI.stack.slice().reverse().forEach(l => l.el.remove()); UI.stack.length = 0; document.querySelectorAll('.scene').forEach(x => x.remove()); G.busy = 0; });

  await p.evaluate(() => G.save());
  await p.waitForTimeout(300);

  // 10. écran titre animé, carte « Continuer » avec les bonnes données
  await p.reload(); await p.waitForTimeout(1500);
  const card = await p.evaluate(() => { const c = document.querySelector('.tcard'); return c && c.innerText.replace(/\s+/g, ' '); });
  console.log('carte Continuer :', card);
  if (!card || !/Ondine/.test(card) || !/niveau/.test(card) || !/€/.test(card)) fail('carte Continuer');
  const moving = await p.evaluate(async () => { const a = document.querySelector('.tbg').style.transform; await new Promise(r => setTimeout(r, 600)); return a !== document.querySelector('.tbg').style.transform; });
  if (!moving) fail('titre figé');
  await shot(p, 'l3-06-titre.png');
  await p.tap('.tcard'); await p.waitForTimeout(800);
  if (await p.$('.title')) fail('le titre ne se ferme pas');
  if (errs.length) fail('erreurs JS');
  console.log('lot3 OK');
  await b.close();
})();
