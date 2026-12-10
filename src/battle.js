// Duels : négociation au tour par tour et quiz contre le rival.
const Battle = {};

function battleScreen(opp, oppPal, oppBar, me, meBar, bg = 'salon') {
  const el = document.createElement('div');
  el.className = 'battle';
  const ok = UI.portraitKey(opp) || (PORTRAITS.includes(oppPal) ? oppPal : 'vendeur');
  el.innerHTML = `
    <div class="bg" style="background-image:url(assets/bg/${bg}.webp)"></div>
    <div class="card opp"><div class="nm">${esc(opp)}</div><div class="bar"><span>${esc(oppBar)}</span><i><u></u><b></b></i></div></div>
    <div class="spr opp"><img src="${UI.portraitURL(ok)}" alt=""></div>
    <div class="spr me"><img src="${UI.portraitURL(G.s.look)}" alt=""></div>
    <div class="card me"><div class="nm">${esc(me)}</div><div class="bar"><span>${esc(meBar)}</span><i><u></u><b></b></i></div><div class="sub"></div></div>`;
  UI.screen.appendChild(el);
  FX.vib([40, 60, 40], 0.6);
  const bars = el.querySelectorAll('.bar b'), ghosts = el.querySelectorAll('.bar u');
  // texte qui jaillit au-dessus d'un portrait (dégâts, bonus)
  const float = (who, text, cls = '') => {
    const f = document.createElement('div'); f.className = 'bfloat ' + who + ' ' + cls; f.textContent = text;
    el.appendChild(f); setTimeout(() => f.remove(), 1300);
  };
  return {
    el,
    set(oppV, meV, sub) {
      bars[0].style.width = ghosts[0].style.width = Math.max(0, oppV) + '%';
      bars[0].className = oppV < 25 ? 'lo' : oppV < 55 ? 'mid' : '';
      bars[1].style.width = ghosts[1].style.width = Math.max(0, meV) + '%';
      bars[1].className = meV < 25 ? 'lo' : meV < 55 ? 'mid' : '';
      if (sub != null) el.querySelector('.sub').textContent = sub;
    },
    // impact : flash blanc, micro-arrêt (hit-stop) puis secousse du portrait ; dmg affiché en chiffre flottant
    hit(who, dmg, big) {
      if (who === 'opp') FX.hit(big); else FX.hurt();
      const s = el.querySelector('.spr.' + who);
      s.classList.remove('hit'); s.classList.add('wh');
      setTimeout(() => { s.classList.remove('wh'); void s.offsetWidth; s.classList.add('hit'); }, big ? 140 : 90);
      if (dmg) float(who, '−' + Math.round(dmg), big ? 'big' : '');
      if (big) { el.classList.remove('kick'); void el.offsetWidth; el.classList.add('kick'); }
    },
    float,
    banner(text) {
      const b = document.createElement('div'); b.className = 'bban'; b.textContent = text;
      el.appendChild(b); setTimeout(() => b.remove(), 1600);
    },
    close() { el.remove(); },
  };
}

