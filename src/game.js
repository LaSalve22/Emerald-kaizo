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
  v: 2, name, look, mode, day: 0, cash: 2000, rep: 5, structure: 'aucun', opsDone: 0, sasOps: 0, yearProfit: {},
  contacts: {}, missions: { m1: 'active' }, props: {}, timers: [], journal: [], flags: {}, market: 1, rateBase: 0.05,
  pos: { x: 5, y: 9, dir: 0 }, gen: {}, genN: 0, lastQuiz: -99,
  xp: 0, lvl: 1, sp: 0, skills: {}, badges: {}, mem: {}, talk: [], stats: { bestDisc: 0, viaAgent: 0, fees: 0, profit: 0, grades: [] },
  min: 480, ev: null,
});

G.initProps = () => {
  const s = G.s;
  for (const id of Object.keys(PROPS)) {
    const p = PROPS[id];
    s.props[id] = { status: 'hidden', ask: p.ask, visited: false, devis: false, plu: false, cooldown: 0, strat: null };
  }
  for (const id of ['studio', 'four', 'pins', 'box', 'caves', 'chambre']) G.list(id);
  G.schedule(6, 'listing', { id: 't1' });
  G.schedule(10, 'listing', { id: 'garage' });
  G.schedule(14, 'listing', { id: 'local' });
  G.schedule(18, 'listing', { id: 'arcades' });
};

// sauvegarde d'une version précédente : on ajoute les biens apparus depuis
G.migrate = () => {
  const s = G.s;
  G.ensureCareer();
  if (typeof s.min !== 'number') s.min = 480;
  if (s.ev === undefined) s.ev = null;
  if ((s.v || 1) >= 2) return;
  s.v = 2;
  for (const id of Object.keys(PROPS)) if (!s.props[id]) {
    s.props[id] = { status: 'hidden', ask: PROPS[id].ask, visited: false, devis: false, plu: false, cooldown: 0, strat: null };
    G.list(id);
  }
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
G.meet = id => { if (!G.met(id)) { G.s.contacts[id] = G.skill('reseau') >= 1 ? 2 : 1; G.log(`Nouveau contact : ${CONTACTS[id].name} (${CONTACTS[id].role}).`); G.xp(10, 'nouveau contact'); G.checkMissions(); return true; } return false; };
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
  try { await fn(); await G.rewards(); } catch (e) { console.error(e); UI.toast('Erreur : ' + e.message); }
  finally { G.busy--; G.hud(); G.refreshSigns(); G.save(); }
};

// ---------- carrière : XP, niveaux, compétences, badges, mémoire des PNJ ----------
G.ensureCareer = () => {
  const s = G.s; if (!s) return;
  if (s.xp == null) s.xp = 0;
  if (!s.lvl) s.lvl = 1;
  if (s.sp == null) s.sp = 0;
  s.skills = s.skills || {}; s.badges = s.badges || {}; s.mem = s.mem || {}; s.talk = s.talk || [];
  s.stats = Object.assign({ bestDisc: 0, viaAgent: 0, fees: 0, profit: 0, grades: [] }, s.stats || {});
};
G.need = n => Math.round(120 * Math.pow(n - 1, 1.5)); // XP cumulée pour atteindre le niveau n
G.title = (n = G.s.lvl) => TITLES[Math.min(TITLES.length - 1, n - 1)];
G.xp = (n, why) => {
  const s = G.s; if (!s || !n) return;
  G.ensureCareer();
  n = Math.round(n); s.xp += n;
  UI.xpToast && UI.xpToast(n, why);
  while (s.xp >= G.need(s.lvl + 1)) { s.lvl++; s.sp++; (s.pendingLvl = s.pendingLvl || []).push(s.lvl); G.log(`Niveau ${s.lvl} atteint : ${G.title()}.`); }
};
G.skill = k => (G.s && G.s.skills && G.s.skills[k]) || 0;
G.learn = k => {
  const s = G.s; if (s.sp <= 0 || G.skill(k) >= 3) return false;
  s.sp--; s.skills[k] = G.skill(k) + 1;
  G.log(`Compétence apprise : ${SKILLS[k].name} ${s.skills[k]} (${SKILLS[k].ranks[s.skills[k] - 1]}).`);
  return true;
};
G.badge = id => {
  const s = G.s; G.ensureCareer();
  if (s.badges[id] != null) return;
  const b = BADGES.find(x => x.id === id); if (!b) return;
  s.badges[id] = s.day;
  (s.pendingBadges = s.pendingBadges || []).push(id);
  G.log(`Badge obtenu : ${b.name}.`);
  G.xp(25);
};
G.checkBadges = () => {
  const s = G.s; if (!s) return;
  if (Object.keys(s.contacts).length >= 8) G.badge('reseau8');
  if (G.isSoc()) G.badge('sas');
  if (s.mode === 'kaizo' && s.day >= 365) G.badge('kaizo');
};
// annonces différées (niveaux, badges) : jouées à la fin de l'action en cours, jamais au milieu d'un dialogue
G.rewards = async () => {
  const s = G.s; if (!s) return;
  G.checkBadges();
  for (const id of (s.pendingBadges || []).splice(0)) {
    const b = BADGES.find(x => x.id === id);
    UI.toast(`🏅 Badge : ${b.name}`); if (typeof Snd !== 'undefined') Snd.sfx('find');
    await new Promise(r => setTimeout(r, 450));
  }
  for (const n of (s.pendingLvl || []).splice(0)) {
    await UI.celebrate({ stamp: `NIVEAU ${n}`, title: G.title(n), sub: 'Un point de compétence à dépenser dans Menu → Carrière.', color: '#2e7d4f' });
    if (G.met('marc')) { G.remember('marc', 'lvl', n); await UI.say('Marc Taurel', `(SMS) Niveau ${n}, ${G.title(n).toLowerCase()} ! Je l'avais dit : tu as l'instinct. Pense à travailler tes compétences.`); }
  }
};
// mémoire des PNJ : ce qu'ils retiennent de toi (dernière négo, promesse, duels…)
G.remember = (id, k, v) => { G.ensureCareer(); (G.s.mem[id] = G.s.mem[id] || {})[k] = v; };
G.recall = (id, k) => G.s && G.s.mem && G.s.mem[id] ? G.s.mem[id][k] : undefined;
G.trustDown = (id, n = 1) => { if (G.met(id)) G.s.contacts[id] = Math.max(1, G.s.contacts[id] - n); };
// note d'une opération soldée, de A à E : marge par rapport à la prévision, budget travaux, délai
G.grade = (b, pr, o) => {
  let sc = 0;
  sc += b.ratio >= 0.2 ? 3 : b.ratio >= 0.15 ? 2.4 : b.ratio >= 0.1 ? 1.6 : b.ratio > 0 ? 0.8 : 0;
  sc += pr && pr.profit > 0 ? Math.max(-1, Math.min(1, (b.profit - pr.profit) / pr.profit * 2)) : 0;
  if (o && o.travauxPrevu) sc += o.travaux <= o.travauxPrevu ? 0.6 : o.travaux <= o.travauxPrevu * 1.1 ? 0 : -0.6;
  sc += b.days <= 240 ? 0.4 : b.days <= 365 ? 0 : -0.4;
  return sc >= 3.6 ? 'A' : sc >= 2.8 ? 'B' : sc >= 1.9 ? 'C' : sc >= 1 ? 'D' : 'E';
};

