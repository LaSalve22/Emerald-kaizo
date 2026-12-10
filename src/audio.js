// Son et musique, entièrement synthétisés (Web Audio) : aucun fichier à télécharger.
// Bus : musique, ambiance, effets, voix (bips de dialogue) → maître.
// L'iPhone n'autorise le son qu'après un premier toucher : Snd.unlock() est branché dessus.
// La musique et l'ambiance suivent d'elles-mêmes ce qui est à l'écran (titre, ville, port, lieu, négociation).
const Snd = { ctx: null, bus: {}, cur: null, curAmb: null, duck: 1, seed: 1 };

(() => {
Object.assign(FX.prefs, Object.assign({ mute: false, mus: 0.55, amb: 0.6, sfx: 0.8, voc: 0.5 }, FX.prefs));

const midi = n => 440 * Math.pow(2, (n - 69) / 12);

Snd.unlock = () => {
  try {
    if (!Snd.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      // iOS 17+ : jouer même quand l'interrupteur silencieux est activé (le jeu a son propre bouton muet)
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* rien */ }
      const c = Snd.ctx = new AC();
      const master = c.createGain();
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      master.connect(comp); comp.connect(c.destination);
      Snd.bus.master = master;
      for (const k of ['mus', 'amb', 'sfx', 'voc']) { const g = c.createGain(); g.connect(master); Snd.bus[k] = g; }
      // petite réverbération partagée (bruit qui décroît) pour donner de l'espace à la musique
      const len = c.sampleRate * 1.6, ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      const rv = Snd.rev = c.createConvolver(); rv.buffer = ir;
      const rg = c.createGain(); rg.gain.value = 0.28; rv.connect(rg); rg.connect(master);
      // bruit blanc réutilisable
      const nb = Snd.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      Snd.applyVol();
      setInterval(Snd.tick, 250);
      setInterval(Snd.schedule, 90);
    }
    if (Snd.ctx.state !== 'running') Snd.ctx.resume();
  } catch (e) { Snd.ctx = null; }
};
['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, Snd.unlock, { capture: true, passive: true }));

Snd.applyVol = () => {
  if (!Snd.ctx) return;
  const P = FX.prefs, t = Snd.ctx.currentTime;
  Snd.bus.master.gain.setTargetAtTime(P.mute ? 0 : 0.9, t, 0.05);
  Snd.bus.mus.gain.setTargetAtTime(P.mus * 0.5 * Snd.duck, t, 0.25);
  Snd.bus.amb.gain.setTargetAtTime(P.amb * 0.45 * (Snd.duck < 1 ? 0.7 : 1), t, 0.4);
  Snd.bus.sfx.gain.setTargetAtTime(P.sfx, t, 0.05);
  Snd.bus.voc.gain.setTargetAtTime(P.voc * 0.5, t, 0.05);
};

// ---------- briques de synthèse ----------
function env(g, t, a, peak, d, sus = 0) {
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sus || 0.0001), t + a + d);
}
// note simple : osc → filtre → enveloppe → destination
function tone(dest, { f, t, type = 'sine', a = 0.005, d = 0.2, v = 0.2, f2, glide, lp, det = 0, rev = 0 }) {
  const c = Snd.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det;
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + (glide || d));
  let n = o;
  if (lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
  n.connect(g); g.connect(dest);
  if (rev && Snd.rev) { const s = c.createGain(); s.gain.value = rev; g.connect(s); s.connect(Snd.rev); }
  env(g, t, a, v, d);
  o.start(t); o.stop(t + a + d + 0.05);
}
function noise(dest, { t, d = 0.1, v = 0.2, type = 'bandpass', f = 1000, q = 1, f2, a = 0.003 }) {
  const c = Snd.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = Snd.noiseBuf; s.loop = true;
  fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d);
  s.connect(fl); fl.connect(g); g.connect(dest);
  env(g, t, a, v, d);
  s.start(t, Math.random()); s.stop(t + a + d + 0.05);
}

