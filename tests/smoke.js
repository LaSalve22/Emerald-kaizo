// Test de fumée dans un vrai navigateur : écran titre, nouvelle partie, marche jusqu'à l'incubateur.
// Lancer : node tests/smoke.js [dossier-captures]   (Playwright + Chromium requis)
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || '.';
const url = 'file://' + path.resolve(__dirname, '..', 'index.html');

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 820, height: 900 } });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(url);
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(out, '01-title.png') });
  await p.click('text=Nouvelle partie');
  await p.fill('#nm', 'Adrien');
  await p.click('.go');
  for (let i = 0; i < 12; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(150); }
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(out, '02-town.png') });
  const hold = async (k, ms) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); };
  await hold('ArrowRight', 12 * 140);
  await p.waitForTimeout(300);
  await p.evaluate(() => { Object.assign(E.player, { x: 17, y: 9, rx: 17 * 16, ry: 9 * 16, moving: false }); });
  console.log('position', await p.evaluate(() => [E.player.x, E.player.y]));
  await hold('ArrowUp', 200);
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(out, '03-greenbull.png') });
  for (let i = 0; i < 9; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(300); }
  await p.screenshot({ path: path.join(out, '04-menu.png') });
  // sortir du menu : la scène du rival se déclenche
  await p.keyboard.press('Escape'); await p.waitForTimeout(1500);
  for (let i = 0; i < 3; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(300); }
  await p.screenshot({ path: path.join(out, '05-duel.png') });
  console.log('missions', await p.evaluate(() => JSON.stringify(G.s.missions)));
  console.log(errs.join('\n') || 'aucune erreur');
  await b.close();
})();
