// Sauvegarde : stockage en ligne lié au compte (capacité « db » de la page publiée sur claude.ai),
// avec le stockage local du navigateur en secours (ouverture du fichier en local).
// Trois emplacements de partie : l'emplacement 1 garde les clés d'origine (anciennes sauvegardes intactes).
const Store = { db: null, uid: null, ready: null, queue: Promise.resolve(), pending: {}, timer: null, slot: 1 };
try { Store.slot = Math.min(3, Math.max(1, +localStorage.getItem('mdb-slot') || 1)); } catch (e) { /* rien */ }
Store.useSlot = n => { Store.slot = n; try { localStorage.setItem('mdb-slot', String(n)); } catch (e) { /* rien */ } };
const slotKey = (key, n) => (n || Store.slot) > 1 ? key + (n || Store.slot) : key;

const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);

Store.init = () => {
  Store.ready = withTimeout((async () => {
    try {
      if (!window.claude || typeof window.claude.use !== 'function') return false;
      const db = await window.claude.use('db');
      const user = await window.claude.use('user');
      if (!db || !user) return false;
      Store.uid = await user.id();
      Store.db = db;
      return !!Store.uid;
    } catch (e) { return false; }
  })(), 12000).then(v => !!v);
  return Store.ready;
};

Store.doc = key => Store.db.collection('data/users/' + Store.uid).doc(key);

const localKey = (key, n) => (key === 'manual' ? SAVE_MANUAL : SAVE_KEY) + ((n || Store.slot) > 1 ? '-s' + (n || Store.slot) : '');
Store.localGet = (key, n) => { try { const j = localStorage.getItem(localKey(key, n)); return j ? JSON.parse(j) : null; } catch (e) { return null; } };
Store.localSet = (key, obj) => { try { localStorage.setItem(localKey(key), JSON.stringify(obj)); return true; } catch (e) { return false; } };
Store.localDel = key => { try { localStorage.removeItem(localKey(key)); } catch (e) { /* rien */ } };

// Lit la sauvegarde la plus récente entre le compte et le navigateur
Store.get = async (key, n) => {
  const local = Store.localGet(key, n);
  let remote = null;
  if (await Store.ready) {
    try {
      const snap = await withTimeout(Store.doc(slotKey(key, n)).get(), 10000);
      if (snap && snap.exists) remote = JSON.parse(snap.data().json);
    } catch (e) { remote = null; }
  }
  if (remote && local) return (remote.savedAt || 0) >= (local.savedAt || 0) ? remote : local;
  return remote || local;
};

// Écritures en file : une seule à la fois, la dernière version gagne
Store.write = (key0, obj) => {
  const key = slotKey(key0);
  Store.pending[key] = JSON.stringify(obj);
  Store.queue = Store.queue.then(async () => {
    const json = Store.pending[key];
    if (json == null) return true;
    delete Store.pending[key];
    if (!(await Store.ready)) return false;
    try { await Store.doc(key).set({ json, at: Date.now() }); return true; } catch (e) { return false; }
  });
  return Store.queue;
};

Store.set = (key, obj, now) => {
  Store.localSet(key, obj);
  if (now) { clearTimeout(Store.timer); return Store.write(key, obj); }
  clearTimeout(Store.timer);
  Store.timer = setTimeout(() => Store.write(key, obj), 3000);
  return Promise.resolve(true);
};

Store.del = async key => {
  Store.localDel(key);
  delete Store.pending[slotKey(key)];
  if (await Store.ready) { try { await Store.doc(slotKey(key)).delete(); } catch (e) { /* rien */ } }
};

Store.init();
