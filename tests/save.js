// Sauvegarde en ligne : simule la capacité « db » de claude.ai, vide le stockage local,
// recharge la page et vérifie que la partie revient depuis le compte.
// Lancer : node tests/save.js
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '..', 'index.html');

const fakeClaude = () => {
  const KEY = '__fake_remote_db__';
  const all = () => JSON.parse(sessionStorage.getItem(KEY) || '{}');
  const put = o => sessionStorage.setItem(KEY, JSON.stringify(o));
  const doc = p => ({
    get: async () => { const v = all()[p]; return { exists: !!v, data: () => v }; },
    set: async v => { const o = all(); o[p] = v; put(o); },
    delete: async () => { const o = all(); delete o[p]; put(o); },
  });
  const db = { collection: c => ({ doc: k => doc(c + '/' + k) }) };
  const user = { id: async () => 'u123' };
  window.claude = { use: async n => (n === 'db' ? db : n === 'user' ? user : null) };
};

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(fakeClaude);
  await p.goto(url);
  await p.waitForTimeout(500);
  await p.click('text=Nouvelle partie');
  await p.fill('#nm', 'Sauvé');
  await p.click('.go');
  for (let i = 0; i < 6; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(150); }
  await p.evaluate(async () => { G.s.cash = 4242; await G.saveManual(); });
  const remote = await p.evaluate(() => Object.keys(JSON.parse(sessionStorage.getItem('__fake_remote_db__') || '{}')));
  console.log('documents en ligne :', remote);
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.waitForTimeout(800);
  const label = await p.textContent('.title .tbtn');
  console.log('écran titre :', label.trim());
  await p.click('[data-a="cont"]');
  await p.waitForTimeout(300);
  const st = await p.evaluate(() => ({ name: G.s.name, cash: G.s.cash }));
  console.log('partie rechargée :', st);
  if (st.name !== 'Sauvé' || st.cash !== 4242 || errs.length) { console.log('ÉCHEC', errs); process.exit(1); }
  console.log('OK');
  await b.close();
})();
