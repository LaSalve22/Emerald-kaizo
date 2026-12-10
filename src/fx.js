// Retours physiques : vibrations (téléphone), vibrations de manette (ordinateur), secousses d'écran.
// Et la manette elle-même : croix, stick, A, B, Start.
const FX = { prefs: { vib: true, shake: true, text: 'normal', tap: true, big: false }, shakeT: 0, shakeAmp: 0 };

try { Object.assign(FX.prefs, JSON.parse(localStorage.getItem('mdb-prefs') || '{}')); } catch (e) { /* rien */ }
FX.savePrefs = () => { try { localStorage.setItem('mdb-prefs', JSON.stringify(FX.prefs)); } catch (e) { /* rien */ } };

// pattern : durée en ms ou tableau vibration/pause ; force 0..1 pour la manette
FX.vib = (pattern, force = 0.6) => {
  if (!FX.prefs.vib) return;
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* refusé par le navigateur */ }
  const dur = Array.isArray(pattern) ? pattern.reduce((a, b) => a + b, 0) : pattern;
  try {
    for (const gp of navigator.getGamepads ? navigator.getGamepads() : []) {
      const a = gp && gp.vibrationActuator;
      if (a && a.playEffect) a.playEffect('dual-rumble', { duration: dur, strongMagnitude: force, weakMagnitude: Math.min(1, force + 0.2) }).catch(() => {});
    }
  } catch (e) { /* pas de manette */ }
};

FX.shake = (amp = 2, ms = 180) => {
  if (!FX.prefs.shake) return;
  FX.shakeAmp = Math.max(FX.shakeAmp, amp); FX.shakeT = Math.max(FX.shakeT, ms);
};
FX.offset = dt => {
  if (FX.shakeT <= 0) return [0, 0];
  FX.shakeT -= dt;
  const a = FX.shakeAmp * Math.max(0, FX.shakeT) / 180;
  if (FX.shakeT <= 0) FX.shakeAmp = 0;
  return [(Math.random() - 0.5) * 2 * a, (Math.random() - 0.5) * 2 * a];
};

// Effets nommés, utilisés partout dans le jeu
FX.bump = () => { FX.vib(12, 0.25); FX.shake(1, 90); };
FX.door = () => FX.vib(25, 0.35);
FX.tick = () => FX.vib(6, 0.15);
FX.hit = (big) => { FX.vib(big ? [50, 30, 70] : 45, big ? 1 : 0.7); FX.shake(big ? 4 : 2.5, big ? 320 : 200); };
FX.hurt = () => { FX.vib([30, 40, 30], 0.8); FX.shake(3, 240); };
FX.win = () => FX.vib([30, 60, 30, 60, 120], 0.8);
FX.money = () => FX.vib([20, 40, 20], 0.5);
FX.alert = () => FX.vib([15, 50, 15], 0.4);
FX.fail = () => { FX.vib([200, 80, 300], 1); FX.shake(5, 450); };
FX.find = () => FX.vib([10, 30, 25], 0.5);

// ---------- manette (Gamepad API) ----------
FX.pad = { prev: {} };
FX.pollPad = (press, release) => {
  const gps = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = [...gps].find(Boolean);
  if (!gp) return;
  const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
  const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  const now = {
    up: b(12) || ay < -0.5, down: b(13) || ay > 0.5, left: b(14) || ax < -0.5, right: b(15) || ax > 0.5,
    a: b(0), b: b(1) || b(2), start: b(9) || b(3),
  };
  for (const k of Object.keys(now)) {
    if (now[k] && !FX.pad.prev[k]) press(k);
    if (!now[k] && FX.pad.prev[k]) release(k);
  }
  FX.pad.prev = now;
};
