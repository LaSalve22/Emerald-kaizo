// Travaux : options de rénovation (DPE, valeur), postes, annuaire des artisans, demandes de devis.
const DPE_ORDER = 'ABCDEFG';
const OPTIONS = {
  iso: { label: 'Isolation des murs et combles', dpe: 2, desc: 'Le levier n°1 du DPE. Les acquéreurs regardent l\'étiquette énergie avant le prix.', cost: p => Math.round(85 * p.surface / 500) * 500 },
  menuis: { label: 'Fenêtres double vitrage', dpe: 1, desc: 'Confort, bruit et DPE. Aux abords d\'un monument : bois imposé par l\'ABF, plus cher.', cost: p => Math.round(65 * p.surface * (p.abf ? 1.3 : 1) / 500) * 500 },
  chauff: { label: 'Chauffage performant', dpe: 1, desc: 'Pompe à chaleur pour une maison, radiateurs à inertie et VMC pour un appartement.', cost: p => (p.terrain > 0 || p.surface >= 90 ? 12000 : 4500) },
  cuisine: { label: 'Cuisine haut de gamme', value: 0.02, desc: 'La pièce qui fait vendre. Façades mates, îlot, électroménager intégré.', cost: p => p.surface < 40 ? 3500 : 6000 },
  staging: { label: 'Home staging et photos pro', value: 0.015, speed: 1.3, desc: 'Meubles, déco, photographe. Le bien se vend plus vite et un peu plus cher.', cost: p => p.surface < 40 ? 1200 : 2000, always: true },
};

// effet cumulé des options choisies pour un bien
F.optEffect = (prop, opts = {}) => {
  let cost = 0, value = 0, gain = 0, speed = 1;
  for (const [k, on] of Object.entries(opts)) {
    if (!on || !OPTIONS[k]) continue;
    const O = OPTIONS[k];
    cost += O.cost(prop); value += O.value || 0; gain += O.dpe || 0; speed *= O.speed || 1;
  }
  const from = DPE_ORDER.indexOf(prop.dpe || 'D');
  if (from < 0) return { cost, value, dpe: prop.dpe, dpeFrom: prop.dpe, gainClasses: 0, speed }; // box, cave : pas de DPE
  const to = Math.max(1, from - gain); // on ne vise pas mieux que B en rénovation
  value += 0.02 * (from - to);
  return { cost, value, dpe: DPE_ORDER[to], dpeFrom: prop.dpe, gainClasses: from - to, speed };
};

G.optFor = pid => {
  const ps = G.s.props[pid];
  if (ps.o) return ps.o.opt || F.optEffect(PDEF(pid), {});
  return F.optEffect(PDEF(pid), ps.opts || {});
};
G.optAllowed = (pid, k, strat) => OPTIONS[k].always || !!(strat && strat.lots && strat.lots.length);

// ---------- postes de travaux ----------
const POSTES = {
  go: ['Démolition et évacuation', 'Maçonnerie, ouvertures', 'Planchers, charpente'],
  so: ['Électricité aux normes', 'Plomberie, sanitaires', 'Ventilation, chauffage'],
  fin: ['Peintures', 'Sols', 'Menuiseries intérieures, cuisine'],
  vrd: ['Raccordements eau, électricité', 'Clôture, accès', 'Bornage, voirie'],
};
const POSTE_SPLIT = [0.45, 0.35, 0.2];

function lotBudgets(pid, sid) {
  const p = PDEF(pid), strat = STRAT(pid, sid);
  if (!strat || !strat.lots || !strat.lots.length) return [];
  const total = F.travaux(p, strat);
  const sum = strat.lots.reduce((a, l) => a + LOTS[l].share, 0);
  return strat.lots.map(l => ({ key: l, budget: Math.round(total * LOTS[l].share / sum), days: Math.max(5, Math.round((strat.days || 30) * LOTS[l].share / sum)) }));
}

// ---------- devis ----------
G.requestQuote = async (pid, sid) => {
  const ps = G.s.props[pid];
  const lots = lotBudgets(pid, sid);
  if (!lots.length) return UI.say(null, 'Cette stratégie ne prévoit pas de travaux : pas de devis à demander.');
  if (!ps.visited) return UI.say(null, "Un artisan ne chiffre pas sans avoir vu le bien : visite-le d'abord.");
  const li = await UI.choose('Devis pour quel lot ?', lots.map(l => ({ label: LOTS[l.key].name, note: `budget de référence ${eur(l.budget)}` })));
  if (li < 0) return;
  const lot = lots[li];
  const cands = ARTISANS.filter(a => CONTACTS[a].art.lots.includes(lot.key));
  const ai = await UI.choose(`Quel artisan pour « ${LOTS[lot.key].name} » ?`, cands.map(a => {
    const A = CONTACTS[a].art, met = G.met(a);
    const pend = G.has('devis', d => d.pid === pid && d.lot === lot.key && d.art === a);
    const have = ps.quotes && ps.quotes[lot.key] && ps.quotes[lot.key][a];
    return { label: CONTACTS[a].name, note: !met ? 'pas encore dans ton réseau' : have ? `devis reçu : ${eur(have.price)}` : pend ? 'demande en cours' : `réponse sous ≈ ${A.react} j`, disabled: !met || pend, why: !met ? 'Rencontre-le d\'abord à Brico Sud.' : 'Demande déjà envoyée.' };
  }));
  if (ai < 0) return;
  const a = cands[ai], A = CONTACTS[a].art;
  G.schedule(A.react + ((Math.random() * 3) | 0), 'devis', { pid, sid, lot: lot.key, art: a });
  FX.tick();
  await UI.say(CONTACTS[a].name, a === 'jojo' ? "Ouais ouais, je passe jeudi. Ou vendredi. Je vous rappelle !" : `C'est noté, je passe voir le bien et je vous envoie mon devis d'ici ${A.react} jours environ.`);
};

