// Calculs financiers d'une opération de marchand de biens (MDB).
// Fichier pur, sans DOM : testable sous Node (tests/finance.test.js).
const F = {};

F.NOTAIRE_REDUIT = 0.025; // engagement de revendre sous 5 ans (droits réduits)
F.NOTAIRE_PLEIN = 0.075;  // particulier / pas de statut pro
F.IS_SEUIL = 42500;       // IS à taux réduit 15 % jusqu'à ce bénéfice annuel
F.DELAI_VENTE = 120;      // jours de commercialisation + délai d'acte acquéreur

F.isPro = s => s === 'ei' || s === 'sas' || s === 'holding';

F.notaire = (P, structure) =>
  Math.round(F.isPro(structure) ? Math.max(1500, P * F.NOTAIRE_REDUIT) : P * F.NOTAIRE_PLEIN);

F.divers = P => Math.round(Math.max(800, P * 0.01)); // diagnostics, assurances, frais de dossier

F.travaux = (prop, strat) =>
  Math.round(strat.travauxFixe || (strat.travauxM2 || 0) * (strat.travauxSurface || prop.surface));

F.extras = (strat, when) =>
  (strat.extras || []).filter(e => !when || e.when === when).reduce((a, e) => a + e.amount, 0);

F.units = (strat, market = 1) =>
  strat.units.map(u => ({
    label: u.label,
    terrain: !!u.terrain,
    v: Math.round(((u.fixe || u.surface * u.m2) * market) / 500) * 500,
  }));

F.duree = strat => (strat.days || 0) + F.DELAI_VENTE;

// TVA due à la revente
F.tva = (strat, units, P, travaux) => {
  const CA = units.reduce((a, u) => a + u.v, 0);
  if (strat.tva === 'totale') {
    // immeuble « rendu à l'état neuf » : TVA sur le prix total, TVA des travaux récupérable
    const due = CA / 6;
    const recup = travaux / 6;
    return { due: Math.round(due), recup: Math.round(recup), net: Math.round(due - recup), regime: 'TVA sur le prix total' };
  }
  if (strat.tva === 'marge_terrain') {
    // terrain à bâtir acheté sans TVA : TVA sur la marge (prix d'achat ventilé au prorata des valeurs)
    let due = 0;
    for (const u of units) if (u.terrain) due += Math.max(0, u.v - (P * u.v) / CA) / 6;
    return { due: Math.round(due), recup: 0, net: Math.round(due), regime: 'TVA sur marge (terrain à bâtir)' };
  }
  return { due: 0, recup: 0, net: 0, regime: 'Exonérée (immeuble de plus de 5 ans)' };
};

// Impôt sur le bénéfice d'une opération
F.impot = (profit, structure, dejaRealise = 0) => {
  if (profit <= 0) return 0;
  if (structure === 'sas' || structure === 'holding') {
    const resteReduit = Math.max(0, F.IS_SEUIL - dejaRealise);
    const a = Math.min(profit, resteReduit);
    return Math.round(a * 0.15 + (profit - a) * 0.25);
  }
  // nom propre (EI) ou sans statut : IR + cotisations sociales, taux moyen simplifié
  return Math.round(profit * 0.45);
};

// fin : { type, rate, cover, fee, share }
F.bilan = (prop, strat, P, o = {}) => {
  const structure = o.structure || 'aucun';
  const fin = o.fin || { type: 'cash', rate: 0, cover: 0, fee: 0, share: 0 };
  const market = o.market || 1;
  const agentRate = o.agentRate == null ? 0.04 : o.agentRate;
  const days = o.days || F.duree(strat);

  const notaire = F.notaire(P, structure);
  const opt = o.opt || { cost: 0, value: 0 }; // options de valorisation (isolation, cuisine…)
  const travaux = o.travauxReel != null ? o.travauxReel : F.travaux(prop, strat) + opt.cost;
  const extras = o.extrasReel != null ? o.extrasReel : F.extras(strat);
  const divers = F.divers(P);
  // besoin de financement à l'acte : prix, frais, enveloppe travaux et frais engagés après l'achat
  const besoin = P + notaire + divers + F.travaux(prop, strat) + opt.cost + F.extras(strat, 'apres');
  const financed = Math.round(besoin * (fin.cover || 0));
  const interest = o.interestReel != null ? o.interestReel : Math.round(financed * (fin.rate || 0) * days / 365);
  const finFee = o.finFeeReel != null ? o.finFeeReel : Math.round(financed * (fin.fee || 0));
  const tf = Math.round(P * 0.01 * days / 365); // taxe foncière + assurance PNO au prorata

  const units = o.units || F.units(strat, market * (1 + (opt.value || 0)));
  const CA = units.reduce((a, u) => a + u.v, 0);
  const agentFees = o.agentFeesReel != null ? o.agentFeesReel : Math.round(CA * agentRate);
  const tva = F.tva(strat, units, P, travaux);

  const PR = P + notaire + travaux + extras + divers + interest + finFee + tf;
  const profit = CA - agentFees - tva.net - PR;
  const share = profit > 0 ? Math.round(profit * (fin.share || 0)) : Math.round(profit * (fin.share || 0));
  const monProfit = profit - share;
  const impot = F.impot(monProfit, structure, o.dejaRealise || 0);
  const net = monProfit - impot;
  const apport = besoin - financed;
  return {
    P, notaire, travaux, extras, divers, interest, finFee, tf, PR, besoin, financed, apport,
    units, CA, agentFees, tva, profit, share, monProfit, impot, net,
    ratio: PR > 0 ? profit / PR : 0, days,
  };
};

// Méthode du « compte à rebours » : prix d'achat max pour viser un ratio marge / prix de revient
F.prixMax = (prop, strat, target, o = {}) => {
  let lo = 0, hi = prop.ask * 2;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (F.bilan(prop, strat, mid, o).ratio >= target) lo = mid; else hi = mid;
  }
  return Math.floor(lo / 500) * 500;
};

if (typeof module !== 'undefined') module.exports = F;