G.hud = () => {
  if (!G.s || !UI.hudEl) return;
  E.setSeason(seasonOf(dateOf(G.s.day).getMonth()));
  E.env.min = G.s.min; E.env.weather = G.weather();
  UI.hudEl.innerHTML = `<span>${esc(dateStr(G.s.day))} · <b class="clk">${G.clock()}</b> ${WEATHER_ICON[E.env.weather]}</span><span class="${G.s.cash < 0 ? 'neg' : ''}">${eur(G.s.cash)}</span>`;
  const m = G.s.missions, mid = Object.keys(MISSIONS).find(k => m[k] === 'active');
  if (typeof advice === 'function') UI.setQuest(mid ? MISSIONS[mid].title : 'Marchand de biens', mid === 'm1' ? MISSIONS.m1.desc : advice().split('. ')[0].replace(/ : .*$/, ''));
};
// bâtiment visé par le repère de la boussole
G.target = () => {
  const s = G.s; if (!s) return null;
  const order = ['accord', 'compromis', 'travaux', 'detenu', 'vente'];
  for (const st of order) {
    const id = Object.keys(s.props).find(k => s.props[k].status === st);
    if (!id) continue;
    if (st === 'accord') return BMAP.notaire;
    if (st === 'compromis') return s.props[id].c.fin.status === 'ok' ? BMAP.notaire : BMAP.cafe;
    return BMAP[PDEF(id).building];
  }
  const m = s.missions;
  if (m.m1 === 'active') return BMAP.greenbull;
  if (m.m3 === 'active') return s.flags.t2found ? BMAP.greenbull : BMAP.express;
  if (m.m4 === 'active' && !G.has('structure')) return BMAP.compta;
  const listed = Object.keys(s.props).find(k => s.props[k].status === 'listed' && PDEF(k).small);
  return listed ? BMAP[PDEF(listed).building] : null;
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
  UI.saved();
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
  if (st === 'done') { G.log(`Objectif accompli : ${MISSIONS[id].title}`); UI.toast('✔ ' + MISSIONS[id].title); G.xp(100, 'objectif accompli'); }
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
    G.s.day++; G.s.min = 480;
    G.hud();
    const ev = await G.tick();
    if (G.s.over) return;
    if (o.untilEvent && ev) break;
  }
  if (typeof onNewDay === 'function') onNewDay();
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
  G.quartier();
  return ev;
};

