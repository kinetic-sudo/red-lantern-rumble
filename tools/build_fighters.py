"""Builds the two fighters' bodies for Red Lantern Rumble from MakeHuman's CC0 assets.

  python3 tools/build_fighters.py <makehuman data folder> <unpacked asset pack folder>

Writes assets/fighters.js: meshes, bone weights and textures in one plain script, so the game
still opens from the folder with no server. Units: MakeHuman decimetres, y up, facing +z, left is +x.
"""
import base64, io, json, os, sys
import numpy as np
from PIL import Image, ImageEnhance

SRC, PACK = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'fighters.js')
BONES = ['hips', 'spine1', 'spine2', 'chest', 'neck', 'head'] + [b + s for s in ('.L', '.R') for b in ('clav', 'ua', 'fa', 'fw', 'hand', 'th', 'sh', 'foot', 'toe')]


def load_obj(path):
    v, vt, faces, groups, cur = [], [], [], [], ''
    for line in open(path, encoding='utf8', errors='replace'):
        p = line.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': vt.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': cur = ' '.join(p[1:])
        elif p[0] == 'f':
            q = [[int(i) if i else 0 for i in c.split('/')] for c in p[1:]]
            faces.append(([c[0] - 1 for c in q], [(c[1] - 1 if len(c) > 1 and c[1] else -1) for c in q])); groups.append(cur)
    return np.array(v), np.array(vt) if vt else np.zeros((1, 2)), faces, groups


BASE_V, BASE_VT, BASE_F, BASE_G = load_obj(f'{SRC}/base.obj')
RIG = json.load(open(f'{SRC}/default.mhskel')); WEI = json.load(open(f'{SRC}/default_weights.mhw'))['weights']


def group_of(b):
    side = b[-2:] if b[-2:] in ('.L', '.R') else ''; n = b[:-2] if side else b
    if n in ('root', 'pelvis', 'spine05'): return 'hips'
    if n == 'spine04': return 'spine1'
    if n == 'spine03': return 'spine2'
    if n in ('spine02', 'spine01', 'breast'): return 'chest'
    if n.startswith('neck'): return 'neck'
    if n in ('clavicle', 'shoulder01'): return 'clav' + side
    for a, o in (('upperarm', 'ua'), ('lowerarm01', 'fa'), ('lowerarm02', 'fw'), ('wrist', 'hand'), ('metacarpal', 'hand'), ('finger', 'hand'), ('upperleg', 'th'), ('lowerleg', 'sh'), ('foot', 'foot'), ('toe', 'toe')):
        if n.startswith(a): return o + side
    return 'head'


W = np.zeros((len(BASE_V), len(BONES)))
for b, l in WEI.items():
    a = np.array(l); W[a[:, 0].astype(int), BONES.index(group_of(b))] += a[:, 1]
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
FULL = {b: np.array(l) for b, l in WEI.items()}


def morph(targets):
    v = BASE_V.copy()
    for name, k in targets.items():
        d = np.array([[float(x) for x in l.split()] for l in open(f'{SRC}/t/{name}.target') if l.strip() and l[0] != '#'])
        v[d[:, 0].astype(int)] += d[:, 1:4] * k
    return v


def joint(v, bone, end): return v[RIG['joints'][f'{bone}____{end}']].mean(0)


