// Interface : boîtes de dialogue avec portraits, menus, panneaux, notifications.
const UI = { stack: [], screen: null, panels: null, hudEl: null, locEl: null };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('fr-FR') + ' €';
const pct = r => (r * 100).toFixed(1).replace('.', ',') + ' %';

UI.init = function (screen, panels) {
  UI.screen = screen; UI.panels = panels;
  UI.hudEl = screen.querySelector('#hud'); UI.locEl = screen.querySelector('#loc');
};
UI.active = () => UI.stack.length > 0;

// ---------- décor plein écran (rendu réaliste) quand on entre dans un lieu ----------
UI.scene = function (key) {
  let el = UI.screen.querySelector('.scene');
  if (!key) { if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 350); } return; }
  if (el && el.dataset.k === key && !el.classList.contains('out')) return;
  if (el) el.remove();
  el = document.createElement('div');
  el.className = 'scene'; el.dataset.k = key;
  el.innerHTML = `<img src="assets/bg/${key}.webp" alt="">`;
  UI.screen.appendChild(el);
};

// ---------- HUD : boussole avec repère d'objectif, suivi de quête ----------
UI.HEAD = [180, 0, 270, 90]; // bas, haut, gauche, droite → cap en degrés (0 = nord)
UI.initHud = function () {
  const c = document.createElement('div');
  c.className = 'compass'; c.setAttribute('aria-hidden', 'true');
  const marks = ['N', '·', 'NE', '·', 'E', '·', 'SE', '·', 'S', '·', 'SO', '·', 'O', '·', 'NO', '·'];
  const strip = [...marks, ...marks, ...marks].map((m, i) => `<i class="${m.length === 1 && m !== '·' ? 'card' : ''}" style="left:${i * 22.5 / 1080 * 100}%">${m}</i>`).join('');
  c.innerHTML = `<div class="cstrip">${strip}</div><b class="cobj">◆</b><span class="cmid"></span>`;
  const q = document.createElement('div');
  q.className = 'quest';
  UI.screen.append(c, q);
  UI.compass = c; UI.quest = q; UI.heading = 0;
  setInterval(UI.tickHud, 80);
};
UI.tickHud = function () {
  if (!UI.compass || typeof E === 'undefined' || !E.player || !G.s) return;
  const town = E.scene && E.scene.id === 'town';
  UI.compass.hidden = UI.quest.hidden = !town || !!UI.screen.querySelector('.title, .scene, .battle, .mg');
  const target = UI.HEAD[E.player.dir] ?? 0;
  let d = ((target - UI.heading + 540) % 360) - 180;
  UI.heading = (UI.heading + d * 0.35 + 360) % 360;
  // bande de 3 tours (1080°) large de 600 % : la boussole montre 180°
  const strip = UI.compass.firstChild;
  strip.style.transform = `translateX(${50 / 6 - (360 + UI.heading) / 1080 * 100}%)`;
  const obj = UI.compass.querySelector('.cobj'), b = G.target && G.target();
  if (b && town) {
    const dx = (b.x + b.door + 0.5) - (E.player.x + 0.5), dy = (b.y + b.h) - (E.player.y + 0.5);
    const ang = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360;
    const rel = ((ang - UI.heading + 540) % 360) - 180;
    obj.hidden = false;
    obj.style.left = `${50 + Math.max(-32, Math.min(32, rel / 90 * 50))}%`;
    obj.classList.toggle('edge', Math.abs(rel) > 86);
    obj.title = `${b.name} · ${Math.round(Math.hypot(dx, dy) * 3)} m`;
  } else obj.hidden = true;
};
UI.setQuest = function (title, sub) {
  if (!UI.quest) return;
  const html = `<b>${esc(title)}</b><span>${esc(sub)}</span>`;
  if (UI.quest.innerHTML !== html) { UI.quest.innerHTML = html; UI.quest.classList.remove('pop'); void UI.quest.offsetWidth; UI.quest.classList.add('pop'); }
};
UI.handle = function (k) {
  const top = UI.stack[UI.stack.length - 1];
  if (!top) return false;
  top.key(k);
  return true;
};
function pushLayer(el, key, host) {
  (host || UI.screen).appendChild(el);
  const layer = { el, key };
  UI.stack.push(layer);
  return () => { el.remove(); UI.stack.splice(UI.stack.indexOf(layer), 1); };
}