// ---------- heure, météo, vie de quartier (lot 3) ----------
const WEATHER_ICON = { clair: '☀', nuageux: '☁', pluie: '☂', brume: '≋' };
const WEATHER_LABEL = { clair: 'Grand soleil', nuageux: 'Ciel voilé', pluie: 'Pluie', brume: 'Brume sur le port' };
G.clock = (m = G.s.min) => { const h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60 / 10) * 10; return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; };
// la météo ne dépend que du jour (et de la saison) : la recharger donne la même
G.weather = (day = G.s.day) => {
  const se = seasonOf(dateOf(day).getMonth()), r = rnd(day * 7919 + 13);
  r(); const x = r();
  const p = { hiver: [0.3, 0.2, 0.25], printemps: [0.18, 0.12, 0.25], ete: [0.07, 0.08, 0.15], automne: [0.3, 0.18, 0.25] }[se];
  return x < p[0] ? 'pluie' : x < p[0] + p[1] ? 'brume' : x < p[0] + p[1] + p[2] ? 'nuageux' : 'clair';
};
// un événement de quartier au plus par jour : rumeur au café, panneau « À vendre », vide-maison
G.quartier = (force) => {
  const s = G.s;
  if (s.ev && s.day - s.ev.day >= (s.ev.kind === 'vide' ? 1 : 3)) s.ev = null;
  if (s.ev || s.day < 3) return null;
  const r = Math.random();
  if (!force && r > 0.22) return null;
  const kind = force || (r < 0.1 ? 'rumeur' : r < 0.16 ? 'vide' : 'panneau');
  if (kind === 'rumeur') {
    const ids = Object.keys(s.props).filter(id => s.props[id].status === 'listed' && !s.props[id].rumor && PDEF(id));
    if (!ids.length) return null;
    s.ev = { day: s.day, kind, id: ids[(Math.random() * ids.length) | 0], heard: false, line: (Math.random() * RUMEURS_BIENS.length) | 0 };
  } else if (kind === 'panneau') {
    const ids = Object.keys(s.props).filter(id => s.props[id].status === 'listed' && s.day - (s.props[id].listedDay || 0) <= 7 && PDEF(id));
    if (!ids.length) return null;
    s.ev = { day: s.day, kind, id: ids[0] };
  } else {
    const spots = ['s_b', 's_c', 's_f', 's_g', 'p_four'];
    s.ev = { day: s.day, kind, b: spots[(Math.random() * spots.length) | 0], done: false };
  }
  return s.ev;
};
G.hearRumor = () => {
  const ev = G.s.ev;
  if (!ev || ev.kind !== 'rumeur' || ev.heard) return null;
  const ps = G.s.props[ev.id], p = PDEF(ev.id);
  if (!ps || ps.status !== 'listed') { G.s.ev = null; return null; }
  ev.heard = true; ps.rumor = true;
  const t = RUMEURS_BIENS[ev.line].replace('{s}', p.seller.name).replace('{b}', p.short);
  G.log(`Rumeur au café : « ${p.short} » doit se vendre vite (vendeur pressé, plancher plus bas).`);
  G.xp(10, 'rumeur');
  return t;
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
  const bankRate = Math.max(0.025, s.rateBase - 0.0025 * Math.max(0, G.trust('bertrand') - 1) - (s.structure === 'holding' ? 0.003 : 0) - (G.skill('fin') >= 1 ? 0.002 : 0) + (k ? 0.02 : 0));
  return {
    claire_pret: { label: 'Prêt de Claire (10 %/an, 100 %)', type: 'claire_pret', rate: 0.10, cover: 1, fee: 0, share: 0, delay: 7, min: 0.15 },
    claire_coinv: { label: 'Co-investissement Claire (50/50 de la marge)', type: 'claire_coinv', rate: 0, cover: 1, fee: 0, share: 0.5, delay: 7, min: 0.15 },
    banque: { label: `Crédit d'Oriane in fine (${pct(bankRate)}, 90 %)`, type: 'banque', rate: bankRate, cover: 0.9, fee: 0.01, share: 0, delay: 21, min: 0.15 },
    nadia: { label: `Banque via Nadia (${pct(bankRate - 0.004)}, 90 %, courtage 1 %)`, type: 'nadia', rate: bankRate - 0.004, cover: 0.9, fee: 0.02, share: 0, delay: 12, min: 0.15 },
    crowd: { label: 'BriqueFund crowdfunding (10 %, 90 %, frais 3 %)', type: 'crowd', rate: 0.10, cover: 0.9, fee: 0.03, share: 0, delay: 14, min: 0.12 },
    cash: { label: 'Fonds propres', type: 'cash', rate: 0, cover: 0, fee: 0, share: 0 },
  };
};
G.claireCap = () => [0, 120000, 250000, 400000, 600000, 1000000][G.trust('claire')] * (G.skill('fin') >= 2 ? 1.2 : 1);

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
  const pre = G.preShare(pid), minR = opt.min - (pre >= 0.3 ? 0.03 : 0);
  if (pre > 0 && !key.startsWith('claire')) await G.say(who, `Vous avez déjà ${pct(pre)} du chiffre d'affaires réservé sur plans : c'est rassurant pour notre comité.`);
  if (b.ratio < minR) return G.say(who, `Ta marge prévisionnelle n'est que de ${pct(b.ratio)} du prix de revient. En dessous de ${pct(opt.min)}, on ne suit pas : trop risqué.`);
  c.fin = { ...opt, status: 'pending', who };
  G.schedule(pre >= 0.3 ? Math.ceil(opt.delay * 0.7) : opt.delay, 'finDecision', { pid });
  await G.say(who, `Dossier reçu : ${eur(b.besoin)} de besoin, marge prévisionnelle ${pct(b.ratio)}. Réponse sous ${opt.delay} jours.`);
};

// ---------- compromis ----------
// conditions suspensives du compromis
const CS = {
  pret: { label: 'Obtention du financement', w: 0.05, desc: "Si ton financement est refusé, tu te retires sans payer la clause pénale de 10 %." },
  urba: { label: "Autorisation d'urbanisme purgée de recours", w: 0.12, desc: "Tu n'achètes que lorsque ta déclaration préalable est accordée et purgée. Sans elle, tu achètes avant et tu portes le risque de refus." },
  diag: { label: 'Diagnostics techniques sans mauvaise surprise', w: 0.12, desc: "Amiante, termites, plomb, gaz : si un diagnostic révèle un problème, tu renégocies ou tu te retires. Plus de surprise en chantier." },
  precom: { label: 'Précommercialisation de 50 % des lots', w: 0.25, desc: "Tu n'achètes que si la moitié du chiffre d'affaires est déjà réservée. Très protecteur… et rarement accepté par un vendeur pressé." },
  long: { label: 'Délai allongé (+30 jours)', w: 0.08, desc: 'Plus de temps pour lever les conditions, mais le vendeur attend son argent.' },
};
const CS_SENS = { investisseur: 1, succession: 1.15, divorce: 1.5, mutation: 1.45, retraite: 0.75 };
G.cs = pid => { const c = G.s.props[pid].c; return c.cs || { pret: !c.noLoan, urba: !!c.urba, diag: false, precom: false, long: false }; };
G.csAcceptance = (pid, cs) => {
  const p = PDEF(pid), sens = CS_SENS[p.seller.profile] || 1;
  let w = 0;
  for (const k of Object.keys(CS)) if (cs[k]) w += CS[k].w;
  const agentId = p.agency === 'port' ? 'sandrine' : p.agency === 'express' ? 'kevin' : null;
  const bonus = (agentId ? Math.max(0, G.trust(agentId) - 1) * 0.04 : 0) + (G.s.props[pid].rapport ? 0.05 : 0);
  return Math.max(0.05, Math.min(1, 1 - w * sens + bonus));
};

