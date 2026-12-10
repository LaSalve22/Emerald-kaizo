// Partie automatique : de l'arrivée à la revente du premier bien, en passant par les vrais menus.
// Les boîtes de dialogue sont court-circuitées et les choix pilotés par une file de libellés.
// Lancer : node tests/autoplay.js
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
  const result = await p.evaluate(async () => {
    const said = [];
    let Q = [];
    UI.stack.length = 0; document.querySelector('.title').remove();
    UI.say = async (who, t) => { said.push((who ? who + ' : ' : '') + t); };
    UI.panel = async () => {};
    UI.flash = async () => {};
    UI.celebrate = async () => {};
    MG.play = async () => 0.9;
    G.gameOver = async () => { said.push('!! faillite le ' + dateStr(G.s.day) + ' : ' + G.s.cash); };
    let CSQ = null;
    csPanel = async (id, strat) => ({ pret: !G.s.props[id].noLoan, urba: !!strat.urba, diag: false, precom: false, long: false, ...(CSQ || {}) });
    const csAcc = G.csAcceptance; G.csAcceptance = () => 1;
    UI.choose = async (prompt, opts, o = {}) => {
      const L = opts.map(x => typeof x === 'string' ? { label: x } : x);
      if (Q.length) {
        const i = L.findIndex(x => !x.disabled && new RegExp(Q[0], 'i').test(x.label));
        if (i >= 0) { Q.shift(); return i; }
      }
      if (o.cancel === false) return Math.max(0, L.findIndex(x => !x.disabled));
      return -1;
    };
    const go = async (fn, q) => { Q = q; await fn(); if (Q.length) said.push('!! choix non utilisés : ' + Q.join(' | ')); Q = []; };
    G.s = G.newState('Test', 'hero0', 'normal'); G.initProps(); startWorld();
    await go(PLACES.greenbull, []);
    await go(PLACES.express, ['Faire connaissance', 'Demander un T2']);
    await go(PLACES.greenbull, ['Présenter le T2']);
    await go(PLACES.compta, ['Faire connaissance', 'Créer mon EI']);
    await go(PLACES.cafe, ['Nadia', 'Léa', 'Paul']);
    await G.advance(31);
    await go(PLACES.cafe, ['Claire']);
    await go(PLACES.brico, ['Momo']);
    await go(PLACES.port, ['Faire connaissance']);
    await go(PLACES.notaire, ['Faire connaissance']);
    await go(() => propDoor('p_studio'), ['Visiter']);
    for (const sp of E.scene.spots || []) await E.scene.inspect(sp.x, sp.y);
    await go(sellerTalk, []);
    await go(() => G.requestQuote('studio', 'rafraichir'), ['Finitions', 'Momo']);
    await go(endVisit, []);
    // négociation : arguments puis offre à −15 %, on accepte une éventuelle contre-offre
    await go(() => propDoor('p_studio'), ['Négocier', 'Écoute', 'Comparables', 'Argument DPE', 'Chiffrage', 'Chiffrage', 'Faire une offre', '−15', 'Accepter']);
    const st = G.s.props.studio;
    const nego = { status: st.status, deal: st.deal, ask: st.ask };
    if (st.status !== 'accord') { st.status = 'accord'; st.deal = 60000; }
    await go(PLACES.notaire, ['Signer un compromis', 'Studio', 'Rafraîchissement', 'Proposer au vendeur']);
    await go(PLACES.cafe, ['dossier à Claire', 'Studio', 'Co-investissement']);
    for (let i = 0; i < 8 && st.status === 'compromis'; i++) await G.advance(10);
    const afterActe = { status: st.status, cash: G.s.cash };
    await go(() => propDoor('p_studio'), ['Lancer le chantier', 'Momo']);
    for (let i = 0; i < 30 && st.status === 'travaux' && G.chProgress(st.o) < 0.5; i++) await G.advance(1);
    await go(() => propDoor('p_studio'), ['Mettre la main']);
    const mini = { prog: Math.round(G.chProgress(st.o) * 100), day: G.s.day };
    await go(() => propDoor('p_studio'), ['Vendre un lot sur plans', 'Agence du Port', 'Prix de marché']);
    for (let i = 0; i < 40 && st.status !== 'vendu'; i++) await G.advance(7);
    // 2e scénario : SAS, division en 3 lots, banque, urbanisme
    const first = { final: st.status, cash: G.s.cash };
    G.s.cash += 60000;
    await go(PLACES.compta, ['Créer une SAS']);
    await G.advance(16);
    await go(PLACES.banque, ['Faire connaissance']);
    await go(PLACES.mairie, ['Faire connaissance', 'Consulter le PLU', 'rue du Four']);
    const f = G.s.props.four;
    await go(() => propDoor('p_four'), ['Visiter']);
    await go(endVisit, []);
    f.status = 'accord'; f.deal = 195000;
    await go(PLACES.notaire, ['Signer un compromis', 'rue du Four', '3 appartements', 'Proposer au vendeur']);
    await go(PLACES.banque, ['Demander un financement', 'rue du Four']);
    await go(PLACES.cafe, ['plans à Léa', 'rue du Four', 'Commander']);
    await G.advance(11);
    await go(PLACES.mairie, ['Déposer', 'rue du Four']);
    for (let i = 0; i < 30 && f.status === 'compromis'; i++) await G.advance(7);
    const four1 = { status: f.status, urba: f.c && f.c.urba, fin: f.c && f.c.fin.status, cash: G.s.cash };
    if (f.status === 'detenu') {
      await go(() => propDoor('p_four'), ['Lancer le chantier', 'Momo', 'Momo', 'Momo']);
      for (let i = 0; i < 60 && f.status === 'travaux' && G.chProgress(f.o) < 0.5; i++) await G.advance(2);
      for (const lot of ['rez', '1er', 'duplex']) await go(() => propDoor('p_four'), ['Vendre un lot sur plans', lot, 'Immo Express', 'Prix de marché']);
      for (let i = 0; i < 60 && f.status !== 'vendu'; i++) await G.advance(7);
    }
    return {
      csTest: ['pret','urba','diag','precom','long'].map(k => Math.round(csAcc('four', { [k]: true }) * 100)), mini, first, four1, fourFinal: f.status, fourResult: f.result, structure2: G.s.structure,
      nego, afterActe, final: st.status, result: st.result, cash: G.s.cash, ops: G.s.opsDone, missions: G.s.missions,
      structure: G.s.structure, day: dateStr(G.s.day), trust: G.s.contacts,
      saidSample: said.filter(x => /!!|Erreur|undefined|NaN/.test(x)).slice(0, 10), tail: said.filter(x => /hantier|lot|vente|Aucun/i.test(x)).slice(-14),
      journal: G.s.journal.slice(0, 14).map(j => dateShort(j.d) + ' ' + j.t).reverse(),
    };
  });
  console.log(JSON.stringify(result, null, 2));
  console.log(errs.join('\n') || 'aucune erreur');
  await b.close();
})();
