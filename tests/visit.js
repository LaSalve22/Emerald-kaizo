// Visite d'un bien : intérieur, constats, plan, travaux, devis. Lancer : node tests/visit.js [dossier-captures]
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || '.';
const url = 'file://' + path.resolve(__dirname, '..', 'index.html');

(async () => {
  const b = await chromium.launch();
  const vp = process.env.PHONE ? { width: 390, height: 844 } : { width: 820, height: 900 };
  const p = await b.newPage({ viewport: vp });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(url);
  await p.waitForTimeout(600);
  await p.click('text=Nouvelle partie');
  await p.click('.go');
  for (let i = 0; i < 6; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(120); }
  const spam = async n => { for (let i = 0; i < n * 3 && await p.evaluate(() => UI.active() && !document.querySelector('.panel')); i++) { await p.keyboard.press('Space'); await p.waitForTimeout(110); } await p.waitForTimeout(150); };
  await spam(10);
  // devant l'immeuble du studio, on entre
  await p.evaluate(() => { E.setScene(Town.scene(), 14, 19, 1, E.npcs); });
  await p.keyboard.down('ArrowUp'); await p.waitForTimeout(150); await p.keyboard.up('ArrowUp');
  await p.waitForTimeout(400);
  await p.keyboard.press('Space'); await p.waitForTimeout(300); // choisir « Visiter » (1re option)
  await p.waitForTimeout(1400);
  await p.screenshot({ path: path.join(out, '09-interior-intro.png') });
  await spam(6);
  await spam(6);
  await p.waitForTimeout(400);
  console.log('scene', await p.evaluate(() => [E.scene.id, E.player.x, E.player.y]));
  await p.screenshot({ path: path.join(out, '10-interior.png') });
  // examiner tous les constats
  const spots = await p.evaluate(() => E.scene.spots.map(s => [s.x, s.y]));
  for (const [x, y] of spots) {
    await p.evaluate(([x, y]) => { Object.assign(E.player, { x, y, rx: x * 16, ry: y * 16, moving: false }); }, [x, y]);
    await p.keyboard.press('Space'); await p.waitForTimeout(250);
    await spam(4);
  }
  console.log('constats', await p.evaluate(() => JSON.stringify(G.s.props.studio.constats)));
  // vendeur
  await p.evaluate(() => { const s = E.scene.seller; Object.assign(E.player, { x: s[0], y: s[1] + 0, rx: 0, ry: 0 }); });
  await p.evaluate(() => { const s = E.scene.seller; Object.assign(E.player, { x: s[0] + 1, y: s[1], rx: (s[0] + 1) * 16, ry: s[1] * 16, dir: 2 }); });
  await p.keyboard.press('Space'); await p.waitForTimeout(300); await spam(8);
  console.log('rapport', await p.evaluate(() => G.s.props.studio.rapport));
  await p.screenshot({ path: path.join(out, '11-interior2.png') });
  // menu : plan
  await p.keyboard.press('m'); await p.waitForTimeout(300);
  await p.keyboard.press('Space'); await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(out, '12-plan.png') });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  // dossier onglet travaux, cocher une option
  await p.keyboard.press('m'); await p.waitForTimeout(300);
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Space'); await p.waitForTimeout(500);
  await p.click('[data-s="renov"]').catch(() => {});
  await p.click('[data-tab="travaux"]');
  await p.click('[data-opt="iso"]');
  await p.click('[data-opt="cuisine"]');
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(out, '13-travaux.png') });
  await p.evaluate(() => { G.s.contacts = G.s.contacts || {}; G.meet('momo'); G.meet('pinceau'); });
  await p.click('[data-tab="devis"]');
  await p.click('[data-q]');
  await p.waitForTimeout(300);
  await p.keyboard.press('Enter'); await p.waitForTimeout(300); // lot 1
  await p.keyboard.press('Enter'); await p.waitForTimeout(300); // Momo
  for (let i = 0; i < 6 && await p.evaluate(() => !!document.querySelector('.dlg')); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(200); }
  await p.screenshot({ path: path.join(out, '14-devis.png') });
  await p.click('[data-tab="bilan"]'); await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(out, '15-bilan.png') });
  for (let i = 0; i < 5 && await p.evaluate(() => UI.active()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); }
  // sortir par la porte
  await p.evaluate(() => { const [x, y] = E.scene.exit; Object.assign(E.player, { x, y: y - 1, rx: x * 16, ry: (y - 1) * 16, moving: false }); });
  await p.keyboard.down('ArrowDown'); await p.waitForTimeout(200); await p.keyboard.up('ArrowDown');
  await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(out, '16-compte-rendu.png') });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  console.log('retour', await p.evaluate(() => [E.scene.id, E.player.x, E.player.y, G.s.pos.x, G.s.pos.y]));
  await p.evaluate(() => { G.run(() => G.advance(8)); });
  await p.waitForTimeout(300);
  await spam(6);
  console.log('quotes', await p.evaluate(() => JSON.stringify(G.s.props.studio.quotes)));
  console.log('bilan opt', await p.evaluate(() => { const b = G.bilanFor('studio', G.finOptions('studio').cash, 60000, 'renov'); return [b.travaux, b.CA, Math.round(b.profit)]; }));
  console.log(errs.join('\n') || 'aucune erreur');
  await b.close();
})();