G.signCompromis = (pid, sid, cs) => {
  const s = G.s, ps = s.props[pid], strat = STRAT(pid, sid);
  cs = cs || { pret: !ps.noLoan, urba: !!strat.urba, diag: false, precom: false, long: false };
  ps.status = 'compromis';
  G.xp(50, 'compromis signé'); G.badge('compromis');
  ps.c = {
    day: s.day, deadline: s.day + (strat.urba ? 150 : 90) + (cs.long ? 30 : 0), strat: sid, P: ps.deal, noLoan: !cs.pret, cs, pre: {},
    fin: { status: 'none' }, urba: strat.urba ? { status: 'none' } : null,
    prereq: (strat.extras || []).filter(e => e.when === 'avant').map(e => ({ ...e, done: false, ordered: false })),
    acte: false,
  };
  if (cs.diag) G.schedule(10, 'diag', { pid });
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
  const cs = G.cs(pid);
  const urbaOk = !cs.urba || G.urbaReady(pid);
  const preOk = !cs.precom || G.preShare(pid) >= 0.5;
  const diagOk = !cs.diag || c.diagDone;
  if (G.finReady(pid) && urbaOk && preOk && diagOk) {
    const lent = G.trust('tardieu') >= 2 ? 0 : 7;
    const when = Math.max(10 + lent, c.day + 30 - s.day);
    c.acte = true;
    G.schedule(when, 'acte', { pid });
    await G.notify(`Toutes les conditions du compromis « ${p.short} » sont levées. Maître Tardieu fixe l'acte authentique au ${dateStr(s.day + when)}.${lent ? ' (Il est… pas pressé.)' : ''}`, 'Étude Tardieu');
    return 1;
  }
  if (s.day >= c.deadline) {
    const finOk = G.finReady(pid);
    if (finOk && cs.urba && !G.urbaReady(pid) && Math.random() < 0.7) {
      c.deadline += 60;
      await G.notify(`Le délai du compromis « ${p.short} » est dépassé, mais le vendeur accepte de proroger de 60 jours en attendant l'autorisation d'urbanisme.`, 'Étude Tardieu');
      return 1;
    }
    if (finOk && cs.precom && !preOk) await G.notify(`Moins de 50 % des lots de « ${p.short} » sont réservés : la condition suspensive de précommercialisation n'est pas remplie.`, 'Étude Tardieu');
    await G.caduc(pid, !finOk && !cs.pret);
    return 1;
  }
  return 0;
};

