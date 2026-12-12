// Lieux, PNJ, menus, panneaux, écran titre et démarrage.
async function menu(prompt, who, build) {
  while (!G.s.over) {
    const opts = build().filter(Boolean);
    const i = await UI.choose(typeof prompt === 'function' ? prompt() : prompt, [...opts, { label: 'Sortir' }], { who });
    if (i < 0 || i === opts.length) return;
    await opts[i].fn();
    if (opts[i].leave || IV.active) return; // une visite commence : on quitte le menu
  }
}
async function pickProp(prompt, filter, note) {
  const ids = Object.keys(G.s.props).filter(id => filter(id, G.s.props[id]));
  if (!ids.length) { await UI.say(null, 'Aucun bien concerné pour le moment.'); return null; }
  const i = await UI.choose(prompt, ids.map(id => ({ label: PDEF(id).name, note: note ? note(id) : STATUS[G.s.props[id].status] })));
  return i < 0 ? null : ids[i];
}
const finPending = (id, ps) => ps.status === 'compromis' && ps.c.fin.status !== 'ok' && ps.c.fin.status !== 'pending';
const meetOpt = (id, cond, why) => !G.met(id) && { label: `Faire connaissance : ${CONTACTS[id].name}`, note: CONTACTS[id].role, disabled: cond === false, why, fn: () => meetScene(id) };

const MEET = {
  claire: "J'investis dans les opérations des membres Greenbull : prêt à 10 % ou co-investissement à 50/50 de la marge. Ma règle : jamais sous 15 % de marge sur prix de revient.",
  nadia: "Je négocie les crédits des marchands de biens. Avec moi, la banque répond plus vite et le taux est meilleur. Mais d'abord : une SAS et une première opération !",
  lea: 'Pour une division en appartements, il te faut des plans et un dossier solide pour la mairie. Et si tu es en société, un architecte est obligatoire pour un permis de construire.',
  paul: "Une division parcellaire commence toujours par un bornage. Je fixe les limites, je prépare le plan de division, et tu déposes ta DP.",
  sandrine: "Bienvenue à l'Agence du Port ! Mes biens sont… disons… estimés avec optimisme. Mais je vends vite !",
  kevin: 'Salut ! Immo Express, honoraires à 4 %. Si tu me ramènes des affaires, je te refile mes meilleurs mandats en avant-première.',
  tardieu: "Maître Tardieu. Compromis, actes, conditions suspensives… Tout passe par moi. Et je ne me presse jamais.",
  bertrand: "Bertrand Prudent, Crédit d'Oriane. Nous finançons les SAS de marchands de biens, in fine, jusqu'à 90 %. Il nous faut un historique et une marge solide.",
  juliette: "Juliette Bilan. On commence par une EI de marchand de biens, puis une SAS à l'IS quand tu veux emprunter. Et une holding pour réinvestir tes bénéfices.",
  cerfa: "Mme Cerfa, urbanisme. Le PLU est consultable ici. Pour diviser, c'est une déclaration préalable, et ne comptez pas sur moi pour aller plus vite.",
  momo: "Momo Rénov ! Je fais tout : démolition, électricité, peinture. Prix correct, je suis là le matin… la plupart du temps.",
  jojo: "Jojo Bricole, 20 % moins cher que tout le monde ! Bon, parfois j'ai d'autres chantiers, mais je reviens toujours. Enfin, souvent.",
  batiplus: 'Batiplus SARL, entreprise générale. Plus chers, mais délais tenus et garantie décennale béton.',
  elecpro: "Élec'Pro : électricité et plomberie aux normes, Consuel compris. Rapides et fiables.",
};
async function meetScene(id) {
  G.meet(id);
  const C = CONTACTS[id], first = C.name.split(' ')[0];
  await UI.say(C.name, MEET[id]);
  // première impression : le ton choisi compte, et le contact s'en souvient
  if (!ARTISANS.includes(id)) {
    const i = await UI.choose('Comment te présentes-tu ?', [
      { label: 'En pro : carte de visite et projet chiffré', tags: [['+', 'réputation']] },
      { label: 'En toute simplicité : on parle du quartier', tags: [['+', 'confiance ' + first]] },
      { label: 'Cash : « Vos meilleures affaires, c\'est pour moi »', tags: [['+', 'gros gain de confiance'], ['−', 'peut agacer']] },
    ], { who: C.name, cancel: false });
    if (i === 0) { G.repUp(2); G.remember(id, 'ton', 'pro'); await UI.say(C.name, 'Sérieux et préparé. On va bien s\'entendre.'); }
    if (i === 1) { G.addTrust(id); G.remember(id, 'ton', 'simple'); await UI.say(C.name, 'Ça fait plaisir, quelqu\'un qui prend le temps de discuter !', { mood: 'happy' }); }
    if (i === 2) {
      if (Math.random() < 0.5) { G.addTrust(id, 2); G.remember(id, 'ton', 'cash'); await UI.say(C.name, 'Ha ! J\'aime les gens qui en veulent. Je garde votre numéro.', { mood: 'happy' }); }
      else { G.remember(id, 'ton', 'agace'); await UI.say(C.name, 'Doucement… On ne se connaît pas encore.', { mood: 'angry' }); }
    }
  }
  UI.toast(`★ ${C.name} rejoint ton réseau`);
}

// ---------- bâtiments ----------
const PLACES = {
  home: () => menu('Ta chambre dans la coloc Greenbull. Un lit, un bureau, un ordinateur.', null, () => [
    { label: 'Dormir jusqu\'à demain', fn: () => G.advance(1) },
    { label: 'Attendre…', fn: waitMenu },
    { label: 'Ordinateur : BriqueFund (crowdfunding)', fn: async () => { const id = await pickProp('Quel dossier présenter à BriqueFund ?', finPending); if (id) await G.requestFin(id, 'crowd'); } },
    { label: 'Ordinateur : prix DVF du secteur', fn: panelDVF },
    { label: 'Sauvegarder (sauvegarde manuelle)', fn: saveNow },
  ]),

  greenbull: async () => {
    if (G.s.missions.m1 === 'active') await introGreenbull();
    await menu("Incubateur Greenbull. Des bureaux partagés, un tableau blanc couvert de bilans d'opérations.", 'Marc Taurel', () => [
      { label: 'Demander conseil à Marc', fn: () => UI.say('Marc Taurel', advice()) },
      G.s.flags.t2found && G.s.missions.m3 === 'active' && !G.s.flags.t2given && { label: 'Présenter le T2 de la rue Basse à Sophie', fn: giveT2 },
      { label: 'Parler à Sophie', fn: () => UI.say('Sophie Merle', SOPHIE[(Math.random() * SOPHIE.length) | 0]) },
      { label: 'Fiche méthode : le lexique du MDB', fn: panelLexique },
    ]);
    if (G.s.missions.m1 === 'done' && !G.s.flags.hugoMet) await hugoScene();
  },

  mairie: () => menu("Mairie de Sainte-Ondine, service de l'urbanisme.", 'Mme Cerfa', () => [
    meetOpt('cerfa'),
    { label: "Consulter le PLU d'un bien (1 j)", fn: async () => {
      const id = await pickProp('Quel bien ?', (id, ps) => !['hidden', 'vendu', 'perdu'].includes(ps.status));
      if (!id) return;
      if (!G.s.props[id].plu) await G.advance(1);
      G.s.props[id].plu = true;
      const p = PDEF(id);
      await UI.say('Mme Cerfa', PLU[p.zone] + (p.abf ? ' Ce bien est dans le périmètre de l\'église : avis de l\'ABF obligatoire.' : ''));
      if (p.strats.some(s => s.needsPLU)) UI.toast('Nouvelles stratégies débloquées pour ce bien');
    } },
    { label: 'Déposer une déclaration préalable', fn: depotDP },
    { label: 'Où en sont mes dossiers ?', fn: async () => {
      const ids = Object.keys(G.s.props).filter(id => G.s.props[id].c && G.s.props[id].c.urba && ['compromis', 'detenu'].includes(G.s.props[id].status));
      if (!ids.length) return UI.say('Mme Cerfa', 'Vous n\'avez aucun dossier en cours.');
      for (const id of ids) await UI.say('Mme Cerfa', `${PDEF(id).short} : ${urbaLabel(G.s.props[id].c.urba)}.`);
    } },
  ]),

  port: () => agency('port', 'sandrine'),
  express: () => agency('express', 'kevin'),

  cafe: () => menu('Café du Commerce. Ça sent le café serré et les bons tuyaux.', null, () => [
    meetOpt('claire', G.s.rep >= 10 || G.s.missions.m3 === 'done', "Claire : « Reviens quand tu auras fait tes preuves, une première commission par exemple. »"),
    meetOpt('nadia'), meetOpt('lea'), meetOpt('paul'),
    G.met('claire') && { label: 'Présenter un dossier à Claire', note: `jusqu'à ${eur(G.claireCap())}`, fn: async () => {
      const id = await pickProp('Quel dossier ?', finPending);
      if (!id) return;
      const i = await UI.choose('Quelle formule ?', [{ label: 'Prêt à 10 %/an', note: 'tu gardes toute la marge' }, { label: 'Co-investissement 50/50', note: 'pas d\'intérêts, marge partagée' }]);
      if (i >= 0) await G.requestFin(id, i ? 'claire_coinv' : 'claire_pret');
    } },
    G.met('nadia') && { label: 'Monter un dossier bancaire avec Nadia', fn: async () => { const id = await pickProp('Quel dossier ?', finPending); if (id) await G.requestFin(id, 'nadia'); } },
    G.met('lea') && { label: 'Commander des plans à Léa', fn: () => orderPrereq('lea', 10) },
    G.met('paul') && { label: 'Commander un bornage à Paul', fn: () => orderPrereq('paul', 15) },
    { label: 'Prendre un café et écouter les rumeurs (1 €)', note: G.s.ev && G.s.ev.kind === 'rumeur' && !G.s.ev.heard ? 'ça chuchote au comptoir…' : null, fn: async () => {
      G.s.cash -= 1; G.hud();
      const r = G.hearRumor();
      if (r) { await UI.say('Le patron', r, { mood: 'happy' }); E.pins = []; UI.toast('Noté au journal : vendeur pressé'); return; }
      await UI.say('Le patron', RUMEURS[(Math.random() * RUMEURS.length) | 0]());
    } },
  ]),

  banque: () => menu("Crédit d'Oriane. Moquette épaisse, plantes vertes en plastique.", 'Bertrand Prudent', () => [
    meetOpt('bertrand'),
    G.met('bertrand') && { label: 'Demander un financement', fn: async () => { const id = await pickProp('Quel dossier ?', finPending); if (id) await G.requestFin(id, 'banque'); } },
    G.met('bertrand') && { label: 'Mes conditions', fn: () => UI.say('Bertrand Prudent', `Taux in fine du moment : ${pct(G.finOptions().banque.rate)}. Financement jusqu'à 90 % du besoin. Conditions : une SAS, au moins une opération réalisée, et 15 % de marge minimum.`) },
  ]),

  notaire: () => menu('Étude de Maître Tardieu. Des piles de dossiers jusqu\'au plafond.', 'Maître Tardieu', () => [
    meetOpt('tardieu'),
    G.met('tardieu') && { label: 'Signer un compromis', fn: compromisScene },
    G.met('tardieu') && { label: 'Point sur mes dossiers', fn: async () => {
      const ids = Object.keys(G.s.props).filter(id => G.s.props[id].status === 'compromis');
      if (!ids.length) return UI.say('Maître Tardieu', 'Aucun compromis en cours.');
      for (const id of ids) await UI.say('Maître Tardieu', compromisLabel(id));
    } },
  ]),

  compta: () => menu('Cabinet Bilan, expert-comptable.', 'Juliette Bilan', () => [
    meetOpt('juliette'),
    G.met('juliette') && G.s.structure === 'aucun' && !G.has('structure') && { label: 'Créer mon EI de marchand de biens', note: 'gratuit · 5 jours', fn: async () => {
      G.schedule(5, 'structure', { to: 'ei' });
      await UI.say('Juliette Bilan', "C'est parti : déclaration d'activité de marchand de biens au guichet unique. Tu seras imposé à l'impôt sur le revenu, cotisations comprises (≈ 45 % de la marge). C'est simple, mais pour emprunter il faudra une SAS.");
    } },
    G.met('juliette') && ['aucun', 'ei'].includes(G.s.structure) && !G.has('structure', d => d.to === 'sas') && { label: 'Créer une SAS de marchand de biens', note: '1 500 € · 15 jours', disabled: G.s.cash < 1500, why: 'Il te faut 1 500 € (statuts, annonce légale, greffe, dépôt du capital).', fn: async () => {
      G.pay(1500, 'Création de la SAS'); G.schedule(15, 'structure', { to: 'sas' });
      await UI.say('Juliette Bilan', "Statuts, annonce légale, dépôt du capital, immatriculation : 15 jours. Ta SAS paiera l'IS : 15 % jusqu'à 42 500 € de bénéfice annuel, 25 % au-delà. Et les banques te prendront au sérieux.");
    } },
    G.met('juliette') && G.s.structure === 'sas' && !G.has('structure') && { label: 'Créer une holding', note: '2 000 € · 20 jours', disabled: G.s.cash < 2000 || G.s.opsDone < 2, why: 'Il faut 2 000 € et au moins 2 opérations réalisées.', fn: async () => {
      G.pay(2000, 'Création de la holding'); G.schedule(20, 'structure', { to: 'holding' });
      await UI.say('Juliette Bilan', 'La holding détiendra ta SAS : les dividendes remontent avec seulement 5 % de quote-part imposable (régime mère-fille). Tu réinvestis presque tout. Et ta surface financière rassure les banques.');
    } },
    G.met('juliette') && { label: 'Conseil fiscal', fn: async () => {
      await UI.say('Juliette Bilan', "Revente d'un logement ancien (plus de 5 ans) : pas de TVA. Revente d'un terrain à bâtir acheté à un particulier : TVA sur la marge. Rénovation qui remet l'immeuble à neuf : TVA sur le prix total, mais tu récupères celle des travaux. Calcule toujours avant d'acheter !");
      await UI.say('Juliette Bilan', `Ton statut actuel : ${STRUCT[G.s.structure]}. Frais de notaire ${G.isPro() ? 'réduits (≈ 2,5 %)' : 'pleins (≈ 7,5 %) : immatricule-toi !'}.`);
    } },
  ]),

  boulangerie: () => menu('Boulangerie Fournil. Odeur de croissants chauds.', 'Mme Fournil', () => [
    { label: 'Discuter avec Mme Fournil', fn: boulangere },
    { label: 'Acheter une baguette (1,20 €)', fn: async () => { G.s.cash -= 1.2; G.hud(); await UI.say('Mme Fournil', "Et voilà ! Bien cuite, comme d'habitude."); } },
  ]),

  brico: () => menu('Brico Sud : matériaux, outillage… et les artisans du coin au comptoir.', null, () => [
    meetOpt('momo'), meetOpt('jojo'), meetOpt('pinceau'), meetOpt('plombix'),
    meetOpt('toitures', G.s.rep >= 10, 'Toitures du Littoral : « On ne monte pas sur un toit pour n\'importe qui (réputation 10). »'),
    { label: 'Consulter l\'annuaire des artisans', fn: panelAnnuaire },
    meetOpt('elecpro', G.s.rep >= 10, "Élec'Pro : « On a déjà trop de chantiers. Revenez quand on parlera de vous en ville (réputation 10). »"),
    meetOpt('batiplus', G.s.rep >= 15, 'Batiplus : « Nous travaillons avec des clients qui ont des références (réputation 15). »'),
    { label: 'Regarder les prix des matériaux', fn: () => UI.say('Le vendeur', "Rafraîchir : ≈ 300 à 350 €/m². Rénovation complète : ≈ 800 à 950 €/m². Remise à neuf lourde : 1 200 €/m² et plus. Et ça augmente chaque trimestre !") },
  ]),
  eglise: () => UI.say(null, "L'église Saint-Ondin, monument historique. Tout projet dans un rayon de 500 m passe par l'Architecte des Bâtiments de France."),
  capitainerie: () => UI.say(null, 'La capitainerie est fermée. Un écriteau : « Retour de pêche à 17 h ».'),
};

