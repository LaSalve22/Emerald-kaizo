// Mini-jeux de chantier : chaque séance sur place fait passer 3 jours.
// MG.play(lot) renvoie une promesse résolue avec un score entre 0 et 1.
const MG = {};
MG.FOR_LOT = { go: 'demol', so: 'elec', fin: 'paint', vrd: 'tranchee' };
MG.INFO = {
  demol: { title: 'Démolition', help: 'Frappe les briques fissurées avant qu\'elles ne se referment. Touche-les, ou vise avec la croix et appuie sur A.' },
  elec: { title: 'Raccordements', help: 'Appuie sur A (ou touche l\'écran) quand le curseur passe dans la zone verte. 6 raccordements.' },
  paint: { title: 'Peinture', help: 'Passe le rouleau sur tout le mur : glisse le doigt ou la souris, ou utilise la croix. 12 secondes.' },
  tranchee: { title: 'Tranchée des réseaux', help: 'Arrête la pelle à la bonne profondeur : appuie sur A dans la zone verte. 6 coups de pelle.' },
};

MG.play = function (kind) {
  return new Promise(res => {
    const info = MG.INFO[kind];
    const el = document.createElement('div');
    el.className = 'mg';
    el.innerHTML = `<div class="mgbg"></div><div class="mghd"><b>${esc(info.title)}</b><span class="mgt"></span><span class="mgs"></span></div>
      <canvas></canvas><div class="mghelp">${esc(info.help)}</div>`;
    UI.screen.appendChild(el);
    const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
    const tEl = el.querySelector('.mgt'), sEl = el.querySelector('.mgs');
    const LW = 300, LH = 170;
    let scale = 1;
    const fit = () => {
      const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
      cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d));
      scale = Math.min(cv.width / LW, cv.height / LH);
    };
    fit();
    const toLocal = e => {
      const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
      const ox = (cv.width - LW * scale) / 2, oy = (cv.height - LH * scale) / 2;
      return [((e.clientX - r.left) * d - ox) / scale, ((e.clientY - r.top) * d - oy) / scale];
    };
    const st = { t: 0, phase: 'intro', score: 0, done: false, parts: [] };
    const G0 = MG.games[kind](st);
    let last = performance.now(), raf = 0, finished = false;
    const finish = () => {
      if (finished) return; finished = true;
      st.phase = 'end'; st.endT = st.t;
      const sc = Math.max(0, Math.min(1, G0.score()));
      st.final = sc;
      if (sc >= 0.7) FX.win(); else if (sc < 0.3) FX.fail(); else FX.tick();
      setTimeout(() => { cancelAnimationFrame(raf); close(); el.remove(); res(sc); }, 1500);
    };
    const loop = now => {
      const dt = Math.min(50, now - last); last = now; st.t += dt;
      if (st.phase === 'intro' && st.t > 1500) { st.phase = 'play'; st.t0 = st.t; FX.vib(30, 0.4); }
      if (st.phase === 'play') { G0.update(dt); if (G0.over()) finish(); }
      for (let i = st.parts.length - 1; i >= 0; i--) { const p = st.parts[i]; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.0006 * dt; if (p.age > p.life) st.parts.splice(i, 1); }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(scale, 0, 0, scale, (cv.width - LW * scale) / 2, (cv.height - LH * scale) / 2);
      G0.draw(ctx);
      for (const p of st.parts) { ctx.globalAlpha = 1 - p.age / p.life; ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, p.s, p.s); }
      ctx.globalAlpha = 1;
      if (st.phase === 'intro') banner(ctx, st.t < 500 ? '3' : st.t < 1000 ? '2' : '1', 40);
      if (st.phase === 'end') banner(ctx, st.final >= 0.85 ? 'Excellent !' : st.final >= 0.6 ? 'Du bon boulot' : st.final >= 0.3 ? 'Correct' : 'Raté…', 26);
      tEl.textContent = st.phase === 'play' && G0.left ? G0.left() : '';
      sEl.textContent = G0.label ? G0.label() : '';
      raf = requestAnimationFrame(loop);
    };
    const close = pushLayer(el, k => { if (st.phase === 'play') G0.key(k); });
    cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); if (st.phase === 'play') G0.down(...toLocal(e)); });
    cv.addEventListener('pointermove', e => { if (st.phase === 'play' && G0.move) G0.move(...toLocal(e), e.buttons || e.pointerType === 'touch'); });
    cv.addEventListener('pointerup', () => G0.up && G0.up());
    new ResizeObserver(fit).observe(cv);
    raf = requestAnimationFrame(loop);
  });
};