// Négociation : renvoie { ok, price, noLoan, via, promised } ou { ok:false }
// o.via = 'sandrine' | 'kevin' : on négocie avec l'agent du bien, qui présente ensuite l'offre au vendeur.
Battle.nego = async function (propId, o = {}) {
  const p = PDEF(propId), ps = G.s.props[propId];
  const prof = PROFILES[p.seller.profile];
  const kaizo = G.s.mode === 'kaizo';
  const boss = !!p.boss;
  const agentId = p.agency === 'port' ? 'sandrine' : p.agency === 'express' ? 'kevin' : null;
  const via = o.via || null, A = via && CONTACTS[via];
  const opp = via ? A.name : p.seller.name, oppShort = via ? A.name.split(' ')[0] : p.seller.name;
  const sk = G.skill('nego');
  const resMax = boss ? 130 : 100, credMax = 100 + (sk >= 3 ? 15 : 0);
  // un agent qui te fait confiance part d'une position plus souple
  let res = resMax - (ps.rapport ? 8 : 0) - (via ? 4 * Math.max(0, G.trust(via) - 1) : 0), cred = credMax, turn = 0, revealed = false;
  const maxTurns = boss ? 9 : 7;
  const pp = {};
  const moves = via ? ['question', 'dvf', 'travaux', 'financement', 'promesse', 'honoraires', 'rapide']
    : ['ecoute', 'dvf', 'travaux', 'dpe', 'rapide', 'ancrage'];
  if (!via && agentId && G.trust(agentId) >= (G.skill('reseau') >= 2 ? 1 : 2)) moves.push('agent');
  for (const m of moves) pp[m] = MOVES[m].pp + ((m === 'ecoute' || m === 'question') && sk >= 1 ? 1 : 0);
  let noLoan = false, promised = false, feeCut = false;
  const ask = ps.ask;
  const floor0 = Math.round(ask * p.floor * (kaizo ? 1.03 : 1) * (ps.rumor ? 0.96 : 1)); // rumeur du café : vendeur pressé
  // plancher : par l'agent, sa confiance et l'effort sur ses honoraires le font baisser un peu
  const floor = () => via ? Math.round(floor0 * (1 - 0.01 * Math.max(0, G.trust(via) - 1)) - (feeCut ? ask * 0.015 : 0)) : floor0;

  const scr = battleScreen(opp, via ? A.pal : p.seller.pal, via ? 'Mandat' : 'Résistance', G.s.name, 'Crédibilité', via ? (via === 'sandrine' ? 'port' : 'rue') : (p.small ? 'cafe' : 'salon'));
  const upd = () => scr.set(res / resMax * 100, cred / credMax * 100, `Tour ${turn}/${maxTurns} · prix affiché ${eur(ask)}`);
  upd();
  if (via) {
    const last = G.recall(via, 'nego');
    await UI.say(null, `Négociation avec ${A.name} (${A.role}). L'agent défend le prix… et sa commission.`);
    if (last === 'insulte') await UI.say(A.name, 'Vous revoilà. La dernière fois, votre offre m\'a mis dans l\'embarras devant mon client. On repart sur des bases sérieuses ?', { mood: 'angry', memory: true });
    else if (last === 'ok') await UI.say(A.name, 'Content de retravailler avec vous. Vos dossiers passent bien chez les vendeurs.', { mood: 'happy', memory: true });
    else await UI.say(A.name, `${p.short}, ${eur(ask)}. Le vendeur est motivé, mais pas pressé. Je vous écoute.`);
  } else {
    await UI.say(null, boss ? `Négociation au sommet ! ${p.seller.name} reçoit aussi Gérard Massif, PDG du groupe Bétonix…` : `Négociation avec ${p.seller.name} !`);
    if (G.recall('seller:' + propId, 'nego') === 'insulte') await UI.say(p.seller.name, 'Encore vous ? J\'espère que vous avez révisé votre offre…', { mood: 'angry', memory: true });
    if (boss) await UI.say('Gérard Massif', "Petit, Bétonix construit 200 logements par an. Retourne jouer au Monopoly.");
  }

  const effective = () => Math.round(floor() + (ask - floor()) * Math.max(0, res) / resMax);
  let result = { ok: false };

  const offerMenu = async () => {
    const steps = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3];
    const opts = steps.map(s => ({ label: s ? `−${s * 100} % : ${eur(Math.round(ask * (1 - s) / 500) * 500)}` : `Prix affiché : ${eur(ask)}` }));
    const i = await UI.choose(via ? `Quelle offre ${oppShort} présente-t-il au vendeur ?` : 'Quel prix proposes-tu ?', opts);
    if (i < 0) return null;
    const offer = Math.round(ask * (1 - steps[i]) / 500) * 500;
    const eff = effective();
    if (via) await UI.say(A.name, `Je transmets ${eur(offer)} à mon client… (coup de fil)`);
    if (offer >= eff) {
      FX.win();
      await UI.say(via ? A.name : p.seller.name, via ? `Bonne nouvelle : le vendeur accepte ${eur(offer)} ! Je vous envoie le bon de visite signé et l'offre écrite.` : `${eur(offer)}… C'est d'accord. Topez là !`, { mood: 'happy' });
      return { ok: true, price: offer };
    }
    if (offer >= floor() * 0.9) {
      const counter = Math.round((offer + eff) / 2 / 500) * 500;
      const c = await UI.choose(via ? `${A.name} : « Le vendeur fait un geste : ${eur(counter)}. C'est son dernier mot. »` : `${p.seller.name} : « Je descends à ${eur(counter)}, pas un euro de moins. »`,
        [{ label: `Accepter ${eur(counter)}`, tags: [['+', 'Accord']] }, { label: 'Refuser et continuer à négocier', tags: [['−', '6 de crédibilité']] }], { who: opp });
      if (c === 0) return { ok: true, price: counter };
      res = Math.max(0, res - 4); cred -= 6; upd();
      return null;
    }
    cred -= 22; res = Math.min(resMax, res + 6); scr.hit('me', 22); upd();
    if (via) { G.trustDown(via); G.remember(via, 'nego', 'insulte'); await UI.say(A.name, 'Je ne peux pas présenter ça à mon client, il va me raccrocher au nez. Vous me grillez, là.', { mood: 'angry' }); }
    else { G.remember('seller:' + propId, 'nego', 'insulte'); await UI.say(p.seller.name, 'Vous vous moquez de moi ? C\'est insultant !', { mood: 'angry' }); }
    return null;
  };
  const cool = d => { if (via) ps.agCooldown = G.s.day + d; else ps.cooldown = G.s.day + d; };

  while (true) {
    if (cred <= 0) {
      await UI.say(opp, via ? 'Écoutez, je n\'ai plus confiance. Rappelez-moi dans deux semaines.' : 'Je ne crois plus un mot de ce que vous dites. Revenez dans deux semaines… ou pas.', { mood: 'angry' });
      cool(14); break;
    }
    if (turn >= maxTurns) {
      await UI.say(opp, via ? 'Bon, il faut que je rappelle le vendeur. Vous me faites une offre ferme ?' : "Bon, j'ai assez parlé. Faites-moi une offre maintenant, ou on en reste là.");
      const r = await offerMenu();
      if (r) result = r;
      else { await UI.say(null, via ? `${oppShort} raccroche : il a d'autres acquéreurs à rappeler.` : 'Le vendeur met fin à l\'entretien.'); cool(7); }
      break;
    }
    turn++; upd();
    const opts = moves.map(m => ({ label: `${MOVES[m].name} (${pp[m]})`, note: MOVES[m].tag, tags: MOVES[m].tags, disabled: pp[m] <= 0 || (m === 'travaux' && !ps.visited), why: m === 'travaux' && !ps.visited ? "Il faut d'abord visiter le bien." : 'Argument épuisé.' }));
    opts.push({ label: via ? 'Faire une offre écrite' : 'Faire une offre' }, { label: 'Quitter la négociation' });
    const i = await UI.choose(`Que fais-tu ? (Tour ${turn}/${maxTurns})`, opts, { cancel: false });
    if (i === moves.length) { const r = await offerMenu(); if (r) { result = r; break; } }
    else if (i === moves.length + 1) { await UI.say(null, 'Tu prends congé poliment.'); break; }
    else {
      const m = moves[i]; pp[m]--;
      let dmg = 0, mult = 1, credDelta = 0;
      if (m === 'ecoute') { dmg = 5; credDelta = 15; }
      if (m === 'question') { dmg = 6; credDelta = 10; }
      if (m === 'dvf') dmg = 18;
      if (m === 'travaux') dmg = ETATS[p.etat].dmg * G.travauxArg(ps);
      if (m === 'dpe') dmg = p.dpe === 'G' ? 24 : p.dpe === 'F' ? 20 : p.dpe === 'E' ? 8 : 0;
      if (m === 'rapide') { dmg = 22; noLoan = true; }
      if (m === 'ancrage') { dmg = 30; credDelta = -25; }
      if (m === 'agent') dmg = 20;
      if (m === 'financement') dmg = (G.met('claire') || G.met('bertrand') || G.met('nadia')) ? 22 + (G.s.cash >= ask * 0.1 ? 6 : 0) : 8;
      if (m === 'promesse') { dmg = 28; promised = true; }
      if (m === 'honoraires') { dmg = 16; credDelta = -12; feeCut = true; }
      // face au vendeur, son profil joue toujours ; par l'agent, seulement si tu l'as fait parler
      const profMoves = ['ecoute', 'dvf', 'travaux', 'dpe', 'rapide', 'ancrage'];
      if (profMoves.includes(m) && (!via || revealed)) {
        if (prof.weak.includes(m)) mult = 1.6;
        if ((prof.resist || []).includes(m)) mult = 0.5;
      }
      if (via && m === 'promesse' && G.trust(via) >= 2) mult = 1.3;
      if (m === 'ancrage' && p.seller.profile === 'retraite') credDelta = -40;
      if (m === 'dpe' && p.seller.profile === 'investisseur' && dmg) mult = 1.6;
      dmg = Math.round(dmg * mult * (sk >= 2 ? 1.1 : 1) * (0.85 + Math.random() * 0.3));
      await UI.say(G.s.name, battleLine(m, p, ps, via));
      res = Math.max(0, res - dmg); cred = Math.min(credMax, cred + credDelta);
      const big = mult > 1.2 && dmg > 0;
      if (dmg) scr.hit('opp', dmg, big);
      if (big) scr.banner('Argument décisif !');
      if (credDelta > 0) scr.float('me', '+' + credDelta, 'up');
      else if (credDelta < 0) scr.float('me', String(credDelta), '');
      upd();
      if ((m === 'ecoute' || m === 'question') && !revealed) {
        revealed = true;
        await UI.say(via ? A.name : null, via ? `Entre nous : ${prof.label.toLowerCase()}. ${prof.hint}` : `Profil du vendeur : ${prof.label}. ${prof.hint}`);
        if (via) await UI.say(null, 'Les arguments adaptés au profil du vendeur portent désormais pleinement.');
      }
      if (big) await UI.say(null, "C'est super efficace !");
      else if (mult < 1 || !dmg) await UI.say(null, "Ce n'est pas très efficace…");
      if (m === 'rapide') await UI.say(null, 'Attention : tu t\'engages à acheter sans condition suspensive de prêt. Si ton financement échoue, tu paieras la clause pénale (10 %).');
      if (m === 'promesse') await UI.say(null, `Engagement pris : la revente passera par ${oppShort}. Sinon, il s'en souviendra.`);
      if (m === 'honoraires') await UI.say(A.name, 'Bon… je peux rogner un peu sur ma commission pour que ça passe. Mais ne me le demandez pas à chaque fois.');
    }
    if (res <= 0 && result.ok) break;
    // tour de l'adversaire
    const atk = via ? agentMove(via, kaizo) : sellerMove(p, boss, kaizo);
    await UI.say(atk.who || opp, atk.text);
    cred -= atk.cred || 0; res = Math.min(resMax, res + (atk.res || 0));
    if (atk.cred) scr.hit('me', atk.cred);
    upd();
  }
  scr.close();
  if (result.ok) Object.assign(result, { noLoan, via, promised, feeCut });
  if (result.ok) G.remember(via || 'seller:' + propId, 'nego', 'ok');
  return result;
};