const SOPHIE = [
  "Mon premier deal, je l'ai trouvé chez le boulanger. Le off-market, c'est 80 % de ma marge.",
  "Fais toujours ton bilan AVANT de négocier. Le prix d'achat maximum sort du compte à rebours, pas de ton intuition.",
  "Un chantier non suivi est un chantier qui dérive. Passe le voir au moins une fois par semaine.",
  'Ne renonce jamais à la condition suspensive de prêt si ton financement n\'est pas déjà sécurisé.',
  "Précommercialise tes lots à mi-chantier : les acheteurs signent sur plans et tu raccourcis ton portage.",
];
const RUMEURS = [
  () => `Il paraît que le marché ${G.s.market >= 1 ? 'monte doucement' : 'commence à baisser'}… Les agences le sentent.`,
  () => "Bétonix achète tous les grands terrains du côté du chemin des Pins. Ce Massif ne recule devant rien.",
  () => 'Hugo Lacombe ? Il fait des offres sans même visiter. Un jour ça va lui coûter cher.',
  () => "Kévin d'Immo Express garde ses meilleurs mandats pour les investisseurs qu'il connaît bien.",
  () => 'La boulangère connaît tout le monde. Si une maison va se vendre, elle le sait avant le notaire.',
];

async function agency(bid, agentId) {
  const A = CONTACTS[agentId];
  if (G.met(agentId)) {
    const mem = G.recall(agentId, 'promesse') === 'trahie' ? 'Tiens, celui qui ne tient pas ses promesses…' : G.recall(agentId, 'nego') === 'insulte' ? 'Ah, c\'est vous. Vous avez une offre sérieuse, cette fois ?' : G.recall(agentId, 'nego') === 'ok' ? 'Mon acquéreur préféré ! J\'ai peut-être quelque chose pour vous.' : null;
    if (mem) await UI.say(A.name, mem, { memory: true, mood: /préféré/.test(mem) ? 'happy' : 'angry' });
  }
  await menu(bid === 'port' ? 'Agence du Port. Des photos de villas avec vue mer en vitrine.' : 'Immo Express. Des annonces punaisées partout.', A.name, () => [
    meetOpt(agentId),
    { label: 'Voir les annonces', fn: () => panelAnnonces(bid) },
    G.met(agentId) && { label: 'Négocier une annonce avec ' + A.name.split(' ')[0], note: "l'agent présente ton offre au vendeur", fn: async () => {
      const id = await pickProp('Quel bien veux-tu négocier ?', (id, ps) => ps.status === 'listed' && PDEF(id).agency === bid);
      if (id) await negoAgentChecked(id, agentId);
    } },
    G.met(agentId) && { label: 'Confier un mandat de vente', fn: async () => { const id = await pickProp('Quel bien vendre ?', (id, ps) => ps.o && ['detenu', 'travaux', 'vente'].includes(ps.status)); if (id) await G.listUnit(id, agentId); } },
    bid === 'express' && G.s.missions.m3 === 'active' && !G.s.flags.t2found && { label: 'Demander un T2 pour Sophie', fn: async () => {
      G.meet('kevin');
      G.s.flags.t2found = true;
      await UI.say('Kévin Morel', "Un T2 à rénover sous 110 000 € ? J'ai pile ce qu'il faut : 42 m² rue Basse, 98 000 €, propriétaire pressé. Ramène-moi ta cliente !");
      await UI.say(null, "Va présenter le bien à Sophie à l'incubateur. Si elle achète, tu touches ta commission d'apporteur d'affaires.");
    } },
  ]);
}

// ---------- scènes ----------
async function introGreenbull() {
  G.meet('marc'); G.meet('sophie');
  await UI.say('Marc Taurel', `Te voilà ! Bienvenue chez Greenbull, ${G.s.name}. Ici, on forme des marchands de biens : on achète, on valorise, on revend avec une marge.`);
  await UI.say('Marc Taurel', "Tu n'as pas un euro ? Normal. Ton capital, c'est ton réseau : agents, notaire, artisans, banquiers… et les investisseurs Greenbull comme Claire, qui financent les membres sérieux.");
  await UI.say('Marc Taurel', "Trois choses pour démarrer. Un : rencontre des pros en ville. Deux : Sophie cherche un T2, trouve-le et touche une commission d'apporteur d'affaires. Trois : immatricule-toi chez Juliette, au Cabinet Bilan.");
  await UI.say('Sophie Merle', "Enchantée ! Un T2 à rénover à moins de 110 000 €, centre-ville. Je paie 2 500 € de commission si j'achète.");
  G.mission('m1', 'done'); G.mission('m2', 'active'); G.mission('m3', 'active'); G.mission('m4', 'active');
  G.checkMissions();
}

async function hugoScene() {
  G.s.flags.hugoMet = true;
  const p = E.player;
  const h = E.addNpc({ id: 'hugo', x: p.x + 4, y: p.y, pal: 'hugo', dir: 2 });
  h.mark = true;
  await E.walkNpc(h, [[-1, 0], [-1, 0], [-1, 0]]);
  h.dir = 2; p.dir = 3; h.mark = false;
  await UI.say('Hugo Lacombe', `Alors c'est toi, le petit nouveau de la promo ? Hugo Lacombe. Je serai le meilleur marchand de biens de la ${REGION}, et toi, tu ramasseras mes miettes.`);
  const win = await Battle.quiz(4);
  G.s.lastQuiz = G.s.day;
  if (win) { G.repUp(3); G.xp(30, 'duel gagné'); G.badge('hugo'); G.remember('hugo', 'wins', (G.recall('hugo', 'wins') || 0) + 1); await UI.say('Hugo Lacombe', "Pfff… Coup de chance. On se reverra sur le terrain : quand une affaire traîne, c'est moi qui la prends !"); }
  else await UI.say('Hugo Lacombe', "Trop facile. Révise ton lexique… et surveille les annonces : celles qui traînent, je les prends.");
  E.npcs.splice(E.npcs.indexOf(h), 1);
  spawnHugo();
}

async function giveT2() {
  G.s.flags.t2given = true;
  await UI.say('Sophie Merle', "Rue Basse, 42 m², 98 000 €… C'est exactement ce qu'il me faut ! Je signe le compromis demain. Ta commission tombera à l'acte, dans un mois environ.");
  G.schedule(30, 'commission', { amount: 2500, why: "Commission d'apporteur d'affaires (T2 rue Basse)", mission: 'm3' });
  G.addTrust('kevin'); G.addTrust('sophie');
}

async function boulangere() {
  if (G.s.missions.m1 !== 'done') return UI.say('Mme Fournil', 'Bonjour ! Vous êtes nouveau ici, vous ? Passez donc dire bonjour à l\'incubateur, en haut de la rue.');
  if (!G.s.flags.ponsTip) {
    G.s.flags.ponsTip = true;
    await UI.say('Mme Fournil', "Vous cherchez des maisons ? La pauvre Mme Pons est partie cet hiver… Ses trois enfants vivent à l'autre bout du pays et ne savent pas quoi faire de la maison, rue des Lilas, près de Brico Sud.");
    await UI.say('Mme Fournil', "Ils passent la semaine pour vider la maison. Allez frapper, de ma part !");
    G.log('Tuyau off-market : la maison Pons (succession), rue des Lilas.');
    return;
  }
  const L = ["Les héritiers Pons ? Ils sont gentils mais pressés de régler la succession.", "Ici tout se sait : quand une maison se vend, je l'apprends avant l'agence !", 'Un croissant ? Il est encore chaud.'];
  await UI.say('Mme Fournil', L[(Math.random() * L.length) | 0]);
}

async function ponsMeeting() {
  const ps = G.s.props.pons;
  await UI.say('Famille Pons', "Bonjour… Ah, c'est Mme Fournil qui vous envoie ? On ne veut pas passer par une agence : on aimerait vendre vite et simplement. Disons… 158 000 € ?");
  const i = await UI.choose('Que fais-tu de cette affaire off-market ?', [
    { label: 'Je la travaille moi-même', note: 'visite, bilan, négociation' },
    { label: 'Je la transmets à Sophie', note: "commission d'apport de 4 000 €" },
  ], { cancel: false });
  if (i === 0) { G.list('pons'); await UI.say(null, 'Bien off-market : pas d\'agence, pas de concurrence… et pas de Hugo. Visite-le, puis fais ton bilan.'); }
  else {
    ps.status = 'perdu'; ps.given = true;
    G.schedule(45, 'commission', { amount: 4000, why: "Commission d'apport d'affaires (maison Pons)" });
    G.addTrust('sophie');
    await UI.say('Sophie Merle', '(au téléphone) Génial ! Je m\'en occupe. 4 000 € pour toi à la signature. Le métier d\'apporteur, c\'est la meilleure école !');
  }
}

async function compromisScene() {
  const id = await pickProp('Quel bien ?', (id, ps) => ps.status === 'accord', id => `prix convenu ${eur(G.s.props[id].deal)}`);
  if (!id) return;
  const ps = G.s.props[id], p = PDEF(id);
  const fin = G.finOptions(id).claire_coinv;
  const opts = p.strats.map(s => {
    const b = F.bilan(p, s, ps.deal, { structure: G.s.structure, fin, market: G.s.market });
    const locked = s.needsPLU && !ps.plu;
    return { label: s.label, note: locked ? 'consulte le PLU en mairie' : `marge ≈ ${pct(b.ratio)}`, disabled: locked, why: 'Consulte d\'abord le PLU en mairie : cette stratégie dépend des règles d\'urbanisme.' };
  });
  const j = await UI.choose(`Le compromis fixe ta stratégie et ses conditions suspensives. Laquelle pour « ${p.short} » ?`, opts);
  if (j < 0) return;
  const s = p.strats[j];
  let price = ps.deal;
  for (;;) {
    const cs = await csPanel(id, s, price);
    if (!cs) return;
    const acc = G.csAcceptance(id, cs);
    const conds = Object.keys(CS).filter(k => cs[k]).map(k => CS[k].label.toLowerCase());
    const k = await UI.choose(`Compromis à ${eur(price)}. Conditions suspensives : ${conds.length ? conds.join(', ') : 'aucune (tu prends tous les risques)'}. Délai : ${(s.urba ? 150 : 90) + (cs.long ? 30 : 0)} jours. On présente ça au vendeur ?`, ['Proposer au vendeur', 'Revoir les conditions'], { who: 'Maître Tardieu' });
    if (k < 0) return;
    if (k !== 0) continue;
    await G.advance(1);
    if (Math.random() < acc) {
      ps.deal = price;
      G.signCompromis(id, s.id, cs);
      break;
    }
    const counter = Math.round(price * 1.02 / 500) * 500;
    const r = await UI.choose(`${p.seller.name} trouve tes conditions trop lourdes : « Avec tout ça, je ne suis sûr de rien ! » Il accepterait à ${eur(counter)} (+2 %), ou avec moins de conditions.`, [`Accepter ${eur(counter)} avec ces conditions`, 'Retirer des conditions', 'Laisser tomber pour aujourd\'hui'], { who: p.seller.name });
    if (r === 0) { ps.deal = counter; G.signCompromis(id, s.id, cs); break; }
    if (r !== 1) return;
  }
  const c = ps.c;
  await UI.celebrate({ stamp: 'SIGNÉ', title: 'Compromis signé', sub: p.name, amount: c.P, color: '#2e7d4f' });
  await UI.say('Maître Tardieu', `Signé ! ${G.isPro() ? "Pas de délai de rétractation pour vous : il ne protège que l'acquéreur non professionnel." : 'Vous disposez de 10 jours de rétractation, comme tout acquéreur non professionnel.'} Vous avez jusqu'au ${dateStr(c.deadline)} pour lever les conditions suspensives.`);
  const todo = ['trouver ton financement (Claire au Café, la banque, BriqueFund)'];
  if (s.urba) todo.push(c.cs.urba ? 'déposer ta déclaration préalable en mairie' : 'déposer ta DP en mairie (sans condition, tu pourras acheter avant… à tes risques)');
  if (c.cs.precom) todo.push('réserver la moitié du chiffre d\'affaires sur plans (option « Précommercialiser » devant le bien)');
  if (c.cs.diag) todo.push('attendre les diagnostics (10 jours)');
  await UI.say(null, `À faire maintenant : ${todo.join(', ')}.`);
}

