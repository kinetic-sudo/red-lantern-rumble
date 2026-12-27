"""Who the two fighters are: body shape, skin, hair and clothes. Read by build_fighters.py."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def common(B, targets):
    v = B.fists(B.morph(targets)); raw = B.morph(targets); j = B.joints(raw)
    for s in ('.L', '.R'):  # the back of the hand, away from the way the fingers curl
        a = B.joint(raw, f'finger3-1{s}', 'head'); d = B.joint(raw, f'finger3-1{s}', 'tail') - a; t = B.joint(raw, f'finger3-3{s}', 'tail') - a; d /= np.linalg.norm(d); t -= d * t.dot(d); j['back' + s] = [round(float(x), 4) for x in -t / np.linalg.norm(t)]
    return v, j


def faces(B, group): return [f for f, g in zip(B.BASE_F, B.BASE_G) if g == group]


def bone_share(B, names): return B.W[:, [B.BONES.index(n + s) for n in names for s in ('', '.L', '.R') if n + s in B.BONES]].sum(1)


def shell(B, v, fs, grow, smooth=0):
    """A second surface over some faces, pushed out by grow (a number or one per vertex)."""
    n = B.normals(v, B.tri([f for f in faces(B, 'body')]) if fs is None else B.tri(fs)); return v + n * (grow if np.isscalar(grow) else grow[:, None])


def subdivide(B, v, vt, fs, w, times=1):
    """Catmull-Clark, so coarse suits bend like cloth."""
    for _ in range(times):
        used = sorted({i for f, _ in fs for i in f}); E, FP, nf = {}, [], []; adjF = {i: [] for i in used}; adjE = {i: [] for i in used}
        V = list(v); WW = list(w); T = list(vt); fbase = len(V)
        for f, t in fs: FP.append(v[f].mean(0)); V.append(FP[-1]); WW.append(w[f].mean(0)); T.append(vt[t].mean(0)); k = len(FP) - 1; [adjF[i].append(k) for i in f]
        edges = {}
        for k, (f, t) in enumerate(fs):
            for a, b in zip(f, f[1:] + f[:1]): edges.setdefault((min(a, b), max(a, b)), []).append(k)
        for (a, b), ks in edges.items():
            E[(a, b)] = len(V); m = (v[a] + v[b]) / 2; V.append((m * 2 + FP[ks[0]] + FP[ks[1]]) / 4 if len(ks) == 2 else m); WW.append((w[a] + w[b]) / 2); adjE[a].append((b, len(ks))); adjE[b].append((a, len(ks)))
        for i in used:
            bd = [b for b, c in adjE[i] if c == 1]
            if bd: V[i] = v[i] * 0.75 + np.mean([v[b] for b in bd], 0) * 0.25
            else: n = len(adjE[i]); V[i] = (np.mean([FP[k] for k in adjF[i]], 0) + 2 * np.mean([(v[i] + v[b]) / 2 for b, _ in adjE[i]], 0) + (n - 3) * v[i]) / n
        te = {}
        for k, (f, t) in enumerate(fs):
            m = len(f); mids = []
            for q in range(m):
                a, b, ta, tb = f[q], f[(q + 1) % m], t[q], t[(q + 1) % m]; key = (min(ta, tb), max(ta, tb))
                if key not in te: te[key] = len(T); T.append((np.array(T[ta]) + np.array(T[tb])) / 2)
                mids.append((E[(min(a, b), max(a, b))], te[key]))
            c = fbase + k; tc = len(vt) + k
            for q in range(m): nf.append(([f[q], mids[q][0], c, mids[q - 1][0]], [t[q], mids[q][1], tc, mids[q - 1][1]]))
        v, w, vt, fs = np.array(V), np.array(WW), np.array(T), nf
    return v, vt, fs, w


def lum(im): return np.asarray(im.convert('L'), float) / 255


def tinted(color, gain=1.0, gamma=1.0, other=None, ao=None):
    """Recolour a garment, keeping its folds and seams. other: colour for its red parts."""
    c = np.array([int(color[i:i + 2], 16) for i in (1, 3, 5)], float)
    def fn(im):
        rgb = np.asarray(im.convert('RGB'), float) / 255; l = lum(im); on = l > 0.06; l = np.clip(l / max(np.median(l[on]), 1e-3) * 0.8 * gain, 0, 1.3) ** gamma; out = l[..., None] * c
        if other: o = np.array([int(other[i:i + 2], 16) for i in (1, 3, 5)], float); red = (rgb[..., 0] > rgb[..., 1] * 1.25) & (rgb[..., 0] > rgb[..., 2] * 1.1); out[red] = (l[..., None] * o)[red]
        if ao: a_ = lum(Image.open(ao).resize(im.size)); out *= (0.35 + 0.65 * a_)[..., None]
        r = Image.fromarray(np.clip(out, 0, 255).astype('uint8')); 
        if im.mode == 'RGBA': r.putalpha(im.getchannel('A'))
        return r
    return fn


def wear(B, PACK, folder, v, w, size=1024, keep=None, name=None, mat_file=None, tint=None, swell=None, fringe=None, **mat):
    """A garment from the pack, on this body."""
    d = os.path.join(PACK, folder); c = [f for f in os.listdir(d) if f.endswith('.mhclo')][0]; gv, gt, gf, gw, gone, m = B.mhclo(os.path.join(d, c), v, w); m = mat_file or m; M = B.mhmat(m) if m and os.path.exists(m) else {}
    if swell: c0 = np.array(swell[0]); gv = c0 + (gv - c0) * np.array(swell[1])  # fuller hair
    if fringe: y0, z0 = fringe; low = (gv[:, 1] < y0) & (gv[:, 2] > z0); k = np.clip((gv[low, 2] - z0) / 0.35, 0, 1); gv[low, 1] += (y0 - gv[low, 1]) * 0.5 * k  # keep the eyes clear
    n = B.normals(gv, B.tri(gf)); gf = [f for f in gf if keep(gv[f[0]].mean(0), gt[f[1]].mean(0), gw[f[0]].mean(0))] if keep else gf; r = B.pack(gv, gt, gf, gw, n)
    if 'diffuseTexture' in M: r['map'] = B.texture(M['diffuseTexture'], size, mode='RGBA' if 'cut' in mat else 'RGB', fn=tinted(ao=M.get('aomapTexture'), **tint) if tint else None)
    if 'normalmapTexture' in M: r['normal'] = B.texture(M['normalmapTexture'], size, 88)
    r.update(mat); return r


def body_part(B, v, w, keep, **k):
    full = faces(B, 'body'); fs = [f for f in full if keep(f[0])]; return B.pack(v, B.BASE_VT, fs, w, B.normals(v, B.tri(full)), B.cavity(v, full, **k))


def wrap(B, v, w, fs, grow, times=1, uv=6.0, bumps=None, band=None, **mat):
    """Cloth or metal formed over part of the body: grow(point) gives its thickness there."""
    if band: fs = [f for f in fs if v[f[0]][:, 1].min() < band[1] and v[f[0]][:, 1].max() > band[0]]  # a clean cut at the top and bottom
    n = B.normals(v, B.tri(fs)); used = sorted({i for f, _ in fs for i in f}); q = v.copy(); q[used] = v[used] + n[used] * np.array([grow(v[i], w[i]) for i in used])[:, None]
    q, t, f2, w2 = subdivide(B, q, B.BASE_VT * uv, fs, w, times)
    if bumps: m = B.normals(q, B.tri(f2)); q = q + m * np.array([bumps(p) for p in q])[:, None]
    if band: q[:, 1] = np.clip(q[:, 1], *band)
    r = B.pack(q, t, f2, w2); r.update(mat); return r


def head_bits(B, PACK, v, w, brow, eyes, hair, hair_tint, meshes, swell=None, fringe=None):
    meshes['eyes'] = wear(B, PACK, 'eyes/high-poly', v, w, 512, mat_file=f'{PACK}/eyes/materials/{eyes}.mhmat', kind='eye'); meshes['brows'] = wear(B, PACK, f'eyebrows/{brow}', v, w, 512, kind='hair', cut=0.35, color='#1a1216', double=True); meshes['lashes'] = wear(B, PACK, 'eyelashes/eyelashes01', v, w, 512, kind='hair', cut=0.3, color='#08060a', double=True)
    meshes['hair'] = wear(B, PACK, f'hair/{hair}', v, w, 1024, kind='hair', cut=0.3, double=True, tint=hair_tint, swell=swell, fringe=fringe)


SCOWL = {'expression/units/asian/eyebrows-left-down': 0.75, 'expression/units/asian/eyebrows-right-down': 0.75, 'expression/units/asian/nose-compression': 0.25, 'expression/units/asian/mouth-compression': 0.35, 'expression/units/asian/eye-left-slit': 0.25, 'expression/units/asian/eye-right-slit': 0.25}


def waves(a, f1, f2): return lambda p: a * (np.sin(p[1] * f1 + np.sin(p[0] * 2.1 + p[2] * 1.7) * 1.6) + 0.5 * np.sin(p[1] * f2 + p[0] * 5 - p[2] * 4))


def suzu(B, SRC, PACK):
    v, j = common(B, {'macrodetails/asian-female-young': 1, 'macrodetails/universal-female-young-maxmuscle-averageweight': 0.8, 'macrodetails/proportions/female-young-maxmuscle-averageweight-idealproportions': 0.7, 'cheek/l-cheek-bones-incr': 0.4, 'cheek/r-cheek-bones-incr': 0.4, **SCOWL})
    w = B.W; M = {}; ix = B.BONES.index; hands = bone_share(B, ['hand', 'fw', 'fa']); headw = bone_share(B, ['head', 'neck']); body = faces(B, 'body'); chestY = j['neck'][1]
    M['skin'] = body_part(B, v, w, lambda f: headw[f].mean() > 0.12 or hands[f].mean() > 0.4 or v[f][:, 1].mean() > chestY - 0.75 and hands[f].mean() < 0.01 and abs(v[f][:, 0].mean()) < 0.7, k=0.8); M['skin'].update(kind='skin', map=B.texture(f'{PACK}/skins/young_asian_female/young_lightskinned_female_diffuse3.png', 2048), grain=[34, 0.07])
    crop = j['spine1'][1] + 0.25; jean = lambda t: t[0] < 0.6 and t[1] < 0.45; sleeve = lambda q: q[[ix(n + s) for n in ('fw', 'hand') for s in ('.L', '.R')]].sum() < 0.3
    M['jacket'] = wear(B, PACK, 'clothes/male_casualsuit05', v, w, 1024, lambda p, t, q: not jean(t) and sleeve(q) and (p[1] > crop or q[[ix(n + s) for n in ('ua', 'fa') for s in ('.L', '.R')]].sum() > 0.3), kind='cloth', rough=0.55, double=True, bump=1.3, tint=dict(color='#ffb61a', other='#20254a', gain=1.05, gamma=0.8)); M['trousers'] = wear(B, PACK, 'clothes/male_casualsuit05', v, w, 1024, lambda p, t, q: jean(t), kind='cloth', double=True, bump=1.4, tint=dict(color='#e4e0ec', gain=1.05, gamma=0.7))
    M['top'] = wrap(B, v, w, [f for f in body if crop - 0.7 < v[f[0]][:, 1].mean() < crop + 1.3 and hands[f[0]].mean() < 0.01 and abs(v[f[0]][:, 0].mean()) < 1.6], lambda p, q: 0.03, 0, 9, kind='cloth', color='#1c2146', grain=[3, 0.4])
    M['shoes'] = wear(B, PACK, 'clothes/shoes05', v, w, 768, kind='leather', tint=dict(color='#e02a26', gain=1.1, gamma=0.8)); head_bits(B, PACK, v, w, 'eyebrow001', 'brown', 'short03', dict(color='#5c3f7c', gain=0.9, gamma=1.25), M, ((np.array(j['head']) + np.array(j['top'])) / 2 - [0, 1.2, 0], (1.02, 1.07, 1.0)), (B.joint(v, 'eye.L', 'head')[1] + 0.42, B.joint(v, 'eye.L', 'head')[2] - 0.55))
    M['wraps'] = wrap(B, v, w, [f for f in body if bone_share_of(w, ['fw', 'hand'], f[0], B) > 0.55], lambda p, q: 0.035, 0, 9, kind='cloth', color='#ece6da', rough=0.85, grain=[3, 0.5])
    ny = j['neck'][1]; M['scarf'] = wrap(B, v, w, [f for f in body if abs(v[f[0]][:, 0].mean()) < 0.95 and headw[f[0]].mean() < 1.01 and hands[f[0]].mean() < 0.01], lambda p, q: 0.30 - 0.3 * abs(p[1] - ny), 1, 7, waves(0.03, 9, 14), band=(ny - 0.4, ny + 0.36), kind='cloth', color='#0fb2a4', double=True, grain=[2, 0.4])
    return dict(height=2.62, fit=dict(guard=0.10, stance=0.17, sole=0.05), joints=j, meshes=M)


def bone_share_of(w, names, f, B): return w[f][:, [B.BONES.index(n + s) for n in names for s in ('.L', '.R')]].sum(1).mean()


def bearded(B, v, path):
    """Paint a short beard into the skin picture, where the jaw's faces lie on it."""
    m0 = B.joint(v, 'oris05', 'tail'); ch = B.joint(v, 'jaw', 'tail'); size = 2048; mask = Image.new('L', (size, size)); d = ImageDraw.Draw(mask); headw = bone_share(B, ['head'])
    for f, t in faces(B, 'body'):
        c = v[f].mean(0); lip = abs(c[1] - m0[1]) < 0.13 and abs(c[0]) < 0.28 and c[2] > m0[2] - 0.25
        side = abs(c[0]) > 0.42 and c[1] < m0[1] + 0.55 and c[2] > ch[2] - 1.15; jaw = c[1] < m0[1] + 0.02 and c[2] > ch[2] - 0.95; lipup = abs(c[0]) < 0.4 and m0[1] < c[1] < m0[1] + 0.3 and c[2] > m0[2] - 0.35
        if headw[f].mean() > 0.35 and not lip and (jaw or side and c[1] < m0[1] + 0.25 or lipup) and c[1] > ch[1] - 0.6: d.polygon([(B.BASE_VT[i][0] * size, (1 - B.BASE_VT[i][1]) * size) for i in t], 255)
    mask = np.asarray(mask.filter(ImageFilter.GaussianBlur(9)), float) / 255; rg = np.random.default_rng(4); hair = Image.fromarray((rg.random((size, size)) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.9)); hair = np.asarray(hair, float); hair = np.clip((hair - hair.mean()) / hair.std() * 0.28 + 0.8, 0, 1); a = np.clip(mask * hair * 0.96, 0, 1)[..., None]
    im = np.asarray(Image.open(path).convert('RGB').resize((size, size)), float) * np.array([0.93, 0.83, 0.76]); return Image.fromarray(np.clip(im * (1 - a) + np.array([26, 20, 20]) * a, 0, 255).astype('uint8'))