// ---------- effets ----------
const SFX = {
  tick: t => tone(Snd.bus.sfx, { f: 1400, t, type: 'triangle', d: 0.03, v: 0.06 }),
  move: t => tone(Snd.bus.sfx, { f: 900, t, type: 'triangle', d: 0.035, v: 0.07 }),
  ok: t => { tone(Snd.bus.sfx, { f: 880, t, type: 'triangle', d: 0.06, v: 0.1 }); tone(Snd.bus.sfx, { f: 1320, t: t + 0.05, type: 'triangle', d: 0.09, v: 0.09 }); },
  back: t => tone(Snd.bus.sfx, { f: 660, t, type: 'triangle', d: 0.08, v: 0.08, f2: 440 }),
  bump: t => tone(Snd.bus.sfx, { f: 110, t, d: 0.09, v: 0.35, f2: 60 }),
  door: t => { noise(Snd.bus.sfx, { t, d: 0.35, v: 0.12, type: 'lowpass', f: 300, f2: 1600, a: 0.08 }); tone(Snd.bus.sfx, { f: 1046, t: t + 0.05, d: 0.5, v: 0.06, rev: 0.6 }); tone(Snd.bus.sfx, { f: 1318, t: t + 0.15, d: 0.6, v: 0.05, rev: 0.6 }); },
  hit: (t, big) => { tone(Snd.bus.sfx, { f: big ? 260 : 220, t, type: 'square', d: 0.14, v: 0.16, f2: 70, lp: 1800 }); noise(Snd.bus.sfx, { t, d: 0.12, v: big ? 0.35 : 0.22, f: 1800, q: 0.7 }); if (big) tone(Snd.bus.sfx, { f: 55, t, d: 0.4, v: 0.4, f2: 35 }); },
  hurt: t => { tone(Snd.bus.sfx, { f: 330, t, type: 'sawtooth', d: 0.22, v: 0.1, f2: 120, lp: 1400 }); },
  win: t => [523, 659, 784, 1046].forEach((f, i) => tone(Snd.bus.sfx, { f, t: t + i * 0.08, type: 'triangle', d: 0.35, v: 0.12, rev: 0.4 })),
  money: t => { tone(Snd.bus.sfx, { f: 1976, t, type: 'square', d: 0.06, v: 0.05, lp: 5000 }); tone(Snd.bus.sfx, { f: 2637, t: t + 0.06, type: 'square', d: 0.28, v: 0.05, lp: 5000, rev: 0.3 }); },
  alert: t => { tone(Snd.bus.sfx, { f: 880, t, d: 0.12, v: 0.1, rev: 0.3 }); tone(Snd.bus.sfx, { f: 1175, t: t + 0.12, d: 0.2, v: 0.1, rev: 0.3 }); },
  fail: t => [392, 370, 349, 294].forEach((f, i) => tone(Snd.bus.sfx, { f, t: t + i * 0.18, type: 'triangle', d: i === 3 ? 0.6 : 0.2, v: 0.13, lp: 1500 })),
  find: t => [1568, 2093, 2637].forEach((f, i) => tone(Snd.bus.sfx, { f, t: t + i * 0.05, d: 0.25, v: 0.06, rev: 0.5 })),
  stamp: t => { tone(Snd.bus.sfx, { f: 90, t, d: 0.35, v: 0.6, f2: 40 }); noise(Snd.bus.sfx, { t, d: 0.18, v: 0.35, type: 'lowpass', f: 900 }); noise(Snd.bus.sfx, { t: t + 0.02, d: 0.25, v: 0.12, f: 3500, q: 0.5 }); },
  pop: t => tone(Snd.bus.sfx, { f: 500 + Math.random() * 500, t, d: 0.05, v: 0.06, f2: 1500 }),
  count: t => tone(Snd.bus.sfx, { f: 2200, t, type: 'square', d: 0.02, v: 0.025, lp: 4000 }),
  fanfare: t => { [[523, 0], [659, 0.12], [784, 0.24], [1046, 0.36], [784, 0.52], [1046, 0.62]].forEach(([f, dt]) => tone(Snd.bus.sfx, { f, t: t + dt, type: 'square', d: 0.3, v: 0.06, lp: 2400, rev: 0.4 })); [262, 330, 392].forEach(f => tone(Snd.bus.sfx, { f, t: t + 0.62, type: 'triangle', d: 1.2, v: 0.08, rev: 0.5 })); },
  step: (t, soft) => noise(Snd.bus.sfx, { t, d: 0.05, v: soft ? 0.05 : 0.08, f: soft ? 500 : 1200, q: 1.2 }),
  gull: t => { const f = 1300 + Math.random() * 400; for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) tone(Snd.bus.amb, { f, t: t + i * 0.22, type: 'sawtooth', d: 0.16, v: 0.03, f2: f * 0.7, lp: 2400, rev: 0.6 }); },
  bird: t => { const f = 2800 + Math.random() * 1500; for (let i = 0; i < 3; i++) tone(Snd.bus.amb, { f: f * (1 + i * 0.04), t: t + i * 0.09, d: 0.06, v: 0.02, f2: f * 1.3 }); },
  cricket: t => { const f = 4200 + Math.random() * 600; for (let i = 0; i < 3; i++) tone(Snd.bus.amb, { f, t: t + i * 0.07, type: 'square', d: 0.035, v: 0.008, lp: 6000 }); },
  clink: t => tone(Snd.bus.amb, { f: 3200 + Math.random() * 800, t, d: 0.25, v: 0.02, rev: 0.4 }),
};
Snd.sfx = (name, arg) => {
  if (!Snd.ctx || Snd.ctx.state !== 'running' || FX.prefs.mute) return;
  const f = SFX[name]; if (f) try { f(Snd.ctx.currentTime + 0.01, arg); } catch (e) { /* rien */ }
};
// bip de dialogue : une hauteur par personnage
Snd.blip = who => {
  if (!Snd.ctx || Snd.ctx.state !== 'running' || FX.prefs.mute || !FX.prefs.voc) return;
  let h = 0; for (const ch of String(who || '…')) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const base = who ? 300 + (Math.abs(h) % 9) * 40 : 520;
  tone(Snd.bus.voc, { f: base * (1 + (Math.random() - 0.5) * 0.12), t: Snd.ctx.currentTime + 0.005, type: 'square', d: 0.035, v: 0.05, lp: 1800 });
};