function csPanel(id, strat, price) {
  const ps = G.s.props[id], p = PDEF(id);
  const cs = { pret: !ps.noLoan, urba: !!strat.urba, diag: false, precom: false, long: false };
  const avail = k => (k === 'urba' ? !!strat.urba : k === 'pret' ? !ps.noLoan : k === 'precom' ? strat.units.length > 1 || !!(strat.lots && strat.lots.length) : true);
  const html = `<p>Chaque condition suspensive te protège… mais rend ton offre moins attirante. ${esc(p.seller.name)}${ps.visited ? ` (${esc(PROFILES[p.seller.profile].label.toLowerCase())})` : ''} y sera plus ou moins sensible.</p>
    <div class="cs">${Object.keys(CS).map(k => `<label class="csl${avail(k) ? '' : ' off'}"><input type="checkbox" data-f data-k="${k}" ${cs[k] ? 'checked' : ''} ${avail(k) ? '' : 'disabled'}><span><b>${esc(CS[k].label)}</b><small>${esc(k === 'pret' && ps.noLoan ? "Tu as promis d'acheter sans condition de prêt pendant la négociation." : CS[k].desc)}</small></span></label>`).join('')}</div>
    <div class="csacc"><span>Chance que le vendeur accepte</span><div class="bar"><i id="accb"></i></div><b id="acc"></b></div>
    <button class="go" data-f id="csok">Valider ces conditions</button>`;
  let result = null;
  return UI.panel(`Compromis · ${p.short} · ${eur(price)}`, html, (body, close) => {
    const upd = () => { const a = G.csAcceptance(id, cs); body.querySelector('#acc').textContent = Math.round(a * 100) + ' %'; const b = body.querySelector('#accb'); b.style.width = a * 100 + '%'; b.style.background = a > 0.7 ? '#4caf50' : a > 0.4 ? '#f5a623' : '#e5533d'; };
    body.querySelectorAll('[data-k]').forEach(c => c.addEventListener('change', () => { cs[c.dataset.k] = c.checked; upd(); }));
    body.querySelector('#csok').addEventListener('click', () => { result = { ...cs }; close(result); });
    upd();
  }).then(() => result);
}

async function orderPrereq(who, days) {
  const id = await pickProp('Pour quel compromis ?', (id, ps) => ['compromis', 'detenu'].includes(ps.status) && ps.c && ps.c.prereq.some(r => r.who === who && !r.ordered));
  if (!id) return;
  const r = G.s.props[id].c.prereq.find(x => x.who === who && !x.ordered);
  if (G.s.cash < r.amount) return UI.say(CONTACTS[who].name, `C'est ${eur(r.amount)}, payables à la commande. Reviens quand tu auras la trésorerie : c'est à ça que servent les commissions d'apport !`);
  const i = await UI.choose(`${r.label} : ${eur(r.amount)}, prêt dans ${days} jours. On y va ?`, ['Commander', 'Annuler'], { who: CONTACTS[who].name });
  if (i !== 0) return;
  r.ordered = true; G.pay(r.amount, r.label);
  G.schedule(days, 'prereq', { pid: id, label: r.label });
}

async function depotDP() {
  if (!G.met('cerfa')) await meetScene('cerfa');
  const id = await pickProp('Pour quel bien ?', (id, ps) => ['compromis', 'detenu'].includes(ps.status) && ps.c && ps.c.urba && ['none', 'refus'].includes(ps.c.urba.status));
  if (!id) return;
  const ps = G.s.props[id], p = PDEF(id);
  const miss = ps.c.prereq.filter(r => !r.done);
  if (miss.length) return UI.say('Mme Cerfa', `Votre dossier est incomplet : il manque ${miss.map(r => r.label.toLowerCase()).join(', ')}.`);
  if (!ps.plu) return UI.say('Mme Cerfa', 'Consultez d\'abord le PLU, que votre projet soit conforme.');
  const d = 30 + (p.abf ? 30 : 0);
  ps.c.urba.status = 'instruction';
  G.schedule(d, 'urbaDecision', { pid: id });
  await G.advance(1);
  await UI.say('Mme Cerfa', `Dossier déposé. Délai d'instruction : ${p.abf ? "2 mois, avec l'avis de l'ABF" : '1 mois'}. Ensuite, affichage sur le terrain et 2 mois de recours des tiers.`);
}

const urbaLabel = u => ({ none: 'dossier à déposer', instruction: 'en instruction', refus: 'refusé : à redéposer', recours: `accordé, délai de recours jusqu'au ${dateShort(u.until || 0)}`, contentieux: 'recours au tribunal', purge: 'purgé de tout recours ✔' }[u.status]);
function compromisLabel(id) {
  const c = G.s.props[id].c;
  const fin = { none: 'à trouver', pending: `${c.fin.label}, en étude`, ok: `${c.fin.label} ✔`, refused: 'refusé : à retrouver' }[c.fin.status];
  return `${PDEF(id).short} (${eur(c.P)}) : financement ${fin}${G.finReady(id) && c.fin.status !== 'ok' ? ' (ou fonds propres)' : ''}${c.urba ? `, urbanisme ${urbaLabel(c.urba)}` : ''}. ${c.acte ? 'Acte programmé.' : `Date limite : ${dateShort(c.deadline)}.`}`;
}

// décor réaliste affiché en plein écran pour chaque lieu
const SCENE_OF = { cafe: 'cafe', notaire: 'notaire', mairie: 'place', greenbull: 'place', eglise: 'place', banque: 'place', boulangerie: 'place', port: 'port', capitainerie: 'port', express: 'rue', compta: 'rue', brico: 'chantier', home: 'salon', halle: 'salins', phare: 'salins' };
function sceneFor(bid) {
  if (SCENE_OF[bid]) return SCENE_OF[bid];
  const b = BMAP[bid];
  const id = Object.keys(G.s.props).find(k => PDEF(k).building === bid);
  if (id && G.s.props[id].status === 'travaux') return 'chantier';
  if (id && G.s.props[id].o && G.s.props[id].o.worksDone && G.s.props[id].o.ch) return 'salon';
  return b && b.x >= 46 ? 'salins' : 'rue';
}

// ---------- portes des biens ----------
async function propDoor(bid) {
  const ids = Object.keys(G.s.props).filter(id => PDEF(id).building === bid);
  const id = ids.find(i => !['vendu', 'perdu', 'hidden'].includes(G.s.props[i].status)) || ids.find(i => G.s.props[i].status !== 'hidden') || ids[0];
  if (bid === 'p_pons' && G.s.flags.ponsTip && G.s.props.pons.status === 'hidden') return ponsMeeting();
  if (!id || G.s.props[id].status === 'hidden') return UI.say(null, BMAP[bid].name + '. Personne ne répond.');
  const ps = G.s.props[id], p = PDEF(id);
  if (ps.status === 'perdu') return UI.say(null, ps.given ? 'Sophie a acheté la maison : les échafaudages sont déjà montés.' : 'Un panneau « VENDU ». Par la fenêtre, Hugo te fait un petit signe de la main…');
  if (ps.status === 'vendu') return UI.say(null, `Ton ancienne opération. Les nouveaux propriétaires ont mis des géraniums au balcon. Marge : ${eur(ps.result.profit)}.`);
  await menu(() => `${p.name} · ${STATUS[ps.status]}${ps.status === 'listed' ? ` · ${eur(ps.ask)}` : ''}`, null, () => {
    const o = [];
    if (ps.status !== 'listed') o.push({ label: 'Visiter le bien', fn: () => visite(id) });
    if (ps.status === 'listed') {
      o.push({ label: ps.visited ? 'Visiter à nouveau' : 'Visiter le bien (1 j)', fn: () => visite(id) });
      o.push({ label: 'Négocier avec le vendeur', disabled: !ps.visited || ps.cooldown > G.s.day, why: !ps.visited ? 'Visite d\'abord le bien.' : `Le vendeur ne veut plus te voir avant le ${dateShort(ps.cooldown)}.`, fn: () => nego(id) });
      const ag = agentOf(p);
      if (ag) o.push({ label: `Négocier avec l'agent (${CONTACTS[ag].name.split(' ')[0]})`, note: G.met(ag) ? 'il connaît le vendeur' : 'rencontre-le à son agence', disabled: !G.met(ag) || !ps.visited || ps.agCooldown > G.s.day,
        why: !G.met(ag) ? `Fais d'abord connaissance avec ${CONTACTS[ag].name} à son agence.` : !ps.visited ? 'Visite d\'abord le bien.' : `${CONTACTS[ag].name} ne prend plus tes appels avant le ${dateShort(ps.agCooldown)}.`, fn: () => nego(id, ag) });
    }
    if (ps.status === 'accord') o.push({ label: 'Rappel', fn: () => UI.say(p.seller.name, `On s'est mis d'accord à ${eur(ps.deal)}. J'attends le compromis chez Maître Tardieu !`) });
    if (ps.status === 'compromis') o.push({ label: 'Où en est-on ?', fn: () => UI.say(null, compromisLabel(id)) });
    const stc = ps.c && STRAT(id, ps.c.strat);
    const canPre = stc && ((stc.lots && stc.lots.length) || stc.units.length > 1);
    if (canPre && (ps.status === 'compromis' || (ps.status === 'detenu' && !ps.o.worksDone && !ps.o.ch))) o.push({ label: 'Précommercialiser sur plans', note: `${pct(G.preShare(id))} réservé`, fn: () => G.preSell(id) });
    if (ps.status === 'detenu' && ps.c && ps.c.urba && ps.c.urba.status === 'refus' && p.strats.some(x => !x.urba && x.id !== ps.c.strat)) o.push({ label: 'Changer de stratégie (urbanisme refusé)', fn: () => G.switchStrat(id) });
    const sid = (ps.c && ps.c.strat) || ps.strat;
    const st = sid && STRAT(id, sid);
    if (ps.visited && st && st.lots && st.lots.length && !(ps.o && ps.o.ch)) o.push({ label: 'Demander un devis à un artisan', note: st.label, fn: () => G.requestQuote(id, sid) });
    if (ps.status === 'detenu' && !ps.o.worksDone && !ps.o.ch) o.push({ label: 'Lancer le chantier', fn: () => G.startChantier(id) });
    if (ps.status === 'travaux') {
      o.push({ label: 'Suivi de chantier (1 j)', fn: () => suivi(id) });
      o.push({ label: 'Mettre la main à la pâte', note: 'mini-jeu · 3 jours', fn: () => G.miniGame(id) });
    }
    if (['detenu', 'travaux', 'vente'].includes(ps.status) && (ps.o.worksDone || ps.status === 'travaux')) o.push({ label: ps.o.worksDone ? 'Mettre en vente un lot' : 'Vendre un lot sur plans (agence)', fn: () => G.listUnit(id) });
    o.push({ label: 'Ouvrir le dossier et le bilan', fn: () => panelProp(id) });
    return o;
  });
}

const agentOf = p => p.agency === 'port' ? 'sandrine' : p.agency === 'express' ? 'kevin' : null;
async function negoAgentChecked(id, ag) {
  const ps = G.s.props[id];
  if (!ps.visited) return UI.say(CONTACTS[ag].name, 'Visitez d\'abord le bien, je ne présente pas d\'offre à l\'aveugle.');
  if (ps.agCooldown > G.s.day) return UI.say(CONTACTS[ag].name, `Je suis débordé. Rappelez-moi après le ${dateShort(ps.agCooldown)}.`);
  return nego(id, ag);
}
async function nego(id, via) {
  const ps = G.s.props[id], p = PDEF(id);
  const r = await Battle.nego(id, { via });
  if (!r.ok) return;
  ps.deal = r.price; ps.noLoan = r.noLoan; ps.status = 'accord';
  G.repUp(2);
  const disc = 1 - r.price / ps.ask;
  G.ensureCareer();
  G.s.stats.bestDisc = Math.max(G.s.stats.bestDisc, disc);
  G.xp(40 + Math.max(0, disc) * 400, 'accord obtenu'); G.badge('accord');
  if (disc >= 0.15) G.badge('nego15');
  if (r.via) { G.badge('agent'); G.s.stats.viaAgent++; G.addTrust(r.via); if (r.promised) ps.promise = r.via; }
  G.log(`Offre acceptée : ${p.name} à ${eur(r.price)} (affiché ${eur(ps.ask)})${r.via ? `, négociée avec ${CONTACTS[r.via].name}` : ''}.`);
  if (p.boss) { G.s.flags.massifBeaten = true; await UI.say('Gérard Massif', "Grrr… Les Roux préfèrent un petit jeune qui les écoute. Profite bien, on se recroisera à Verdance."); }
  await UI.say(null, `Accord à ${eur(r.price)}, soit ${pct(1 - r.price / ps.ask)} sous le prix affiché. Va vite signer le compromis chez Maître Tardieu.`);
}

