// Nouveautés v3 : petits biens, intérieurs atteignables, conditions suspensives, précommercialisation, diagnostics, mini-jeux.
// Lancer : node tests/v3.js
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '..', 'index.html');

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(url);
  await p.waitForTimeout(300);
  const r = await p.evaluate(async () => {
    const out = {}, said = [];
    UI.stack.length = 0; document.querySelector('.title').remove();
    UI.say = async (who, t) => { said.push((who ? who + ' : ' : '') + t); };
    UI.flash = async () => {};
    UI.celebrate = async () => {};
    let pick = () => 0;
    UI.choose = async (prompt, opts) => pick(prompt, opts.map(x => typeof x === 'string' ? x : x.label));
    G.s = G.newState('Test', 'hero1', 'normal'); G.initProps(); startWorld();
    out.cash = G.s.cash;
    out.listed = Object.keys(G.s.props).filter(id => G.s.props[id].status === 'listed');
    // intérieurs : chaque constat est atteignable depuis l'entrée
    out.reach = {};
    for (const id of Object.keys(PROPS)) {
      const sc = buildInterior(id), [ex, ey] = sc.exit, seen = new Set([ex + ',' + (ey - 1)]), q = [[ex, ey - 1]];
      while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (!seen.has(k) && !sc.isSolid(nx, ny)) { seen.add(k); q.push([nx, ny]); } } }
      const bad = sc.spots.filter(s => !seen.has(s.x + ',' + s.y)).map(s => s.n);
      out.reach[id] = bad.length ? 'INACCESSIBLE ' + bad.join(',') : sc.spots.length;
    }
    // conditions suspensives : acceptation
    const box = G.s.props.box;
    box.status = 'accord'; box.deal = 9000; box.visited = true;
    out.acc = { aucune: G.csAcceptance('box', {}), toutes: G.csAcceptance('box', { pret: 1, urba: 1, diag: 1, precom: 1, long: 1 }) };
    // compromis local avec diagnostics + précommercialisation
    const loc = G.s.props.local; loc.status = 'accord'; loc.deal = PDEF('local').price || loc.ask; loc.plu = true;
    const sid = PDEF('local').strats[PDEF('local').strats.length - 1].id;
    G.signCompromis('local', sid, { pret: true, urba: false, diag: true, precom: true, long: true });
    out.local = { strat: sid, deadline: loc.c.deadline - G.s.day, pre0: G.preShare('local') };
    pick = (pr, o) => { const i = o.findIndex(l => /Kévin|Express|Accepter|direct|Vendre moi/i.test(l)); return i >= 0 ? i : 0; };
    await G.preSell('local');
    out.local.preTimer = G.s.timers.filter(t => t.type === 'preBuyer').length;
    for (let i = 0; i < 40 && G.preShare('local') < 0.5; i++) await G.advance(1);
    out.local.pre = G.preShare('local'); out.local.diagDone = !!loc.c.diagDone; out.local.status = loc.status;
    // mini-jeu : on simule un chantier sur le studio
    const st = G.s.props.studio; st.status = 'accord'; st.deal = 58000;
    G.signCompromis('studio', 'rafraichir');
    G.s.cash += 80000;
    await G.acte('studio');
    pick = () => 0;
    await G.startChantier('studio');
    out.studio = { status: st.status };
    if (st.status === 'travaux') {
      const before = G.chProgress(st.o), d0 = G.s.day;
      MG.play = async () => 1;
      await G.miniGame('studio');
      out.studio.gain = Math.round((G.chProgress(st.o) - before) * 100); out.studio.days = G.s.day - d0;
    }
    // vrai mini-jeu dans le DOM (sans attendre la fin)
    out.said = said.filter(x => /undefined|NaN|null/.test(x)).slice(0, 5);
    // migration d'une sauvegarde v1
    const old = G.newState('Old', 'hero0', 'normal'); G.s = old; G.initProps(); delete G.s.props.box; delete G.s.props.t1; G.s.v = 1;
    G.migrate(); out.migrate = { v: G.s.v, box: !!G.s.props.box, t1: !!G.s.props.t1 };
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  // mini-jeux réels : on les lance et on joue un peu
  for (const k of ['demol', 'elec', 'paint', 'tranchee']) {
    await p.evaluate(k => { window._mg = null; MG.play(k).then(s => { window._mg = s; }); }, k);
    await p.waitForTimeout(1700);
    const box = await p.locator('.mg canvas').boundingBox();
    for (let i = 0; i < 14; i++) { await p.mouse.move(box.x + box.width * (0.2 + (i % 7) * 0.1), box.y + box.height * (0.3 + (i % 3) * 0.2)); await p.mouse.down(); await p.mouse.up(); await p.keyboard.press('Space'); await p.waitForTimeout(250); }
    if (k === 'paint') await p.screenshot({ path: require('os').tmpdir() + '/mg_paint.png' });
    await p.waitForFunction(() => window._mg !== null, null, { timeout: 30000 });
    console.log('mini-jeu', k, await p.evaluate(() => window._mg.toFixed(2)));
  }
  console.log(errs.join('\n') || 'aucune erreur');
  await b.close();
})();