G.caduc = async (pid, penalty) => {
  const ps = G.s.props[pid], p = PDEF(pid);
  ps.status = 'perdu';
  const resa = Object.values((ps.c && ps.c.pre) || {}).filter(r => r.status === 'reserved').length;
  if (resa) { G.repUp(-3 * resa); G.log(`${resa} réservation(s) sur plans annulée(s) : les acquéreurs sont déçus.`); }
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
  listing: async ({ id }) => {
    if (G.s.props[id].status !== 'hidden') return;
    G.list(id);
    const ag = PDEF(id).agency === 'port' ? 'Sandrine (Agence du Port)' : 'Kévin (Immo Express)';
    await G.notify(`${ag} : nouvelle annonce ! « ${PDEF(id).name} », ${eur(PDEF(id).ask)}. ${PDEF(id).small ? 'Petite surface, petit ticket : ça part vite.' : 'Le vendeur est pressé… et Hugo rôde.'}`, 'SMS');
  },
  diag: async ({ pid }) => G.diagResult(pid),
  preBuyer: async ({ pid, ui }) => G.preBuyer(pid, ui),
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
    const pre = G.preShare(pid);
    if (['banque', 'nadia'].includes(f.type)) ok = Math.random() < Math.min(0.97, 0.55 + 0.08 * G.trust('bertrand') + G.s.rep / 250 + 0.3 * pre - (G.s.mode === 'kaizo' ? 0.2 : 0));
    if (f.type === 'crowd') ok = Math.random() < Math.min(0.98, (G.s.mode === 'kaizo' ? 0.7 : 0.88) + 0.15 * pre);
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
    if (!ps.c || !ps.c.urba || !['compromis', 'detenu'].includes(ps.status)) return;
    const u = ps.c.urba, p = PDEF(pid);
    const ok = Math.random() < (G.s.mode === 'kaizo' ? 0.72 : 0.86);
    if (!ok) { u.status = 'refus'; if (ps.status !== 'compromis') G.log(`Refus d'urbanisme après l'achat de ${p.short} : redépose un dossier ou change de stratégie.`); return G.notify(`Refus de la déclaration préalable pour « ${p.short} »${p.abf ? " : l'ABF n'aime pas les fenêtres prévues" : ''}. Tu peux déposer un dossier modifié.`, 'Mairie'); }
    u.status = 'recours'; u.until = G.s.day + 60;
    if (p.abf) { u.prescr = 0.04; }
    G.schedule(60, 'recoursEnd', { pid });
    if (Math.random() < (G.s.mode === 'kaizo' ? 0.3 : 0.16)) G.schedule(15 + ((Math.random() * 35) | 0), 'recours', { pid });
    await G.notify(`Déclaration préalable accordée pour « ${p.short} »${p.abf ? ", avec des prescriptions de l'ABF (menuiseries bois : +4 % de travaux)" : ''}. Panneau affiché : le délai de recours des tiers (2 mois) commence.`, 'Mairie');
  },
  recours: async ({ pid }) => {
    const ps = G.s.props[pid];
    if (!ps.c || !ps.c.urba || ps.c.urba.status !== 'recours') return;
    const i = await UI.choose("M. Recours, le voisin, conteste ton autorisation (recours gracieux). « Ça va me faire de l'ombre ! » Que fais-tu ?",
      ['Trouver un accord : financer une haie et un mur mitoyen (3 000 €)', 'Laisser aller au tribunal administratif (≈ 5 mois)'], { cancel: false, who: 'M. Recours' });
    if (i === 0) { G.pay(3000, 'Accord amiable avec le voisin'); G.log('Le voisin retire son recours.'); await G.say('M. Recours', 'Bon… avec une belle haie de lauriers, je retire mon recours.'); }
    else { ps.c.urba.status = 'contentieux'; G.schedule(150, 'tribunal', { pid }); await G.say(null, 'Procédure en cours. Prépare-toi à demander une prorogation du compromis…'); }
  },
  recoursEnd: async ({ pid }) => {
    const ps = G.s.props[pid];
    if (!ps.c || !ps.c.urba || ps.c.urba.status !== 'recours') return;
    ps.c.urba.status = 'purge';
    await G.notify(`Aucun recours valable sur « ${PDEF(pid).short} » : ton autorisation est purgée de tout recours.`, 'Mairie');
  },
  tribunal: async ({ pid }) => {
    const ps = G.s.props[pid];
    if (!ps.c || !ps.c.urba || ps.c.urba.status !== 'contentieux') return;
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
  const finFee = Math.round(b.financed * (fin.fee || 0) * (G.skill('fin') >= 3 ? 0.5 : 1));
  const apport = b.apport + finFee;
  if (s.cash < apport) {
    if (!c.retry) { c.retry = true; G.schedule(15, 'acte', { pid }); return G.notify(`Signature reportée : il te manque ${eur(apport - s.cash)} d'apport pour « ${p.short} ». Tu as 15 jours pour les trouver !`, 'Étude Tardieu'); }
    return G.caduc(pid, true);
  }
  await UI.flash();
  s.cash -= apport;
  const opt = G.optFor(pid);
  const travaux = Math.round(F.travaux(p, strat) * (1 + ((c.urba && c.urba.prescr) || 0))) + opt.cost + (c.diagExtra || 0);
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
  // réservations sur plans : elles deviennent des ventes signées, l'acte suivra la fin des travaux
  for (const [ui, r] of Object.entries(c.pre || {})) {
    const u = ps.o.units[ui];
    if (!u) continue;
    if (r.status === 'reserved') {
      Object.assign(u, { status: 'compromis', sold: r.price, agent: r.agent, since: s.day });
      G.schedule(Math.max(75, (strat.days || 0) + 20), 'acteVente', { pid, ui: +ui });
    }
  }
  G.log(`Acte signé : ${p.name} pour ${eur(c.P)}. Apport versé : ${eur(apport)}.`);
  await UI.celebrate({ stamp: 'ACTE', title: 'Tu es propriétaire !', sub: p.name, amount: c.P, color: '#1f5fae' });
  G.xp(80, 'acte signé'); G.badge('acte');
  await G.say('Maître Tardieu', `Et voilà, vous êtes propriétaire de « ${p.name} » ! Prix ${eur(c.P)}, frais d'acte ${eur(b.notaire)}${G.isPro() ? ' (taux réduit marchand de biens)' : ' (plein tarif : tu n\'as pas de statut pro !)'}. Financement : ${fin.label}. Apport versé : ${eur(apport)}.`);
  if (c.urba && c.urba.status !== 'purge') await G.say(null, `Attention : tu as acheté sans attendre ton autorisation d'urbanisme (${c.urba.status === 'none' ? 'dossier à déposer en mairie' : 'en cours'}). Pas de chantier tant qu'elle n'est pas purgée. En cas de refus, il faudra changer de stratégie.`);
  if (strat.lots && strat.lots.length) await G.say(null, `Prochaine étape : lancer le chantier sur place (budget prévu ${eur(travaux)}). Tu peux précommercialiser tes lots dès maintenant, sur plans.`);
  else await G.say(null, 'Prochaine étape : mettre le bien en vente (sur place ou via une agence).');
};

// ---------- chantier ----------
G.startChantier = async pid => {
  const s = G.s, ps = s.props[pid], o = ps.o, strat = STRAT(pid, ps.c.strat);
  if (ps.c.urba && ps.c.urba.status !== 'purge') return G.say(null, `Impossible de démarrer : ton autorisation d'urbanisme n'est pas purgée (${ps.c.urba.status === 'refus' ? 'refusée' : 'en cours'}). Un chantier sans autorisation, c'est l'arrêt de travaux assuré.`);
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
  if (!['detenu', 'travaux', 'vente'].includes(ps.status)) return G.say(null, 'Avant l\'acte, passe par « Précommercialiser sur plans » depuis le bien.');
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
  // promesse de mandat faite pendant la négociation d'achat
  if (ps.promise && agent !== ps.promise) {
    const pa = CONTACTS[ps.promise];
    G.trustDown(ps.promise, 2); G.remember(ps.promise, 'promesse', 'trahie');
    await UI.say(pa.name, `(au téléphone) Vous m'aviez promis la revente de « ${PDEF(pid).short} »… Je m'en souviendrai.`, { mood: 'angry' });
    ps.promise = null;
  }
  const rate = agent === 'direct' || u.status === 'listed' ? (u.rate ?? AGENTS[agent].rate) : await G.negoFees(pid, u, agent);
  if (rate == null) return;
  const est = Math.round(u.est * G.s.market / 500) * 500;
  const j = await UI.choose(`Estimation de « ${u.label} » : ${eur(est)}. À quel prix l'afficher ?`, PRICE_LV.map(l => ({ label: l.label, note: eur(Math.round(est * (1 + l.k) / 500) * 500) })));
  if (j < 0) return;
  Object.assign(u, { status: 'listed', agent, rate, lv: j, price: Math.round(est * (1 + PRICE_LV[j].k) / 500) * 500, since: G.s.day });
  if (ps.status === 'detenu') ps.status = 'vente';
  G.refreshSigns();
  await G.say(null, `« ${u.label} » est en vente à ${eur(u.price)}${o.worksDone ? '' : ' (précommercialisation sur plans)'}. Les acheteurs se manifesteront au fil des jours.`);
};

