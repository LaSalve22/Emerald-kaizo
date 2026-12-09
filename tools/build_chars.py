"""Construit les planches de marche des personnages à partir de la banque LPC.

Usage : python3 tools/build_chars.py <chemin du dépôt Universal-LPC-Spritesheet-Character-Generator>

Chaque personnage (clé de PALS dans src/data.js) est assemblé calque par calque
(corps, tête, visage, coiffure, vêtements, chaussures, barbe) puis recoloré avec
sa palette : on garde l'ombrage d'origine et on remplace la teinte.
Sortie : assets/chars/<clé>.png (marche : 4 directions × 9 images de 64 px)
et assets/chars/CREDITS.csv (auteurs et licences des calques utilisés).
"""
import csv, io, json, os, re, subprocess, sys
from PIL import Image

LPC = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'chars')
os.makedirs(OUT, exist_ok=True)

# palettes du jeu (src/data.js)
src = open(os.path.join(ROOT, 'src', 'data.js'), encoding='utf8').read()
block = src[src.index('const PALS = {'):]
block = block[:block.index('\n};') + 3]
PALS = {}
for m in re.finditer(r"^\s*(\w+): \{([^}]*)\}", block, re.M):
    d = {}
    for k, v in re.findall(r"(\w+): '([^']*)'", m.group(2)): d[k] = v
    if 'long: true' in m.group(2): d['long'] = True
    PALS[m.group(1)] = d

def hexrgb(h):
    h = h.lstrip('#')
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

used = set()
def load(path):
    used.add(path)
    raw = subprocess.run(['git', '-C', LPC, 'show', 'HEAD:spritesheets/' + path], capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(raw)).convert('RGBA')

lum = lambda r, g, b: 0.299 * r + 0.587 * g + 0.114 * b
def is_skin(r, g, b): return r > g > b and r - b > 30 and r > 90
def is_eye(r, g, b): return b > r + 15 and b > g
def not_eye(r, g, b): return not is_eye(r, g, b)

def tint(im, color, mask=None, ref=None, gain=1.08):
    """Recolore les pixels (filtrés par mask) en gardant l'ombrage relatif."""
    px = im.load(); W, H = im.size
    cols = {}
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            if a > 200 and (mask is None or mask(r, g, b)): cols[(r, g, b)] = cols.get((r, g, b), 0) + 1
    if not cols: return im
    if ref is None:
        # teinte de référence : la plus fréquente, hors contours très sombres
        mid = [c for c in cols if lum(*c) > 40] or list(cols)
        ref = lum(*max(mid, key=lambda c: cols[c]))
    tr, tg, tb = color
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            if not a or (mask is not None and not mask(r, g, b)): continue
            k = (lum(r, g, b) / max(ref, 1)) * gain
            k = k ** 0.9 if k < 1 else 1 + (k - 1) * 0.6
            px[x, y] = (min(255, int(tr * k)), min(255, int(tg * k)), min(255, int(tb * k)), a)
    return im

def darker(c, f): return tuple(int(v * f) for v in c)

M, F = 'male', 'female'
# (sexe, tête, coiffure, haut, veste/surcouche, bas, chaussures, barbe)
SPEC = {
  'hero0':     (M, 'male', 'parted', 'shirt', 'jacket', 'formal', 'shoes', None),
  'hero1':     (M, 'male', 'plain', 'shirt', 'jacket', 'formal', 'shoes', None),
  'hero2':     (F, 'female', 'shoulderl', 'blouse', None, 'formal', 'shoes', None),
  'marc':      (M, 'male', 'plain', 'shirt', 'jacket', 'formal', 'shoes', 'trimmed'),
  'sophie':    (F, 'female', 'bob', 'blouse', None, 'formal', 'shoes', None),
  'claire':    (F, 'female', 'ponytail', 'blouse', None, 'formal', 'shoes', None),
  'nadia':     (F, 'female', 'long_straight', 'blouse', None, 'formal', 'shoes', None),
  'lea':       (F, 'female', 'pixie', 'blouse', None, 'formal', 'shoes', None),
  'paul':      (M, 'male', 'curly_short', 'shirt', 'vest', 'pants', 'boots', 'trimmed'),
  'sandrine':  (F, 'female', 'shoulderl', 'blouse', None, 'skirt', 'shoes', None),
  'kevin':     (M, 'male', 'bangsshort', 'shirt', 'jacket', 'formal', 'shoes', None),
  'tardieu':   (M, 'male_elderly', 'balding', 'shirt', 'jacket', 'formal', 'shoes', None),
  'bertrand':  (M, 'male', 'parted', 'shirt', 'jacket', 'formal', 'shoes', None),
  'juliette':  (F, 'female', 'long_tied', 'blouse', None, 'formal', 'shoes', None),
  'cerfa':     (F, 'female_elderly', 'bob', 'blouse', None, 'skirt', 'shoes', None),
  'momo':      (M, 'male', 'buzzcut', 'tee', None, 'pants', 'boots', 'medium'),
  'jojo':      (M, 'male', 'messy1', 'tee', None, 'pants', 'boots', None),
  'batiplus':  (M, 'male', 'plain', 'tee', None, 'pants', 'boots', None),
  'elecpro':   (M, 'male', 'high_and_tight', 'tee', None, 'pants', 'boots', None),
  'plombix':   (M, 'male', 'curly_short', 'tee', None, 'pants', 'boots', 'mustache'),
  'pinceau':   (F, 'female', 'ponytail', 'tee', None, 'pants', 'boots', None),
  'toitures':  (M, 'male', 'buzzcut', 'tee', None, 'pants', 'boots', 'trimmed'),
  'hugo':      (M, 'male', 'spiked', 'shirt', 'jacket', 'formal', 'shoes', None),
  'massif':    (M, 'male', 'balding', 'shirt', 'jacket', 'formal', 'shoes', 'trimmed'),
  'boulangere':(F, 'female', 'long_tied', 'blouse', 'apron', 'pants', 'shoes', None),
  'vieux':     (M, 'male_elderly', 'balding', 'shirt', 'vest', 'pants', 'shoes', 'mustache'),
  'ado':       (M, 'male', 'messy2', 'tee', None, 'pants', 'shoes', None),
  'dame':      (F, 'female_elderly', 'bob', 'blouse', None, 'skirt', 'shoes', None),
  'recours':   (M, 'male_elderly', 'plain', 'shirt', 'jacket', 'pants', 'shoes', None),
  'vendeur':   (M, 'male', 'parted', 'shirt', None, 'pants', 'shoes', None),
  'vendeuse':  (F, 'female', 'shoulderl', 'blouse', None, 'formal', 'shoes', None),
  'fille':     (F, 'female', 'long_straight', 'tee', None, 'pants', 'shoes', None),
}