function banner(c, txt, size) {
  c.save();
  c.font = `700 ${size}px Nunito, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 6; c.strokeStyle = 'rgba(20,20,40,.85)'; c.strokeText(txt, 150, 85); c.fillStyle = '#ffe08a'; c.fillText(txt, 150, 85);
  c.restore();
}
function debris(st, x, y, col, n = 10) {
  for (let i = 0; i < n; i++) st.parts.push({ x, y, vx: (Math.random() - 0.5) * 0.18, vy: -0.05 - Math.random() * 0.12, age: 0, life: 500 + Math.random() * 300, col, s: 2 + Math.random() * 2 });
}

MG.games = {
  // briques fissurées à casser
  demol(st) {
    const cols = 5, rows = 3, bw = 52, bh = 40, ox = 20, oy = 30;
    const blocks = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) blocks.push({ c, r, on: 0, broken: 0 });
    let hits = 0, spawned = 0, misses = 0, next = 400, cur = 7;
    const DUR = 12000;
    const hit = b => {
      if (b.on > 0) { hits++; b.on = 0; b.broken = 400; FX.hit(); debris(st, ox + b.c * bw + bw / 2, oy + b.r * bh + bh / 2, '#b8664a', 14); }
      else { misses++; FX.bump(); }
    };
    return {
      update(dt) {
        next -= dt;
        for (const b of blocks) { if (b.on > 0) { b.on -= dt; if (b.on <= 0) b.on = 0; } if (b.broken > 0) b.broken -= dt; }
        if (next <= 0) {
          const free = blocks.filter(b => b.on <= 0 && b.broken <= 0);
          if (free.length) { free[(Math.random() * free.length) | 0].on = 1300 - Math.min(500, (st.t - st.t0) / 30); spawned++; }
          next = 700 - Math.min(350, (st.t - st.t0) / 40);
        }
      },
      over: () => st.t - st.t0 > DUR,
      score: () => spawned ? hits / spawned - misses * 0.03 : 0,
      left: () => `${Math.ceil((DUR - (st.t - st.t0)) / 1000)} s`,
      label: () => `${hits} brique${hits > 1 ? 's' : ''} cassée${hits > 1 ? 's' : ''}`,
      key(k) {
        if (k === 'left') cur = Math.floor(cur / cols) * cols + ((cur % cols) + cols - 1) % cols;
        if (k === 'right') cur = Math.floor(cur / cols) * cols + ((cur % cols) + 1) % cols;
        if (k === 'up') cur = (cur + cols * (rows - 1)) % (cols * rows);
        if (k === 'down') cur = (cur + cols) % (cols * rows);
        if (k === 'a') hit(blocks[cur]);
      },
      down(x, y) {
        const c = Math.floor((x - ox) / bw), r = Math.floor((y - oy) / bh);
        if (c >= 0 && c < cols && r >= 0 && r < rows) { cur = r * cols + c; hit(blocks[cur]); }
      },
      draw(c) {
        c.fillStyle = '#3b3036'; c.fillRect(ox - 6, oy - 6, cols * bw + 12, rows * bh + 12);
        blocks.forEach((b, i) => {
          const X = ox + b.c * bw, Y = oy + b.r * bh;
          if (b.broken > 0) { c.fillStyle = '#2a2226'; c.fillRect(X + 2, Y + 2, bw - 4, bh - 4); return; }
          const g = c.createLinearGradient(0, Y, 0, Y + bh); g.addColorStop(0, '#d98a64'); g.addColorStop(1, '#a8583e');
          c.fillStyle = g; c.fillRect(X + 2, Y + 2, bw - 4, bh - 4);
          c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(X + 2, Y + 2, bw - 4, 4);
          if (b.on > 0) {
            c.strokeStyle = '#2a1a14'; c.lineWidth = 2; c.beginPath(); c.moveTo(X + 10, Y + 6); c.lineTo(X + 22, Y + 18); c.lineTo(X + 16, Y + 26); c.lineTo(X + 34, Y + 36); c.moveTo(X + 22, Y + 18); c.lineTo(X + 40, Y + 12); c.stroke();
            c.fillStyle = `rgba(255,230,120,${0.3 + 0.2 * Math.sin(st.t / 80)})`; c.fillRect(X + 2, Y + 2, bw - 4, bh - 4);
          }
          if (i === cur) { c.strokeStyle = '#ffe08a'; c.lineWidth = 2.5; c.strokeRect(X + 1, Y + 1, bw - 2, bh - 2); }
        });
      },
    };
  },

  // curseur à arrêter dans la zone verte
  elec(st, opts = {}) {
    const N = 6, bx = 30, bw = 240, by = 90;
    let round = 0, pos = 0, dirV = 1, zone = 0, zw = 0, total = 0, flash = 0, flashOk = false, roundT = 0;
    const newRound = () => { zw = 0.24 - round * 0.025; zone = 0.12 + Math.random() * (0.76 - zw); roundT = 0; };
    newRound();
    const press = () => {
      const center = zone + zw / 2, d = Math.abs(pos - center);
      const s = d <= zw / 2 ? 1 - (d / (zw / 2)) * 0.5 : 0;
      total += s; flash = 350; flashOk = s > 0;
      if (s > 0) { FX.hit(s > 0.8); debris(st, bx + pos * bw, by, opts.spark || '#ffe08a', 12); } else FX.hurt();
      round++; if (round < N) newRound();
    };
    return {
      update(dt) {
        const sp = 0.0009 + round * 0.00012;
        pos += dirV * sp * dt; if (pos > 1) { pos = 1; dirV = -1; } if (pos < 0) { pos = 0; dirV = 1; }
        roundT += dt; if (roundT > 3500 && round < N) { flash = 350; flashOk = false; FX.hurt(); round++; if (round < N) newRound(); }
        if (flash > 0) flash -= dt;
      },
      over: () => round >= N,
      score: () => total / N,
      left: () => `${Math.min(round + 1, N)} / ${N}`,
      label: () => `précision ${Math.round(total / Math.max(1, round) * 100)} %`,
      key(k) { if (k === 'a') press(); },
      down() { press(); },
      draw(c) {
        if (opts.dig) {
          c.fillStyle = '#8a6a44'; c.fillRect(bx, 40, bw, 100); c.fillStyle = '#6b4f30';
          for (let i = 0; i < 30; i++) c.fillRect(bx + (i * 37) % bw, 45 + (i * 23) % 90, 4, 3);
        } else {
          c.fillStyle = '#e8e2d4'; c.fillRect(bx, 40, bw, 100);
          c.fillStyle = '#c9c2b1'; c.fillRect(bx + 10, 52, 40, 60); c.strokeStyle = '#555'; c.strokeRect(bx + 10, 52, 40, 60);
          for (let i = 0; i < 4; i++) { c.fillStyle = ['#c0392b', '#2980b9', '#f2c94c', '#27ae60'][i]; c.fillRect(bx + 14 + i * 9, 58, 6, 14); }
        }
        c.fillStyle = 'rgba(20,20,30,.75)'; c.fillRect(bx, by - 8, bw, 16);
        c.fillStyle = '#3fbf5b'; c.fillRect(bx + zone * bw, by - 8, zw * bw, 16);
        c.fillStyle = '#9bf0ad'; c.fillRect(bx + (zone + zw / 2) * bw - 1.5, by - 8, 3, 16);
        const x = bx + pos * bw;
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, by - 12); c.lineTo(x - 6, by - 22); c.lineTo(x + 6, by - 22); c.fill();
        c.fillRect(x - 1.5, by - 10, 3, 20);
        if (flash > 0) { c.fillStyle = flashOk ? 'rgba(80,220,120,.25)' : 'rgba(220,60,60,.25)'; c.fillRect(bx, 40, bw, 100); }
      },
    };
  },

  tranchee(st) { return MG.games.elec(st, { dig: true, spark: '#c9a06a' }); },

  // rouleau de peinture à passer sur tout le mur
  paint(st) {
    const gx = 24, gy = 10, ox = 30, oy = 25, cs = 10;
    const cells = new Uint8Array(gx * gy);
    let rx = 150, ry = 85, painting = false, last = null;
    const DUR = 12000, rad = 13;
    const col = ['#7fb7d9', '#e8b4b8', '#a8d5a2'][(Math.random() * 3) | 0];
    const paintAt = (x, y) => {
      rx = Math.max(ox, Math.min(ox + gx * cs, x)); ry = Math.max(oy, Math.min(oy + gy * cs, y));
      let n = 0;
      for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
        const cx = ox + i * cs + cs / 2, cy = oy + j * cs + cs / 2;
        if (!cells[j * gx + i] && Math.abs(cx - rx) < rad && Math.abs(cy - ry) < rad * 0.8) { cells[j * gx + i] = 1; n++; }
      }
      if (n && Math.random() < 0.3) FX.vib(4, 0.15);
    };
    const cov = () => cells.reduce((a, b) => a + b, 0) / cells.length;
    return {
      update() {},
      over: () => st.t - st.t0 > DUR || cov() >= 0.99,
      score: () => Math.min(1, cov() / 0.92),
      left: () => `${Math.ceil((DUR - (st.t - st.t0)) / 1000)} s`,
      label: () => `${Math.round(cov() * 100)} % du mur`,
      key(k) {
        const d = 7;
        if (k === 'left') paintAt(rx - d, ry); if (k === 'right') paintAt(rx + d, ry);
        if (k === 'up') paintAt(rx, ry - d); if (k === 'down') paintAt(rx, ry + d);
        if (k === 'a') paintAt(rx, ry);
      },
      down(x, y) { painting = true; paintAt(x, y); last = [x, y]; },
      move(x, y, held) {
        if (!held && !painting) return;
        if (last) { const steps = Math.ceil(Math.hypot(x - last[0], y - last[1]) / 4); for (let i = 1; i <= steps; i++) paintAt(last[0] + (x - last[0]) * i / steps, last[1] + (y - last[1]) * i / steps); }
        last = [x, y];
      },
      up() { painting = false; last = null; },
      draw(c) {
        c.fillStyle = '#d8cdb5'; c.fillRect(ox, oy, gx * cs, gy * cs);
        c.fillStyle = 'rgba(120,100,70,.25)';
        for (let i = 0; i < 18; i++) c.fillRect(ox + (i * 53) % (gx * cs), oy + (i * 29) % (gy * cs), 14, 6);
        c.fillStyle = col;
        for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) if (cells[j * gx + i]) c.fillRect(ox + i * cs - 0.5, oy + j * cs - 0.5, cs + 1, cs + 1);
        c.fillStyle = '#7a5a3a'; c.fillRect(ox - 4, oy + gy * cs, gx * cs + 8, 6);
        // rouleau
        c.fillStyle = '#555'; c.fillRect(rx - 1, ry, 2, 26);
        c.fillStyle = '#c0392b'; c.fillRect(rx - 3, ry + 22, 6, 12);
        c.fillStyle = col; c.strokeStyle = '#333'; c.lineWidth = 1.2;
        c.beginPath(); c.roundRect ? c.roundRect(rx - rad, ry - 5, rad * 2, 10, 4) : c.rect(rx - rad, ry - 5, rad * 2, 10); c.fill(); c.stroke();
      },
    };
  },
};