def rot(axis, a):
    axis = axis / np.linalg.norm(axis); x, y, z = axis; c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def fists(v):
    """Curl the fingers in the rest shape: in the game the hand is one solid piece."""
    out = v.copy()
    for s in ('.L', '.R'):
        J = lambda f, k, e: joint(v, f'finger{f}-{k}{s}', e)
        across = J(5, 1, 'head') - J(2, 1, 'head'); along = J(3, 1, 'tail') - J(3, 1, 'head')
        bent = J(3, 3, 'tail') - J(3, 1, 'head'); a = along / np.linalg.norm(along); toward = bent - a * bent.dot(a)
        axis = across - a * across.dot(a)
        if np.cross(axis, a).dot(toward) < 0: axis = -axis
        mats = {}
        for f in range(1, 6):
            M = np.eye(4)
            for k in (1, 2, 3):
                h = J(f, k, 'head'); d = J(f, k, 'tail') - h
                if f == 1: ax = np.cross(d, -toward) * 0.35 + axis * 0.65 * np.linalg.norm(d) / np.linalg.norm(axis); ang = np.radians((18, 42, 52)[k - 1])
                else: ax = axis - d * axis.dot(d) / d.dot(d); ang = np.radians((74, 98, 62)[k - 1])
                R = np.eye(4); R[:3, :3] = rot(ax, ang); T0 = np.eye(4); T0[:3, 3] = h; T1 = np.eye(4); T1[:3, 3] = -h
                M = M @ T0 @ R @ T1; mats[f'finger{f}-{k}{s}'] = M.copy()
        acc = np.zeros((len(v), 3)); tot = np.zeros(len(v)); hv = np.c_[v, np.ones(len(v))]
        for b, M in mats.items():
            i, w = FULL[b][:, 0].astype(int), FULL[b][:, 1]; acc[i] += (hv[i] @ M.T)[:, :3] * w[:, None]; tot[i] += w
        tot = np.clip(tot, 0, 1); out = out * (1 - tot[:, None]) + acc if s == '.L' else np.where(tot[:, None] > 0, v * (1 - tot[:, None]) + acc, out)
    return out