def hair_layers(style):
    base = f'hair/{style}/adult/'
    try: return [load(base + 'walk.png')], []
    except subprocess.CalledProcessError: pass
    return [load(base + 'fg/walk.png')], [load(base + 'bg/walk.png')]

def build(key):
    P = PALS[key]; sex, head, hair, top, over, legs, shoes, beard = SPEC[key]
    thin = 'male' if sex == M else 'thin'
    skin, hairc = hexrgb(P['skin']), hexrgb(P['hair'])
    shirt, pants, shoe = hexrgb(P['shirt']), hexrgb(P['pants']), hexrgb(P.get('shoes', '#222'))
    if lum(*shoe) > 200: shoe = (225, 225, 228)
    sheet = Image.new('RGBA', (576, 256))
    add = lambda im: sheet.alpha_composite(im.crop((0, 0, 576, 256)))
    fg, bg = hair_layers(hair)
    for b in bg: add(tint(b, hairc))
    add(tint(load(f'body/bodies/{sex}/walk.png'), skin))
    add(tint(load(f'feet/{"boots/basic" if shoes == "boots" else "shoes/revised"}/{thin}/walk.png'), shoe))
    legp = {'formal': f'legs/formal/{thin}/walk.png', 'pants': f'legs/pants/{thin}/walk.png', 'skirt': 'legs/skirts/plain/thin/walk.png'}[legs]
    add(tint(load(legp), pants))
    # haut : chemise claire sous une veste, chemisier ou t-shirt coloré
    if top == 'shirt' and sex == M:
        add(tint(load('torso/clothes/longsleeve/formal/male/walk.png'), shirt if not over else (236, 233, 226)))
    elif top == 'blouse':
        add(tint(load('torso/clothes/blouse_longsleeve/female/walk/gray.png'), shirt))
    else:
        add(tint(load(f'torso/clothes/shortsleeve/shortsleeve/{sex}/walk.png'), shirt))
    if over == 'jacket': add(tint(load('torso/jacket/collared/male/walk/gray.png'), shirt))
    elif over == 'vest': add(tint(load('torso/clothes/vest/male/walk/gray.png'), darker(shirt, 0.9)))
    elif over == 'apron': add(tint(load('torso/aprons/apron_full/female/walk/gray.png'), (240, 238, 232)))
    h = tint(load(f'head/heads/human/{head}/walk.png'), skin, not_eye)
    add(h)
    face = 'elderly' if 'elderly' in head else ('female' if sex == F else 'male')
    try:
        fc = load(f'head/faces/{face}/neutral/walk.png')
        fc = tint(fc, skin, lambda r, g, b: is_skin(r, g, b) and r > 150)
        fc = tint(fc, (58, 40, 32), is_eye, ref=110)
        add(fc)
    except subprocess.CalledProcessError: pass
    if 'elderly' in head:
        try: add(load('head/wrinkles/walk.png'))
        except subprocess.CalledProcessError: pass
    if beard:
        bp = {'trimmed': 'beards/beard/trimmed/walk.png', 'medium': 'beards/beard/medium/walk.png',
              'mustache': 'beards/mustache/basic/walk.png', '5oclock': 'beards/beard/5oclock_shadow/walk.png'}[beard]
        try: add(tint(load(bp), hairc if beard != '5oclock' else darker(hairc, 0.8)))
        except subprocess.CalledProcessError: pass
    for f in fg: add(tint(f, hairc))
    # yeux encore bleus dans la tête de base : brun sombre
    sheet = tint(sheet, (58, 40, 32), is_eye, ref=110)
    sheet.save(os.path.join(OUT, key + '.png'), optimize=True)

for k in SPEC:
    if k in PALS: build(k)
    else: print('palette absente :', k)

# crédits des calques utilisés
rows = list(csv.reader(open(os.path.join(LPC, 'CREDITS.csv'), encoding='utf8')))
head_row, body = rows[0], rows[1:]
by = {r[0].strip(): r for r in body if r}
with open(os.path.join(OUT, 'CREDITS.csv'), 'w', newline='', encoding='utf8') as fh:
    w = csv.writer(fh); w.writerow([c.strip() for c in head_row])
    for p in sorted(used):
        r = by.get(p)
        if r is None:
            # certaines entrées sont listées par dossier ou sans la couleur
            cand = [k for k in by if p.startswith(k.rsplit('/', 1)[0] + '/') or k.startswith(p.rsplit('/', 1)[0] + '/')]
            r = by[cand[0]] if cand else [p, '', '', '', '']
        w.writerow([p] + [c.strip() for c in r[1:]])
print(len(SPEC), 'personnages,', len(used), 'calques')