function agentMove(id, kaizo) {
  const k = kaizo ? 1.3 : 1;
  const pool = [
    { text: "J'ai trois acquéreurs sur ce bien, dont un qui paie cash.", cred: Math.round(11 * k) },
    { text: 'Le vendeur m\'a encore dit ce matin qu\'il ne bradera pas.', res: 8 },
    { text: 'Mes honoraires sont déjà serrés, je ne peux pas tout porter.', res: 6 },
    { text: "Vous avez au moins un accord de principe de votre banque ?", cred: Math.round(8 * k) },
  ];
  if (id === 'sandrine') pool.push({ text: 'Avec la vue mer, ici, les prix ne baissent jamais vraiment.', res: 9 });
  else pool.push({ text: "Décidez-vous vite, je fais visiter à 17 h !", cred: Math.round(10 * k) });
  return pool[(Math.random() * pool.length) | 0];
}

function battleLine(m, p, ps, via) {
  const L = {
    question: 'Dites-moi franchement : pourquoi votre client vend-il, et qu\'est-ce qui le ferait signer ?',
    financement: (G.met('claire') || G.met('bertrand') || G.met('nadia')) ? 'Voici mon plan de financement, avec l\'accord de principe de mon partenaire. Mon dossier est solide.' : 'Je suis financé… enfin, je suis en train de monter le dossier.',
    promesse: 'Si on signe à mon prix, je vous confie la revente après travaux. Un mandat assuré pour vous.',
    honoraires: 'Faisons chacun un effort : je monte un peu, vous rognez un peu votre commission.',
    ecoute: "Racontez-moi votre projet. Qu'est-ce qui compte le plus pour vous dans cette vente ?",
    dvf: `Les ventes réelles du quartier (DVF) tournent autour de ${Math.round((p.strats[0].units[0].m2 || 2000) * G.s.market).toLocaleString('fr-FR')} €/m² dans cet état.`,
    travaux: (ps.devis || (ps.quotes && Object.keys(ps.quotes).length)) ? "J'ai le devis de mon artisan : voici le détail des travaux, poste par poste." : 'Entre la toiture, l\'électricité et les sols, il y a un gros budget travaux.',
    dpe: `Avec un DPE ${p.dpe}, ${p.dpe === 'G' ? "il est interdit de relouer depuis 2025" : p.dpe === 'F' ? "l'interdiction de louer arrive en 2028" : "les acheteurs vont négocier"}.`,
    rapide: 'Je signe sous huit jours, sans condition de prêt. Vous êtes tranquille.',
    ancrage: 'Soyons francs : mon prix, c\'est 30 % en dessous.',
    agent: "Votre agent connaît mon sérieux : mon offre est la plus solide que vous aurez.",
  };
  if (via && m === 'dvf') return 'Vous connaissez les ventes DVF du secteur mieux que moi : ce prix affiché est au-dessus du marché.';
  if (via && m === 'rapide') return 'Je signe sous huit jours sans condition de prêt : votre vente est bouclée, votre commission tombe vite.';
  return L[m];
}