async function suivi(id) {
  const ps = G.s.props[id], o = ps.o, ch = o.ch;
  await G.advance(1);
  if (ps.status !== 'travaux') return;
  ch.superUntil = G.s.day + 10;
  const lot = ch.lots[ch.i];
  let t = `Avancement global : ${Math.round(G.chProgress(o) * 100)} %. Lot en cours : ${LOTS[lot.key].name} (${CONTACTS[lot.art].name}), ${Math.round(lot.prog * 100)} %. Dépensé : ${eur(o.travaux)} sur ${eur(o.travauxPrevu)} prévus.`;
  if (lot.absent > 0) { lot.absent = Math.ceil(lot.absent / 2); t += ` Tu passes un savon à ${CONTACTS[lot.art].name}, qui promet de revenir sous ${lot.absent} jours.`; }
  else t += ' Ta présence motive les troupes : moins de risque de dérapage pendant 10 jours.';
  await UI.say('Chantier', t);
}

async function waitMenu() {
  const i = await UI.choose('Combien de temps attendre ?', ['1 jour', '1 semaine', "Jusqu'au prochain événement (60 jours max)"]);
  if (i === 0) await G.advance(1);
  if (i === 1) await G.advance(7);
  if (i === 2) await G.advance(60, { untilEvent: true });
}

function advice() {
  const s = G.s, m = s.missions;
  const active = Object.keys(s.props).filter(id => ['accord', 'compromis', 'detenu', 'travaux', 'vente'].includes(s.props[id].status));
  if (m.m3 === 'active' && !s.flags.t2found) return 'Commence par Sophie : passe chez Immo Express demander à Kévin un T2 pour elle. Une commission, c\'est ton premier apport !';
  if (s.structure === 'aucun' && !G.has('structure')) return "Immatricule-toi chez Juliette, au Cabinet Bilan. Sans statut pro, tu paies 7,5 % de frais de notaire au lieu de 2,5 %.";
  for (const id of active) {
    const ps = s.props[id];
    if (ps.status === 'accord') return `Tu as un accord sur « ${PDEF(id).short} » : signe vite le compromis chez Maître Tardieu avant qu'il ne change d'avis.`;
    if (ps.status === 'compromis' && ps.c.cs && ps.c.cs.precom && G.preShare(id) < 0.5) return `Pour « ${PDEF(id).short} », ta condition de précommercialisation exige 50 % du chiffre d'affaires réservé : propose tes lots sur plans devant le bien.`;
    if (ps.status === 'compromis' && ps.c.fin.status !== 'ok' && !G.finReady(id)) return `Pour « ${PDEF(id).short} », trouve ton financement. Au début, c'est Claire au Café du Commerce : prêt ou co-investissement. Elle exige 15 % de marge.`;
    if (ps.status === 'compromis' && ps.c.urba && ps.c.urba.status === 'none') return `Pour « ${PDEF(id).short} », prépare ta DP : ${ps.c.prereq.map(r => r.label).join(', ')}, puis dépose-la en mairie.`;
    if (ps.status === 'detenu' && !ps.o.worksDone && !ps.o.ch) return `Lance le chantier de « ${PDEF(id).short} » sur place. Choisis tes artisans : le moins cher n'est pas toujours le moins coûteux.`;
    if (ps.status === 'travaux') return `Surveille le chantier de « ${PDEF(id).short} », mets la main à la pâte (mini-jeux) et vends tes lots sur plans.`;
  }
  if (!active.length && s.opsDone === 0) return "Trouve ta première affaire : avec 2 000 €, commence petit (box, caves, chambre de bonne, aux Salins à l'est). Visite, ouvre le bilan, calcule ton prix max, négocie, puis choisis tes conditions suspensives chez le notaire.";
  if (!G.isSoc()) return 'Crée ta SAS chez Juliette : avec une première opération réalisée, les banques et le crowdfunding te suivront avec 10 % d\'apport.';
  if (s.flags.cityDone) return `Tu as fait tes preuves. ${CAPITAL} t'attend… dans la prochaine version ! En attendant, enchaîne les opérations.`;
  return 'Enchaîne les opérations. Consulte le PLU des biens : la division (en lots ou parcellaire) crée beaucoup plus de valeur que la simple revente.';
}

// ---------- panneaux ----------
async function panelAnnonces(bid) {
  const ids = Object.keys(G.s.props).filter(id => G.s.props[id].status === 'listed' && PDEF(id).agency === bid);
  const html = ids.length ? `<div class="cards">${ids.map(id => {
    const p = PDEF(id), ps = G.s.props[id];
    return `<div class="card2"><h3>${esc(p.name)}</h3><p class="big">${eur(ps.ask)}</p><p>${esc(p.type)} · ${eur(ps.ask / p.surface)}/m² · ${ETATS[p.etat].label} · DPE ${p.dpe}</p>
      <p class="muted">Adresse : ${esc(BMAP[p.building].name)}. ${ps.expireDay != null ? `Beaucoup de visites : risque de vente sous ${Math.max(0, ps.expireDay - G.s.day)} jours.` : ''}</p>
      <button data-f data-id="${id}">Dossier et bilan</button></div>`;
  }).join('')}</div>` : '<p>Aucune annonce pour le moment. Repasse dans quelques jours.</p>';
  await UI.panel(bid === 'port' ? 'Annonces, Agence du Port' : 'Annonces, Immo Express', html, (body, close) => {
    body.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', async () => { await panelProp(b.dataset.id); }));
  });
}

async function panelProp(id, tab = 'bilan') {
  const ps = G.s.props[id], p = PDEF(id);
  const fins = G.finOptions(id);
  const st = { strat: (ps.c && ps.c.strat) || ps.strat || p.strats[0].id, P: (ps.c && ps.c.P) || ps.deal || ps.ask, fin: 'claire_coinv', agent: 0.04 };
  const locked = !!ps.c;
  const info = [];
  info.push(`<p><b>${esc(p.type)}</b> · ${ETATS[p.etat].label} · DPE ${p.dpe} · zone ${p.zone}${p.abf ? ' (ABF)' : ''} · vendeur : ${esc(p.seller.name)}${ps.visited ? ` (${esc(PROFILES[p.seller.profile].label.toLowerCase())})` : ''}</p>`);
  info.push(`<p>Statut : <b>${STATUS[ps.status]}</b>${ps.deal ? ` · prix convenu ${eur(ps.deal)}` : ` · prix affiché ${eur(ps.ask)}`}${ps.noLoan ? ' · sans condition de prêt' : ''}</p>`);
  if (ps.status === 'compromis') info.push(`<p>${esc(compromisLabel(id))}</p>`);
  if (ps.o && ps.o.ch) info.push(`<p>Chantier : ${Math.round(G.chProgress(ps.o) * 100)} % · dépensé ${eur(ps.o.travaux)} / ${eur(ps.o.travauxPrevu)}</p>`);
  if (ps.o) info.push(`<ul class="units">${ps.o.units.map(u => `<li>${esc(u.label)} : ${u.status === 'sold' ? `vendu ${eur(u.sold)}` : u.status === 'compromis' ? `sous compromis à ${eur(u.sold)}` : u.status === 'listed' ? `en vente à ${eur(u.price)}` : `estimé ${eur(u.est * G.s.market)}`}</li>`).join('')}</ul>`);
  const tabs = [['bilan', 'Bilan'], ['plan', 'Plan'], ['travaux', 'Travaux'], ['devis', 'Devis']];
  const html = `<div class="sim strat"><div class="row"><span class="lab">Stratégie</span><div class="seg" id="strats">${p.strats.map(s => `<button data-f data-s="${s.id}" ${(s.needsPLU && !ps.plu) || (locked && s.id !== st.strat) ? 'disabled' : ''}>${esc(s.label)}${s.needsPLU && !ps.plu ? ' 🔒' : ''}</button>`).join('')}</div></div></div>
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button data-f data-tab="${k}" role="tab">${l}</button>`).join('')}</div>
    <div data-pane="plan"></div><div data-pane="travaux"></div><div data-pane="devis"></div>
    <div data-pane="bilan">${info.join('')}
    <div class="sim">
      <div class="row"><label class="lab" for="pp">Prix d'achat</label><input id="pp" type="number" step="500" value="${st.P}" ${locked ? 'disabled' : ''}></div>
      <div class="row"><label class="lab" for="pf">Financement</label><select id="pf" data-f>${['claire_coinv', 'claire_pret', 'banque', 'crowd', 'cash'].map(k => `<option value="${k}">${esc(fins[k].label)}</option>`).join('')}</select></div>
      <div id="out"></div>
    </div>
    ${!locked && ps.status === 'listed' ? '<p class="muted">Astuce : le compte à rebours te donne le prix maximum à ne pas dépasser. Négocie en dessous !</p>' : ''}</div>`;
  await UI.panel(p.name, html, body => {
    const out = body.querySelector('#out');
    const draw = () => {
      const strat = STRAT(id, st.strat);
      const fin = fins[st.fin];
      const o = { structure: G.s.structure, fin, market: G.s.market, opt: G.optFor(id) };
      const b = F.bilan(p, strat, st.P, o);
      const m15 = F.prixMax(p, strat, 0.15, o), m20 = F.prixMax(p, strat, 0.2, o);
      const row = (l, v, cls = '') => `<tr class="${cls}"><td>${l}</td><td class="n">${typeof v === 'number' ? eur(v) : v}</td></tr>`;
      const good = b.ratio >= 0.15 ? 'ok' : b.ratio >= 0.08 ? 'mid' : 'bad';
      out.innerHTML = `<div class="kpi ${good}"><span>Marge prévisionnelle</span><b>${eur(b.profit)}</b><span>${pct(b.ratio)} du prix de revient · net pour toi ${eur(b.net)}</span></div>
        <div class="kpi2"><span>Prix d'achat max pour 15 % : <b>${eur(m15)}</b></span><span>pour 20 % : <b>${eur(m20)}</b></span></div>
        <table class="bil"><tbody>
        ${row('Prix d\'achat', b.P)}
        ${row(`Frais de notaire${G.isPro() ? ' (réduits)' : ' (pleins, sans statut pro)'}`, b.notaire)}
        ${row(G.optFor(id).cost ? 'Travaux (dont options)' : 'Travaux', b.travaux)}
        ${b.extras ? row('Frais annexes (architecte, géomètre, compteurs…)', b.extras) : ''}
        ${row('Diagnostics, assurances, divers', b.divers)}
        ${row(`Frais financiers (${Math.round(b.days)} j de portage)`, b.interest + b.finFee)}
        ${row('Taxe foncière et assurance', b.tf)}
        ${row('Prix de revient', b.PR, 'tot')}
        ${b.units.map(u => row(`Revente : ${esc(u.label)}`, u.v)).join('')}
        ${row('Honoraires d\'agence (4 %)', -b.agentFees)}
        ${row(`TVA (${b.tva.regime})`, -b.tva.net)}
        ${row('Marge brute', b.profit, 'tot')}
        ${b.share ? row('Part de l\'investisseur (50 %)', -b.share) : ''}
        ${row(G.isSoc() ? 'Impôt sur les sociétés' : 'Impôt + cotisations (≈ 45 %)', -b.impot)}
        ${row('Net pour toi', b.net, 'tot')}
        ${row('Apport à verser à l\'acte', b.apport)}
        </tbody></table>
        ${strat.urba ? `<p class="muted">Autorisation requise : ${strat.urba === 'DPdiv' ? 'déclaration préalable de division' : 'déclaration préalable'}${p.abf ? ' + avis ABF' : ''}, puis 2 mois de recours des tiers.</p>` : ''}`;
      body.querySelectorAll('#strats button').forEach(bt => bt.classList.toggle('on', bt.dataset.s === st.strat));
    };
    const panes = {};
    body.querySelectorAll('[data-pane]').forEach(d => { panes[d.dataset.pane] = d; });
    const renderTab = () => {
      if (tab === 'plan') panes.plan.innerHTML = ps.visited ? planSVG(id) : '<p>Visite le bien pour en dresser le plan.</p>';
      if (tab === 'travaux') {
        panes.travaux.innerHTML = worksHTML(id, st.strat, !!ps.o);
        panes.travaux.querySelectorAll('[data-opt]').forEach(cb => cb.addEventListener('change', () => {
          ps.opts = ps.opts || {}; ps.opts[cb.dataset.opt] = cb.checked; FX.tick(); draw(); renderTab();
        }));
      }
      if (tab === 'devis') {
        panes.devis.innerHTML = quotesHTML(id, st.strat);
        const q = panes.devis.querySelector('[data-q]');
        if (q) q.addEventListener('click', async () => { await G.requestQuote(id, st.strat); G.save(); renderTab(); });
      }
      for (const [k, d] of Object.entries(panes)) d.hidden = k !== tab;
      body.querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-selected', b.dataset.tab === tab); });
    };
    body.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; FX.tick(); renderTab(); }));
    body.querySelectorAll('#strats button').forEach(bt => bt.addEventListener('click', () => { st.strat = bt.dataset.s; if (!locked) ps.strat = st.strat; draw(); renderTab(); }));
    const pp = body.querySelector('#pp');
    pp.addEventListener('input', () => { const v = +pp.value; if (v > 0) { st.P = v; draw(); } });
    const pf = body.querySelector('#pf');
    pf.addEventListener('change', () => { st.fin = pf.value; draw(); });
    draw(); renderTab();
  });
}

G.showBilanReel = async (pid, b) => {
  const pr = G.s.props[pid].o.prevision;
  const row = (l, a, r) => `<tr><td>${l}</td><td class="n">${eur(a)}</td><td class="n">${eur(r)}</td></tr>`;
  const o = G.s.props[pid].o, gr = o.grade || G.grade(b, pr, o);
  const why = [b.ratio >= 0.15 ? 'marge solide' : 'marge courte', pr && b.profit >= pr.profit ? 'au-dessus de ta prévision' : 'sous ta prévision',
    o.travauxPrevu ? (o.travaux <= o.travauxPrevu ? 'travaux dans le budget' : 'travaux hors budget') : null, b.days <= 240 ? 'portage court' : 'portage long'].filter(Boolean).join(' · ');
  await UI.panel('Bilan de l\'opération : ' + PDEF(pid).short, `
    <div class="grade g${gr}"><b>${gr}</b><span>Note de l'opération<br><small>${esc(why)}</small></span></div>
    <div class="kpi ${b.ratio >= 0.15 ? 'ok' : b.ratio > 0 ? 'mid' : 'bad'}"><span>Marge réelle</span><b>${eur(b.profit)}</b><span>${pct(b.ratio)} du prix de revient · ${b.days} jours de portage · net pour toi ${eur(b.net)}</span></div>
    <table class="bil"><thead><tr><th></th><th class="n">Prévu</th><th class="n">Réel</th></tr></thead><tbody>
    ${row('Prix d\'achat', pr.P, b.P)}${row('Notaire', pr.notaire, b.notaire)}${row('Travaux', pr.travaux, b.travaux)}${row('Frais annexes', pr.extras, b.extras)}
    ${row('Frais financiers', pr.interest + pr.finFee, b.interest + b.finFee)}${row('Prix de revient', pr.PR, b.PR)}${row('Chiffre d\'affaires', pr.CA, b.CA)}
    ${row('Honoraires', pr.agentFees, b.agentFees)}${row('TVA', pr.tva.net, b.tva.net)}${row('Marge brute', pr.profit, b.profit)}${row('Part investisseur', pr.share, b.share)}${row('Impôt', pr.impot, b.impot)}${row('Net pour toi', pr.net, b.net)}
    </tbody></table><p class="muted">Ton réseau gagne en confiance : notaire, financeur, agents et artisans impliqués passent au niveau supérieur.</p>`);
};

async function panelReseau() {
  const ids = Object.keys(CONTACTS).filter(G.met);
  const perks = {
    claire: t => `Finance jusqu'à ${eur([0, 120000, 250000, 400000, 600000, 1000000][t])}`,
    sandrine: t => t >= 2 ? (t >= 3 ? "Appui en négo + off-market" : 'Appui en négociation') : 'Niveau 2 : appui en négociation',
    kevin: t => t >= 2 ? (t >= 3 ? 'Appui en négo + off-market' : 'Appui en négociation') : 'Niveau 2 : appui en négociation',
    tardieu: t => t >= 2 ? 'Actes signés sans retard' : 'Niveau 2 : arrête de traîner',
    bertrand: t => `Taux −${((Math.max(0, t - 1)) * 0.25).toFixed(2).replace('.', ',')} pt`,
  };
  const art = t => t >= 2 ? '−5 % sur les devis' : 'Niveau 2 : −5 % sur les devis';
  await UI.panel('Mon réseau', `<p class="muted">${ids.length} contacts · la confiance monte à chaque opération réussie ensemble.</p><div class="cards">${ids.map(id => {
    const c = CONTACTS[id], t = G.trust(id);
    const cv = UI.portraitURL(UI.portraitKey(c.name));
    return `<div class="card2 ct"><img class="pti" src="${cv}" alt="" width="64" height="64"><div><h3>${esc(c.name)}</h3><p>${esc(c.role)}</p><p class="stars">${'★'.repeat(t)}${'☆'.repeat(5 - t)}</p><p class="muted">${esc((perks[id] || (c.art ? art : () => ''))(t))}</p></div></div>`;
  }).join('')}</div>`);
}

