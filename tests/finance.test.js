// Vérifie que les bilans des biens de la V1 donnent des leçons cohérentes.
// Lancer : node tests/finance.test.js
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const ctx = { console };
vm.createContext(ctx);
for (const f of ['src/finance.js', 'src/data.js']) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx);
vm.runInContext('this.F = F; this.PROPS = PROPS;', ctx);
const { F, PROPS } = ctx;

const coinv = { type: 'claire_coinv', rate: 0, cover: 1, fee: 0, share: 0.5 };
const bank = { type: 'banque', rate: 0.05, cover: 0.9, fee: 0.01, share: 0 };
const strat = (id, s) => PROPS[id].strats.find(x => x.id === s);
const r = (id, s, P, fin, structure = 'ei') => F.bilan(PROPS[id], strat(id, s), P, { structure, fin });

const rows = [];
const check = (name, b) => rows.push([name, Math.round(b.PR), Math.round(b.CA), Math.round(b.profit), (b.ratio * 100).toFixed(1) + ' %']);

// Studio : le rafraîchissement doit battre la revente en l'état et la rénovation lourde
const st = ['revente', 'rafraichir', 'renov'].map(s => r('studio', s, 60000, coinv));
st.forEach((b, i) => check('studio ' + ['revente', 'rafraichir', 'renov'][i], b));
assert(st[1].ratio > 0.15, 'studio rafraîchi doit dépasser 15 %');
assert(st[1].ratio > st[0].ratio && st[1].ratio > st[2].ratio);

// Pons : la remise à neuf lourde (TVA sur le prix total) doit être un piège
const pons = ['revente', 'renov', 'lourde'].map(s => r('pons', s, 130000, coinv));
pons.forEach((b, i) => check('pons ' + ['revente', 'renov', 'lourde'][i], b));
assert(pons[2].tva.net > 20000 && pons[2].ratio < pons[1].ratio, 'la TVA totale doit pénaliser la remise à neuf');
assert(pons[1].ratio > 0.2);

// Four : la division crée de la valeur, la rénovation familiale non
const four = ['revente', 'renov', 'lots2', 'lots3'].map(s => r('four', s, 195000, bank, 'sas'));
four.forEach((b, i) => check('four ' + ['revente', 'renov', 'lots2', 'lots3'][i], b));
assert(four[2].ratio > 0.15 && four[3].ratio > 0.15 && four[1].ratio < 0.05);

// Pins : division parcellaire avec TVA sur marge du terrain
const pins = ['revente', 'parcel'].map(s => r('pins', s, 270000, bank, 'sas'));
pins.forEach((b, i) => check('pins ' + ['revente', 'parcel'][i], b));
assert(pins[1].tva.net > 0 && pins[1].ratio > 0.15 && pins[0].ratio < 0.05);

// Arcades : revente rapide rentable si bien négociée
const arc = r('arcades', 'revente', 118000, coinv); check('arcades revente', arc);
assert(arc.ratio > 0.15);

// Sans statut pro : frais de notaire pleins
assert(F.notaire(100000, 'aucun') === 7500 && F.notaire(100000, 'ei') === 2500);
// IS : 15 % jusqu'à 42 500 €, 25 % au-delà
assert(F.impot(50000, 'sas', 0) === Math.round(42500 * 0.15 + 7500 * 0.25));
// Compte à rebours cohérent
const pm = F.prixMax(PROPS.studio, strat('studio', 'rafraichir'), 0.2, { structure: 'ei', fin: coinv });
assert(Math.abs(F.bilan(PROPS.studio, strat('studio', 'rafraichir'), pm, { structure: 'ei', fin: coinv }).ratio - 0.2) < 0.01);

console.table(rows.map(([n, pr, ca, pf, ra]) => ({ bien: n, 'prix de revient': pr, CA: ca, marge: pf, ratio: ra })));
console.log('prix max studio rafraîchi pour 20 % :', pm);
console.log('OK');
