// Cœur du jeu : état, temps, échéancier, opérations (compromis, acte, chantier, vente, bilan).
const G = { s: null, busy: 0 };
const PDEF = id => PROPS[id] || (G.s && G.s.gen[id]);
const STRAT = (id, sid) => PDEF(id).strats.find(x => x.id === sid);
const D0 = new Date(2027, 0, 4);
const dateOf = d => new Date(D0.getFullYear(), D0.getMonth(), D0.getDate() + d);
const dateStr = d => dateOf(d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const dateShort = d => dateOf(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const STATUS = {
  hidden: 'Inconnu', listed: 'À vendre', accord: 'Offre acceptée', compromis: 'Sous compromis', detenu: 'Acquis',
  travaux: 'En travaux', vente: 'En vente', vendu: 'Vendu', perdu: 'Perdu',
};
const STRUCT = { aucun: 'Sans statut', ei: 'EI marchand de biens', sas: 'SAS marchand de biens', holding: 'Holding + SAS' };

G.newState = (name, look, mode) => ({
  v: 1, name, look, mode, day: 0, cash: 0, rep: 5, structure: 'aucun', opsDone: 0, sasOps: 0, yearProfit: {},
  contacts: {}, missions: { m1: 'active' }, props: {}, timers: [], journal: [], flags: {}, market: 1, rateBase: 0.05,
  pos: { x: 5, y: 9, dir: 0 }, gen: {}, genN: 0, lastQuiz: -99,
});

G.initProps = () => {
  const s = G.s;
  for (const id of Object.keys(PROPS)) {
    const p = PROPS[id];
    s.props[id] = { status: 'hidden', ask: p.ask, visited: false, devis: false, plu: false, cooldown: 0, strat: null };
  }
  for (const id of ['studio', 'four', 'pins']) G.list(id);
  G.schedule(18, 'listing', { id: 'arcades' });
};

G.list = id => {
  const ps = G.s.props[id], p = PDEF(id);
  ps.status = 'listed'; ps.listedDay = G.s.day;
  ps.expireDay = p.expire ? G.s.day + p.expire : null;
  G.refreshSigns();
};

// ---------- utilitaires ----------
G.trust = id => (G.s.contacts[id] || 0);
G.met = id => G.trust(id) > 0;
G.meet = id => { if (!G.met(id)) { G.s.contacts[id] = 1; G.log(`Nouveau contact : ${CONTACTS[id].name} (${CONTACTS[id].role}).`); G.checkMissions(); return true; } return false; };
G.addTrust = (id, n = 1) => { if (G.met(id)) G.s.contacts[id] = Math.min(5, G.s.contacts[id] + n); };
G.log = t => { G.s.journal.unshift({ d: G.s.day, t }); G.s.journal.length = Math.min(G.s.journal.length, 60); };
G.pay = (n, why) => { G.s.cash -= n; G.log(`${why} : ${eur(-n)}`); G.hud(); };
G.earn = (n, why) => { G.s.cash += n; G.log(`${why} : +${eur(n)}`); G.hud(); FX.money(); E.burst('coin', 14); };
G.repUp = n => { G.s.rep = Math.max(0, Math.min(100, G.s.rep + n)); };
G.schedule = (inDays, type, data = {}) => { G.s.timers.push({ day: G.s.day + inDays, type, data }); };
G.has = (type, f) => G.s.timers.some(t => t.type === type && (!f || f(t.data)));
G.isPro = () => F.isPro(G.s.structure);
G.isSoc = () => G.s.structure === 'sas' || G.s.structure === 'holding';
G.say = (who, t) => UI.say(who, t);
G.notify = async (t, who) => { G.log(t); FX.alert(); await UI.say(who || dateStr(G.s.day), t); };

G.run = async fn => {
  E.clearInput();
  G.busy++;
  try { await fn(); } catch (e) { console.error(e); UI.toast('Erreur : ' + e.message); }
  finally { G.busy--; G.hud(); G.refreshSigns(); G.save(); }
};

G.hud = () => {
  if (!G.s || !UI.hudEl) return;
  E.setSeason(seasonOf(dateOf(G.s.day).getMonth()));
  UI.hudEl.innerHTML = `<span>${esc(dateStr(G.s.day))}</span><span class="${G.s.cash < 0 ? 'neg' : ''}">${eur(G.s.cash)}</span>`;
};

G.refreshSigns = () => {
  if (!G.s) return;
  E.forSale.clear();
  for (const [id, ps] of Object.entries(G.s.props)) {
    const p = PDEF(id);
    if (!p) continue;
    if (ps.status === 'listed' || (ps.o && ps.o.units.some(u => u.status === 'listed'))) E.forSale.add(p.building);
  }
};

G.save = () => {
  if (!G.s || G.s.over) return;
  G.s.pos = IV.active ? { x: IV.active.town.x, y: IV.active.town.y, dir: 0 } : { x: E.player.x, y: E.player.y, dir: E.player.dir };
  G.s.savedAt = Date.now();
  Store.set('auto', G.s);
};
// Sauvegarde immédiate (manuelle) : renvoie true si elle est bien enregistrée sur le compte
G.saveManual = async () => {
  G.save();
  const a = await Store.set('auto', G.s, true);
  const m = await Store.set('manual', G.s, true);
  return a && m;
};
G.load = key => Store.get(key || 'auto');
// à la fermeture de l'onglet : on pousse tout de suite la dernière sauvegarde
addEventListener('visibilitychange', () => { if (document.hidden && G.s && !G.s.over) { G.save(); Store.set('auto', G.s, true); } });

// ---------- missions ----------
G.mission = (id, st) => {
  const prev = G.s.missions[id];
  if (prev === st) return;
  G.s.missions[id] = st;
  if (st === 'done') { G.log(`Objectif accompli : ${MISSIONS[id].title}`); UI.toast('✔ ' + MISSIONS[id].title); }
  if (st === 'active' && !prev) UI.toast('Nouvel objectif : ' + MISSIONS[id].title);
};
G.checkMissions = () => {
  const s = G.s;
  if (s.missions.m2 === 'active') {
    const pros = Object.keys(s.contacts).filter(k => !['marc', 'sophie'].includes(k)).length;
    if (pros >= 3) { G.mission('m2', 'done'); G.repUp(5); }
  }
  if (s.structure !== 'aucun' && s.missions.m4 === 'active') G.mission('m4', 'done');
  if (G.isSoc() && s.missions.m6 === 'active') G.mission('m6', 'done');
};

// ---------- temps ----------
G.advance = async (n, o = {}) => {
  for (let i = 0; i < n; i++) {
    G.s.day++;
    G.hud();
    const ev = await G.tick();
    if (G.s.over) return;
    if (o.untilEvent && ev) break;
  }
  G.save();
};

G.tick = async () => {
  const s = G.s; let ev = 0;
  const d = dateOf(s.day);
  if (d.getDate() === 1) ev += await G.monthly();
  // échéancier
  const due = s.timers.filter(t => t.day <= s.day);
  s.timers = s.timers.filter(t => t.day > s.day);
  for (const t of due) { ev++; await G.handlers[t.type](t.data); }
  // annonces qui partent chez le rival
  for (const [id, ps] of Object.entries(s.props)) {
    if (ps.status === 'listed' && ps.expireDay != null && s.day >= ps.expireDay) {
      ps.status = 'perdu'; ev++;
      await G.notify(`Trop tard ! Hugo Lacombe a signé un compromis sur « ${PDEF(id).name} ». Dans ce métier, la vitesse est une compétence.`);
    }
  }
  for (const id of Object.keys(s.props)) {
    const ps = s.props[id];
    if (ps.status === 'compromis') ev += await G.checkCompromis(id);
    if (ps.status === 'travaux') ev += await G.chantierDay(id);
    if (ps.o && ['travaux', 'detenu', 'vente'].includes(ps.status)) ev += await G.salesDay(id);
  }
  return ev;
};

G.monthly = async () => {
  const s = G.s, k = s.mode === 'kaizo';
  s.market *= 1 + (k ? -0.006 : 0.002) + (Math.random() - 0.5) * (k ? 0.016 : 0.01);
  s.rateBase = Math.max(0.03, s.rateBase + (k ? 0.001 : (Math.random() - 0.5) * 0.001));
  let charges = s.day >= 25 ? 500 : 0;
  charges += { aucun: 0, ei: 40, sas: 180, holding: 260 }[s.structure];
  if (charges) { s.cash -= charges; G.log(`Charges du mois (coloc, comptable, banque) : ${eur(-charges)}`); }
  if (Math.random() < 0.5 && (s.opsDone >= 1 || s.day > 70)) G.genListing();
  if (charges) await G.notify(`Nouveau mois. Charges : ${eur(-charges)} (coloc 500 €${s.structure !== 'aucun' ? ' + frais de structure' : ''}). Indice du marché : ${(s.market * 100).toFixed(1).replace('.', ',')}. Taux bancaire : ${pct(s.rateBase)}.`);
  const limit = k ? -3000 : -8000;
  if (s.cash < limit) { await G.gameOver(); return 1; }
  if (s.cash < 0) await G.notify(`Ton compte est à découvert (${eur(s.cash)}). En dessous de ${eur(limit)}, c'est la faillite !`, 'Crédit d\'Oriane');
  return charges ? 1 : 0;
};

// ---------- annonces générées (jeu libre) ----------
G.genListing = () => {
  const s = G.s;
  const used = new Set(Object.keys(s.gen).filter(id => !['vendu', 'perdu'].includes(s.props[id].status)).map(id => s.gen[id].building));
  const free = SLOTS.filter(b => !used.has(b));
  if (!free.length) return;
  const slot = free[(Math.random() * free.length) | 0];
  const types = [
    { t: 'T2', s: [36, 50], m2: 2650 }, { t: 'T3', s: [55, 78], m2: 2450 }, { t: 'Maison', s: [80, 125], m2: 2350 },
  ];
  const ty = types[(Math.random() * 3) | 0];
  const surface = Math.round(ty.s[0] + Math.random() * (ty.s[1] - ty.s[0]));
  const etat = ['bon', 'rafraichir', 'renover'][(Math.random() * 3) | 0];
  const f = { bon: 0.97, rafraichir: 0.85, renover: 0.72 }[etat];
  const cur = Math.round(ty.m2 * f / 10) * 10;
  const ask = Math.round(surface * cur * (0.92 + Math.random() * 0.25) / 1000) * 1000;
  const profs = Object.keys(PROFILES);
  const agency = Math.random() < 0.5 ? 'port' : 'express';
  const agentId = agency === 'port' ? 'sandrine' : 'kevin';
  const offMarket = G.trust(agentId) >= 3 && Math.random() < 0.4;
  const id = 'g' + (++s.genN);
  const strats = [{ id: 'revente', label: "Revente en l'état", days: 0, units: [{ label: ty.t, surface, m2: cur }], tva: 'exo' }];
  if (etat !== 'bon') strats.push({ id: 'rafraichir', label: 'Rafraîchissement + revente', travauxM2: 330, days: 25, lots: ['fin'], units: [{ label: ty.t + ' rafraîchi', surface, m2: Math.round(ty.m2 * 1.0) }], tva: 'exo' });
  if (etat === 'renover') strats.push({ id: 'renov', label: 'Rénovation complète + revente', travauxM2: 850, days: 90, lots: ['go', 'so', 'fin'], units: [{ label: ty.t + ' rénové', surface, m2: Math.round(ty.m2 * 1.1) }], tva: 'exo' });
  const b = BMAP[slot];
  s.gen[id] = {
    name: `${ty.t} — ${b.name}`, short: `${ty.t} ${b.name.replace('Maison ', '')}`, building: slot, agency: offMarket ? null : agency, offMarket,
    type: `${ty.t} de ${surface} m²`, surface, terrain: 0, etat, dpe: 'CDEFG'[(Math.random() * 5) | 0], zone: 'UB', abf: false,
    ask: offMarket ? Math.round(ask * 0.92 / 1000) * 1000 : ask, floor: 0.82 + Math.random() * 0.08,
    seller: { name: ['M. Blanc', 'Mme Roche', 'M. Durand', 'Mme Petit'][(Math.random() * 4) | 0], profile: profs[(Math.random() * profs.length) | 0], pal: 'vendeur' },
    expire: offMarket ? null : 40,
    visite: `${ETATS[etat].label}. ${etat === 'renover' ? 'Électricité et salle de bain à refaire entièrement.' : etat === 'rafraichir' ? 'Peintures et sols à reprendre.' : 'Rien à faire, prêt à vivre.'}`,
    strats,
  };
  s.props[id] = { status: 'hidden', ask: s.gen[id].ask, visited: false, devis: false, plu: true, cooldown: 0, strat: null };
  G.list(id);
  G.log(offMarket ? `${CONTACTS[agentId].name} t'envoie un off-market : ${s.gen[id].name} (${eur(s.gen[id].ask)}).` : `Nouvelle annonce : ${s.gen[id].name} (${eur(s.gen[id].ask)}).`);
};

// ---------- financement ----------
G.finOptions = (pid) => {
  const s = G.s;
  const k = s.mode === 'kaizo';
  const bankRate = Math.max(0.025, s.rateBase - 0.0025 * Math.max(0, G.trust('bertrand') - 1) - (s.structure === 'holding' ? 0.003 : 0) + (k ? 0.02 : 0));
  return {
    claire_pret: { label: 'Prêt de Claire (10 %/an, 100 %)', type: 'claire_pret', rate: 0.10, cover: 1, fee: 0, share: 0, delay: 7, min: 0.15 },
    claire_coinv: { label: 'Co-investissement Claire (50/50 de la marge)', type: 'claire_coinv', rate: 0, cover: 1, fee: 0, share: 0.5, delay: 7, min: 0.15 },
    banque: { label: `Crédit d'Oriane in fine (${pct(bankRate)}, 90 %)`, type: 'banque', rate: bankRate, cover: 0.9, fee: 0.01, share: 0, delay: 21, min: 0.15 },
    nadia: { label: `Banque via Nadia (${pct(bankRate - 0.004)}, 90 %, courtage 1 %)`, type: 'nadia', rate: bankRate - 0.004, cover: 0.9, fee: 0.02, share: 0, delay: 12, min: 0.15 },
    crowd: { label: 'BriqueFund crowdfunding (10 %, 90 %, frais 3 %)', type: 'crowd', rate: 0.10, cover: 0.9, fee: 0.03, share: 0, delay: 14, min: 0.12 },
    cash: { label: 'Fonds propres', type: 'cash', rate: 0, cover: 0, fee: 0, share: 0 },
  };
};
G.claireCap = () => [0, 120000, 250000, 400000, 600000, 1000000][G.trust('claire')];

G.bilanFor = (pid, fin, P, sid) => {
  const ps = G.s.props[pid];
  const strat = STRAT(pid, sid || (ps.c && ps.c.strat) || ps.strat || 'revente');
  return F.bilan(PDEF(pid), strat, P || (ps.c && ps.c.P) || ps.ask, { structure: G.s.structure, fin, market: G.s.market, opt: G.optFor ? G.optFor(pid) : undefined, dejaRealise: G.s.yearProfit[dateOf(G.s.day).getFullYear()] || 0 });
};

// demande de financement : vérifie les conditions et programme la réponse
G.requestFin = async (pid, key) => {
  const s = G.s, ps = s.props[pid], c = ps.c, opt = G.finOptions(pid)[key];
  const b = G.bilanFor(pid, opt);
  const who = key.startsWith('claire') ? 'Claire' : key === 'crowd' ? 'BriqueFund' : key === 'nadia' ? 'Nadia' : 'Bertrand';
  if (key.startsWith('claire')) {
    if (b.besoin > G.claireCap()) return G.say(who, `Ton besoin de ${eur(b.besoin)} dépasse ce que je peux mettre aujourd'hui (${eur(G.claireCap())}). Gagne ma confiance sur une première opération.`);
  } else if (!G.isSoc()) return G.say(who, 'Nous ne finançons que des sociétés (SAS) de marchand de biens. Passe voir ton expert-comptable.');
  else if (s.opsDone < 1) return G.say(who, "Il nous faut au moins une opération réalisée pour juger ton sérieux. Reviens avec un track record !");
  if (b.ratio < opt.min) return G.say(who, `Ta marge prévisionnelle n'est que de ${pct(b.ratio)} du prix de revient. En dessous de ${pct(opt.min)}, on ne suit pas : trop risqué.`);
  c.fin = { ...opt, status: 'pending', who };
  G.schedule(opt.delay, 'finDecision', { pid });
  await G.say(who, `Dossier reçu : ${eur(b.besoin)} de besoin, marge prévisionnelle ${pct(b.ratio)}. Réponse sous ${opt.delay} jours.`);
};

// ---------- compromis ----------
G.signCompromis = (pid, sid) => {
  const s = G.s, ps = s.props[pid], strat = STRAT(pid, sid);
  ps.status = 'compromis';
  ps.c = {
    day: s.day, deadline: s.day + (strat.urba ? 150 : 90), strat: sid, P: ps.deal, noLoan: !!ps.noLoan,
    fin: { status: 'none' }, urba: strat.urba ? { status: 'none' } : null,
    prereq: (strat.extras || []).filter(e => e.when === 'avant').map(e => ({ ...e, done: false, ordered: false })),
    acte: false,
  };
  if (G.s.missions.m5 !== 'done') G.mission('m5', 'active');
};
G.finReady = pid => {
  const c = G.s.props[pid].c;
  if (c.fin.status === 'ok') return true;
  const b = G.bilanFor(pid, G.finOptions(pid).cash);
  return G.s.cash >= b.besoin;
};
G.urbaReady = pid => { const c = G.s.props[pid].c; return !c.urba || c.urba.status === 'purge'; };

G.checkCompromis = async pid => {
  const s = G.s, ps = s.props[pid], c = ps.c, p = PDEF(pid);
  if (c.acte) return 0;
  if (G.finReady(pid) && G.urbaReady(pid)) {
    const lent = G.trust('tardieu') >= 2 ? 0 : 7;
    const when = Math.max(10 + lent, c.day + 30 - s.day);
    c.acte = true;
    G.schedule(when, 'acte', { pid });
    await G.notify(`Toutes les conditions du compromis « ${p.short} » sont levées. Maître Tardieu fixe l'acte authentique au ${dateStr(s.day + when)}.${lent ? ' (Il est… pas pressé.)' : ''}`, 'Étude Tardieu');
    return 1;
  }
  if (s.day >= c.deadline) {
    const finOk = G.finReady(pid);
    if (finOk && !G.urbaReady(pid) && Math.random() < 0.7) {
      c.deadline += 60;
      await G.notify(`Le délai du compromis « ${p.short} » est dépassé, mais le vendeur accepte de proroger de 60 jours en attendant l'autorisation d'urbanisme.`, 'Étude Tardieu');
      return 1;
    }
    await G.caduc(pid, !finOk && c.noLoan);
    return 1;
  }
  return 0;
};

G.caduc = async (pid, penalty) => {
  const ps = G.s.props[pid], p = PDEF(pid);
  ps.status = 'perdu';
  if (penalty) {
    const pen = Math.round(ps.c.P * 0.1);
    G.s.cash -= pen; G.repUp(-15);
    await G.notify(`Le compromis « ${p.short} » tombe : tu avais renoncé à la condition suspensive de prêt et tu n'as pas trouvé de financement. Clause pénale : ${eur(-pen)}. Aïe.`, 'Étude Tardieu');
  } else {
    G.repUp(-5);
    await G.notify(`Le compromis « ${p.short} » devient caduc (condition suspensive non réalisée). Pas de pénalité, mais le vendeur et l'agent s'en souviendront.`, 'Étude Tardieu');
  }
};

// ---------- acte d'achat ----------
G.handlers = {
  listing: async ({ id }) => { G.list(id); await G.notify(`Kévin (Immo Express) : nouvelle annonce ! « ${PDEF(id).name} », ${eur(PDEF(id).ask)}. Le vendeur est pressé… et Hugo rôde.`, 'SMS'); },
  commission: async ({ amount, why, mission }) => {
    G.earn(amount, why); G.repUp(5);
    if (mission) G.mission(mission, 'done');
    await G.notify(`${why} : +${eur(amount)} sur ton compte !`, 'Virement reçu');
  },
  structure: async ({ to }) => {
    G.s.structure = to; G.checkMissions();
    const t = { ei: "Ton EI de marchand de biens est immatriculée ! Tu as droit aux frais de notaire réduits (engagement de revente sous 5 ans).", sas: 'Ta SAS est immatriculée au registre du commerce ! Banques et crowdfunding te sont désormais ouverts (après une première opération).', holding: 'Ta holding est créée et détient ta SAS. Les dividendes remontent quasiment sans impôt (régime mère-fille) : idéal pour réinvestir.' }[to];
    await G.notify(t, 'Cabinet Bilan');
    if (to === 'sas') G.mission('m7', 'active');
  },
  finDecision: async ({ pid }) => {
    const ps = G.s.props[pid];
    if (!ps.c || ps.status !== 'compromis' || ps.c.fin.status !== 'pending') return;
    const f = ps.c.fin;
    let ok = true;
    if (['banque', 'nadia'].includes(f.type)) ok = Math.random() < Math.min(0.95, 0.55 + 0.08 * G.trust('bertrand') + G.s.rep / 250 - (G.s.mode === 'kaizo' ? 0.2 : 0));
    if (f.type === 'crowd') ok = Math.random() < (G.s.mode === 'kaizo' ? 0.7 : 0.88);
    f.status = ok ? 'ok' : 'refused';
    await G.notify(ok ? `Financement accordé pour « ${PDEF(pid).short} » : ${f.label}.` : `Financement refusé pour « ${PDEF(pid).short} ». Tente une autre source avant la date limite du ${dateShort(ps.c.deadline)} !`, f.who);
  },
  prereq: async ({ pid, label }) => {
    const ps = G.s.props[pid];
    if (!ps.c) return;
    const r = ps.c.prereq.find(x => x.label === label);
    if (r) r.done = true;
    await G.notify(`${label} : c'est prêt pour « ${PDEF(pid).short} ». Tu peux déposer ta demande en mairie.`);
  },
  urbaDecision: async ({ pid }) => {
    const ps = G.s.props[pid];
    if (!ps.c || ps.status !== 'compromis') return;
    const u = ps.c.urba, p = PDEF(pid);
    const ok = Math.random() < (G.s.mode === 'kaizo' ? 0.72 : 0.86);
    if (!ok) { u.status = 'refus'; return G.notify(`Refus de la déclaration préalable pour « ${p.short} »${p.abf ? " : l'ABF n'aime pas les fenêtres prévues" : ''}. Tu peux déposer un dossier modifié.`, 'Mairie'); }
    u.status = 'recours'; u.until = G.s.day + 60;
    if (p.abf) { u.prescr = 0.04; }
    G.schedule(60, 'recoursEnd', { pid });
    if (Math.random() < (G.s.mode === 'kaizo' ? 0.3 : 0.16)) G.schedule(15 + ((Math.random() * 35) | 0), 'recours', { pid });
    await G.notify(`Déclaration préalable accordée pour « ${p.short} »${p.abf ? ", avec des prescriptions de l'ABF (menuiseries bois : +4 % de travaux)" : ''}. Panneau affiché : le délai de recours des tiers (2 mois) commence.`, 'Mairie');
  },
  recours: async ({ pid }) => {
    const ps = G.s.props[pid];
    if (!ps.c || ps.c.urba.status !== 'recours') return;
    const i = await UI.choose("M. Recours, le voisin, conteste ton autorisation (recours gracieux). « Ça va me faire de l'ombre ! » Que fais-tu ?",
      ['Trouver un accord : financer une haie et un mur mitoyen (3 000 €)', 'Laisser aller au tribunal administratif (≈ 5 mois)'], { cancel: false, who: 'M. Recours' });
    if (i === 0) { G.pay(3000, 'Accord amiable avec le voisin'); G.log('Le voisin retire son recours.'); await G.say('M. Recours', 'Bon… avec une belle haie de lauriers, je retire mon recours.'); }
    else { ps.c.urba.status = 'contentieux'; G.schedule(150, 'tribunal', { pid }); await G.say(null, 'Procédure en cours. Prépare-toi à demander une prorogation du compromis…'); }
  },
  recoursEnd: async ({ pid }) => {
    const ps = G.s.props[pid];
    if (!ps.c || ps.c.urba.status !== 'recours') return;
    ps.c.urba.status = 'purge';
    await G.notify(`Aucun recours valable sur « ${PDEF(pid).short} » : ton autorisation est purgée de tout recours.`, 'Mairie');
  },
  tribunal: async ({ pid }) => {
    const ps = G.s.props[pid];
    if (!ps.c || ps.c.urba.status !== 'contentieux') return;
    const win = Math.random() < 0.7;
    ps.c.urba.status = win ? 'purge' : 'refus';
    await G.notify(win ? 'Le tribunal rejette le recours de M. Recours. Autorisation purgée !' : 'Le tribunal annule ton autorisation. Il faut redéposer un dossier…', 'Tribunal administratif');
  },
  acte: async ({ pid }) => G.acte(pid),
  acteVente: async ({ pid, ui }) => G.acteVente(pid, ui),
};

G.acte = async pid => {
  const s = G.s, ps = s.props[pid], c = ps.c, p = PDEF(pid), strat = STRAT(pid, c.strat);
  if (ps.status !== 'compromis') return;
  let fin = c.fin.status === 'ok' ? c.fin : G.finOptions(pid).cash;
  const b = G.bilanFor(pid, fin);
  const finFee = Math.round(b.financed * (fin.fee || 0));
  const apport = b.apport + finFee;
  if (s.cash < apport) {
    if (!c.retry) { c.retry = true; G.schedule(15, 'acte', { pid }); return G.notify(`Signature reportée : il te manque ${eur(apport - s.cash)} d'apport pour « ${p.short} ». Tu as 15 jours pour les trouver !`, 'Étude Tardieu'); }
    return G.caduc(pid, true);
  }
  await UI.flash();
  s.cash -= apport;
  const opt = G.optFor(pid);
  const travaux = Math.round(F.travaux(p, strat) * (1 + ((c.urba && c.urba.prescr) || 0))) + opt.cost;
  const extrasApres = F.extras(strat, 'apres');
  ps.o = {
    acteDay: s.day, P: c.P, fin, financed: b.financed, finFee, notaire: b.notaire, divers: b.divers,
    envelope: b.besoin - c.P - b.notaire - b.divers, travauxPrevu: travaux, travaux: 0, extras: F.extras(strat, 'avant') + extrasApres,
    units: F.units(strat, 1 + opt.value).map(u => ({ ...u, est: u.v, status: 'none' })), proceeds: 0, agentFees: 0, used: ['tardieu'],
    worksDone: !(strat.lots && strat.lots.length), prevision: b, opt, optKeys: { ...(ps.opts || {}) },
  };
  if (ps.o.worksDone && opt.cost) G.spend(ps, opt.cost, 'Home staging et photos'); // pas de chantier : options payées tout de suite
  ps.o.envelope -= extrasApres; // compteurs, garage… payés à l'acte
  if (fin.type.startsWith('claire')) ps.o.used.push('claire');
  if (['banque', 'nadia'].includes(fin.type)) ps.o.used.push('bertrand');
  if (fin.type === 'nadia') ps.o.used.push('nadia');
  if (p.agency) ps.o.used.push(p.agency === 'port' ? 'sandrine' : 'kevin');
  ps.status = 'detenu';
  G.log(`Acte signé : ${p.name} pour ${eur(c.P)}. Apport versé : ${eur(apport)}.`);
  await G.say('Maître Tardieu', `Et voilà, vous êtes propriétaire de « ${p.name} » ! Prix ${eur(c.P)}, frais d'acte ${eur(b.notaire)}${G.isPro() ? ' (taux réduit marchand de biens)' : ' (plein tarif : tu n\'as pas de statut pro !)'}. Financement : ${fin.label}. Apport versé : ${eur(apport)}.`);
  if (strat.lots && strat.lots.length) await G.say(null, `Prochaine étape : lancer le chantier sur place (budget prévu ${eur(travaux)}). Tu pourras précommercialiser à mi-parcours.`);
  else await G.say(null, 'Prochaine étape : mettre le bien en vente (sur place ou via une agence).');
};

// ---------- chantier ----------
G.startChantier = async pid => {
  const s = G.s, ps = s.props[pid], o = ps.o, strat = STRAT(pid, ps.c.strat);
  const lots = strat.lots;
  const shareSum = lots.reduce((a, l) => a + LOTS[l].share, 0);
  const plan = [];
  for (const l of lots) {
    const cands = ARTISANS.filter(a => G.met(a) && CONTACTS[a].art.lots.includes(l));
    if (!cands.length) { await G.say(null, `Aucun artisan de ton réseau ne sait faire le lot « ${LOTS[l].name} ». Va rencontrer des pros à Brico Sud.`); return false; }
    const base = o.travauxPrevu * LOTS[l].share / shareSum;
    const days = Math.max(5, Math.round((strat.days || 30) * LOTS[l].share / shareSum));
    const i = await UI.choose(`Lot « ${LOTS[l].name} » : budget de référence ${eur(base)}, environ ${days} jours. Quel artisan ?`,
      cands.map(a => { const A = CONTACTS[a].art; const q = G.lotPrice(pid, l, a, base); return { label: CONTACTS[a].name, note: `${q.quoted ? 'devis ' : 'sans devis ≈ '}${eur(q.cost)} · fiabilité ${Math.round(A.fiab * 100)} % · ${Math.round(days / A.speed)} j` }; }));
    if (i < 0) return false;
    const a = cands[i], A = CONTACTS[a].art, q = G.lotPrice(pid, l, a, base);
    plan.push({ key: l, art: a, cost: q.cost, quoted: q.quoted, dur: Math.round(days / A.speed), prog: 0, absent: 0, started: false });
  }
  o.ch = { lots: plan, i: 0, superUntil: 0, bonus: 0 };
  ps.status = 'travaux';
  await G.say(null, 'Devis signés, ordre de service donné : le chantier démarre demain. Passe régulièrement le surveiller !');
  return true;
};

G.spend = (ps, n, why) => {
  const o = ps.o;
  const fromEnv = Math.min(Math.max(0, o.envelope), n);
  o.envelope -= fromEnv; o.travaux += n;
  if (n > fromEnv) { G.s.cash -= n - fromEnv; G.log(`${why} : ${eur(n - fromEnv)} payés de ta poche (enveloppe travaux épuisée)`); }
  else G.log(`${why} : ${eur(n)} (enveloppe travaux)`);
};

G.chProgress = o => {
  const tot = o.ch.lots.reduce((a, l) => a + l.dur, 0);
  return o.ch.lots.reduce((a, l) => a + Math.min(1, l.prog) * l.dur, 0) / tot;
};

G.chantierDay = async pid => {
  const s = G.s, ps = s.props[pid], o = ps.o, ch = o.ch, p = PDEF(pid);
  const lot = ch.lots[ch.i];
  const k = s.mode === 'kaizo';
  let ev = 0;
  if (!lot.started) {
    lot.started = true;
    if (lot.quoted === false && Math.random() < 0.6) {
      const sup = Math.round(lot.cost * (0.04 + Math.random() * 0.16));
      lot.cost += sup; ev++;
      await G.notify(`Pas de devis signé avec ${CONTACTS[lot.art].name} pour « ${p.short} » : il facture en régie, ${eur(sup)} de plus que prévu sur le lot ${LOTS[lot.key].name.toLowerCase()}.`, 'Chantier');
    }
    G.spend(ps, lot.cost, `Lot ${LOTS[lot.key].name} (${CONTACTS[lot.art].name})`);
  }
  const A = CONTACTS[lot.art].art;
  const sup = s.day <= ch.superUntil;
  if (lot.absent > 0) lot.absent--;
  else lot.prog += 1 / lot.dur;
  if (lot.absent === 0 && Math.random() < (1 - A.fiab) * 0.1 * (sup ? 0.4 : 1) * (k ? 1.5 : 1)) {
    lot.absent = 3 + ((Math.random() * 6) | 0); ev++;
    await G.notify(`${CONTACTS[lot.art].name} ne répond plus au téléphone… Le chantier de « ${p.short} » est à l'arrêt (≈ ${lot.absent} jours). Va le relancer sur place !`, 'Chantier');
  }
  const missed = (ps.constats && ps.constats.missed) || 0;
  if (lot.key === 'go' && ['gros', 'renover'].includes(p.etat) && Math.random() < 0.006 * (k ? 2 : 1) * (1 + 0.4 * missed)) {
    const extra = Math.round(lot.cost * (0.05 + Math.random() * 0.06)); ev++;
    G.spend(ps, extra, 'Aléa de chantier');
    await G.notify(`Mauvaise surprise sur « ${p.short} » : ${Math.random() < 0.5 ? "de l'amiante dans les colles de carrelage" : 'une poutre pourrie dans le plancher'}. Surcoût : ${eur(extra)}.`, 'Chantier');
  }
  if (Math.random() < 0.0015 * (k ? 3 : 1)) {
    ev++;
    for (const l of ch.lots) if (!l.started) l.cost = Math.round(l.cost * 1.05);
    await G.notify('Les fournisseurs augmentent leurs prix : +5 % sur les lots pas encore commencés.', 'Brico Sud');
  }
  if (Math.random() < 0.0015) {
    ev++; ch.bonus += 0.03;
    await G.notify(`Bonne surprise sur « ${p.short} » : un parquet en chêne massif sous la vieille moquette ! +3 % sur le prix de revente.`, 'Chantier');
  }
  if (lot.prog >= 1) {
    if (!o.used.includes(lot.art)) o.used.push(lot.art);
    ch.i++;
    if (ch.i >= ch.lots.length) {
      ps.status = o.units.some(u => u.status !== 'none') ? 'vente' : 'detenu'; o.worksDone = true; o.worksEnd = s.day;
      o.units.forEach(u => { u.est = Math.round(u.est * (1 + ch.bonus) / 500) * 500; });
      await G.notify(`Chantier terminé sur « ${p.short} » ! Coût total des travaux : ${eur(o.travaux)} (prévu ${eur(o.travauxPrevu)}).`, 'Chantier');
      return 1;
    }
    G.log(`Lot terminé sur ${p.short}. Lot suivant : ${LOTS[ch.lots[ch.i].key].name}.`);
  }
  return ev;
};

// ---------- vente ----------
const AGENTS = {
  sandrine: { label: 'Agence du Port (Sandrine)', rate: 0.05, speed: 0.07 },
  kevin: { label: 'Immo Express (Kévin)', rate: 0.04, speed: 0.055 },
  direct: { label: 'Vente directe entre particuliers', rate: 0, speed: 0.028 },
};
const PRICE_LV = [{ k: -0.05, label: 'Prix attractif (−5 %)', f: 1.8 }, { k: 0, label: 'Prix de marché', f: 1 }, { k: 0.05, label: 'Prix ambitieux (+5 %)', f: 0.55 }, { k: 0.1, label: 'Prix rêvé (+10 %)', f: 0.25 }];

G.listUnit = async (pid, forceAgent) => {
  const ps = G.s.props[pid], o = ps.o;
  const canSell = o.worksDone || (ps.status === 'travaux' && G.chProgress(o) >= 0.5);
  if (!canSell) return G.say(null, 'Trop tôt : la précommercialisation est possible à partir de 50 % d\'avancement du chantier.');
  const free = o.units.map((u, i) => i).filter(i => o.units[i].status === 'none' || o.units[i].status === 'listed');
  if (!free.length) return G.say(null, 'Tous les lots sont déjà sous compromis ou vendus.');
  let ui = free[0];
  if (free.length > 1) {
    const i = await UI.choose('Quel lot mettre en vente ?', free.map(j => ({ label: o.units[j].label, note: `estimé ${eur(o.units[j].est * G.s.market)}${o.units[j].status === 'listed' ? ' · déjà en vente' : ''}` })));
    if (i < 0) return; ui = free[i];
  }
  const u = o.units[ui];
  let agent = forceAgent;
  if (!agent) {
    const ags = ['sandrine', 'kevin', 'direct'].filter(a => a === 'direct' || G.met(a));
    const i = await UI.choose('Qui commercialise ?', ags.map(a => ({ label: AGENTS[a].label, note: a === 'direct' ? '0 % de frais, mais lent' : `honoraires ${AGENTS[a].rate * 100} %` })));
    if (i < 0) return; agent = ags[i];
  }
  const est = Math.round(u.est * G.s.market / 500) * 500;
  const j = await UI.choose(`Estimation de « ${u.label} » : ${eur(est)}. À quel prix l'afficher ?`, PRICE_LV.map(l => ({ label: l.label, note: eur(Math.round(est * (1 + l.k) / 500) * 500) })));
  if (j < 0) return;
  Object.assign(u, { status: 'listed', agent, lv: j, price: Math.round(est * (1 + PRICE_LV[j].k) / 500) * 500, since: G.s.day });
  if (ps.status === 'detenu') ps.status = 'vente';
  G.refreshSigns();
  await G.say(null, `« ${u.label} » est en vente à ${eur(u.price)}${o.worksDone ? '' : ' (précommercialisation sur plans)'}. Les acheteurs se manifesteront au fil des jours.`);
};

G.salesDay = async pid => {
  const s = G.s, ps = s.props[pid], o = ps.o;
  let ev = 0;
  for (let ui = 0; ui < o.units.length; ui++) {
    const u = o.units[ui];
    if (u.status !== 'listed') continue;
    const p = AGENTS[u.agent].speed * PRICE_LV[u.lv].f * (s.mode === 'kaizo' ? 0.7 : 1) * (o.worksDone ? 1 : 0.6) * ((o.opt && o.opt.speed) || 1);
    if (Math.random() > p) continue;
    ev++;
    const offer = Math.round(u.price * (0.94 + Math.random() * 0.06) / 500) * 500;
    const i = await UI.choose(`Un acquéreur propose ${eur(offer)} pour « ${u.label} » (affiché ${eur(u.price)}).`,
      [`Accepter ${eur(offer)}`, `Contre-proposer ${eur(Math.round(u.price * 0.98 / 500) * 500)}`, 'Refuser'], { cancel: false, who: AGENTS[u.agent].label });
    let final = null;
    if (i === 0) final = offer;
    if (i === 1) {
      if (Math.random() < 0.55) { final = Math.round(u.price * 0.98 / 500) * 500; await G.say('Acquéreur', "C'est d'accord pour votre prix !"); }
      else await G.say('Acquéreur', 'Non, c\'est trop cher pour nous. Tant pis.');
    }
    if (final) {
      u.status = 'compromis'; u.sold = final;
      const wait = o.worksDone ? 75 : Math.max(75, Math.round((1 - G.chProgress(o)) * 120) + 20);
      G.schedule(wait, 'acteVente', { pid, ui });
      await G.notify(`Compromis de vente signé pour « ${u.label} » à ${eur(final)}. Acte prévu dans environ ${wait} jours (le temps du prêt de l'acquéreur).`, 'Étude Tardieu');
    }
  }
  return ev;
};

G.acteVente = async (pid, ui) => {
  const s = G.s, ps = s.props[pid], o = ps.o, u = o.units[ui];
  if (!o.worksDone) { G.schedule(15, 'acteVente', { pid, ui }); return; }
  if (Math.random() < (s.mode === 'kaizo' ? 0.16 : 0.07)) {
    u.status = 'listed'; u.since = s.day;
    return G.notify(`L'acquéreur de « ${u.label} » n'a pas obtenu son prêt : la vente tombe. Le lot est remis en vente.`, 'Étude Tardieu');
  }
  const fee = Math.round(u.sold * AGENTS[u.agent].rate);
  u.status = 'sold'; o.proceeds += u.sold - fee; o.agentFees += fee;
  if (u.agent !== 'direct' && !o.used.includes(u.agent)) o.used.push(u.agent);
  G.log(`Vente signée : ${u.label} pour ${eur(u.sold)} (honoraires ${eur(fee)}).`);
  if (o.units.every(x => x.status === 'sold')) await G.settle(pid);
  else await G.notify(`Acte de vente signé : « ${u.label} » vendu ${eur(u.sold)}. Le produit est bloqué chez le notaire jusqu'à la vente des autres lots.`, 'Étude Tardieu');
};

G.settle = async pid => {
  const s = G.s, ps = s.props[pid], o = ps.o, p = PDEF(pid), strat = STRAT(pid, ps.c.strat);
  const days = s.day - o.acteDay;
  const year = dateOf(s.day).getFullYear();
  const units = o.units.map(u => ({ label: u.label, terrain: u.terrain, v: u.sold }));
  const interest = Math.round(o.financed * (o.fin.rate || 0) * days / 365);
  const b = F.bilan(p, strat, o.P, {
    structure: s.structure, fin: o.fin, days, units, travauxReel: o.travaux, extrasReel: o.extras,
    interestReel: interest, agentFeesReel: o.agentFees, finFeeReel: o.finFee, dejaRealise: s.yearProfit[year] || 0,
  });
  const tf = b.tf;
  const back = o.proceeds - b.tva.net - o.financed - interest - tf - b.share - b.impot + Math.max(0, o.envelope);
  s.cash += back;
  if (back > 0) { FX.win(); E.burst('coin', 24); }
  s.yearProfit[year] = (s.yearProfit[year] || 0) + b.monProfit;
  s.opsDone++; if (G.isSoc()) s.sasOps++;
  G.repUp(b.profit > 0 ? 10 : -5);
  for (const id of o.used) G.addTrust(id);
  ps.status = 'vendu'; ps.result = { profit: b.profit, net: b.net, ratio: b.ratio, days };
  G.log(`Opération soldée : ${p.name}. Marge ${eur(b.profit)} (${pct(b.ratio)}), net pour toi ${eur(b.net)}.`);
  if (s.missions.m5 !== 'done') G.mission('m5', 'done');
  G.refreshSigns();
  await UI.flash();
  await G.say('Maître Tardieu', `Dernier acte signé pour « ${p.name} ». Après remboursement du financement, voici ce qui revient sur ton compte : ${eur(back)}.`);
  await G.showBilanReel(pid, b);
  if (s.missions.m7 === 'active' && s.opsDone >= 3 && s.sasOps >= 1) await G.cityDone();
};

G.cityDone = async () => {
  G.mission('m7', 'done');
  G.s.flags.cityDone = true;
  await G.say('Marc Taurel', `Trois opérations bouclées, une SAS qui tourne, un réseau solide… Tu n'es plus un aspirant, tu es marchand de biens ! Prochaine étape : ${CAPITAL}, la capitale de la ${REGION}.`);
  await G.say('Marc Taurel', "Là-bas se dresse le Grand Hôtel Lumière, un immeuble de 40 lots à l'abandon. Le jour où tu le rachètes, tu auras gagné. (Fin de la version 1 : tu peux continuer à faire des opérations à Sainte-Ondine.)");
};

G.gameOver = async () => {
  const s = G.s;
  s.over = true;
  FX.fail();
  await G.say('Crédit d\'Oriane', `Ton découvert atteint ${eur(s.cash)}. La banque clôture ton compte : c'est la faillite.`);
  if (s.mode === 'kaizo') { await Store.del('auto'); await Store.del('manual'); }
  const opts = [];
  const man = s.mode !== 'kaizo' && await G.load('manual');
  if (man) opts.push('Recharger ma dernière sauvegarde manuelle');
  opts.push('Recommencer une partie');
  const i = await UI.choose(s.mode === 'kaizo' ? 'Mode Kaizo : la sauvegarde est effacée.' : 'GAME OVER', opts, { cancel: false });
  if (man && i === 0) { man.savedAt = Date.now(); await Store.set('auto', man, true); }
  else await Store.del('auto');
  location.reload();
};