async function panelObjectifs() {
  const m = G.s.missions;
  await UI.panel('Objectifs', `<ul class="obj">${Object.keys(MISSIONS).filter(k => m[k]).map(k => `<li class="${m[k]}"><b>${m[k] === 'done' ? '✔' : '▶'} ${esc(MISSIONS[k].title)}</b><span>${esc(MISSIONS[k].desc)}</span></li>`).join('')}</ul>
    <p class="muted">Objectif final : racheter le Grand Hôtel Lumière, à ${CAPITAL}.</p>`);
}

async function panelFinances() {
  const s = G.s;
  const engaged = Object.keys(s.props).filter(id => ['accord', 'compromis', 'detenu', 'travaux', 'vente'].includes(s.props[id].status));
  await UI.panel('Finances', `<div class="kpi ${s.cash >= 0 ? 'ok' : 'bad'}"><span>Trésorerie</span><b>${eur(s.cash)}</b><span>${STRUCT[s.structure]} · réputation ${s.rep}/100 · ${s.opsDone} opération(s) réalisée(s)</span></div>
    <table class="bil"><tbody>
    <tr><td>Indice du marché local</td><td class="n">${(s.market * 100).toFixed(1).replace('.', ',')}</td></tr>
    <tr><td>Taux bancaire in fine</td><td class="n">${pct(G.finOptions().banque.rate)}</td></tr>
    <tr><td>Capacité de Claire</td><td class="n">${eur(G.claireCap())}</td></tr>
    ${Object.entries(s.yearProfit).map(([y, v]) => `<tr><td>Marges réalisées en ${y}</td><td class="n">${eur(v)}</td></tr>`).join('')}
    </tbody></table>
    <h3>Opérations en cours</h3>${engaged.length ? `<ul class="units">${engaged.map(id => `<li>${esc(PDEF(id).name)} : ${STATUS[s.props[id].status]}</li>`).join('')}</ul>` : '<p class="muted">Aucune.</p>'}
    <p class="muted">Charges fixes : coloc 500 €/mois${s.structure !== 'aucun' ? ' + frais de structure' : ''}. Faillite si le découvert dépasse ${eur(s.mode === 'kaizo' ? -3000 : -8000)} au 1er du mois.</p>`);
}

async function panelOps() {
  const ids = Object.keys(G.s.props).filter(id => G.s.props[id].status !== 'hidden');
  const can = !IV.active && E.scene && E.scene.id === 'town';
  const go = await UI.panel('Mes biens et opérations', `<div class="cards">${ids.map(id => {
    const p = PDEF(id), ps = G.s.props[id];
    return `<div class="card2"><h3>${esc(p.name)}</h3><p>${STATUS[ps.status]} · ${ps.deal ? 'accord ' + eur(ps.deal) : 'affiché ' + eur(ps.ask)}${ps.result ? ` · marge ${eur(ps.result.profit)}` : ''}</p><p class="muted">${esc(BMAP[p.building].name)}${p.offMarket ? ' · off-market' : ''}</p>${['perdu', 'vendu'].includes(ps.status) ? '' : `<button data-f data-id="${id}">Dossier et bilan</button>`}${can && GOTO_ST.includes(ps.status) ? ` <button data-f data-go="${id}">Y aller (≈ ${travelMin(id)} min)</button>` : ''}</div>`;
  }).join('')}</div>`, (body, finish) => {
    body.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', () => panelProp(b.dataset.id)));
    body.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => finish(b.dataset.go)));
  });
  if (go) await travelTo(go);
}

async function panelJournal(tab = 'ev') {
  const ev = `<ul class="jr">${G.s.journal.map(j => `<li><span>${esc(dateShort(j.d))}</span>${esc(j.t)}</li>`).join('') || '<li>Rien pour le moment.</li>'}</ul>`;
  const talk = `<ul class="jr talk">${(G.s.talk || []).slice().reverse().map(j => `<li><span>${esc(dateShort(j.d))}</span>${j.w ? `<b>${esc(j.w)}</b> ` : ''}${esc(j.t)}</li>`).join('') || '<li>Aucune conversation enregistrée.</li>'}</ul>`;
  await UI.panel('Journal', `<div class="tabs"><button data-f data-tab="ev" class="${tab === 'ev' ? 'on' : ''}">Événements</button><button data-f data-tab="talk" class="${tab === 'talk' ? 'on' : ''}">Conversations</button></div><div class="tabc">${tab === 'ev' ? ev : talk}</div>`, (body, close) => {
    body.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
      body.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
      body.querySelector('.tabc').innerHTML = b.dataset.tab === 'ev' ? ev : talk;
    }));
  });
}

// ---------- carrière : niveau, statistiques, compétences, badges ----------
async function panelCarriere() {
  G.ensureCareer();
  const render = () => {
    const s = G.s, a = G.need(s.lvl), b = G.need(s.lvl + 1), k = Math.min(1, (s.xp - a) / (b - a));
    const owned = Object.keys(s.props).filter(id => ['detenu', 'travaux', 'vente'].includes(s.props[id].status)).length;
    const grades = s.stats.grades.length ? s.stats.grades.join(' ') : '—';
    const sk = Object.entries(SKILLS).map(([id, S]) => {
      const r = G.skill(id);
      return `<div class="skl"><div class="skh"><b>${esc(S.name)}</b><span class="dots">${[1, 2, 3].map(i => `<i class="${i <= r ? 'on' : ''}"></i>`).join('')}</span></div>
        <ol>${S.ranks.map((t, i) => `<li class="${i < r ? 'on' : ''}">${esc(t)}</li>`).join('')}</ol>
        ${r < 3 ? `<button data-f data-learn="${id}" ${s.sp > 0 ? '' : 'disabled'}>Apprendre le rang ${r + 1}</button>` : '<span class="muted">Maîtrisé</span>'}</div>`;
    }).join('');
    const bd = BADGES.map(B => { const d = s.badges[B.id]; return `<div class="bdg ${d != null ? 'on' : ''}" title="${esc(B.desc)}"><i>${d != null ? '🏅' : '🔒'}</i><b>${esc(B.name)}</b><span>${d != null ? esc(dateShort(d)) : esc(B.desc)}</span></div>`; }).join('');
    return `<div class="car">
      <div class="lvl"><div class="lv"><small>Niveau</small><b>${s.lvl}</b></div><div class="lvt"><b>${esc(G.title())}</b>
        <div class="xpb"><i style="width:${Math.round(k * 100)}%"></i></div><span>${s.xp} XP · encore ${Math.max(0, b - s.xp)} XP pour le niveau ${s.lvl + 1}${s.sp ? ` · <em>${s.sp} point${s.sp > 1 ? 's' : ''} de compétence</em>` : ''}</span></div></div>
      <div class="sts">
        <div><b>${s.opsDone}</b><span>opérations soldées</span></div>
        <div><b>${eur(s.stats.profit)}</b><span>marge cumulée</span></div>
        <div><b>${s.stats.bestDisc ? '−' + Math.round(s.stats.bestDisc * 100) + '\u00a0%' : '—'}</b><span>meilleure remise</span></div>
        <div><b>${Object.keys(s.contacts).length}</b><span>contacts</span></div>
        <div><b>${owned}</b><span>biens détenus</span></div>
        <div><b>${esc(grades)}</b><span>notes des opérations</span></div>
      </div>
      <h3>Compétences</h3><div class="skls">${sk}</div>
      <h3>Badges · ${Object.keys(s.badges).length}/${BADGES.length}</h3><div class="bdgs">${bd}</div></div>`;
  };
  await UI.panel('Carrière', render(), body => {
    const wire = () => body.querySelectorAll('[data-learn]').forEach(b => b.addEventListener('click', () => {
      if (G.learn(b.dataset.learn)) { Snd.sfx('win'); FX.vib([20, 30, 40], 0.5); body.innerHTML = render(); wire(); }
    }));
    wire();
  });
}

