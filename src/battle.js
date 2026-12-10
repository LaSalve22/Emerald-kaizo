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

// Négociation : renvoie { ok, price, noLoan } ou { ok:false }
Battle.nego = async function (propId) {
  const p = PDEF(propId), ps = G.s.props[propId];
  const prof = PROFILES[p.seller.profile];
  const kaizo = G.s.mode === 'kaizo';
  const boss = !!p.boss;
  const agentId = p.agency === 'port' ? 'sandrine' : p.agency === 'express' ? 'kevin' : null;
  let res = (boss ? 130 : 100) - (ps.rapport ? 8 : 0), cred = 100, turn = 0, revealed = false;
  const maxTurns = boss ? 9 : 7;
  const pp = {};
  const moves = ['ecoute', 'dvf', 'travaux', 'dpe', 'rapide', 'ancrage'];
  if (agentId && G.trust(agentId) >= 2) moves.push('agent');
  for (const m of moves) pp[m] = MOVES[m].pp;
  let noLoan = false;
  const ask = ps.ask;
  const floor = Math.round(ask * p.floor * (kaizo ? 1.03 : 1));
  const resMax = boss ? 130 : 100;

  const scr = battleScreen(p.seller.name, p.seller.pal, 'Résistance', G.s.name, 'Crédibilité', p.small ? 'cafe' : 'salon');
  const upd = () => scr.set(res / resMax * 100, cred, `Tour ${turn}/${maxTurns} · prix affiché ${eur(ask)}`);
  upd();
  await UI.say(null, boss ? `Négociation au sommet ! ${p.seller.name} reçoit aussi Gérard Massif, PDG du groupe Bétonix…` : `Négociation avec ${p.seller.name} !`);
  if (boss) await UI.say('Gérard Massif', "Petit, Bétonix construit 200 logements par an. Retourne jouer au Monopoly.");

  const effective = () => Math.round(floor + (ask - floor) * Math.max(0, res) / resMax);
  let result = { ok: false };

  const offerMenu = async () => {
    const steps = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3];
    const opts = steps.map(s => ({ label: s ? `−${s * 100} % : ${eur(Math.round(ask * (1 - s) / 500) * 500)}` : `Prix affiché : ${eur(ask)}` }));
    const i = await UI.choose('Quel prix proposes-tu ?', opts);
    if (i < 0) return null;
    const offer = Math.round(ask * (1 - steps[i]) / 500) * 500;
    const eff = effective();
    if (offer >= eff) {
      FX.win();
      await UI.say(p.seller.name, `${eur(offer)}… C'est d'accord. Topez là !`);
      return { ok: true, price: offer };
    }
    if (offer >= floor * 0.9) {
      const counter = Math.round((offer + eff) / 2 / 500) * 500;
      const c = await UI.choose(`${p.seller.name} : « Je descends à ${eur(counter)}, pas un euro de moins. »`, [`Accepter ${eur(counter)}`, 'Refuser et continuer à négocier']);
      if (c === 0) return { ok: true, price: counter };
      res = Math.max(0, res - 4); cred -= 6; upd();
      return null;
    }
    cred -= 22; res = Math.min(resMax, res + 6); scr.hit('me', 22); upd();
    await UI.say(p.seller.name, 'Vous vous moquez de moi ? C\'est insultant !');
    return null;
  };

  while (true) {
    if (cred <= 0) {
      await UI.say(p.seller.name, 'Je ne crois plus un mot de ce que vous dites. Revenez dans deux semaines… ou pas.');
      ps.cooldown = G.s.day + 14; break;
    }
    if (turn >= maxTurns) {
      await UI.say(p.seller.name, "Bon, j'ai assez parlé. Faites-moi une offre maintenant, ou on en reste là.");
      const r = await offerMenu();
      if (r) result = r;
      else { await UI.say(null, 'Le vendeur met fin à l\'entretien.'); ps.cooldown = G.s.day + 7; }
      break;
    }
    turn++; upd();
    const opts = moves.map(m => ({ label: `${MOVES[m].name} (${pp[m]})`, disabled: pp[m] <= 0 || (m === 'travaux' && !ps.visited), why: m === 'travaux' && !ps.visited ? "Il faut d'abord visiter le bien." : 'Argument épuisé.' }));
    opts.push({ label: 'Faire une offre' }, { label: 'Quitter la négociation' });
    const i = await UI.choose(`Que fais-tu ? (Tour ${turn}/${maxTurns})`, opts, { cancel: false });
    if (i === moves.length) { const r = await offerMenu(); if (r) { result = r; break; } }
    else if (i === moves.length + 1) { await UI.say(null, 'Tu prends congé poliment.'); break; }
    else {
      const m = moves[i]; pp[m]--;
      let dmg = 0, mult = 1, credDelta = 0;
      if (m === 'ecoute') { dmg = 5; credDelta = 15; }
      if (m === 'dvf') dmg = 18;
      if (m === 'travaux') dmg = ETATS[p.etat].dmg * G.travauxArg(ps);
      if (m === 'dpe') dmg = p.dpe === 'G' ? 24 : p.dpe === 'F' ? 20 : p.dpe === 'E' ? 8 : 0;
      if (m === 'rapide') { dmg = 22; noLoan = true; }
      if (m === 'ancrage') { dmg = 30; credDelta = -25; }
      if (m === 'agent') dmg = 20;
      if (prof.weak.includes(m)) mult = 1.6;
      if ((prof.resist || []).includes(m)) mult = 0.5;
      if (m === 'ancrage' && p.seller.profile === 'retraite') credDelta = -40;
      if (m === 'dpe' && p.seller.profile === 'investisseur' && dmg) mult = 1.6;
      dmg = Math.round(dmg * mult * (0.85 + Math.random() * 0.3));
      await UI.say(G.s.name, battleLine(m, p, ps));
      res = Math.max(0, res - dmg); cred = Math.min(100, cred + credDelta);
      const big = mult > 1.2 && dmg > 0;
      if (dmg) scr.hit('opp', dmg, big);
      if (big) scr.banner('Argument décisif !');
      if (credDelta > 0) scr.float('me', '+' + credDelta, 'up');
      else if (credDelta < 0) scr.float('me', String(credDelta), '');
      upd();
      if (m === 'ecoute' && !revealed) { revealed = true; await UI.say(null, `Profil du vendeur : ${prof.label}. ${prof.hint}`); }
      if (big) await UI.say(null, "C'est super efficace !");
      else if (mult < 1 || !dmg) await UI.say(null, "Ce n'est pas très efficace…");
      if (m === 'rapide') await UI.say(null, 'Attention : tu t\'engages à acheter sans condition suspensive de prêt. Si ton financement échoue, tu paieras la clause pénale (10 %).');
    }
    if (res <= 0 && result.ok) break;
    // tour du vendeur
    const atk = sellerMove(p, boss, kaizo);
    await UI.say(atk.who || p.seller.name, atk.text);
    cred -= atk.cred || 0; res = Math.min(resMax, res + (atk.res || 0));
    if (atk.cred) scr.hit('me', atk.cred);
    upd();
  }
  scr.close();
  if (result.ok) result.noLoan = noLoan;
  return result;
};

function battleLine(m, p, ps) {
  const L = {
    ecoute: "Racontez-moi votre projet. Qu'est-ce qui compte le plus pour vous dans cette vente ?",
    dvf: `Les ventes réelles du quartier (DVF) tournent autour de ${Math.round((p.strats[0].units[0].m2 || 2000) * G.s.market).toLocaleString('fr-FR')} €/m² dans cet état.`,
    travaux: (ps.devis || (ps.quotes && Object.keys(ps.quotes).length)) ? "J'ai le devis de mon artisan : voici le détail des travaux, poste par poste." : 'Entre la toiture, l\'électricité et les sols, il y a un gros budget travaux.',
    dpe: `Avec un DPE ${p.dpe}, ${p.dpe === 'G' ? "il est interdit de relouer depuis 2025" : p.dpe === 'F' ? "l'interdiction de louer arrive en 2028" : "les acheteurs vont négocier"}.`,
    rapide: 'Je signe sous huit jours, sans condition de prêt. Vous êtes tranquille.',
    ancrage: 'Soyons francs : mon prix, c\'est 30 % en dessous.',
    agent: "Votre agent connaît mon sérieux : mon offre est la plus solide que vous aurez.",
  };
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