// Les effets nommés de FX jouent aussi leur son : aucun appel à modifier dans le jeu
for (const k of ['bump', 'door', 'tick', 'hit', 'hurt', 'win', 'money', 'alert', 'fail', 'find']) {
  const f = FX[k]; FX[k] = (...a) => { Snd.sfx(k, a[0]); return f(...a); };
}

// ---------- musique ----------
// accords en demi-tons depuis la fondamentale ; chaque morceau boucle sur 8 mesures
const TRACKS = {
  titre: { bpm: 76, root: 53, prog: [[0, 4, 7, 11], [4, 7, 11, 14], [2, 5, 9, 12], [-2, 2, 5, 9]], arp: 'harp', bass: 'long', mel: 0.5 },
  ville: { bpm: 96, root: 60, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]], arp: 'marimba', bass: 'bounce', mel: 0.7, hat: 1 },
  port: { bpm: 84, root: 62, prog: [[0, 4, 7, 11], [5, 9, 12, 16], [0, 4, 7, 11], [-3, 2, 5, 9]], arp: 'harp', bass: 'long', mel: 0.55 },
  salins: { bpm: 88, root: 57, prog: [[0, 3, 7, 10], [-4, 0, 3, 7], [-2, 2, 5, 9], [-5, -1, 2, 5]], arp: 'harp', bass: 'long', mel: 0.5 },
  cafe: { bpm: 104, root: 62, prog: [[0, 3, 7, 10], [5, 9, 12, 15], [-2, 2, 5, 9], [-5, -1, 4, 7]], arp: 'keys', bass: 'walk', mel: 0.6, hat: 2 },
  bureau: { bpm: 92, root: 58, prog: [[0, 4, 7, 11], [2, 5, 9, 12], [4, 7, 11, 14], [5, 9, 12, 16]], arp: 'keys', bass: 'bounce', mel: 0.45 },
  nego: { bpm: 116, root: 57, prog: [[0, 3, 7, 12], [-4, 0, 3, 8], [-9, -5, -2, 3], [-1, 3, 6, 11]], arp: 'pluck', bass: 'pulse', mel: 0.65, hat: 1 },
  chantier: { bpm: 108, root: 52, prog: [[0, 3, 7, 10], [0, 3, 7, 10], [-2, 2, 5, 9], [-4, 0, 3, 7]], arp: 'pluck', bass: 'pulse', mel: 0.4, hat: 3 },
  visite: { bpm: 80, root: 55, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 5]], arp: 'marimba', bass: 'long', mel: 0.35 },
};
const SCALE_OF = chord => chord.concat(chord.map(x => x + 12));

// générateur pseudo-aléatoire déterministe : la même mélodie revient à chaque boucle
const rnd = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

function playVoice(kind, f, t, d, v, out) {
  if (kind === 'marimba') { tone(out, { f, t, d: 0.35, v, rev: 0.25 }); tone(out, { f: f * 4, t, d: 0.06, v: v * 0.25 }); }
  else if (kind === 'harp') tone(out, { f, t, type: 'triangle', d: 0.9, v: v * 0.9, lp: 2600, rev: 0.45 });
  else if (kind === 'keys') { tone(out, { f, t, d: 0.6, v, rev: 0.3 }); tone(out, { f: f * 2, t, type: 'triangle', d: 0.2, v: v * 0.3 }); }
  else if (kind === 'pluck') tone(out, { f, t, type: 'sawtooth', d: 0.18, v: v * 0.55, lp: 1500 });
}