// Négocier les honoraires d'un mandat de vente : renvoie le taux obtenu (ou null si on annule)
const rateStr = r => (r * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' %';
G.negoFees = async (pid, u, agent) => {
  const ps = G.s.props[pid], o = ps.o, A = CONTACTS[agent], t = G.trust(agent);
  let base = AGENTS[agent].rate - (G.skill('reseau') >= 3 ? 0.005 : 0);
  if (ps.promise === agent) {
    base -= 0.005; ps.promise = null; G.remember(agent, 'promesse', 'tenue'); G.addTrust(agent);
    await UI.say(A.name, 'Promesse tenue, j\'apprécie. Je vous fais un geste sur mes honoraires.', { mood: 'happy' });
  }
  const many = o.units.length > 1;
  const opts = [
    { label: `Accepter ${rateStr(base)}`, tags: [['+', 'confiance ' + A.name.split(' ')[0]]], r: base, ok: 1, trust: 0 },
    { label: 'Proposer une exclusivité de 3 mois', tags: [['−', '1 point d\'honoraires'], ['+', 'vente plus rapide'], ['−', 'un seul agent']], r: base - 0.01, ok: 1, excl: true },
  ];
  if (many) opts.push({ label: 'Lui confier tous les lots', tags: [['−', '0,5 point d\'honoraires']], r: base - 0.005, ok: 1 });
  if (t >= 3) opts.push({ label: 'Faire jouer la fidélité', tags: [['−', '1 point d\'honoraires'], ['+', 'confiance ' + t + '/5']], r: base - 0.01, ok: 1 });
  opts.push({ label: `À prendre ou à laisser : ${rateStr(Math.max(0.02, base - 0.015))}`, tags: [['−', '1,5 point'], ['−', 'risque : vexer l\'agent']], r: base - 0.015, ok: 0.35 + 0.1 * t, risky: true });
  const i = await UI.choose(`${A.name} propose ${rateStr(base)} d'honoraires sur « ${u.label} ». On négocie ?`, opts, { who: A.name });
  if (i < 0) return null;
  const c = opts[i];
  let r = Math.max(0.02, c.r);
  if (Math.random() < c.ok) {
    if (i === 0) { G.addTrust(agent); await UI.say(A.name, 'Parfait, on travaille en confiance. Je m\'y mets dès aujourd\'hui.', { mood: 'happy' }); }
    else { await UI.say(A.name, c.excl ? `Exclusivité ? Alors je descends à ${rateStr(r)} et je mets le bien en vitrine dès demain.` : `D'accord pour ${rateStr(r)}. Vous savez défendre vos intérêts !`); }
    if (c.excl) u.excl = true;
  } else {
    G.trustDown(agent); G.remember(agent, 'honoraires', 'forcé');
    await UI.say(A.name, `Non. Mes honoraires, c'est ${rateStr(base)}, comme tout le monde. Et la prochaine fois, un peu plus de respect.`, { mood: 'angry' });
    r = base;
  }
  if (r < AGENTS[agent].rate - 1e-9) { G.badge('fees'); G.s.stats.fees += 1; }
  return r;
};

G.salesDay = async pid => {
  const s = G.s, ps = s.props[pid], o = ps.o;
  let ev = 0;
  for (let ui = 0; ui < o.units.length; ui++) {
    const u = o.units[ui];
    if (u.status !== 'listed') continue;
    const p = AGENTS[u.agent].speed * (u.excl ? 1.25 : 1) * PRICE_LV[u.lv].f * (s.mode === 'kaizo' ? 0.7 : 1) * (o.worksDone ? 1 : 0.6) * ((o.opt && o.opt.speed) || 1);
    if (Math.random() > p) continue;
    ev++;
    const early = o.worksDone ? 0 : 0.02 + 0.05 * (1 - (o.ch ? G.chProgress(o) : 0)); // sur plans, l'acquéreur négocie plus
    const offer = Math.round(u.price * (0.94 + Math.random() * 0.06 - early) / 500) * 500;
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
    u.status = u.price ? 'listed' : 'none'; u.since = s.day;
    return G.notify(`L'acquéreur de « ${u.label} » n'a pas obtenu son prêt : la vente tombe. Le lot est remis en vente.`, 'Étude Tardieu');
  }
  const fee = Math.round(u.sold * (u.rate ?? AGENTS[u.agent].rate));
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
  G.ensureCareer();
  const grade = G.grade(b, o.prevision, o);
  s.stats.profit += b.profit; s.stats.grades.push(grade);
  G.xp(60 + Math.max(0, Math.min(300, b.profit / 1000)) + { A: 80, B: 50, C: 25, D: 10, E: 0 }[grade], 'opération soldée');
  G.badge('revente'); if (b.ratio > 0.2) G.badge('marge20'); if (o.travauxPrevu > 0 && o.travaux <= o.travauxPrevu) G.badge('budget');
  o.grade = grade;
  G.repUp(b.profit > 0 ? 10 : -5);
  for (const id of o.used) G.addTrust(id);
  ps.status = 'vendu'; ps.result = { profit: b.profit, net: b.net, ratio: b.ratio, days };
  G.log(`Opération soldée : ${p.name}. Marge ${eur(b.profit)} (${pct(b.ratio)}), net pour toi ${eur(b.net)}.`);
  if (s.missions.m5 !== 'done') G.mission('m5', 'done');
  G.refreshSigns();
  await UI.celebrate({ stamp: 'VENDU', title: 'Opération soldée', sub: `${p.name} · marge ${eur(b.profit)}`, amount: back, color: back >= 0 ? '#c8961e' : '#d6453d' });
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

// ---------- précommercialisation sur plans (avant l'acte) ----------
G.preUnits = pid => {
  const ps = G.s.props[pid];
  if (ps.o) return ps.o.units;
  const strat = STRAT(pid, ps.c.strat), opt = G.optFor(pid);
  return F.units(strat, G.s.market * (1 + opt.value)).map(u => ({ ...u, est: u.v }));
};
G.preShare = pid => {
  const ps = G.s.props[pid];
  if (!ps || !ps.c) return 0;
  const units = G.preUnits(pid), tot = units.reduce((a, u) => a + (u.v || u.est || 0), 0);
  let done = 0;
  for (const [ui, r] of Object.entries(ps.c.pre || {})) if (r.status === 'reserved') done += r.price;
  if (ps.o) for (const u of ps.o.units) if ((u.status === 'compromis' || u.status === 'sold') && !(ps.c.pre && ps.c.pre[ps.o.units.indexOf(u)])) done += u.sold;
  return tot ? Math.min(1, done / tot) : 0;
};
const PRE_DELAY = { sandrine: [7, 14], kevin: [9, 18], direct: [18, 35] };
G.preSell = async pid => {
  const ps = G.s.props[pid], c = ps.c;
  c.pre = c.pre || {};
  const units = G.preUnits(pid);
  const free = units.map((u, i) => i).filter(i => !c.pre[i] && (!ps.o || ps.o.units[i].status === 'none'));
  if (!free.length) return G.say(null, 'Tous les lots sont déjà réservés ou en recherche d\'acquéreur.');
  let ui = free[0];
  if (free.length > 1) {
    const i = await UI.choose('Quel lot proposer sur plans ?', free.map(j => ({ label: units[j].label, note: `valeur après travaux ${eur(units[j].v)}` })));
    if (i < 0) return; ui = free[i];
  }
  const ags = ['sandrine', 'kevin', 'direct'].filter(a => a === 'direct' || G.met(a));
  const k = await UI.choose('Qui cherche l\'acquéreur ?', ags.map(a => ({ label: AGENTS[a].label, note: `${a === 'direct' ? '0 %' : `honoraires ${AGENTS[a].rate * 100} %`} · réponse en ${PRE_DELAY[a][0]} à ${PRE_DELAY[a][1]} jours` })));
  if (k < 0) return;
  const agent = ags[k], [d0, d1] = PRE_DELAY[agent];
  c.pre[ui] = { status: 'search', agent };
  G.schedule(d0 + ((Math.random() * (d1 - d0)) | 0), 'preBuyer', { pid, ui });
  await G.say(null, `« ${units[ui].label} » est proposé sur plans. Un acquéreur qui réserve avant même ton achat, c'est un argument massue pour les banques… mais il voudra une remise.`);
};
G.preBuyer = async (pid, ui) => {
  const ps = G.s.props[pid], c = ps.c;
  if (!c || !c.pre || !c.pre[ui] || c.pre[ui].status !== 'search' || ['perdu', 'vendu'].includes(ps.status)) return;
  const u = G.preUnits(pid)[ui], v = u.v || u.est, r = c.pre[ui];
  const before = ps.status === 'compromis';
  const disc = (before ? 0.09 : 0.06) + Math.random() * 0.03;
  const offer = Math.round(v * (1 - disc) / 500) * 500;
  const c1 = Math.round(v * 0.95 / 500) * 500, c2 = Math.round(v * 0.97 / 500) * 500;
  FX.alert();
  const i = await UI.choose(`Un acquéreur veut réserver « ${u.label} » sur plans (valeur après travaux ${eur(v)}). Il propose ${eur(offer)}, ${before ? "puisque tu n'as même pas encore acheté" : 'puisque les travaux ne sont pas finis'}.`, [
    { label: `Accepter ${eur(offer)}`, note: 'réservation immédiate' },
    { label: `Montrer plans et prestations : ${eur(c1)}`, note: 'il accepte souvent' },
    { label: `Garantir la date de livraison : ${eur(c2)}`, note: 'une chance sur deux' },
    { label: 'Refuser et attendre un autre acquéreur' },
  ], { cancel: false, who: 'Acquéreur' });
  let price = null;
  if (i === 0) price = offer;
  if (i === 1) { if (Math.random() < 0.65) price = c1; }
  if (i === 2) { if (Math.random() < 0.5) price = c2; }
  if (i === 3) { G.schedule(10 + ((Math.random() * 15) | 0), 'preBuyer', { pid, ui }); return G.say(null, 'Tu laisses filer. Ton agent continue de chercher.'); }
  if (!price) {
    G.schedule(12 + ((Math.random() * 15) | 0), 'preBuyer', { pid, ui });
    return G.say('Acquéreur', 'Non, c\'est trop pour un bien que je ne peux même pas visiter fini. Tant pis.');
  }
  FX.win();
  if (ps.o) {
    const unit = ps.o.units[ui];
    Object.assign(unit, { status: 'compromis', sold: price, agent: r.agent, since: G.s.day });
    delete c.pre[ui];
    G.schedule(Math.max(75, Math.round((1 - (ps.o.ch ? G.chProgress(ps.o) : 0)) * 120) + 20), 'acteVente', { pid, ui });
  } else Object.assign(r, { status: 'reserved', price });
  G.log(`Réservation sur plans : ${u.label} à ${eur(price)}.`);
  await G.say('Acquéreur', `Marché conclu à ${eur(price)} ! Je signe le contrat de réservation et je verse mon dépôt de garantie.`);
  await G.say(null, `Précommercialisation : ${pct(G.preShare(pid))} du chiffre d'affaires réservé. Les financeurs vont adorer.`);
};

// ---------- condition suspensive de diagnostics ----------
G.diagResult = async pid => {
  const ps = G.s.props[pid], c = ps.c, p = PDEF(pid);
  if (!c || ps.status !== 'compromis') return;
  c.diagDone = true;
  if (ps.constats) ps.constats.missed = 0;
  const prob = { bon: 0.1, rafraichir: 0.3, renover: 0.5, gros: 0.7 }[p.etat] || 0.3;
  if (Math.random() > prob) return G.notify(`Diagnostics de « ${p.short} » : rien d'anormal. La condition suspensive est levée.`, 'Étude Tardieu');
  const issue = ['de l\'amiante dans les dalles de sol', 'des termites dans la charpente', 'du plomb dans les anciennes peintures', 'une installation de gaz dangereuse'][(Math.random() * 4) | 0];
  const cost = Math.max(1000, Math.round(c.P * (0.04 + Math.random() * 0.05) / 500) * 500);
  FX.alert();
  const i = await UI.choose(`Diagnostics de « ${p.short} » : ${issue}. Coût estimé : ${eur(cost)}. Grâce à ta condition suspensive, tu as le choix.`, [
    { label: `Renégocier le prix de ${eur(cost)}`, note: 'le vendeur accepte souvent' },
    { label: 'Me retirer sans pénalité' },
    { label: 'Continuer au même prix', note: 'le surcoût ira dans les travaux' },
  ], { cancel: false, who: 'Maître Tardieu' });
  if (i === 1) return G.caduc(pid, false);
  c.diagExtra = cost;
  if (i === 0) {
    if (Math.random() < 0.75) { c.P -= cost; ps.deal = c.P; G.repUp(1); return G.say(p.seller.name, `Bon… c'est la loi, je ne peux pas vous le cacher. Va pour ${eur(c.P)}.`); }
    const j = await UI.choose(`${p.seller.name} refuse de baisser le prix. Que fais-tu ?`, ['Me retirer sans pénalité', 'Continuer au même prix'], { cancel: false });
    if (j === 0) return G.caduc(pid, false);
  }
  await G.say(null, `Le surcoût de ${eur(cost)} sera ajouté à ton budget travaux.`);
};

// ---------- changement de stratégie après un refus d'urbanisme ----------
G.switchStrat = async pid => {
  const ps = G.s.props[pid], c = ps.c, o = ps.o, p = PDEF(pid);
  const alts = p.strats.filter(x => !x.urba && x.id !== c.strat);
  const i = await UI.choose('Ton autorisation est refusée. Vers quelle stratégie basculer ?', alts.map(x => ({ label: x.label })));
  if (i < 0) return;
  const st = alts[i];
  c.strat = st.id; c.urba = null; ps.strat = st.id;
  o.travauxPrevu = F.travaux(p, st) + (o.opt ? o.opt.cost : 0);
  o.units = F.units(st, 1 + ((o.opt && o.opt.value) || 0)).map(u => ({ ...u, est: u.v, status: 'none' }));
  o.worksDone = !(st.lots && st.lots.length);
  G.log(`${p.short} : nouvelle stratégie, ${st.label}.`);
  await G.say(null, `Nouvelle stratégie pour « ${p.short} » : ${st.label}. Les frais déjà engagés sont perdus, c'est le prix du risque pris sans condition suspensive.`);
};

// ---------- mini-jeux de chantier ----------
G.miniGame = async pid => {
  const s = G.s, ps = s.props[pid], o = ps.o, ch = o.ch;
  if (ps.status !== 'travaux') return;
  const lot = ch.lots[ch.i], kind = MG.FOR_LOT[lot.key] || 'paint';
  await UI.say(CONTACTS[lot.art].name, {
    demol: "Tu viens nous aider à casser ? Vas-y, mais vise bien les briques fissurées !",
    elec: "Tu tombes bien, j'ai six raccordements à faire. Attention à la précision !",
    paint: "Un rouleau pour toi ! Il faut couvrir tout le mur avant que ça sèche.",
    tranchee: 'On creuse la tranchée pour les réseaux. Ni trop, ni trop peu !',
  }[kind]);
  const sc = await MG.play(kind);
  G.xp(sc * 30, 'coup de main');
  const lines = [];
  ch.superUntil = s.day + 13;
  if (lot.absent > 0 && sc >= 0.4) { lot.absent = 0; lines.push(`${CONTACTS[lot.art].name} revient sur le chantier, motivé par ton coup de main.`); }
  const gain = sc * 3 / Math.max(1, lot.dur);
  lot.prog += gain;
  lines.push(`Ton aide fait avancer le lot de ${Math.round(gain * 100)} %.`);
  if (sc >= 0.85) {
    const save = Math.round(lot.cost * 0.03 / 50) * 50;
    if (lot.started && save > 0) { o.envelope += save; o.travaux -= save; lines.push(`Travail impeccable : ${eur(save)} économisés sur le lot.`); }
    if (lot.key === 'fin') { ch.bonus += 0.005; lines.push('Les finitions sont soignées : +0,5 % sur le prix de revente.'); }
  } else if (sc < 0.25 && lot.started) {
    const extra = Math.round(lot.cost * 0.015 / 50) * 50;
    G.spend(ps, extra, 'Reprise de ton travail sur le chantier');
    lines.push(`Il faut reprendre ce que tu as fait : ${eur(extra)} de plus.`);
  }
  await UI.say('Chantier', lines.join(' ') + ' Trois jours ont passé.');
  await G.advance(3);
};