G.handlers.devis = async ({ pid, sid, lot, art }) => {
  const ps = G.s.props[pid], p = PDEF(pid), A = CONTACTS[art].art;
  if (!ps || ['vendu', 'perdu'].includes(ps.status)) return;
  if (A.ghost && Math.random() < A.ghost) return G.notify(`${CONTACTS[art].name} n'a jamais envoyé son devis pour « ${p.short} ». Classique.`, 'Devis');
  const lb = lotBudgets(pid, sid).find(l => l.key === lot);
  if (!lb) return;
  const disc = G.trust(art) >= 2 ? 0.95 : 1;
  const price = Math.round(lb.budget * A.mult * (0.9 + Math.random() * 0.22) * disc / 50) * 50;
  ps.quotes = ps.quotes || {};
  ps.quotes[lot] = ps.quotes[lot] || {};
  ps.quotes[lot][art] = { price, base: lb.budget, days: Math.round(lb.days / A.speed), day: G.s.day, sid };
  FX.alert();
  await G.notify(`Devis reçu de ${CONTACTS[art].name} pour « ${p.short} », lot ${LOTS[lot].name.toLowerCase()} : ${eur(price)}, ${Math.round(lb.days / A.speed)} jours.`, 'Devis');
};

// prix d'un lot au lancement du chantier : devis signé (mis à l'échelle du programme) ou estimation en régie
G.lotPrice = (pid, lot, art, base) => {
  const ps = G.s.props[pid], q = ps.quotes && ps.quotes[lot] && ps.quotes[lot][art];
  const A = CONTACTS[art].art, disc = G.trust(art) >= 2 ? 0.95 : 1;
  if (q) return { cost: Math.round(q.price * base / q.base), quoted: true };
  return { cost: Math.round(base * A.mult * disc), quoted: false };
};

// ---------- panneaux ----------
function worksHTML(pid, sid, locked) {
  const p = PDEF(pid), ps = G.s.props[pid], strat = STRAT(pid, sid);
  const lots = lotBudgets(pid, sid);
  const eff = G.optFor(pid);
  const opts = (ps.o && ps.o.optKeys) || ps.opts || {};
  let h = '';
  if (lots.length) {
    h += `<h4>Postes de travaux : ${esc(strat.label)}</h4><table class="bil"><tbody>`;
    for (const l of lots) {
      h += `<tr class="tot"><td>${esc(LOTS[l.key].name)} · ≈ ${l.days} j</td><td class="n">${eur(l.budget)}</td></tr>`;
      POSTES[l.key].forEach((n, i) => { h += `<tr><td>&nbsp;&nbsp;${esc(n)}</td><td class="n">${eur(Math.round(l.budget * POSTE_SPLIT[i] / 50) * 50)}</td></tr>`; });
    }
    h += '</tbody></table>';
    const d = (ps.constats ? poisFor(pid) : null);
    if (d) {
      const seen = new Set(ps.constats.found);
      const list = Object.entries(d).filter(([n, s]) => s.k === 'd' && seen.has(+n));
      if (list.length) h += `<p class="muted">Constats de visite pris en compte : ${list.map(([, s]) => esc(s.t.toLowerCase())).join(', ')}.</p>`;
      if (ps.constats.missed) h += `<p class="muted">⚠ ${ps.constats.missed} défaut(s) non relevé(s) à la visite : prévois une marge pour les imprévus.</p>`;
    }
  } else h += `<p>La stratégie « ${esc(strat.label)} » ne prévoit pas de chantier.</p>`;
  h += `<h4>Options de valorisation</h4><div class="opts">`;
  for (const [k, O] of Object.entries(OPTIONS)) {
    const ok = G.optAllowed(pid, k, strat);
    h += `<label class="opt ${ok ? '' : 'off'}"><input type="checkbox" data-opt="${k}" ${opts[k] ? 'checked' : ''} ${locked || !ok ? 'disabled' : ''}>
      <span><b>${esc(O.label)}</b> · ${eur(O.cost(p))}${O.dpe ? ` · DPE −${O.dpe} classe${O.dpe > 1 ? 's' : ''}` : ''}${O.value ? ` · +${(O.value * 100).toLocaleString('fr-FR')} % de prix` : ''}<br><small>${esc(O.desc)}${ok ? '' : ' (nécessite une stratégie avec travaux)'}</small></span></label>`;
  }
  h += `</div><div class="kpi2"><span>Options : <b>${eur(eff.cost)}</b></span><span>DPE ${esc(eff.dpeFrom)} → <b>${esc(eff.dpe)}</b></span><span>Prix de revente : <b>+${(eff.value * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %</b></span></div>
    <p class="muted">Règle du métier : chaque classe de DPE gagnée vaut environ 2 % de prix à la revente. Une option n'est rentable que si elle rapporte plus qu'elle ne coûte, frais financiers compris : regarde ta marge dans l'onglet Bilan.${locked ? ' Programme figé depuis la signature.' : ''}</p>`;
  return h;
}

