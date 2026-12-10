// Interface : boîtes de dialogue avec portraits, menus, panneaux, notifications.
const UI = { stack: [], screen: null, panels: null, hudEl: null, locEl: null };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// espaces insécables : un montant ne se coupe jamais en fin de ligne (« 92 / 000 € »)
const eur = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('fr-FR').replace(/\s/g, '\u202f') + '\u00a0€';
const pct = r => (r * 100).toFixed(1).replace('.', ',') + '\u00a0%';
// idem pour les montants écrits en toutes lettres dans les textes (« 98 000 € », « 15 % »)
const nbsp = t => String(t).replace(/(\d) (?=\d{3}\b)/g, '$1\u202f').replace(/ ([€%])/g, '\u00a0$1');
const snd = (k, a) => { if (typeof Snd !== 'undefined') Snd.sfx(k, a); };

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
  for (const s of nbsp(text).split(/(?<=[.!?…])\s+/)) {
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

// historique des conversations (journal) : 80 dernières répliques
UI.remember = (who, text) => {
  if (typeof G === 'undefined' || !G.s) return;
  const t = G.s.talk || (G.s.talk = []);
  t.push({ d: G.s.day, w: who || '', t: String(text).slice(0, 400) });
  if (t.length > 80) t.splice(0, t.length - 80);
};
// o.mood : 'angry' | 'happy' anime le portrait ; o.memory : pastille « se souvient »
UI.say = function (who, text, o = {}) {
  return new Promise(res => {
    UI.remember(who, text);
    const el = document.createElement('div');
    const pt = ptHTML(who);
    el.className = 'dlg' + (pt ? ' haspt' : '') + (o.mood ? ' mood-' + o.mood : '');
    el.innerHTML = `${pt}${who ? `<div class="who">${esc(who)}${o.memory ? '<span class="mem">⟲ se souvient</span>' : ''}</div>` : ''}<div class="txt"></div><div class="nxt">▼</div>`;
    const txt = el.querySelector('.txt');
    const pg = pages(text); let i = 0, n = 0, timer = null, full = '';
    const start = () => {
      full = pg[i]; n = 0; txt.textContent = ''; el.classList.remove('done');
      clearInterval(timer);
      const step = { lent: 1, normal: 2, rapide: 4 }[FX.prefs.text] || 2;
      el.classList.add('talk');
      let nb = 0;
      timer = setInterval(() => {
        n += step; txt.textContent = full.slice(0, n);
        if (++nb % 3 === 0 && /\S/.test(full[n - 1] || '') && typeof Snd !== 'undefined') Snd.blip(who);
        if (n >= full.length) { clearInterval(timer); el.classList.add('done'); el.classList.remove('talk'); }
      }, 16);
    };
    const adv = () => {
      if (n < full.length) { n = full.length; txt.textContent = full; clearInterval(timer); el.classList.add('done'); el.classList.remove('talk'); return; }
      snd('tick');
      if (++i < pg.length) return start();
      clearInterval(timer); close(); res();
    };
    const close = pushLayer(el, k => { if (k === 'a' || k === 'b') adv(); });
    el.addEventListener('click', adv);
    start();
  });
};

// options : chaînes ou { label, disabled, note, tags: [['+', 'confiance'], ['−', 'prix']] }. Renvoie l'index, ou -1 si annulé.
const tagsHTML = tags => tags && tags.length ? `<span class="tags">${tags.map(([k, t]) => `<i class="${k === '+' ? 'up' : 'dn'}">${k === '+' ? '+' : '−'} ${esc(t)}</i>`).join('')}</span>` : '';
UI.choose = function (prompt, options, o = {}) {
  return new Promise(res => {
    if (prompt && o.who) UI.remember(o.who, prompt);
    const wrap = document.createElement('div');
    wrap.className = 'choose' + (o.wide ? ' wide' : '');
    const opts = options.map(x => typeof x === 'string' ? { label: x } : x);
    const pt = prompt ? ptHTML(o.who) : '';
    wrap.innerHTML = (prompt ? `<div class="dlg done${pt ? ' haspt still' : ''}">${pt}${o.who ? `<div class="who">${esc(o.who)}</div>` : ''}<div class="txt">${esc(nbsp(prompt))}</div></div>` : '') +
      `<div class="menu" role="listbox">${opts.map((x, i) => `<div class="it${x.disabled ? ' off' : ''}" data-i="${i}"><span class="lb">${esc(nbsp(x.label))}</span>${x.note ? `<span class="nt">${esc(nbsp(x.note))}</span>` : ''}${tagsHTML(x.tags)}</div>`).join('')}</div>`;
    const items = [...wrap.querySelectorAll('.it')];
    let cur = Math.max(0, opts.findIndex(x => !x.disabled));
    const paint = () => items.forEach((it, i) => { it.classList.toggle('cur', i === cur); if (i === cur) it.scrollIntoView({ block: 'nearest' }); });
    const pick = i => {
      if (opts[i].disabled) { snd('bump'); if (opts[i].why) UI.toast(opts[i].why); return; }
      snd('ok'); if (prompt) UI.remember(typeof G !== 'undefined' && G.s ? G.s.name : '', '→ ' + opts[i].label); close(); res(i);
    };
    const close = pushLayer(wrap, k => {
      if (k === 'up') { cur = (cur - 1 + opts.length) % opts.length; paint(); snd('move'); }
      else if (k === 'down') { cur = (cur + 1) % opts.length; paint(); snd('move'); }
      else if (k === 'a') pick(cur);
      else if (k === 'b' && o.cancel !== false) { snd('back'); close(); res(-1); }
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
    const finish = v => { if (done) return; done = true; snd('back'); close(); res(v); };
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

// Célébration : tampon, confettis, montant qui défile. Se ferme d'un toucher (ou tout seul).
// o = { stamp: 'SIGNÉ', title, sub, amount, color }
UI.celebrate = function (o) {
  return new Promise(res => {
    const el = document.createElement('div');
    el.className = 'celeb';
    el.innerHTML = `<canvas></canvas><div class="cb"><div class="stamp" style="--c:${o.color || '#d6453d'}">${esc(o.stamp || 'SIGNÉ')}</div>
      <div class="ct">${esc(o.title || '')}</div>${o.sub ? `<div class="cs">${esc(o.sub)}</div>` : ''}${o.amount != null ? `<div class="ca">${eur(0)}</div>` : ''}<div class="cn">Toucher pour continuer</div></div>`;
    const cv = el.querySelector('canvas'), amt = el.querySelector('.ca');
    let done = false, raf = 0, t0 = performance.now();
    const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); clearTimeout(auto); el.classList.add('out'); setTimeout(() => { close(); res(); }, 260); };
    const close = pushLayer(el, k => { if ((k === 'a' || k === 'b') && performance.now() - t0 > 400) finish(); });
    el.addEventListener('click', () => { if (performance.now() - t0 > 400) finish(); });
    const auto = setTimeout(finish, o.amount != null ? 3400 : 2600);
    snd('stamp'); FX.vib([40, 30, 90], 1); FX.shake(4, 260);
    setTimeout(() => snd('fanfare'), 220);
    // confettis
    const r = el.getBoundingClientRect(), W = cv.width = Math.round(r.width), H = cv.height = Math.round(r.height);
    const c = cv.getContext('2d'), cols = ['#f2c94c', '#3fbf5b', '#2f8cff', '#e8404a', '#ffffff', '#16a085'];
    const parts = Array.from({ length: 90 }, () => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.2, y: H * 0.42, vx: (Math.random() - 0.5) * 9, vy: -4 - Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, w: 4 + Math.random() * 5, col: cols[(Math.random() * cols.length) | 0] }));
    let popped = 0;
    const frame = now => {
      const k = (now - t0) / 1000;
      c.clearRect(0, 0, W, H);
      for (const p of parts) { p.vy += 0.25; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.col; c.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); c.restore(); }
      if (popped < 6 && k > 0.15 + popped * 0.07) { popped++; snd('pop'); }
      if (amt) {
        const u = Math.min(1, Math.max(0, (k - 0.5) / 1.3)), e = 1 - Math.pow(1 - u, 3);
        const v = Math.round(o.amount * e / 10) * 10;
        const txt = (o.amount >= 0 ? '+' : '') + eur(u >= 1 ? o.amount : v);
        if (amt.textContent !== txt) { amt.textContent = txt; if (u < 1 && (now | 0) % 3 === 0) snd('count'); }
        if (u >= 1 && !amt.classList.contains('fin')) { amt.classList.add('fin'); snd('money'); }
      }
      if (k < 4) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
};

// « +40 XP » doré qui monte en haut à droite
UI.xpToast = function (n, why) {
  if (!UI.screen) return;
  const t = document.createElement('div');
  t.className = 'xpt'; t.innerHTML = `<b>+${n} XP</b>${why ? `<span>${esc(why)}</span>` : ''}`;
  const others = UI.screen.querySelectorAll('.xpt').length;
  t.style.setProperty('--i', others);
  UI.screen.appendChild(t);
  setTimeout(() => t.remove(), 2100);
};

// Petit pictogramme « sauvegardé » en coin d'écran
UI.saved = function () {
  if (!UI.screen || Date.now() - (UI.savedAt || 0) < 4000) return;
  UI.savedAt = Date.now();
  let el = UI.screen.querySelector('.svd');
  if (!el) { el = document.createElement('div'); el.className = 'svd'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i>'; UI.screen.appendChild(el); }
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
};

UI.flash = function () {
  const f = document.createElement('div'); f.className = 'flash'; UI.screen.appendChild(f);
  return new Promise(r => setTimeout(() => { f.remove(); r(); }, 450));
};