def normals(v, tris):
    n = np.zeros_like(v); f = np.cross(v[tris[:, 1]] - v[tris[:, 0]], v[tris[:, 2]] - v[tris[:, 0]])
    for k in range(3): np.add.at(n, tris[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def tri(faces): return np.array([[f[0], f[i], f[i + 1]] for f, _ in faces for i in range(1, len(f) - 1)])


def cavity(v, fs, k=1.0):
    """Darker, warmer creases and lighter ridges: the painted muscle shading fighting games use."""
    n = normals(v, tri(fs)); nb = [set() for _ in v]
    for f, _ in fs:
        for a, b in zip(f, f[1:] + f[:1]): nb[a].add(b); nb[b].add(a)
    idx = [np.array(sorted(q)) if q else np.array([i]) for i, q in enumerate(nb)]; c = np.array([(v[q].mean(0) - v[i]).dot(n[i]) / max(np.linalg.norm(v[q] - v[i], axis=1).mean(), 1e-6) for i, q in enumerate(idx)])
    wide = c.copy()
    for _ in range(3): wide = np.array([wide[q].mean() * 0.6 + wide[i] * 0.4 for i, q in enumerate(idx)])
    d = np.clip(-(c * 0.5 + wide * 1.6) * 3.2 * k, -0.6, 0.18); return np.clip(np.stack([1 + d * 0.72, 1 + d * 1.0, 1 + d * 1.08], 1), 0, 1.25)


def pack(v, vt, faces, w, n=None, shade=None):
    """Split vertices where the texture seams are, keep the four strongest bones."""
    n = normals(v, tri(faces)) if n is None else n; key, P, UV, src, idx = {}, [], [], [], []
    for f, t in faces:
        c = []
        for a, b in zip(f, t):
            if (a, b) not in key: key[(a, b)] = len(src); src.append(a); UV.append(vt[b] if b >= 0 else (0, 0))
            c.append(key[(a, b)])
        for i in range(1, len(c) - 1): idx += [c[0], c[i], c[i + 1]]
    src = np.array(src); ww = w[src]; o = np.argsort(-ww, 1)[:, :4]; sw = np.take_along_axis(ww, o, 1); sw /= np.maximum(sw.sum(1, keepdims=True), 1e-9)
    b64 = lambda a: base64.b64encode(a.tobytes()).decode()
    r = dict(p=b64(v[src].astype('<f4')), n=b64((n[src] * 127).round().astype('i1')), uv=b64(np.array(UV, '<f4')), si=b64(o.astype('u1')), sw=b64((sw * 255).round().astype('u1')), i=b64(np.array(idx, '<u4')), count=len(src))
    if shade is not None: r['c'] = b64((np.clip(shade[src] / 1.25, 0, 1) * 255).round().astype('u1'))
    return r


def mhclo(path, body, w):
    """A garment made for MakeHuman, moved onto this body: every point rides on three body points."""
    refs, scale, delete, sec, obj, mats = [], {}, set(), '', None, None
    for line in open(path, encoding='utf8', errors='replace'):
        p = line.split()
        if not p or p[0].startswith('#'): continue
        if p[0] == 'obj_file': obj = p[1]
        elif p[0] == 'material': mats = p[1]
        elif p[0] in ('x_scale', 'y_scale', 'z_scale'): scale[p[0][0]] = (int(p[1]), int(p[2]), float(p[3]))
        elif p[0] in ('verts', 'delete_verts'): sec = p[0]
        elif sec == 'verts':
            try: refs.append([float(x) for x in p])
            except ValueError: pass  # some files keep a material line inside the list
        elif sec == 'delete_verts':
            q = [x for x in p]; k = 0
            while k < len(q):
                if k + 2 < len(q) and q[k + 1] == '-': delete.update(range(int(q[k]), int(q[k + 2]) + 1)); k += 3
                else: delete.add(int(q[k])); k += 1
    S = np.array([abs(body[scale[a][0], i] - body[scale[a][1], i]) / scale[a][2] if a in scale else 1.0 for i, a in enumerate('xyz')])
    v = np.zeros((len(refs), 3)); cw = np.zeros((len(refs), w.shape[1]))
    for i, r in enumerate(refs):
        if len(r) == 1: v[i] = body[int(r[0])]; cw[i] = w[int(r[0])]
        else:
            a = [int(x) for x in r[:3]]; b = np.array(r[3:6]); v[i] = b @ body[a] + (np.array(r[6:9]) * S if len(r) >= 9 else 0); cw[i] = np.clip(b, 0, None) @ w[a]
    cw /= np.maximum(cw.sum(1, keepdims=True), 1e-9); folder = os.path.dirname(path); _, vt, faces, _ = load_obj(os.path.join(folder, obj))
    return v, vt, faces, cw, delete, os.path.join(folder, mats) if mats else None


def texture(path, size, q=88, mode='RGB', tint=None, fn=None):
    im = (Image.open(path) if isinstance(path, str) else path).convert('RGBA' if mode == 'RGBA' else 'RGB')
    if max(im.size) > size: im = im.resize((size, round(size * im.size[1] / im.size[0])), Image.LANCZOS)
    if fn: im = fn(im)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=4); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()


def mhmat(path):
    m = {}
    for line in open(path, encoding='utf8', errors='replace'):
        p = line.split(None, 1)
        if len(p) == 2: m[p[0]] = p[1].strip()
    return {k: os.path.join(os.path.dirname(path), v) if k.endswith('Texture') else v for k, v in m.items()}


def joints(v):
    j = {'hip.L': joint(v, 'upperleg01.L', 'head'), 'hip.R': joint(v, 'upperleg01.R', 'head'), 'spine1': joint(v, 'spine04', 'head'), 'spine2': joint(v, 'spine03', 'head'), 'chest': joint(v, 'spine02', 'head'), 'neck': joint(v, 'neck01', 'head'), 'head': joint(v, 'head', 'head'), 'crown': joint(v, 'head', 'tail')}
    for s in ('.L', '.R'):
        for k, b, e in (('clav', 'clavicle', 'head'), ('sho', 'upperarm01', 'head'), ('elb', 'lowerarm01', 'head'), ('mid', 'lowerarm02', 'head'), ('wri', 'wrist', 'head'), ('knu', 'finger3-1', 'head'), ('knee', 'lowerleg01', 'head'), ('ank', 'foot', 'head'), ('ball', 'foot', 'tail')): j[k + s] = joint(v, b + s, e)
    skin = [i for f, g in zip(BASE_F, BASE_G) if g == 'body' for i in f[0]]; j['top'] = [0, v[skin, 1].max(), 0]; j['floor'] = [0, v[skin, 1].min(), 0]
    return {k: [round(float(x), 4) for x in p] for k, p in j.items()}


if __name__ == '__main__':
    from fighters_spec import SPEC
    out = {'bones': BONES}
    for name, make in SPEC.items(): out[name] = make(sys.modules[__name__], SRC, PACK)
    js = '// Generated by tools/build_fighters.py from MakeHuman CC0 assets. Do not edit by hand.\nwindow.FIGHTERS = ' + json.dumps(out, separators=(',', ':')) + ';\n'
    open(OUT, 'w').write(js); print('wrote', OUT, round(len(js) / 1e6, 1), 'MB')