function sellerMove(p, boss, kaizo) {
  const k = kaizo ? 1.3 : 1;
  const pool = [
    { text: "J'ai une autre visite demain, vous savez !", cred: Math.round(12 * k) },
    { text: 'Mon beau-frère dit que ça vaut bien plus que ça.', res: 10 },
    { text: "Mon agent dit qu'on ne descend pas de plus de 5 %.", res: 6 },
    { text: "Vous les marchands de biens, vous voulez tout pour rien !", cred: Math.round(8 * k) },
  ];
  if (['succession', 'retraite'].includes(p.seller.profile)) pool.push({ text: 'Vous ne vous rendez pas compte de ce que cette maison représente…', cred: 10, res: 4 });
  if (boss && Math.random() < 0.5) return { who: 'Gérard Massif', text: 'Bétonix propose le prix affiché, sans condition, cash !', res: 15, cred: 10 };
  return pool[(Math.random() * pool.length) | 0];
}

// Quiz contre le rival Hugo : renvoie true si gagné
Battle.quiz = async function (n = 5) {
  const scr = battleScreen('Hugo Lacombe', 'hugo', 'Assurance', G.s.name, 'Confiance', 'cafe');
  let hp = 100, me = 100;
  const qs = [...QUIZ].sort(() => Math.random() - 0.5).slice(0, n + 2);
  scr.set(hp, me, 'Duel de savoir MDB');
  await UI.say('Hugo', "Un duel ! Le premier qui se plante sur les bases du métier paie les cafés.");
  for (const q of qs) {
    const i = await UI.choose(q.q, q.a, { cancel: false, who: 'Hugo' });
    if (i === q.ok) { hp -= 25; scr.hit('opp', 25); scr.set(hp, me); await UI.say(null, 'Bonne réponse ! Hugo transpire.'); }
    else { me -= 25; scr.hit('me', 25); scr.set(hp, me); await UI.say(null, `Raté ! La bonne réponse était : ${q.a[q.ok]}.`); }
    if (hp <= 0 || me <= 0) break;
  }
  scr.close();
  return hp <= 0;
};
