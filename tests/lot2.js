// Lot 2 sur iPhone simulé : négociation avec un agent, honoraires de mandat, promesse de mandat,
// XP / niveaux / compétences / badges, écran Carrière, choix à conséquences, historique, migration.
// Lancer : node tests/lot2.js [dossier-captures]
const { chromium, devices } = require('playwright');
const path = require('path');
const out = process.argv[2] || '.';
const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
const shot = (p, n) => p.screenshot({ path: path.join(out, n) });

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  const fail = m => { console.log('ÉCHEC :', m, errs); process.exit(1); };
  await p.goto(url);
  await p.waitForTimeout(600);
  await p.tap('text=Nouvelle partie'); await p.waitForTimeout(300);
  await p.fill('#nm', 'Agent'); await p.tap('.go');
  for (let i = 0; i < 10; i++) { await p.tap('.ab .a'); await p.waitForTimeout(110); }
  await p.waitForTimeout(400);

  // 1. première rencontre de Sandrine : choix à conséquences (vrai menu)
  p.evaluate(() => { G.run(() => meetScene('sandrine')); });
  await p.waitForTimeout(400);
  await p.tap('.dlg'); await p.waitForTimeout(150); await p.tap('.dlg').catch(() => {}); await p.waitForTimeout(300);
  const tags = await p.evaluate(() => [...document.querySelectorAll('.choose .it .tags i')].map(x => x.textContent));
  console.log('pastilles de conséquence :', tags);
  if (!tags.length) fail('pas de pastilles');
  await shot(p, 'l2-01-choix.png');
  await p.tap('.choose .it[data-i="1"]'); await p.waitForTimeout(300);
  for (let i = 0; i < 4; i++) { await p.tap('.dlg').catch(() => {}); await p.waitForTimeout(150); }
  await p.waitForTimeout(400);
  console.log('confiance Sandrine :', await p.evaluate(() => G.trust('sandrine')), '· mémoire :', await p.evaluate(() => JSON.stringify(G.s.mem.sandrine)));

  // 2. négociation avec Kévin sur un bien d'Immo Express, pilotée par une file de choix
  const nego = await p.evaluate(async () => {
    const said = [];
    const say0 = UI.say, choose0 = UI.choose;
    UI.say = async (w, t, o) => { said.push((w ? w + ' : ' : '') + t + (o && o.memory ? ' [mémoire]' : '')); };
    const Q = ["Questionner l'agent", 'Preuve de financement', 'Promettre le mandat', 'Comparables DVF', 'Faire une offre écrite', '−5 %', 'Accepter'];
    const seen = [];
    UI.choose = async (prompt, opts) => {
      const L = opts.map(x => typeof x === 'string' ? x : x.label);
      seen.push(prompt + ' || ' + L.join(' | '));
      for (const q of Q) { const i = L.findIndex((l, k) => l.includes(q) && !(opts[k].disabled)); if (i >= 0) { if (!['Faire une offre écrite', '−5 %', 'Accepter'].includes(q)) Q.splice(Q.indexOf(q), 1); return i; } }
      return L.findIndex(l => l.includes('Faire une offre'));
    };
    const id = Object.keys(G.s.props).find(k => G.s.props[k].status === 'listed' && PDEF(k).agency === 'express');
    G.meet('kevin'); G.meet('claire');
    G.s.props[id].visited = true;
    const t0 = G.trust('kevin');
    await nego(id, 'kevin');
    UI.say = say0; UI.choose = choose0;
    const ps = G.s.props[id];
    return { id, status: ps.status, deal: ps.deal, ask: ps.ask, promise: ps.promise, t0, t1: G.trust('kevin'), badges: Object.keys(G.s.badges), xp: G.s.xp, said: said.slice(0, 6), menu: seen[0] };
  });
  console.log('négo agent :', JSON.stringify(nego, null, 1));
  if (nego.status !== 'accord' || !nego.badges.includes('agent') || nego.t1 <= nego.t0 || nego.promise !== 'kevin') fail('négociation avec l\'agent');

  // 2b. écran de négo avec l'agent (vrai rendu)
  await p.evaluate(() => {
    const id = Object.keys(G.s.props).find(k => G.s.props[k].status === 'listed' && PDEF(k).agency === 'port');
    G.s.props[id].visited = true;
    G.run(() => nego(id, 'sandrine'));
  });
  await p.waitForTimeout(500);
  for (let i = 0; i < 12 && !(await p.$('.choose .menu')); i++) { await p.tap('.dlg').catch(() => {}); await p.waitForTimeout(250); }
  await p.waitForTimeout(400);
  await shot(p, 'l2-02-nego-agent.png');
  const agMenu = await p.evaluate(() => [...document.querySelectorAll('.choose .it .lb')].map(x => x.textContent));
  console.log('coups face à Sandrine :', agMenu);
  if (!agMenu.some(l => l.includes("Questionner l'agent"))) fail('menu de négo agent');
  await p.evaluate(() => { UI.stack.slice().reverse().forEach(l => l.el.remove()); UI.stack.length = 0; document.querySelectorAll('.battle').forEach(x => x.remove()); G.busy = 0; });

  // 3. promesse non tenue + honoraires négociés
  const fees = await p.evaluate(async () => {
    const say0 = UI.say, choose0 = UI.choose; const said = [];
    UI.say = async (w, t) => { said.push((w ? w + ' : ' : '') + t); };
    let Q = [];
    UI.choose = async (prompt, opts) => { const L = opts.map(x => typeof x === 'string' ? x : x.label); for (const q of Q) { const i = L.findIndex(l => l.includes(q)); if (i >= 0) { Q.splice(Q.indexOf(q), 1); return i; } } return 0; };
    const id = Object.keys(G.s.props).find(k => G.s.props[k].promise === 'kevin');
    const ps = G.s.props[id];
    ps.status = 'detenu'; ps.o = { units: [{ label: 'Lot A', est: 100000, status: 'none' }, { label: 'Lot B', est: 90000, status: 'none' }], worksDone: true };
    G.meet('sandrine'); G.s.contacts.kevin = 4;
    // vendre le lot A par Sandrine alors qu'on a promis Kévin
    Q = ['Lot A', 'exclusivité', 'Prix de marché'];
    await G.listUnit(id, 'sandrine');
    const afterBetray = { kevin: G.trust('kevin'), mem: G.recall('kevin', 'promesse'), rateA: ps.o.units[0].rate, excl: ps.o.units[0].excl };
    // lot B par Kévin : fidélité
    G.s.contacts.kevin = 4; // on a regagné sa confiance entre-temps
    Q = ['Lot B', 'fidélité', 'Prix de marché'];
    await G.listUnit(id, 'kevin');
    UI.say = say0; UI.choose = choose0;
    return { ...afterBetray, rateB: ps.o.units[1].rate, badges: Object.keys(G.s.badges), said: said.slice(0, 3) };
  });
  console.log('honoraires :', JSON.stringify(fees, null, 1));
  if (fees.mem !== 'trahie' || Math.abs(fees.rateA - 0.04) > 1e-9 || !fees.excl || !(fees.rateB < 0.04) || !fees.badges.includes('fees')) fail('honoraires / promesse');

  // 4. XP, niveau, compétence
  const lvl = await p.evaluate(() => {
    const r0 = G.finOptions().banque.rate;
    G.xp(700, 'test');
    const sp = G.s.sp, lv = G.s.lvl;
    G.learn('fin');
    return { lv, sp, spAfter: G.s.sp, skill: G.skill('fin'), r0, r1: G.finOptions().banque.rate, cap: G.claireCap() };
  });
  console.log('niveaux :', lvl);
  if (lvl.lv < 4 || lvl.skill !== 1 || !(lvl.r1 < lvl.r0)) fail('niveaux / compétences');
  p.evaluate(() => { G.run(async () => {}); });
  await p.waitForTimeout(1300);
  await shot(p, 'l2-03-niveau.png');
  for (let i = 0; i < 6; i++) { await p.tap('.celeb, .dlg').catch(() => {}); await p.waitForTimeout(300); }
  await p.waitForTimeout(500);

  // 5. écrans Carrière et Conversations
  p.evaluate(() => { panelCarriere(); });
  await p.waitForTimeout(500);
  await shot(p, 'l2-04-carriere.png');
  await p.evaluate(() => { document.querySelector('.panel .x').click(); });
  await p.waitForTimeout(300);
  p.evaluate(() => { panelJournal('talk'); });
  await p.waitForTimeout(400);
  const talk = await p.evaluate(() => document.querySelectorAll('.jr.talk li').length);
  console.log('répliques dans l\'historique :', talk);
  await shot(p, 'l2-05-conversations.png');
  await p.evaluate(() => { document.querySelector('.panel .x').click(); });
  if (talk < 5) fail('historique vide');

  // 6. bilan noté
  const grade = await p.evaluate(() => G.grade({ ratio: 0.22, profit: 30000, days: 200 }, { profit: 25000 }, { travaux: 9000, travauxPrevu: 10000 }) + G.grade({ ratio: 0.03, profit: 2000, days: 500 }, { profit: 20000 }, { travaux: 15000, travauxPrevu: 10000 }));
  console.log('notes :', grade);
  if (grade !== 'AE') fail('notes A–E');

  // 7. migration d'une ancienne sauvegarde
  const mig = await p.evaluate(() => { const old = JSON.parse(JSON.stringify(G.s)); ['xp', 'lvl', 'sp', 'skills', 'badges', 'mem', 'talk', 'stats'].forEach(k => delete old[k]); const keep = G.s; G.s = old; G.migrate(); const r = [G.s.xp, G.s.lvl, typeof G.s.stats.bestDisc]; G.s = keep; return r; });
  console.log('migration :', mig);
  if (mig.join() !== '0,1,number') fail('migration');

  console.log(errs.join('\n') || 'aucune erreur');
  if (errs.length) process.exit(1);
  console.log('OK');
  await b.close();
})();
