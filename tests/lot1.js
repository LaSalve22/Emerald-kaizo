// Lot 1 sur iPhone simulé : son débloqué au premier toucher, tutoriel, toucher-pour-aller jusqu'à
// l'incubateur, célébration, effets de négociation, emplacements de sauvegarde.
// Lancer : node tests/lot1.js [dossier-captures]
const { chromium, devices } = require('playwright');
const path = require('path');
const out = process.argv[2] || '.';
const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
const shot = (p, n) => p.screenshot({ path: path.join(out, n) });

(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  const fail = m => { console.log('ÉCHEC :', m, errs); process.exit(1); };
  await p.goto(url);
  await p.waitForTimeout(700);
  await p.tap('text=Nouvelle partie');
  await p.waitForTimeout(400);
  const audio = await p.evaluate(() => ({ ctx: !!Snd.ctx, state: Snd.ctx && Snd.ctx.state }));
  console.log('audio après le premier toucher :', audio);
  if (!audio.ctx) fail('pas de contexte audio');
  await p.fill('#nm', 'Tactile');
  await p.tap('.go');
  for (let i = 0; i < 12; i++) { await p.tap('.ab .a'); await p.waitForTimeout(120); }
  await p.waitForTimeout(600);
  const music = await p.evaluate(() => Snd.cur && Snd.cur.name);
  console.log('musique :', music);
  const t1 = await p.evaluate(() => ({ tuto: G.s.tuto, txt: document.querySelector('.tuto') && document.querySelector('.tuto').innerText, spot: !!document.querySelector('.dpad.tspot') }));
  console.log('tutoriel :', t1);
  if (t1.tuto !== 0 || !t1.spot) fail('tutoriel absent');
  await shot(p, 'l1-01-tuto.png');
  // toucher une case de la carte à 4 cases du joueur
  const tapTile = async (tx, ty) => {
    const pt = await p.evaluate(([tx, ty]) => { const r = E.cv.getBoundingClientRect(); return { x: r.left + ((tx + 0.5) * T - E.view.x) / VW * r.width, y: r.top + ((ty + 0.5) * T - E.view.y) / VH * r.height }; }, [tx, ty]);
    await p.touchscreen.tap(pt.x, pt.y);
  };
  const start = await p.evaluate(() => [E.player.x, E.player.y]);
  const target = await p.evaluate(() => { const p = E.player; for (const [dx, dy] of [[4, 0], [-4, 0], [0, 3], [0, -3], [3, 2]]) if (!E.solid(p.x + dx, p.y + dy)) return [p.x + dx, p.y + dy]; return null; });
  await tapTile(...target);
  await p.waitForTimeout(150);
  await shot(p, 'l1-02-chemin.png');
  await p.waitForTimeout(1800);
  const pos = await p.evaluate(() => [E.player.x, E.player.y, G.s.tuto]);
  console.log('toucher-pour-aller :', start, '→', target, '=', pos);
  if (pos[0] !== target[0] || pos[1] !== target[1]) fail('le personnage n\'est pas arrivé');
  // toucher l'incubateur : on y va et on entre tout seul
  await p.evaluate(() => { const b = BMAP.greenbull; E.view && 0; Object.assign(E.player, { x: b.x + b.door + 3, y: b.y + b.h + 4, rx: (b.x + b.door + 3) * T, ry: (b.y + b.h + 4) * T, moving: false }); E.cam = null; });
  await p.waitForTimeout(400);
  const gb = await p.evaluate(() => { const b = BMAP.greenbull; return [b.x + b.door, b.y + b.h - 2]; });
  await tapTile(...gb);
  await p.waitForTimeout(3500);
  const inside = await p.evaluate(() => ({ scene: !!document.querySelector('.scene'), dlg: !!document.querySelector('.dlg'), m1: G.s.missions.m1 }));
  console.log('entrée dans l\'incubateur :', inside);
  if (!inside.scene && inside.m1 === 'active') fail('pas entré dans l\'incubateur');
  await shot(p, 'l1-03-incubateur.png');
  for (let i = 0; i < 14; i++) { await p.tap('.ab .a').catch(() => {}); await p.waitForTimeout(200); }
  await p.waitForTimeout(500);
  console.log('tutoriel fini :', await p.evaluate(() => G.s.tuto), '· musique :', await p.evaluate(() => Snd.cur && Snd.cur.name));
  // célébration
  await p.evaluate(() => { UI.celebrate({ stamp: 'SIGNÉ', title: 'Compromis signé', sub: 'Studio rue Basse', amount: 92000, color: '#2e7d4f' }); });
  await p.waitForTimeout(2300);
  const amt = await p.evaluate(() => document.querySelector('.celeb .ca').textContent);
  console.log('montant célébré :', JSON.stringify(amt));
  if (!/92 000 €/.test(amt)) fail('compteur faux');
  await shot(p, 'l1-04-celebration.png');
  await p.waitForTimeout(1600);
  if (await p.evaluate(() => !!document.querySelector('.celeb'))) fail('célébration non fermée');
  // négociation : chiffres flottants et bannière
  await p.evaluate(() => {
    UI.stack.length = 0; document.querySelectorAll('.dlg,.choose').forEach(x => x.remove());
    window.__scr = battleScreen('M. Aubert', 'vieux', 'Résistance', 'Tactile', 'Crédibilité', 'salon');
    __scr.set(80, 100, 'Tour 2/7'); setTimeout(() => { __scr.hit('opp', 31, true); __scr.banner('Argument décisif !'); __scr.set(45, 100); }, 50);
  });
  await p.waitForTimeout(380);
  await shot(p, 'l1-05-nego.png');
  const nego = await p.evaluate(() => ({ f: document.querySelector('.bfloat') && document.querySelector('.bfloat').textContent, ban: !!document.querySelector('.bban'), mus: Snd.cur && Snd.cur.name }));
  console.log('négociation :', nego);
  if (nego.f !== '−31' || !nego.ban) fail('effets de négociation absents');
  await p.evaluate(() => __scr.close());
  // emplacements : sauvegarde dans l'emplacement 1, nouvelle partie dans le 2
  await p.evaluate(async () => { await G.saveManual(); });
  await p.reload(); await p.waitForTimeout(800);
  await p.tap('[data-a="new"]'); await p.waitForTimeout(300);
  const slotMenu = await p.evaluate(() => [...document.querySelectorAll('.choose .it')].map(x => x.innerText.replace(/\s+/g, ' ')));
  console.log('choix d\'emplacement :', slotMenu);
  await p.tap('.choose .it[data-i="1"]'); await p.waitForTimeout(300);
  await p.fill('#nm', 'Second'); await p.tap('.go');
  for (let i = 0; i < 4; i++) { await p.tap('.ab .a'); await p.waitForTimeout(120); }
  await p.evaluate(async () => { await G.saveManual(); });
  await p.reload(); await p.waitForTimeout(800);
  const title = await p.evaluate(() => [...document.querySelectorAll('.tbtn button')].map(x => x.innerText.replace(/\s+/g, ' ')));
  console.log('écran titre :', title);
  await shot(p, 'l1-06-titre.png');
  if (title.length !== 3 || !/Second/.test(title[0]) || !/Tactile/.test(title[1])) fail('emplacements incorrects');
  // options : son et texte
  await p.tap('[data-a="cont"][data-s="1"]'); await p.waitForTimeout(500);
  await p.evaluate(() => { panelOptions(); });
  await p.waitForTimeout(300);
  await shot(p, 'l1-07-options.png');
  console.log(errs.join('\n') || 'aucune erreur');
  if (errs.length) process.exit(1);
  console.log('OK');
  await b.close();
})();