async function panelDVF() {
  const rows = [];
  for (const id of Object.keys(G.s.props)) {
    const p = PDEF(id);
    if (!p || G.s.props[id].status === 'hidden') continue;
    for (const s of p.strats) for (const u of s.units) if (u.m2) rows.push([u.label, p.zone, Math.round(u.m2 * G.s.market)]);
  }
  await UI.panel('DVF : ventes réelles du secteur', `<p class="muted">Prix au m² constatés sur des ventes récentes comparables (base publique DVF), selon l'état du bien.</p>
    <table class="bil"><thead><tr><th>Type de bien</th><th>Zone</th><th class="n">€/m²</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${r[1]}</td><td class="n">${r[2].toLocaleString('fr-FR')} €</td></tr>`).join('')}</tbody></table>`);
}

const LEXIQUE = [
  ['Marchand de biens (MDB)', "Professionnel qui achète des biens pour les revendre avec une marge, souvent après travaux ou division. Il s'engage à revendre sous 5 ans."],
  ['Compte à rebours', "On part du prix de revente estimé, on retire la marge visée, les travaux, les frais et l'impôt : on obtient le prix d'achat maximum."],
  ['Prix de revient', 'Prix d\'achat + notaire + travaux + frais annexes + frais financiers + taxes pendant le portage.'],
  ['Marge cible', 'En général 15 à 20 % du prix de revient. En dessous, le moindre aléa mange tout le bénéfice.'],
  ['Frais de notaire réduits', "Un MDB qui s'engage à revendre sous 5 ans paie des droits réduits : environ 2,5 à 3 % au lieu de 7 à 8 %."],
  ['Compromis et conditions suspensives', "Avant-contrat qui engage les deux parties. Les conditions suspensives (prêt, autorisation d'urbanisme…) permettent de se retirer sans pénalité si elles ne se réalisent pas."],
  ['Clause pénale', 'Si tu renonces sans motif valable, tu dois en général 10 % du prix au vendeur.'],
  ['PLU', "Plan local d'urbanisme : il fixe ce qu'on peut construire, diviser, et combien de places de stationnement il faut."],
  ['Déclaration préalable (DP)', 'Autorisation pour des travaux modérés ou une division sans voie commune. Instruction en 1 mois, 2 mois aux abords d\'un monument historique (ABF).'],
  ['Purge des recours', "Après l'affichage de l'autorisation, les tiers ont 2 mois pour la contester. Un MDB attend la purge avant d'acheter."],
  ['Division en lots', 'Transformer une maison ou un immeuble en plusieurs logements, vendus séparément plus cher au m².'],
  ['Division parcellaire', "Détacher un terrain à bâtir d'une grande parcelle. Bornage par un géomètre, DP de division, viabilisation."],
  ['TVA sur marge', "Pour un terrain à bâtir acheté à un particulier, la TVA ne porte que sur la marge (prix de vente − prix d'achat)."],
  ['TVA sur le prix total', 'Si les travaux remettent l\'immeuble à neuf, la revente est taxée comme du neuf : 20 % du prix, moins la TVA des travaux.'],
  ['Précommercialisation', 'Vendre les lots avant la fin des travaux pour réduire la durée de portage et rassurer les financeurs.'],
  ['Financement in fine', "Prêt dont on ne rembourse que les intérêts pendant l'opération, et le capital à la revente."],
  ['Co-investissement', "Un investisseur apporte les fonds et partage la marge (souvent 50/50) au lieu de prendre des intérêts."],
  ['IS des PME', "15 % jusqu'à 42 500 € de bénéfice annuel, 25 % au-delà."],
  ['Holding', 'Société qui détient ta SAS. Les dividendes remontent quasiment sans impôt (régime mère-fille) pour être réinvestis.'],
  ['DVF', 'Demandes de valeurs foncières : base publique des prix de vente réels, pour estimer sans se raconter d\'histoires.'],
];
async function panelLexique() {
  await UI.panel('Lexique du marchand de biens', `<dl class="lex">${LEXIQUE.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>
    <p class="muted">Jeu pédagogique : chiffres et règles simplifiés. Pour une vraie opération, fais-toi accompagner par un notaire et un expert-comptable.</p>`);
}

async function startMenu() {
  if (IV.active) {
    const id = IV.active.id;
    const j = await UI.choose(`Visite : ${PDEF(id).short} · ${IV.found.size}/${IV.active.sc.spots.length} constats`, ['Plan du bien', 'Dossier, travaux et devis', 'Terminer la visite', 'Options']);
    if (j === 0) await UI.panel('Plan : ' + PDEF(id).short, planSVG(id));
    if (j === 1) await panelProp(id, 'travaux');
    if (j === 2) await endVisit();
    if (j === 3) await panelOptions();
    return;
  }
  const opts = [
    [G.s.sp > 0 ? `Carrière (${G.s.sp} point${G.s.sp > 1 ? 's' : ''} à dépenser)` : 'Carrière', panelCarriere],
    ['Objectifs', panelObjectifs], ['Plan de la ville', panelCarte], ['Mes biens et bilans', panelOps], ['Réseau', panelReseau], ['Finances', panelFinances],
    ['Annuaire artisans', panelAnnuaire], ['Attendre…', waitMenu], ['Journal', panelJournal], ['Lexique MDB', panelLexique],
    ['Options', panelOptions], ['Sauvegarder', saveNow],
    ['Nouvelle partie', async () => { const i = await UI.choose('Effacer la partie en cours et recommencer ?', ['Non', 'Oui, recommencer']); if (i === 1) { G.s.over = true; await Store.del('auto'); location.reload(); } }],
  ];
  const i = await UI.choose(null, opts.map(o => o[0]));
  if (i >= 0) await opts[i][1]();
}

async function panelCarte() {
  if (!Town.base) Town.build('hiver');
  const W = 760, k = W / (MW * T), H = Math.round(MH * T * k);
  const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2;
  const c = cv.getContext('2d'); c.scale(2, 2); c.imageSmoothingQuality = 'high';
  c.drawImage(Town.base, 0, 0, W, H);
  const mine = new Set(Object.keys(G.s.props).filter(id => ['accord', 'compromis', 'detenu', 'travaux', 'vente'].includes(G.s.props[id].status)).map(id => PDEF(id).building));
  const sale = new Set(Object.keys(G.s.props).filter(id => G.s.props[id].status === 'listed').map(id => PDEF(id).building));
  c.font = '600 9px system-ui, sans-serif'; c.textAlign = 'center';
  for (const b of BUILDINGS) {
    if (b.id.startsWith('s_')) continue;
    const x = (b.x + b.w / 2) * T * k, y = (b.y + b.h) * T * k + 10;
    const col = mine.has(b.id) ? '#f5c542' : sale.has(b.id) ? '#ff7a59' : null;
    if (col) { c.fillStyle = col; c.beginPath(); c.arc(x, (b.y + b.h / 2) * T * k, 7, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
    const n = b.name.split(/[,(]/)[0].trim();
    c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.strokeText(n, x, y); c.fillStyle = '#fff'; c.fillText(n, x, y);
  }
  if (E.scene && E.scene.id === 'town') {
    const x = (E.player.x + 0.5) * T * k, y = (E.player.y + 0.5) * T * k;
    c.fillStyle = '#2f8cff'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
  }
  // tes biens en cours : liste de raccourcis et ronds jaunes cliquables sur le plan
  const ops = myOps(), can = !IV.active && E.scene && E.scene.id === 'town';
  const marks = ops.map(id => { const b = BMAP[PDEF(id).building]; return { id, x: (b.x + b.w / 2) * T * k, y: (b.y + b.h / 2) * T * k }; });
  const list = !ops.length ? '<p class="muted">Aucun bien en cours. Dès qu\'une offre est acceptée, le bien apparaît ici : un toucher et tu y es.</p>'
    : `<div class="goto"><h3>Mes biens : y aller directement</h3>${ops.map(id => `<button data-f data-go="${id}" class="st-${G.s.props[id].status}"${can ? '' : ' disabled'}><i></i><b>${esc(PDEF(id).short)}</b><span>${STATUS[G.s.props[id].status]}</span><em>≈ ${travelMin(id)} min</em></button>`).join('')}</div>`;
  const go = await UI.panel(`Plan de ${TOWN}`, `<img class="carte" src="${cv.toDataURL('image/jpeg', 0.85)}" alt="Plan de la ville">
    <p class="muted"><span style="color:#2f8cff">●</span> toi · <span style="color:#f5c542">●</span> tes opérations${ops.length && can ? ' (touche un rond jaune pour y aller)' : ''} · <span style="color:#ff7a59">●</span> biens à vendre. À l'est, le quartier des Salins et son phare : beaucoup de petits biens pour démarrer.</p>${list}`, (body, finish) => {
    body.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => finish(b.dataset.go)));
    const img = body.querySelector('.carte');
    if (can && marks.length) img.addEventListener('click', e => {
      const r = img.getBoundingClientRect(), f = W / r.width, px = (e.clientX - r.left) * f, py = (e.clientY - r.top) * f;
      let best = null, bd = 18 * Math.max(1, f * 0.6);
      for (const m of marks) { const d = Math.hypot(m.x - px, m.y - py); if (d < bd) { bd = d; best = m; } }
      if (best) finish(best.id);
    });
  });
  if (go) await travelTo(go);
}