function pages(text) {
  const out = []; let cur = '';
  for (const s of String(text).split(/(?<=[.!?…])\s+/)) {
    if ((cur + ' ' + s).trim().length > 150 && cur) { out.push(cur.trim()); cur = s; } else cur += ' ' + s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.length ? out : [''];
}

// Portraits illustrés (assets/p/*.webp) : qui parle ?
const PORTRAITS = ['hero0', 'hero1', 'hero2', 'marc', 'sophie', 'claire', 'nadia', 'lea', 'paul', 'sandrine', 'kevin', 'tardieu', 'bertrand', 'juliette', 'cerfa', 'hugo',
  'momo', 'jojo', 'batiplus', 'elecpro', 'plombix', 'pinceau', 'toitures', 'massif', 'boulangere', 'vieux', 'dame', 'ado', 'recours', 'vendeur', 'vendeuse', 'fille'];
const PT_ALIAS = {
  'Hugo': 'hugo', 'Hugo Lacombe': 'hugo', 'Gérard Massif': 'massif', 'Mme Fournil': 'boulangere', 'M. Recours': 'recours', 'Mme Fourcade': 'dame',
  'Théo': 'ado', 'M. Aubert': 'vieux', 'Inès': 'fille', 'Acquéreur': 'fille', 'Acquéreuse': 'fille', 'Étude Tardieu': 'tardieu', 'Mairie': 'cerfa',
  'Cabinet Bilan': 'juliette', "Crédit d'Oriane": 'bertrand', 'Claire': 'claire', 'Nadia': 'nadia', 'Bertrand': 'bertrand', 'Brico Sud': 'momo',
  'Le patron': 'vieux', 'Le vendeur': 'batiplus', 'Tribunal administratif': null, 'BriqueFund': null, 'Chantier': null, 'SMS': null,
};
UI.portraitKey = function (who) {
  if (!who) return null;
  if (typeof G !== 'undefined' && G.s && who === G.s.name) return G.s.look;
  if (who in PT_ALIAS) return PT_ALIAS[who];
  if (typeof CONTACTS !== 'undefined') for (const [k, c] of Object.entries(CONTACTS)) if (c.name === who) return PORTRAITS.includes(k) ? k : null;
  if (typeof PROPS !== 'undefined' && typeof G !== 'undefined' && G.s) {
    for (const id of Object.keys(G.s.props)) { const p = PDEF(id); if (p && p.seller && p.seller.name === who) return PORTRAITS.includes(p.seller.pal) ? p.seller.pal : (/^Mme /.test(who) ? 'vendeuse' : 'vendeur'); }
  }
  for (const [k, c] of Object.entries(typeof CONTACTS !== 'undefined' ? CONTACTS : {})) if (who.includes(c.name.split(' ')[0]) && PORTRAITS.includes(k)) return k;
  if (/^(Mme|Famille) /.test(who)) return 'vendeuse';
  if (/^M\. /.test(who)) return 'vendeur';
  return null;
};
UI.portraitURL = k => `assets/p/${k}.webp`;
const ptHTML = who => { const k = UI.portraitKey(who); return k ? `<div class="pt${G && G.s && k === G.s.look ? ' me' : ''}"><img src="${UI.portraitURL(k)}" alt=""></div>` : ''; };

UI.say = function (who, text) {
  return new Promise(res => {
    const el = document.createElement('div');
    const pt = ptHTML(who);
    el.className = 'dlg' + (pt ? ' haspt' : '');
    el.innerHTML = `${pt}${who ? `<div class="who">${esc(who)}</div>` : ''}<div class="txt"></div><div class="nxt">▼</div>`;
    const txt = el.querySelector('.txt');
    const pg = pages(text); let i = 0, n = 0, timer = null, full = '';
    const start = () => {
      full = pg[i]; n = 0; txt.textContent = ''; el.classList.remove('done');
      clearInterval(timer);
      const step = { lent: 1, normal: 2, rapide: 4 }[FX.prefs.text] || 2;
      el.classList.add('talk');
      timer = setInterval(() => { n += step; txt.textContent = full.slice(0, n); if (n >= full.length) { clearInterval(timer); el.classList.add('done'); el.classList.remove('talk'); } }, 16);
    };
    const adv = () => {
      if (n < full.length) { n = full.length; txt.textContent = full; clearInterval(timer); el.classList.add('done'); el.classList.remove('talk'); return; }
      if (++i < pg.length) return start();
      clearInterval(timer); close(); res();
    };
    const close = pushLayer(el, k => { if (k === 'a' || k === 'b') adv(); });
    el.addEventListener('click', adv);
    start();
  });
};

// options : chaînes ou { label, disabled, note }. Renvoie l'index, ou -1 si annulé.
UI.choose = function (prompt, options, o = {}) {
  return new Promise(res => {
    const wrap = document.createElement('div');
    wrap.className = 'choose' + (o.wide ? ' wide' : '');
    const opts = options.map(x => typeof x === 'string' ? { label: x } : x);
    const pt = prompt ? ptHTML(o.who) : '';
    wrap.innerHTML = (prompt ? `<div class="dlg done${pt ? ' haspt still' : ''}">${pt}${o.who ? `<div class="who">${esc(o.who)}</div>` : ''}<div class="txt">${esc(prompt)}</div></div>` : '') +
      `<div class="menu" role="listbox">${opts.map((x, i) => `<div class="it${x.disabled ? ' off' : ''}" data-i="${i}"><span class="lb">${esc(x.label)}</span>${x.note ? `<span class="nt">${esc(x.note)}</span>` : ''}</div>`).join('')}</div>`;
    const items = [...wrap.querySelectorAll('.it')];
    let cur = Math.max(0, opts.findIndex(x => !x.disabled));
    const paint = () => items.forEach((it, i) => { it.classList.toggle('cur', i === cur); if (i === cur) it.scrollIntoView({ block: 'nearest' }); });
    const pick = i => {
      if (opts[i].disabled) { if (opts[i].why) UI.toast(opts[i].why); return; }
      close(); res(i);
    };
    const close = pushLayer(wrap, k => {
      if (k === 'up') { cur = (cur - 1 + opts.length) % opts.length; paint(); }
      else if (k === 'down') { cur = (cur + 1) % opts.length; paint(); }
      else if (k === 'a') pick(cur);
      else if (k === 'b' && o.cancel !== false) { close(); res(-1); }
    });
    items.forEach((it, i) => it.addEventListener('click', () => { cur = i; paint(); pick(i); }));
    paint();
  });
};

// Panneau plein écran (tableaux, bilans). mount(body, close) branche les boutons.
UI.panel = function (title, html, mount) {
  return new Promise(res => {
    const el = document.createElement('div');
    el.className = 'panel';
    el.innerHTML = `<div class="ph"><h2>${esc(title)}</h2><button class="x" data-f>Fermer (B)</button></div><div class="pb">${html}</div>`;
    const body = el.querySelector('.pb');
    let done = false;
    const finish = v => { if (done) return; done = true; close(); res(v); };
    el.querySelector('.x').addEventListener('click', () => finish());
    const focusables = () => [...el.querySelectorAll('[data-f]:not([disabled])')];
    let fi = -1;
    const close = pushLayer(el, k => {
      if (k === 'b') return finish();
      const f = focusables();
      if (k === 'down' || k === 'right') { fi = Math.min(f.length - 1, fi + 1); f[fi] && f[fi].focus(); if (!f.length) body.scrollTop += 40; }
      if (k === 'up' || k === 'left') { fi = Math.max(0, fi - 1); f[fi] && f[fi].focus(); if (!f.length) body.scrollTop -= 40; }
      if (k === 'a') { const a = document.activeElement; if (a && el.contains(a) && a.click) a.click(); }
    }, UI.panels);
    if (mount) mount(body, finish);
  });
};

UI.toast = function (msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  UI.screen.appendChild(t);
  setTimeout(() => t.classList.add('out'), 2200);
  setTimeout(() => t.remove(), 2700);
};

UI.flash = function () {
  const f = document.createElement('div'); f.className = 'flash'; UI.screen.appendChild(f);
  return new Promise(r => setTimeout(() => { f.remove(); r(); }, 450));
};
