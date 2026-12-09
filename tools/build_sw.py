"""Régénère sw.js (cache hors connexion de l'appli iPhone) avec la liste des fichiers du jeu.
Usage : python3 tools/build_sw.py"""
import hashlib, json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
files = ['./', 'index.html', 'manifest.webmanifest']
for d in ('src', 'assets'):
    for base, _, names in os.walk(os.path.join(ROOT, d)):
        for n in sorted(names):
            if n.endswith(('.js', '.png', '.webp', '.jpg', '.csv')):
                files.append(os.path.relpath(os.path.join(base, n), ROOT).replace(os.sep, '/'))
h = hashlib.sha1()
for f in files[1:]:
    h.update(open(os.path.join(ROOT, f), 'rb').read())
version = h.hexdigest()[:10]
open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf8').write(f"""// Cache hors connexion (généré par tools/build_sw.py — ne pas modifier à la main)
const CACHE = 'mdb-{version}';
const FILES = {json.dumps(sorted(set(files)), indent=0)};
self.addEventListener('install', e => {{
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
}});
self.addEventListener('activate', e => {{
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
}});
// réseau d'abord pour avoir la dernière version, cache si pas de connexion
self.addEventListener('fetch', e => {{
  const r = e.request;
  if (r.method !== 'GET') return;
  e.respondWith(fetch(r).then(res => {{
    if (res.ok && (new URL(r.url).origin === location.origin || r.url.includes('fonts.g'))) {{ const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }}
    return res;
  }}).catch(() => caches.match(r, {{ ignoreSearch: true }}).then(m => m || caches.match('index.html'))));
}});
""")
print(len(files), 'fichiers, version', version)