def tetsu(B, SRC, PACK):
    T = {'macrodetails/asian-male-young': 0.65, 'macrodetails/caucasian-male-young': 0.35, 'macrodetails/universal-male-young-maxmuscle-averageweight': 0.7, 'macrodetails/universal-male-young-maxmuscle-maxweight': 0.3, 'macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions': 0.8, 'torso/torso-muscle-pectoral-incr': 0.5, 'torso/torso-muscle-dorsi-incr': 0.6, 'torso/torso-vshape-incr': 0.6, 'chin/chin-prominent-incr': 0.4, 'chin/chin-width-incr': 0.4, 'head/head-square': 0.5, 'head/head-age-incr': 0.35, **SCOWL}
    for s in 'lr': T.update({f'armslegs/{s}-upperarm-shoulder-muscle-incr': 0.7, f'armslegs/{s}-upperarm-muscle-incr': 0.6, f'armslegs/{s}-lowerarm-muscle-incr': 0.6})
    v, j = common(B, T); w = B.W; M = {}; legs = bone_share(B, ['th', 'sh', 'foot', 'toe']); hips = bone_share(B, ['hips']); body = faces(B, 'body'); waist = j['spine1'][1]
    M['skin'] = body_part(B, v, w, lambda f: v[f][:, 1].mean() > waist - 0.9 and legs[f].mean() < 0.2 or bone_share_of(w, ['hand', 'fw', 'fa', 'ua'], f, B) > 0.3, k=1.25); M['skin'].update(kind='skin', map=B.texture(bearded(B, v, f'{PACK}/skins/middleage_asian_male/middleage_lightskinned_male_diffuse2.png'), 2048), grain=[34, 0.09])
    M['trousers'] = wear(B, PACK, 'clothes/male_worksuit01', v, w, 1024, lambda p, t, q: p[1] < waist - 0.05 and q[[B.BONES.index(n + s) for n in ('ua', 'fa', 'fw', 'hand') for s in ('.L', '.R')]].sum() < 0.05, kind='cloth', double=True, bump=1.5, tint=dict(color='#2f6b4c', gain=0.95, gamma=1.3)); M['boots'] = wear(B, PACK, 'clothes/shoes01', v, w, 768, kind='leather', bump=1.2, tint=dict(color='#6a4030', gain=0.9, gamma=1.1))
    head_bits(B, PACK, v, w, 'eyebrow009', 'brown', 'short04', dict(color='#2c2830', gain=1.0, gamma=1.1), M); tights = faces(B, 'helper-tights')
    M['sash'] = wrap(B, v, w, [f for f in tights if bone_share_of(w, ['hand', 'fw', 'fa'], f[0], B) < 0.05], lambda p, q: 0.26, 2, 7, waves(0.05, 17, 29), band=(waist - 1.15, waist + 0.1), kind='cloth', color='#b81f28', double=True, grain=[2, 0.4])
    E = {s: (np.array(j['elb' + s]), np.array(j['wri' + s])) for s in ('.L', '.R')}
    def along(p): a, b = E['.L' if p[0] > 0 else '.R']; d = b - a; return (p - a).dot(d) / d.dot(d)
    def plate(p, q): t = along(p); return 0.17 + 0.09 * np.exp(-((t - 0.32) / 0.05) ** 2) + 0.08 * np.exp(-((t - 0.66) / 0.04) ** 2) + 0.10 * np.exp(-((t - 0.96) / 0.05) ** 2) + (0.05 if t > 1.08 else 0)
    M['gauntlets'] = wrap(B, v, w, [f for f in body if bone_share_of(w, ['fa', 'fw', 'hand'], f[0], B) > 0.6 and along(v[f[0]].mean(0)) > 0.24], plate, 1, 5, kind='steel', double=True)
    return dict(height=2.95, fit=dict(guard=0.16, stance=0.24, sole=0.05), joints=j, meshes=M)


SPEC = {'suzu': suzu, 'tetsu': tetsu}