Snd.music = name => {
  if (!Snd.ctx || (Snd.cur && Snd.cur.name === name)) return;
  const c = Snd.ctx, now = c.currentTime;
  if (Snd.cur) { const old = Snd.cur; old.g.gain.setTargetAtTime(0.0001, now, 0.4); setTimeout(() => old.g.disconnect(), 2500); }
  if (!name || !TRACKS[name]) { Snd.cur = null; return; }
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.setTargetAtTime(1, now + 0.3, 0.5); g.connect(Snd.bus.mus);
  // nappe de fond (accord tenu, filtre doux)
  const padF = c.createBiquadFilter(); padF.type = 'lowpass'; padF.frequency.value = 900; padF.connect(g);
  const pad = c.createGain(); pad.gain.value = 0.05; pad.connect(padF);
  const ps = c.createGain(); ps.gain.value = 0.6; pad.connect(ps); ps.connect(Snd.rev);
  Snd.cur = { name, tr: TRACKS[name], g, pad, next: now + 0.15, step: 0, padOsc: [] };
};

// séquenceur : planifie les notes ~0,35 s à l'avance
Snd.schedule = () => {
  const m = Snd.cur; if (!m || !Snd.ctx || Snd.ctx.state !== 'running') return;
  const c = Snd.ctx, tr = m.tr, spb = 60 / tr.bpm / 2; // croches
  while (m.next < c.currentTime + 0.35) {
    const t = m.next, s = m.step, bar = Math.floor(s / 8) % 8, pos = s % 8;
    const chord = tr.prog[bar % tr.prog.length], root = tr.root;
    if (pos === 0) {
      // nouvelle mesure : nappe
      m.padOsc.forEach(o => { try { o.stop(t + 0.6); } catch (e) { /* rien */ } });
      m.padOsc = chord.slice(0, 3).map((n, i) => {
        const o = c.createOscillator(), og = c.createGain();
        o.type = 'triangle'; o.frequency.value = midi(root + n - 12 + (i ? 12 : 12)); o.detune.value = (i - 1) * 6;
        og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(0.6, t + 0.5); og.gain.setTargetAtTime(0.0001, t + spb * 8 - 0.1, 0.3);
        o.connect(og); og.connect(m.pad); o.start(t); o.stop(t + spb * 8 + 1.2); return o;
      });
    }
    // basse
    const bf = midi(root + chord[0] - 24);
    if (tr.bass === 'long' && pos === 0) tone(m.g, { f: bf, t, type: 'sine', a: 0.02, d: spb * 7, v: 0.22 });
    if (tr.bass === 'bounce' && (pos === 0 || pos === 3 || pos === 6)) tone(m.g, { f: pos === 3 ? bf * 1.5 : bf, t, type: 'triangle', d: spb * 1.6, v: 0.2, lp: 700 });
    if (tr.bass === 'walk' && pos % 2 === 0) tone(m.g, { f: midi(root - 24 + [chord[0], chord[1], chord[2], chord[1] + 1][pos / 2]), t, type: 'triangle', d: spb * 1.8, v: 0.2, lp: 800 });
    if (tr.bass === 'pulse') tone(m.g, { f: bf, t, type: 'sawtooth', d: spb * 0.8, v: 0.09, lp: 500 });
    // arpège
    const sc = SCALE_OF(chord);
    const ai = [0, 1, 2, 3, 2, 1, 2, 3][pos];
    if (pos % (tr.arp === 'harp' ? 1 : 2) === 0 || tr.arp === 'pluck') playVoice(tr.arp, midi(root + sc[ai]), t, 0.3, tr.arp === 'pluck' ? 0.05 : 0.06, m.g);
    // mélodie : notes de l'accord, rythme tiré une fois pour toutes
    if (rnd(bar, pos) < tr.mel * (pos % 2 ? 0.35 : 0.8)) {
      const n = sc[Math.floor(rnd(pos, bar + 9) * sc.length)] + 12;
      playVoice(tr.arp === 'pluck' ? 'keys' : tr.arp, midi(root + n), t, 0.3, 0.07, m.g);
    }
    // percussions légères
    if (tr.hat === 1 && pos % 2 === 1) noise(m.g, { t, d: 0.03, v: 0.04, type: 'highpass', f: 7000 });
    if (tr.hat === 2 && (pos === 2 || pos === 6)) noise(m.g, { t, d: 0.09, v: 0.05, type: 'highpass', f: 5000 });
    if (tr.hat === 3) { if (pos % 4 === 0) tone(m.g, { f: 150, t, d: 0.1, v: 0.18, f2: 50 }); if (pos % 2 === 1) noise(m.g, { t, d: 0.04, v: 0.05, f: 2500, q: 3 }); }
    m.next += spb; m.step++;
  }
};