async function panelOptions() {
  const P = FX.prefs;
  if (P.weather === undefined) P.weather = true;
  const seg = (k, vals) => `<div class="seg">${vals.map(([v, l]) => `<button data-f data-k2="${k}" data-v="${v}" class="${String(P[k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  await UI.panel('Options', `<div class="sim">
    <div class="row"><span class="lab">Vibrations</span>${seg('vib', [[true, 'Oui'], [false, 'Non']])}</div>
    <div class="row"><span class="lab">Secousses d'écran</span>${seg('shake', [[true, 'Oui'], [false, 'Non']])}</div>
    <div class="row"><span class="lab">Vitesse du texte</span>${seg('text', [['lent', 'Lente'], ['normal', 'Normale'], ['rapide', 'Rapide']])}</div>
    <div class="row"><span class="lab">Taille du texte</span>${seg('big', [[false, 'Normale'], [true, 'Grande']])}</div>
    <div class="row"><span class="lab">Toucher la carte pour aller</span>${seg('tap', [[true, 'Oui'], [false, 'Non']])}</div>
    <div class="row"><span class="lab">Météo et nuit</span>${seg('weather', [[true, 'Oui'], [false, 'Non']])}</div>
    <div class="row"><span class="lab">Son</span>${seg('mute', [[false, 'Activé'], [true, 'Coupé']])}</div>
    ${[['mus', 'Musique'], ['amb', 'Ambiance'], ['sfx', 'Effets'], ['voc', 'Voix (bips)']].map(([k, l]) => `<div class="row"><span class="lab">${l}</span><input type="range" class="vol" data-f data-vol="${k}" min="0" max="100" step="5" value="${Math.round(P[k] * 100)}" aria-label="${l}"></div>`).join('')}</div>
    <p class="muted">Musique et sons sont créés en direct par le jeu. Sur iPhone, le son démarre au premier toucher et joue même en mode silencieux : utilise « Son : Coupé » pour le couper.</p>
    <p class="muted">Vibrations : téléphones Android (Chrome, Firefox) et manettes de jeu branchées sur ordinateur. L'iPhone ne laisse pas les pages web vibrer : les secousses d'écran prennent le relais.</p>`, body => {
    body.querySelectorAll('[data-k2]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.k2, v = b.dataset.v;
      P[k] = v === 'true' ? true : v === 'false' ? false : v;
      FX.savePrefs();
      body.querySelectorAll(`[data-k2="${k}"]`).forEach(x => x.classList.toggle('on', x === b));
      if (k === 'vib' && P.vib) FX.vib([30, 40, 30], 0.6);
      if (k === 'shake' && P.shake) FX.shake(3, 250);
      if (k === 'big') applyTextSize();
      if (k === 'mute') { Snd.applyVol(); if (!P.mute) Snd.sfx('ok'); }
    }));
    body.querySelectorAll('[data-vol]').forEach(r => r.addEventListener('input', () => {
      P[r.dataset.vol] = r.value / 100; FX.savePrefs(); Snd.applyVol();
      if (r.dataset.vol === 'sfx') Snd.sfx('tick'); if (r.dataset.vol === 'voc') Snd.blip('Test');
    }));
  });
}

function applyTextSize() { document.documentElement.classList.toggle('bigtext', !!FX.prefs.big); }
applyTextSize();

// ---------- PNJ ----------
// Les habitants suivent une routine (ROUTINES, data.js) : marché le matin, café, quai le soir, maison la nuit.
const Town3 = { lastMin: -1, lastTen: -1 };
// case libre la plus proche devant un bâtiment (les décalages peuvent tomber sur un banc ou un arbre)
function freeNear(tx, ty) {
  const sc = Town.scene();
  for (let r = 0; r < 5; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = tx + dx, y = ty + dy;
    if (!sc.isSolid(x, y) && !sc.door(x, y, 1)) return [x, y];
  }
  return [tx, ty];
}
function spotOf(bid, off) { const b = BMAP[bid]; return freeNear(b.x + b.door + off, b.y + b.h); }
const slotAt = (R, m) => { let k = 0; R.slots.forEach((sl, i) => { if (m >= sl[0]) k = i; }); return k; };
function spawnTownsfolk() {
  E.npcs.length = 0;
  const m = G.s.min;
  ROUTINES.forEach((R, ri) => {
    const k = slotAt(R, m), [, bid, off, act] = R.slots[k], [x, y] = spotOf(bid, off);
    E.addNpc({ x, y, pal: R.pal, tip: R.tips[0], ri, slot: k, act, wander: act === 'maison' ? 0 : 1, visible: act !== 'maison', dir: 0 });
  });
  if (G.s.flags.hugoMet) spawnHugo();
  spawnEventNpc();
  Town3.lastMin = Math.floor(m);
}
function spawnHugo() { E.addNpc({ id: 'hugo', x: 23, y: 22, pal: 'hugo', dir: 0 }); }
// à chaque changement de créneau, le PNJ part à pied vers sa nouvelle place
function updateRoutines() {
  const m = G.s.min;
  for (const n of E.npcs) {
    if (n.ri == null) continue;
    const R = ROUTINES[n.ri], k = slotAt(R, m);
    if (k === n.slot) continue;
    const [, bid, off, act] = R.slots[k], [tx, ty] = spotOf(bid, off);
    n.slot = k; n.act = act; n.wander = 0;
    if (n.visible === false) { // sort de chez lui
      const [hx, hy] = spotOf(R.slots[0][1], 0);
      Object.assign(n, { x: hx, y: hy, rx: hx * T, ry: hy * T, fx: hx, fy: hy, hx, hy, visible: true });
    }
    n.onArrive = act === 'maison' ? nn => { nn.visible = false; } : nn => { nn.wander = 1; };
    if (!E.sendNpc(n, tx, ty)) Object.assign(n, { x: tx, y: ty, rx: tx * T, ry: ty * T, hx: tx, hy: ty, visible: act !== 'maison', wander: 1 });
  }
}
// PNJ et repères des événements de quartier
function spawnEventNpc() {
  const ev = G.s.ev;
  E.npcs = E.npcs.filter(n => n.id !== 'vide');
  E.pins = [];
  if (!ev) return;
  if (ev.kind === 'vide' && !ev.done) {
    const [x, y] = spotOf(ev.b, 1);
    E.addNpc({ id: 'vide', x, y, pal: 'dame', dir: 0, mark: true });
  }
  if (ev.kind === 'rumeur' && !ev.heard) { const b = BMAP.cafe; E.pins.push({ x: b.x + b.door, y: b.y + b.h - 2 }); }
  if (ev.kind === 'panneau') { const b = BMAP[PDEF(ev.id).building]; if (b) E.pins.push({ x: b.x + b.door, y: b.y + b.h - 2 }); }
}
function onNewDay() {
  Town3.lastMin = -1;
  if (!E.scene || E.scene.id !== 'town') return;
  const had = E.pins && E.pins.length || E.npcs.some(n => n.id === 'vide');
  spawnEventNpc();
  const ev = G.s.ev;
  if (ev && ev.day === G.s.day && !had) UI.toast(ev.kind === 'vide' ? `Vide-maison devant ${BMAP[ev.b].name}` : ev.kind === 'panneau' ? `Nouveau panneau « À vendre » : ${PDEF(ev.id).short}` : 'Ça chuchote au Café du Commerce…');
}
// horloge : 1 minute de jeu toutes les 0,4 s passées en ville (rien ne bouge pendant un dialogue ou un menu)
function clockFrame(dt) {
  const s = G.s;
  if (!s || s.over || !E.scene || E.scene.id !== 'town' || E.isBlocked() || document.hidden || UI.screen.querySelector('.title')) return;
  s.min = Math.min(1439, s.min + dt / 400);
  E.env.min = s.min;
  const mi = Math.floor(s.min);
  if (mi !== Town3.lastMin) { Town3.lastMin = mi; updateRoutines(); }
  const ten = Math.floor(s.min / 10);
  if (ten !== Town3.lastTen) { Town3.lastTen = ten; G.hud(); }
  if (s.min >= 1320 && s.sleepAsk !== s.day) { s.sleepAsk = s.day; G.run(bedtime); }
}
async function bedtime() {
  await UI.say('Marc Taurel', `(SMS) Il est ${G.clock()}. Un bon marchand de biens, ça dort aussi ! Demain, les agences ouvrent à 9 h.`);
  const i = await UI.choose('Rentrer dormir ?', [{ label: 'Rentrer à la coloc', note: 'jour suivant, 8 h' }, { label: 'Encore un peu', note: "l'horloge s'arrête à minuit" }]);
  if (i !== 0) return;
  await goToSleep();
}
async function goToSleep() {
  const h = BMAP.home;
  await E.transition(() => { E.setScene(Town.scene(), h.x + h.door, h.y + h.h, 0, E.npcs); });
  await G.advance(1);
  spawnTownsfolk();
  UI.toast(`Nouveau jour · ${WEATHER_LABEL[G.weather()]}`);
}

async function talk(n) {
  if (n.id === 'hugo') {
    if (G.s.day - G.s.lastQuiz < 30) return UI.say('Hugo Lacombe', "Encore toi ? J'ai trois visites cet après-midi, moi. Reviens dans quelques semaines pour ta revanche.");
    const i = await UI.choose("Hugo : « Une revanche ? Le perdant paie les cafés. »", ['Accepter le duel', 'Pas maintenant'], { who: 'Hugo Lacombe' });
    if (i !== 0) return;
    G.s.lastQuiz = G.s.day;
    if (await Battle.quiz(5)) { G.repUp(3); G.xp(30, 'duel gagné'); G.badge('hugo'); G.remember('hugo', 'wins', (G.recall('hugo', 'wins') || 0) + 1); await UI.say('Hugo Lacombe', `Grmbl. OK, tu connais ton sujet. Ça fait ${G.recall('hugo', 'wins')} victoire${G.recall('hugo', 'wins') > 1 ? 's' : ''} pour toi, je tiens les comptes.`, { memory: G.recall('hugo', 'wins') > 1 }); }
    else { G.remember('hugo', 'losses', (G.recall('hugo', 'losses') || 0) + 1); await UI.say('Hugo Lacombe', 'Les cafés sont pour toi !'); }
    return;
  }
  if (n.id === 'vide') return videMaison(n);
  const R = n.ri != null ? ROUTINES[n.ri] : null;
  if (R) {
    // la réplique dépend de l'heure et du lieu ; sinon un conseil du quartier
    const night = E.light(G.s.min).night > 0.5;
    const pool = night ? NIGHT_LINES : ROUTINE_LINES[n.act] || [];
    n.said = (n.said || 0) + 1;
    if (pool.length && n.said % 2 === 1) return UI.say(R.name, pool[(n.said >> 1) % pool.length]);
    const tip = TIPS[R.tips[(n.said >> 1) % R.tips.length]];
    return UI.say(R.name, tip[2]);
  }
  const t = TIPS[n.tip];
  await UI.say(t[0], t[2]);
}
async function videMaison(n) {
  const ev = G.s.ev;
  if (!ev || ev.done) return UI.say('Mme Castel', 'Tout est parti ! Merci, et bonne chance pour vos projets.');
  await UI.say('Mme Castel', `Vide-maison ! On débarrasse avant de mettre la maison en vente. Cadres, outils, vieux dossiers… tout doit partir.`);
  const i = await UI.choose('Que fais-tu ?', [{ label: 'Chiner un peu (10 €)', tags: [['+', 'tuyau ou contact'], ['+', 'XP']] }, { label: 'Juste discuter', tags: [['+', 'XP']] }, 'Passer mon chemin'], { who: 'Mme Castel' });
  if (i === 2 || i < 0) return;
  ev.done = true; n.mark = false;
  if (i === 0) {
    G.pay(10, 'Vide-maison');
    const met = Object.keys(G.s.contacts).filter(k => G.trust(k) > 0 && G.trust(k) < 5 && !['marc', 'sophie'].includes(k));
    if (met.length && Math.random() < 0.5) {
      const k = met[(Math.random() * met.length) | 0];
      G.addTrust(k, 1);
      await UI.say('Mme Castel', `Vous connaissez ${CONTACTS[k].name} ? C'est un ami de la famille. Je lui dirai que vous êtes quelqu'un de bien.`, { mood: 'happy' });
      G.log(`Vide-maison : confiance de ${CONTACTS[k].name} +1.`);
    } else {
      await UI.say('Mme Castel', "Tenez, l'ancien acte de vente de mon père, avec le prix de 1998 et les surfaces. Ça peut servir pour vos estimations, non ?", { mood: 'happy' });
      G.log('Vide-maison : un vieil acte de vente, utile pour comparer les prix au m² (DVF).');
    }
    G.xp(20, 'vide-maison');
  } else {
    await UI.say('Mme Castel', "La maison ? On la confiera sûrement à une agence. Mais si vous repassez avec une offre sérieuse, qui sait…");
    G.xp(10, 'vide-maison');
  }
}

// ---------- titre, démarrage ----------
function startWorld() {
  const s = G.s;
  E.player.pal = s.look;
  E.setScene(Town.scene(), s.pos.x, s.pos.y, s.pos.dir, []);
  PALS.me = PALS[s.look];
  spawnTownsfolk();
  E.isBlocked = () => UI.active() || G.busy > 0;
  E.onDoor = id => G.run(() => enterBuilding(id));
  E.onTalk = n => G.run(() => n.id === 'seller' ? sellerTalk() : talk(n));
  E.onLocation = label => { if (UI.locEl.textContent !== label) { UI.locEl.textContent = label; UI.locEl.classList.toggle('on', !!label); } };
  E.onFrame = clockFrame;
  E.env.min = s.min; E.env.weather = G.weather();
  G.hud(); G.refreshSigns();
  document.getElementById('hud').hidden = false;
}

// entrer dans un bâtiment (par sa porte ou par le voyage rapide du plan)
async function enterBuilding(id) {
  if (id === 'exit') return endVisit();
  G.s.min = Math.min(1439, G.s.min + 15); G.hud();
  UI.scene(sceneFor(id));
  try { await ((BMAP[id].noEnter || !id.startsWith('p_') && !id.startsWith('s_')) ? (PLACES[id] ? PLACES[id]() : UI.say(null, BMAP[id].name)) : propDoor(id)); }
  finally { UI.scene(null); }
}

// ---------- voyage rapide vers ses biens (plan, « Mes biens ») ----------
const GOTO_ST = ['accord', 'compromis', 'detenu', 'travaux', 'vente'];
const myOps = () => Object.keys(G.s.props).filter(id => GOTO_ST.includes(G.s.props[id].status) && PDEF(id) && BMAP[PDEF(id).building]);
// durée du trajet à pied, en minutes de jeu (une demi-minute par case, 5 min au moins)
function travelMin(id) {
  const [x, y] = spotOf(PDEF(id).building, 0);
  const inTown = E.scene && E.scene.id === 'town';
  const steps = inTown ? E.path(E.player.x, E.player.y, x, y) : null;
  return Math.max(5, Math.round((steps ? steps.length : 40) * 0.5));
}
async function travelTo(id) {
  if (IV.active || !E.scene || E.scene.id !== 'town') return;
  const bid = PDEF(id).building, [x, y] = spotOf(bid, 0), m = travelMin(id);
  G.s.min = Math.min(1439, G.s.min + m); E.env.min = G.s.min;
  await E.transition(() => { E.setScene(Town.scene(), x, y, 1, E.npcs); });
  G.hud();
  UI.toast(`${PDEF(id).short} · ${m} min de trajet`);
  await enterBuilding(bid);
}

async function saveNow() {
  UI.toast('Sauvegarde…');
  const ok = await G.saveManual();
  UI.toast(ok ? 'Partie sauvegardée sur ton compte' : (Store.db ? 'Échec de la sauvegarde en ligne, réessaie' : 'Sauvegardée dans ce navigateur seulement'));
}

async function titleScreen() {
  const wait = document.createElement('div');
  wait.className = 'title';
  wait.innerHTML = `<div class="logo"><small>${REGION}</small><h1>Marchand de Biens</h1><p>Édition Émeraude</p></div><p class="hint">Recherche de ta sauvegarde…</p>`;
  UI.screen.appendChild(wait);
  UI.stack.push({ el: wait, key: () => {} });
  const slots = (await Promise.all([1, 2, 3].map(n => Store.get('auto', n)))).map(v => v && !v.over ? v : null);
  UI.stack.pop(); wait.remove();
  const used = slots.map((v, i) => v && i + 1).filter(Boolean);
  // la partie jouée en dernier en premier
  used.sort((a, b) => (slots[b - 1].savedAt || 0) - (slots[a - 1].savedAt || 0));
  const el = document.createElement('div');
  el.className = 'title anim';
  const touch = matchMedia('(pointer: coarse)').matches;
  // carte « Continuer » pour la dernière partie jouée, les autres emplacements en plus petit
  const card = n => {
    const v = slots[n - 1], biens = Object.values(v.props || {}).filter(ps => ps.o && ['detenu', 'travaux', 'vente'].includes(ps.status)).length;
    return `<button data-a="cont" data-s="${n}" class="tcard"><small>Continuer${used.length > 1 ? ` · partie ${n}` : ''}</small>
      <b>${esc(v.name)}</b><span class="tsub">${esc(TITLES[Math.min(TITLES.length - 1, (v.lvl || 1) - 1)])} · niveau ${v.lvl || 1}</span>
      <span class="tst"><i>${esc(dateShort(v.day))}</i><i>${eur(v.cash)}</i><i>${biens} bien${biens > 1 ? 's' : ''}</i></span></button>`;
  };
  el.innerHTML = `<div class="tbg"><canvas class="tcv"></canvas></div><div class="tnight"></div>
    <div class="logo"><small>${REGION}</small><h1>Marchand de Biens</h1><p>Édition Émeraude</p></div>
    <div class="tbtn">${used.map((n, i) => { const v = slots[n - 1]; return i === 0 ? card(n) : `<button data-a="cont" data-s="${n}"><small>Partie ${n}</small>Continuer : ${esc(v.name)}, ${esc(dateShort(v.day))}</button>`; }).join('')}<button data-a="new">Nouvelle partie</button></div>
    <p class="hint">${touch ? 'Croix ou toucher la carte pour bouger · A : agir · B : retour · MENU' : 'Flèches ou ZQSD pour bouger · Espace : A · Échap : B · M : menu'}</p>`;
  UI.screen.appendChild(el);
  const stopAnim = titleAnim(el);
  const choice = await new Promise(res => {
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => res(b)));
    const btns = [...el.querySelectorAll('button')]; let i = 0; btns[0].classList.add('cur');
    UI.stack.push({ el, key: k => {
      if (k === 'up' || k === 'down') { btns[i].classList.remove('cur'); i = (i + (k === 'up' ? -1 : 1) + btns.length) % btns.length; btns[i].classList.add('cur'); Snd.sfx('move'); }
      if (k === 'a') res(btns[i]);
    } });
  });
  UI.stack.pop(); stopAnim(); el.remove();
  Snd.sfx('ok');
  if (choice.dataset.a === 'cont') {
    const n = +choice.dataset.s;
    Store.useSlot(n); G.s = slots[n - 1]; G.migrate(); startWorld(); UI.toast(`Bon retour, ${G.s.name} !`); Tuto.start(); return;
  }
  // nouvelle partie : premier emplacement libre, sinon on demande laquelle remplacer
  let n = [1, 2, 3].find(k => !slots[k - 1]);
  if (used.length) {
    const i = await UI.choose('Sur quel emplacement commencer la nouvelle partie ?', [1, 2, 3].map(k => {
      const v = slots[k - 1];
      return v ? { label: `Partie ${k} : ${v.name}, ${dateShort(v.day)}`, note: 'sera effacée' } : { label: `Partie ${k} : libre` };
    }));
    if (i < 0) return titleScreen();
    n = i + 1;
    if (slots[i] && await UI.choose(`Effacer la partie de ${slots[i].name} ?`, ['Non', 'Oui, effacer']) !== 1) return titleScreen();
  }
  Store.useSlot(n || 1);
  await newGame();
}

// Écran titre vivant : léger panoramique (souris ou dérive lente), reflets sur l'eau, mouettes,
// un passant qui longe le quai, et une lumière qui suit l'heure réelle (jour, soir, nuit).
function titleAnim(el) {
  const bg = el.querySelector('.tbg'), cv = el.querySelector('.tcv'), c = cv.getContext('2d');
  const now = new Date(), L = E.light(now.getHours() * 60 + now.getMinutes());
  const night = el.querySelector('.tnight');
  night.style.background = L.night > 0.3 ? `rgba(40,56,130,${(L.night * 0.62).toFixed(2)})` : L.gold > 0.2 ? `rgba(255,170,100,${(L.gold * 0.3).toFixed(2)})` : 'transparent';
  if (L.night > 0.3) el.classList.add('nuit');
  let mx = 0, my = 0, tx = 0, ty = 0, raf = 0, t0 = performance.now();
  const onMove = e => { const r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5; };
  el.addEventListener('pointermove', onMove);
  const walkers = ['hero0', 'dame', 'vieux'].map((k, i) => ({ k, ph: i / 3, v: 0.018 + i * 0.004, dir: i % 2 }));
  // trajet du quai dans l'image d'origine (1280 × 711) : de la place à gauche vers l'agence à droite
  const PATH = [[300, 372], [560, 392], [800, 418], [1010, 436]];
  const at = u => { const k = Math.min(PATH.length - 2, Math.floor(u * (PATH.length - 1))), f = u * (PATH.length - 1) - k; return [PATH[k][0] + (PATH[k + 1][0] - PATH[k][0]) * f, PATH[k][1] + (PATH[k + 1][1] - PATH[k][1]) * f]; };
  const frame = now => {
    const t = Math.max(0, now - t0), W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    // panoramique : suit la souris, sinon dérive lente
    const dx = tx || Math.sin(t / 7000) * 0.35, dy = ty || Math.cos(t / 9000) * 0.25;
    mx += (dx - mx) * 0.04; my += (dy - my) * 0.04;
    bg.style.transform = `translate(${(-mx * 2.2).toFixed(2)}%, ${(-my * 1.6).toFixed(2)}%) scale(1.08)`;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const s = Math.max(W / 1280, H / 711), ox = (W - 1280 * s) / 2, oy = (H - 711 * s) / 2;
    const X = x => ox + x * s, Y = y => oy + y * s;
    // reflets du soleil (ou de la lune) sur l'eau
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) {
      const x = (i * 211.7) % 1100 + 10, y = 455 + (i * 97.3) % 250;
      if (x > 1150 - (y - 500) * 1.6 || (y < 500 && x > 980)) continue; // seulement sur l'eau, pas sur le quai
      const a = Math.max(0, Math.sin(t / 380 + i * 1.7)) ** 6;
      if (a < 0.05) continue;
      c.fillStyle = `rgba(255,244,210,${(a * (L.night > 0.3 ? 0.35 : 0.75)).toFixed(2)})`;
      c.fillRect(X(x), Y(y), 7 * s + 1, 1.5 * s + 0.5);
    }
    c.globalCompositeOperation = 'source-over';
    // passants sur le quai (personnages du jeu)
    for (const w of walkers) {
      const im = SPRITES[w.k] && SPRITES[w.k].complete && SPRITES[w.k].naturalWidth ? SPRITES[w.k] : null;
      if (!im) { spriteOf(w.k); continue; }
      let u = (w.ph + t * w.v / 1000 / 6) % 1; if (w.dir) u = 1 - u;
      const [px0, py0] = at(u), h = 52 + (py0 - 372) * 0.25;
      const col = 1 + Math.floor(t / 110 + w.ph * 8) % 8, row = w.dir ? 1 : 3;
      c.globalAlpha = 0.28; c.fillStyle = '#000'; c.beginPath(); c.ellipse(X(px0), Y(py0), h * 0.2 * s, h * 0.05 * s, 0, 0, 7); c.fill(); c.globalAlpha = 1;
      c.drawImage(im, col * 64, row * 64, 64, 64, X(px0) - h * 0.5 * s, Y(py0) - h * 0.97 * s, h * s, h * s);
    }
    // mouettes
    if (L.night < 0.5) for (let i = 0; i < 3; i++) {
      const u = ((t / 26000) + i * 0.37) % 1, gx = X(-60 + u * 1400), gy = Y(120 + i * 50 + Math.sin(t / 900 + i) * 14), f = Math.sin(t / 140 + i * 2) * 4 * s + 2;
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = Math.max(1, 2 * s);
      c.beginPath(); c.moveTo(gx - 9 * s, gy - f); c.quadraticCurveTo(gx - 4 * s, gy - 3 * s, gx, gy); c.quadraticCurveTo(gx + 4 * s, gy - 3 * s, gx + 9 * s, gy - f); c.stroke();
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', onMove); };
}

async function newGame() {
  const v = await new Promise(res => {
    UI.panel('Nouvelle partie', `<form id="ng" class="ng">
      <label for="nm">Ton prénom</label><input id="nm" maxlength="12" value="Alex" autocomplete="off">
      <span class="lab">Ton allure</span><div class="seg" id="looks">${['hero0', 'hero1', 'hero2'].map((k, i) => `<button type="button" data-f data-l="${k}" class="${i ? '' : 'on'}"><img class="pti" src="${UI.portraitURL(k)}" alt="Allure ${i + 1}" width="72" height="72"></button>`).join('')}</div>
      <span class="lab">Difficulté</span><div class="seg" id="modes"><button type="button" data-f data-m="normal" class="on">Normal</button><button type="button" data-f data-m="kaizo">Kaizo</button></div>
      <p class="muted" id="mdesc">Normal : un marché qui monte doucement. Faillite possible, mais tu peux recharger ta sauvegarde manuelle.</p>
      <button type="submit" data-f class="go">Arriver à ${TOWN}</button></form>`, (body, close) => {
      let look = 'hero0', mode = 'normal';
      body.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => { look = b.dataset.l; body.querySelectorAll('[data-l]').forEach(x => x.classList.toggle('on', x === b)); }));
      body.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => {
        mode = b.dataset.m; body.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b));
        body.querySelector('#mdesc').textContent = mode === 'kaizo' ? 'Kaizo : marché qui baisse, taux qui montent, aléas doublés, vendeurs coriaces. La faillite efface la sauvegarde.' : 'Normal : un marché qui monte doucement. Faillite possible, mais tu peux recharger ta sauvegarde manuelle.';
      }));
      body.querySelector('#ng').addEventListener('submit', e => { e.preventDefault(); const name = body.querySelector('#nm').value.trim() || 'Alex'; close(); res({ name, look, mode }); });
    }).then(() => res(null));
  });
  if (!v) return titleScreen();
  G.s = G.newState(v.name, v.look, v.mode);
  G.initProps();
  startWorld();
  await G.run(async () => {
    await UI.say(null, `Le car te dépose à ${TOWN}, petit port de la ${REGION}. Dans ton sac : trois chemises, un ordinateur… et ta carte de membre de l'incubateur Greenbull. Sur ton compte : 2 000 € d'économies. De quoi tenir… si tu commences petit.`);
    await UI.say('Marc Taurel', `(au téléphone) ${v.name} ? Marc, ton coach Greenbull ! Pose tes affaires à la coloc et passe me voir à l'incubateur, le grand bâtiment vert au nord. On va faire de toi un marchand de biens !`);
    G.log(`Arrivée à ${TOWN}. Objectif : devenir marchand de biens.`);
  });
  G.s.tuto = 0;
  Tuto.start();
}

