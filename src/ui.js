// Interface façon GBA : boîtes de dialogue, menus, panneaux, notifications.
const UI = { stack: [], screen: null, panels: null, hudEl: null, locEl: null };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('fr-FR') + ' €';
const pct = r => (r * 100).toFixed(1).replace('.', ',') + ' %';

UI.init = function (screen, panels) {
  UI.screen = screen; UI.panels = panels;
  UI.hudEl = screen.querySelector('#hud'); UI.locEl = screen.querySelector('#loc');
};
UI.active = () => UI.stack.length > 0;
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

UI.say = function (who, text) {
  return new Promise(res => {
    const el = document.createElement('div');
    el.className = 'dlg';
    el.innerHTML = `${who ? `<div class="who">${esc(who)}</div>` : ''}<div class="txt"></div><div class="nxt">▼</div>`;
    const txt = el.querySelector('.txt');
    const pg = pages(text); let i = 0, n = 0, timer = null, full = '';
    const start = () => {
      full = pg[i]; n = 0; txt.textContent = ''; el.classList.remove('done');
      clearInterval(timer);
      const step = { lent: 1, normal: 2, rapide: 4 }[FX.prefs.text] || 2;
      timer = setInterval(() => { n += step; txt.textContent = full.slice(0, n); if (n >= full.length) { clearInterval(timer); el.classList.add('done'); } }, 16);
    };
    const adv = () => {
      if (n < full.length) { n = full.length; txt.textContent = full; clearInterval(timer); el.classList.add('done'); return; }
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
    wrap.innerHTML = (prompt ? `<div class="dlg done">${o.who ? `<div class="who">${esc(o.who)}</div>` : ''}<div class="txt">${esc(prompt)}</div></div>` : '') +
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