function quotesHTML(pid, sid) {
  const ps = G.s.props[pid];
  const lots = lotBudgets(pid, sid);
  if (!lots.length) return '<p>Pas de travaux prévus dans cette stratégie.</p>';
  let h = '<table class="bil"><thead><tr><th>Lot</th><th>Artisan</th><th class="n">Devis</th></tr></thead><tbody>';
  for (const l of lots) {
    const qs = (ps.quotes && ps.quotes[l.key]) || {};
    const keys = Object.keys(qs);
    const pend = G.s.timers.filter(t => t.type === 'devis' && t.data.pid === pid && t.data.lot === l.key);
    if (!keys.length && !pend.length) h += `<tr><td>${esc(LOTS[l.key].name)}</td><td class="muted">aucun devis</td><td class="n">≈ ${eur(l.budget)}</td></tr>`;
    const best = keys.length ? Math.min(...keys.map(a => qs[a].price * l.budget / qs[a].base)) : 0;
    for (const a of keys) {
      const v = Math.round(qs[a].price * l.budget / qs[a].base);
      h += `<tr><td>${esc(LOTS[l.key].name)}</td><td>${esc(CONTACTS[a].name)} · ${qs[a].days} j · fiabilité ${Math.round(CONTACTS[a].art.fiab * 100)} %</td><td class="n">${v === Math.round(best) && keys.length > 1 ? '★ ' : ''}${eur(v)}</td></tr>`;
    }
    for (const t of pend) h += `<tr><td>${esc(LOTS[l.key].name)}</td><td>${esc(CONTACTS[t.data.art].name)}</td><td class="n muted">attendu le ${dateShort(t.day)}</td></tr>`;
  }
  h += '</tbody></table>';
  h += `<p class="muted">Mets plusieurs artisans en concurrence : le devis sert d'argument en négociation, et au lancement du chantier le prix est ferme. Sans devis, l'artisan travaille « en régie » : la facture finale peut déraper de 0 à 20 %.</p>
    ${ps.o && ps.o.ch ? '' : '<button data-f data-q="1">Demander un devis</button>'}`;
  return h;
}

async function panelAnnuaire() {
  const lotsTxt = a => CONTACTS[a].art.lots.map(l => LOTS[l].name.split(',')[0].toLowerCase()).join(', ');
  const stars = v => '★★★★★'.slice(0, Math.max(1, Math.round(v * 5))) + '☆☆☆☆☆'.slice(0, 5 - Math.max(1, Math.round(v * 5)));
  const html = `<div class="cards">${ARTISANS.map(a => {
    const C = CONTACTS[a], A = C.art, met = G.met(a);
    const price = A.mult <= 0.85 ? '€' : A.mult <= 1 ? '€€' : '€€€';
    const cv = UI.portraitURL(a);
    return `<div class="card2 art ${met ? '' : 'unmet'}"><img class="pti" src="${cv}" alt="" width="64" height="64"><div><h3>${esc(C.name)}</h3><p>${esc(C.role)}</p>
      <p class="muted">Lots : ${esc(lotsTxt(a))}</p>
      <p>Prix <b>${price}</b> · fiabilité <span class="st">${stars(A.fiab)}</span> · rapidité ${stars(Math.min(1, A.speed * 0.8))}<br>Réponse aux devis : ≈ ${A.react} j${A.ghost ? ' (parfois jamais)' : ''}</p>
      <p class="muted">${esc(A.note || '')}</p>
      <p>${met ? `Confiance : ${'♥'.repeat(G.trust(a))}${'♡'.repeat(Math.max(0, 5 - G.trust(a)))}${G.trust(a) >= 2 ? ' · −5 % sur ses devis' : ''}` : 'À rencontrer à Brico Sud'}</p></div></div>`;
  }).join('')}</div>`;
  await UI.panel('Annuaire des artisans', html);
}