// ---------- tutoriel guidé (non bloquant) jusqu'à l'incubateur ----------
// Une bulle en haut de l'écran et un halo sur l'élément à utiliser ; chaque étape se valide en jouant.
const Tuto = { el: null, timer: null, from: null };
Tuto.steps = [
  { sel: () => matchMedia('(pointer: coarse)').matches ? '.dpad' : null,
    text: () => matchMedia('(pointer: coarse)').matches ? 'Glisse ton pouce sur la croix pour marcher… ou touche un endroit de la carte : tu t\'y rends tout seul.' : 'Flèches (ou ZQSD) pour marcher. Tu peux aussi cliquer sur la carte : tu t\'y rends tout seul.',
    done: () => Math.abs(E.player.x - Tuto.from.x) + Math.abs(E.player.y - Tuto.from.y) >= 3 },
  { sel: () => '.compass', text: () => 'Le losange ◆ de la boussole montre ton objectif : l\'incubateur Greenbull, le grand bâtiment vert au nord.',
    done: () => { const b = BMAP.greenbull; return Math.abs(E.player.x - (b.x + b.door)) + Math.abs(E.player.y - (b.y + b.h)) <= 3; } },
  { sel: () => '.ab .a', text: () => matchMedia('(pointer: coarse)').matches ? 'Face à la porte, appuie sur A pour entrer (ou touche simplement la porte).' : 'Face à la porte, appuie sur Espace (A) pour entrer.',
    done: () => G.s.missions.m1 !== 'active' || !!UI.screen.querySelector('.scene') },
];
Tuto.start = () => {
  if (!G.s || G.s.tuto == null || G.s.tuto >= Tuto.steps.length) return;
  Tuto.from = { x: E.player.x, y: E.player.y };
  clearInterval(Tuto.timer);
  Tuto.timer = setInterval(Tuto.tick, 250);
};
Tuto.spot = sel => {
  document.querySelectorAll('.tspot').forEach(x => { if (!sel || !x.matches(sel)) x.classList.remove('tspot'); });
  if (sel) { const t = document.querySelector(sel); if (t) t.classList.add('tspot'); }
};
Tuto.tick = () => {
  const s = G.s;
  if (!s || s.tuto == null || s.tuto >= Tuto.steps.length) { Tuto.end(); return; }
  const st = Tuto.steps[s.tuto];
  if (st.done()) {
    s.tuto++; Snd.sfx('find'); Tuto.from = { x: E.player.x, y: E.player.y };
    if (s.tuto >= Tuto.steps.length) { Tuto.end(); UI.toast('Tutoriel terminé : à toi de jouer !'); }
    return;
  }
  const hide = UI.active() || G.busy > 0 || !!UI.screen.querySelector('.title, .scene, .battle, .panel');
  if (!Tuto.el) { Tuto.el = document.createElement('div'); Tuto.el.className = 'tuto'; UI.screen.appendChild(Tuto.el); }
  Tuto.el.hidden = hide;
  const txt = `<b>${s.tuto + 1}/${Tuto.steps.length}</b> ${esc(st.text())}`;
  if (Tuto.el.innerHTML !== txt) { Tuto.el.innerHTML = txt; Tuto.el.classList.remove('pop'); void Tuto.el.offsetWidth; Tuto.el.classList.add('pop'); }
  Tuto.spot(hide ? null : st.sel());
};
Tuto.end = () => { clearInterval(Tuto.timer); Tuto.spot(null); if (Tuto.el) { Tuto.el.remove(); Tuto.el = null; } if (G.s) G.s.tuto = Tuto.steps.length; };

// ---------- entrées ----------
const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', z: 'up', w: 'up', s: 'down', q: 'left', a: 'left', d: 'right', ' ': 'a', Enter: 'a', k: 'a', Escape: 'b', x: 'b', Backspace: 'b', j: 'b', m: 'start', Tab: 'start' };
function press(k) {
  if (UI.handle(k)) return;
  if (!G.s || G.busy) return;
  if (['up', 'down', 'left', 'right', 'b'].includes(k)) E.press(k);
  if (k === 'a') G.run(async () => E.interact());
  if (k === 'start') G.run(startMenu);
}
function release(k) { E.release(k); }
addEventListener('keydown', e => {
  const tag = e.target.tagName;
  if ((tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') && e.key !== 'Escape') return;
  const k = KEYMAP[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!k) return;
  e.preventDefault();
  if (e.repeat && ['a', 'b', 'start'].includes(k)) return;
  if (e.repeat && UI.active()) { UI.handle(k); return; }
  if (e.repeat) return;
  press(k);
});
addEventListener('keyup', e => { const k = KEYMAP[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) release(k); });
addEventListener('blur', () => E.clearInput());
// croix directionnelle : une seule zone tactile, on peut glisser le pouce d'une direction à l'autre
(() => {
  const pad = document.querySelector('.dpad');
  if (!pad) return;
  let cur = null;
  const set = k => {
    if (k === cur) return;
    if (cur) { release(cur); pad.querySelector(`[data-k="${cur}"]`).classList.remove('on'); }
    cur = k;
    if (k) { press(k); pad.querySelector(`[data-k="${k}"]`).classList.add('on'); FX.tick(); }
  };
  const dirAt = e => {
    const r = pad.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * 0.12) return cur;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); set(dirAt(e)); });
  pad.addEventListener('pointermove', e => { if (cur) set(dirAt(e)); });
  const end = () => set(null);
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); pad.addEventListener('lostpointercapture', end);
  pad.addEventListener('contextmenu', e => e.preventDefault());
})();
document.querySelectorAll('[data-k]:not(.dpad [data-k])').forEach(b => {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); FX.vib(8, 0.2); press(k); });
  const up = () => release(k);
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
});

// toucher (ou cliquer) la carte : le personnage s'y rend tout seul
(() => {
  const cv = document.getElementById('cv');
  cv.addEventListener('pointerdown', e => {
    if (FX.prefs.tap === false || !G.s || G.busy || UI.active() || !E.view || !E.scene) return;
    const r = cv.getBoundingClientRect();
    const gx = (e.clientX - r.left) / r.width * VW + E.view.x, gy = (e.clientY - r.top) / r.height * VH + E.view.y;
    if (E.goTo(Math.floor(gx / T), Math.floor((gy + 2) / T))) FX.tick();
  });
})();

UI.init(document.getElementById('screen'), document.getElementById('panels'));
UI.initHud();
E.init(document.getElementById('cv'));
titleScreen();