// ---------- ambiance ----------
Snd.amb = name => {
  if (!Snd.ctx || Snd.curAmb && Snd.curAmb.name === name) return;
  const c = Snd.ctx, now = c.currentTime;
  if (Snd.curAmb) { const o = Snd.curAmb; o.g.gain.setTargetAtTime(0.0001, now, 0.5); setTimeout(() => { try { o.src.stop(); } catch (e) { /* rien */ } o.g.disconnect(); }, 3000); }
  if (!name) { Snd.curAmb = null; return; }
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.setTargetAtTime(1, now, 0.8); g.connect(Snd.bus.amb);
  // fond continu : bruit filtré modulé lentement (vagues, vent, brouhaha)
  const src = c.createBufferSource(); src.buffer = Snd.noiseBuf; src.loop = true;
  const fl = c.createBiquadFilter(), lg = c.createGain();
  const cfg = { pluie: ['bandpass', 2600, 0.22, 0.07], nuit: ['lowpass', 300, 0.07, 0.06], port: ['lowpass', 520, 0.16, 0.11], ville: ['lowpass', 380, 0.06, 0.05], cafe: ['bandpass', 700, 0.08, 0.5], int: ['lowpass', 250, 0.03, 0.04] }[name] || ['lowpass', 400, 0.05, 0.05];
  fl.type = cfg[0]; fl.frequency.value = cfg[1]; lg.gain.value = cfg[2];
  const lfo = c.createOscillator(), lfg = c.createGain(); lfo.frequency.value = cfg[3]; lfg.gain.value = cfg[2] * 0.8;
  lfo.connect(lfg); lfg.connect(lg.gain); lfo.start();
  src.connect(fl); fl.connect(lg); lg.connect(g); src.start();
  Snd.curAmb = { name, g, src, lfo };
};

// ---------- chef d'orchestre : choisit musique et ambiance selon l'écran ----------
const SCENE_MUSIC = { cafe: 'cafe', chantier: 'chantier', notaire: 'bureau', salon: 'visite', port: 'port', salins: 'salins', place: 'ville', rue: 'ville' };
Snd.tick = () => {
  if (!Snd.ctx || Snd.ctx.state !== 'running') return;
  const scr = typeof UI !== 'undefined' && UI.screen;
  if (!scr) return;
  let mus = 'ville', amb = 'ville';
  const sc = scr.querySelector('.scene:not(.out)');
  if (scr.querySelector('.title')) { mus = 'titre'; amb = null; }
  else if (scr.querySelector('.battle')) { mus = 'nego'; amb = null; }
  else if (sc) { mus = SCENE_MUSIC[sc.dataset.k] || 'bureau'; amb = sc.dataset.k === 'cafe' ? 'cafe' : sc.dataset.k === 'port' ? 'port' : 'int'; }
  else if (E.scene && E.scene.id === 'int') { mus = 'visite'; amb = 'int'; }
  else if (E.player) {
    mus = E.player.y >= 31 ? 'port' : E.player.x >= 56 ? 'salins' : 'ville'; amb = E.player.y >= 29 ? 'port' : 'ville';
    // météo et nuit (lot 3) : la pluie couvre tout ; la nuit, ressac plus doux et grillons
    if (FX.prefs.weather !== false && E.env) { if (E.env.weather === 'pluie') amb = 'pluie'; else if (E.light(E.env.min).night > 0.6) amb = 'nuit'; }
  }
  Snd.music(mus); Snd.amb(amb);
  // ducking : la musique se fait discrète quand quelqu'un parle
  const duck = scr.querySelector('.dlg, .choose') ? 0.45 : 1;
  if (duck !== Snd.duck) { Snd.duck = duck; Snd.applyVol(); }
  // ponctuations d'ambiance
  if (amb === 'port' && Math.random() < 0.05) Snd.sfx('gull');
  if (amb === 'ville' && Math.random() < 0.04) Snd.sfx('bird');
  if (amb === 'cafe' && Math.random() < 0.08) Snd.sfx('clink');
  if (amb === 'nuit' && Math.random() < 0.09) Snd.sfx('cricket');
};
})();
