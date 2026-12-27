// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is blocking a heavy and punishing it satisfying enough to want a rematch?
// Date: 2026-12-27
// The cinematic look: the alley and both fighters in 3D, drawn by three.js under the 2D canvas that
// keeps the words, bars and ink. It only reads the fight (poses, positions, flares); it never changes it.
// One world unit is 100 stage pixels. The plane z = 0 lands exactly on the 1280 x 720 stage.
'use strict';
window.makeStreet = function (canvas) {
  const view = { x: 0, z: 1, wx: 0, wz: 1, t: 0 }, low = () => -(0.8 - 0.1 * (view.z - 1)) / view.z; // the part of the stage on screen: it closes in when the fighters do
  const drop = () => 1.9 * (1 - 1 / view.z); // the lanterns come down with the closer picture, so the warning flare is always in it
  const X = px => (px - 640) / 100, Y = py => (GY - py) / 100, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  let sd = 9041; const rnd = (a = 0, b = 1) => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), sd | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return a + (b - a) * (((t ^ (t >>> 14)) >>> 0) / 4294967296); };
  const pick = a => a[Math.floor(rnd(0, a.length))];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#150c2c'); scene.fog = new THREE.FogExp2('#1d0f33', 0.026);
  const U = { time: { value: 0 }, flare: { value: 0 } };

  // ---- Textures: colour, bumps, roughness and metal, all made here from tiling noise --------------------
  const N = 256;
  function noiseField(cells, octaves) {
    const out = new Float32Array(N * N); let amp = 1, sum = 0;
    for (let o = 0; o < octaves; o++) {
      const c = cells << o, g = Float32Array.from({ length: c * c }, () => rnd());
      for (let y = 0; y < N; y++) { const fy = y / N * c, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), r0 = y0 * c, r1 = ((y0 + 1) % c) * c;
        for (let x = 0; x < N; x++) { const fx = x / N * c, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % c, a = g[r0 + x0] + (g[r0 + x1] - g[r0 + x0]) * sx, b = g[r1 + x0] + (g[r1 + x1] - g[r1 + x0]) * sx; out[y * N + x] += (a + (b - a) * sy) * amp; } }
      sum += amp; amp *= 0.5;
    }
    for (let i = 0; i < out.length; i++) out[i] = clamp((out[i] / sum - 0.5) * 1.7 + 0.5); return out;
  }
  const big = noiseField(4, 5), mid = noiseField(8, 4), fine = noiseField(32, 3), grit = noiseField(128, 1);
  function strokes(n, len, wide) { // scratches and scuffs, on a tiling mask
    const m = new Float32Array(N * N); for (let k = 0; k < n; k++) { let x = rnd(0, N), y = rnd(0, N); const a = rnd(-0.6, 0.6) + (rnd() < 0.3 ? 1.5 : 0), l = rnd(len * 0.3, len), v = rnd(0.4, 1); for (let i = 0; i < l; i++) { x += Math.cos(a); y += Math.sin(a); for (let w = 0; w < wide; w++) m[((y + w) & (N - 1)) * N + (x & (N - 1))] = v; } } return m;
  }
  const lerp = (a, b, t) => a + (b - a) * t, mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  function pbr(bump, fn) { // fn(index, x, y) gives [height, [r, g, b], roughness, metal]
    const H = new Float32Array(N * N), col = new Uint8Array(N * N * 4), nor = new Uint8Array(N * N * 4), orm = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++) { const [h, c, r, m] = fn(i, i % N, (i / N) | 0); H[i] = h; col[i * 4] = c[0]; col[i * 4 + 1] = c[1]; col[i * 4 + 2] = c[2]; col[i * 4 + 3] = 255; orm[i * 4] = 255; orm[i * 4 + 1] = clamp(r) * 255; orm[i * 4 + 2] = clamp(m) * 255; orm[i * 4 + 3] = 255; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const at = (a, b) => H[((b + N) % N) * N + ((a + N) % N)], dx = (at(x - 1, y) - at(x + 1, y)) * bump, dy = (at(x, y - 1) - at(x, y + 1)) * bump, l = 1 / Math.hypot(dx, dy, 1), i = (y * N + x) * 4; nor[i] = (dx * l * 0.5 + 0.5) * 255; nor[i + 1] = (dy * l * 0.5 + 0.5) * 255; nor[i + 2] = (l * 0.5 + 0.5) * 255; nor[i + 3] = 255; }
    const tex = (d, srgb) => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    return { map: tex(col, true), normalMap: tex(nor), roughnessMap: tex(orm) };
  }
  const grey = v => [v, v, v], scr = strokes(90, 60, 1), scuff = strokes(26, 26, 3);
  const TX = {
    brick: pbr(5, i => { const v = 165 + big[i] * 60 + (grit[i] - 0.5) * 55, soot = step(0.55, 0.85, mid[i]); return [fine[i] * 0.7 + grit[i] * 0.3 - soot * 0.2, mixc(grey(v), [70, 58, 74], soot * 0.75), 0.62 + fine[i] * 0.35 - soot * 0.2, 0]; }),
    plaster: pbr(3, i => { const s = step(0.5, 0.8, big[i]); return [mid[i] * 0.5 + grit[i] * 0.2, mixc(grey(205 + fine[i] * 40), [92, 78, 96], s * 0.7), 0.55 + mid[i] * 0.4, 0]; }),
    rust: pbr(5, i => { const r = step(0.42, 0.62, big[i] * 0.65 + fine[i] * 0.35), paint = grey(200 + grit[i] * 30 - scr[i] * 40); return [r * 0.5 * (0.5 + grit[i]) + (1 - r) * 0.35, mixc(paint, mixc([112, 46, 20], [196, 96, 38], fine[i]), r), 0.3 + r * 0.6, (1 - r) * 0.85]; }),
    wood: pbr(4, (i, x, y) => { const g = 0.5 + 0.5 * Math.sin(y * 0.5 + big[i] * 14); return [g * 0.6 + grit[i] * 0.25, grey(135 + g * 70 + fine[i] * 40), 0.5 + g * 0.3, 0]; }),
    road: pbr(5, i => { const s = grit[i]; return [s * 0.75 + fine[i] * 0.4, grey(62 + s * 62 + mid[i] * 34), 0.62 + s * 0.25, 0]; }),
    skin: pbr(1.6, i => { const graze = scuff[i] * step(0.45, 0.7, mid[i]), dirt = step(0.6, 0.86, big[i]), blush = step(0.55, 0.9, mid[i]); return [fine[i] * 0.4 + grit[i] * 0.22 - graze * 0.35, mixc(mixc(mixc([250, 246, 242], [246, 206, 194], blush * 0.6), [120, 92, 84], dirt * 0.5), [176, 62, 54], graze * 0.7), 0.36 + fine[i] * 0.22 + dirt * 0.2, 0]; }),
    cloth: pbr(2.6, (i, x, y) => { const w = (Math.sin(x * PI / 2) * Math.sin(y * PI / 2)) * 0.5 + 0.5, mud = step(0.5, 0.95, big[i]), worn = scuff[i] * 0.6; return [w * 0.45 + mid[i] * 0.9, mixc(mixc(grey(216 + w * 20 + fine[i] * 18), [120, 100, 92], mud * 0.5), [255, 252, 246], worn * 0.35), 0.6 + w * 0.12 - mud * 0.12, 0]; }),
    leather: pbr(4, i => { const c = Math.abs(mid[i] - 0.5) < 0.03 ? 1 : 0; return [fine[i] * 0.5 - c * 0.4, mixc(grey(205 + fine[i] * 45), [80, 66, 62], Math.max(c * 0.6, step(0.6, 0.85, big[i]) * 0.6)), 0.38 + fine[i] * 0.3 + c * 0.2, 0]; }),
    steel: pbr(3.4, i => { const r = step(0.56, 0.72, big[i] * 0.72 + fine[i] * 0.28), s = scr[i]; return [mid[i] * 0.35 - s * 0.4 + r * 0.3 * grit[i], mixc(mixc([176, 188, 206], [238, 244, 252], s), mixc([104, 44, 22], [184, 92, 42], fine[i]), r), 0.27 + fine[i] * 0.14 + r * 0.5 - s * 0.08, 1 - r * 0.85]; }),
    hair: pbr(4, (i, x) => { const s = 0.5 + 0.5 * Math.sin(x * 0.9 + mid[i] * 9); return [s, grey(150 + s * 100), 0.34 + s * 0.2, 0]; }),
  };
  const FN = {}; function finer(tex, k) { return FN[tex + k] || (FN[tex + k] = Object.fromEntries(Object.entries(TX[tex]).map(([n, t]) => { const c = t.clone(); c.repeat.set(k, k); c.needsUpdate = true; return [n, c]; }))); }
  const FINE = { skin: [1, 0.35], cloth: [3, 0.3], hair: [1.5, 0.35], leather: [1.5, 0.5], steel: [1, 0.55] };
  function mat(tex, color, o = {}) {
    const t = o.fine ? finer(tex, o.fine) : TX[tex], ns = o.bump; o = { ...o }; delete o.fine; delete o.bump; if (ns) o.normalScale = new THREE.Vector2(ns, ns); const m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, metalnessMap: t.roughnessMap, color, roughness: 1, metalness: 1, ...o }); return m;
  }
  function vary(m, k) { // every copy reads its own patch of the texture
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec2 patchUv = uv * ${k.toFixed(2)} + instanceMatrix[3].xy * vec2(.371, .533) + instanceMatrix[3].z * .217;
        vMapUv = patchUv; vNormalMapUv = patchUv; vRoughnessMapUv = patchUv; vMetalnessMapUv = patchUv;
      #endif`); }; m.customProgramCacheKey = () => 'vary' + k; return m;
  }
  const lit = (o = {}) => new THREE.MeshBasicMaterial(o), hdr = (c, k) => new THREE.Color(c).multiplyScalar(k);
  function sheet(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

  // ---- Copies: every repeated thing in the street is one shape drawn many times ------------------------------
  const batches = new Map(), O = new THREE.Object3D(), COL = new THREE.Color(); let copies = 0;
  function put(name, g, m, x, y, z, sx, sy, sz, color = '#ffffff', k = 1, rx = 0, ry = 0, rz = 0) {
    let b = batches.get(name); if (!b) batches.set(name, b = { g, m, M: [], C: [] });
    O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.set(sx, sy, sz); O.updateMatrix(); b.M.push(O.matrix.clone()); COL.set(color).multiplyScalar(k); b.C.push(COL.r, COL.g, COL.b); return b.M.length - 1;
  }
  const built = {};
  function flush() { for (const [n, b] of batches) { const q = new THREE.InstancedMesh(b.g, b.m, b.M.length); b.M.forEach((M, i) => q.setMatrixAt(i, M)); q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(b.C), 3); scene.add(q); built[n] = q; copies += b.M.length; } }
  const BOX = new THREE.BoxGeometry(1, 1, 1), PLANE = new THREE.PlaneGeometry(1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 10), BALL = new THREE.SphereGeometry(0.5, 14, 10);
  const lathe = (pts, n = 18) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);
  const M = {
    brick: vary(mat('brick', '#ffffff'), 0.35), plaster: vary(mat('plaster', '#ffffff'), 0.8), rust: vary(mat('rust', '#ffffff'), 0.6), wood: vary(mat('wood', '#ffffff'), 0.7), cloth: vary(mat('cloth', '#ffffff', { side: THREE.DoubleSide }), 0.8), glow: lit(), dark: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 }),
  };
  const brick = (x, y, z, sx, sy, sz, c, ry = 0) => put('brick', BOX, M.brick, x, y, z, sx, sy, sz, c, 1, 0, ry), slab = (x, y, z, sx, sy, sz, c, ry = 0) => put('plaster', BOX, M.plaster, x, y, z, sx, sy, sz, c, 1, 0, ry), iron = (x, y, z, sx, sy, sz, c = '#8a8fb0', rz = 0) => put('iron', BOX, M.rust, x, y, z, sx, sy, sz, c, 1, 0, 0, rz), pipe = (x, y, z, r, h, c = '#8a8fb0', rx = 0, rz = 0) => put('pipe', CYL, M.rust, x, y, z, r, h, r, c, 1, rx, 0, rz), plank = (x, y, z, sx, sy, sz, c, rz = 0) => put('wood', BOX, M.wood, x, y, z, sx, sy, sz, c, 1, 0, 0, rz);
  const glow = (x, y, z, sx, sy, c, k, ry = 0) => put('glow', PLANE, M.glow, x, y, z, sx, sy, 1, c, k, 0, ry), shade = (x, y, z, sx, sy, sz, c) => put('dark', BOX, M.dark, x, y, z, sx, sy, sz, c);
  const BRICKS = ['#8c4038', '#7a3634', '#9c4c3c', '#6b3038', '#84443e', '#a35a46'], HOLES = [];
  function brickWall(x0, x1, y0, y1, z, side = 0) { // side 0 faces the camera; +1 and -1 run down the alley
    const bw = 0.44, bh = 0.155; let row = 0;
    for (let y = y0 + bh / 2; y < y1; y += bh, row++) for (let q = x0 + (row % 2 ? 0 : bw / 2); q < x1; q += bw) {
      if (HOLES.some(h => h.side === side && q > h[0] - 0.12 && q < h[1] + 0.12 && y > h[2] && y < h[3])) continue; const d = rnd(0, 0.035), w = bw - 0.03;
      if (side) brick(side * (z - d) , y, -q, 0.2, bh - 0.025, w, pick(BRICKS)); else brick(q, y, z + d, w, bh - 0.025, 0.2, pick(BRICKS));
    }
  }
  const hole = (side, a, b, c, d) => HOLES.push(Object.assign([a, b, c, d], { side }));
  // neon signs: invented strokes, never real letters
  const signTex = Array.from({ length: 6 }, (_, k) => sheet(96, 256, c => { fxSeed = 11 + k * 37; c.fillStyle = '#0a0814'; c.fillRect(0, 0, 96, 256); c.lineCap = 'round'; c.shadowColor = '#fff'; c.shadowBlur = 8; c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(8, 8, 80, 240); c.lineWidth = 7; for (let i = 0; i < 4; i++) glyph(c, 48, 44 + i * 56, 22); }));
  const signMat = signTex.map(map => lit({ map })), NEON = ['#ff3f8e', '#25e0e8', '#ffb02e', '#ff4a38', '#7a6bff', '#38f0a0'];
  function sign(x, y, z, w, h, ry, k = 2.4) { const n = Math.floor(rnd(0, 6)), c = pick(NEON), s = Math.sin(ry), q = Math.cos(ry); put('dark', BOX, M.dark, x - s * 0.07, y, z - q * 0.07, w + 0.12, h + 0.12, 0.12, '#141226', 1, 0, ry); put('sign' + n, PLANE, signMat[n], x, y, z, w, h, 1, c, k, 0, ry); }
  function windowAt(x, y, z, w, h, ry, on, c) { // frame, panes, sill
    const s = Math.sin(ry), q = Math.cos(ry), at = (u, v, d, a, b, e, col) => put('frame', BOX, M.dark, x + u * q + d * s, y + v, z - u * s + d * q, a, b, e, col, 1, 0, ry);
    glow(x, y, z, w, h, on ? c : '#232a55', on ? rnd(0.7, 1.3) : 0.22, ry); at(0, h / 2, 0.05, w + 0.14, 0.08, 0.14, '#2a2540'); at(0, -h / 2, 0.08, w + 0.24, 0.09, 0.24, '#4a4260'); for (const u of [-w / 2, 0, w / 2]) at(u, 0, 0.04, 0.06, h, 0.1, '#2a2540'); at(0, h * 0.1, 0.04, w, 0.05, 0.08, '#2a2540');
    if (on && rnd() < 0.5) at(rnd(-w * 0.3, w * 0.3), -h * 0.22, 0.015, w * 0.24, h * 0.5, 0.01, '#31182c');
  }

  // ---- The street --------------------------------------------------------------------------------------------
  const FZ = -4.6, AW = 3.7; // the front walls, and half the width of the alley behind
  // left corner: the noodle bar
  hole(0, -12.4, -4.5, 0, 3.75); for (const x of [-8.9, -7.2, -5.4]) hole(0, x - 0.55, x + 0.55, 4.7, 6.2);
  hole(0, 5, 12.4, 0, 3.8); for (const x of [5.3, 7.2, 9.1]) hole(0, x - 0.55, x + 0.55, 4.7, 6.2);
  slab(-8.6, 4.6, FZ - 0.3, 9.6, 9.2, 0.3, '#3a3050'); slab(8.6, 4.6, FZ - 0.3, 9.6, 9.2, 0.3, '#3a3050');
  brickWall(-12.6, -AW, 0, 8.4, FZ); brickWall(AW, 12.6, 0, 8.4, FZ);
  [-8.9, -7.2, -5.4].forEach((x, i) => windowAt(x, 5.4, FZ + 0.02, 1, 1.4, 0, i !== 1, '#ffb45a')); [5.3, 7.2, 9.1].forEach((x, i) => windowAt(x, 5.4, FZ + 0.02, 1, 1.4, 0, i === 1, '#7ff0e0'));
  glow(-8.4, 2.55, FZ + 0.03, 7.7, 1.7, '#ff8a30', 0.62); for (let i = 0; i < 3; i++) plank(-8.4, 2 + i * 0.5, FZ + 0.14, 7.7, 0.05, 0.26, '#6a3a24');
  for (let j = 0; j < 3; j++) for (let i = 0; i < 40; i++) { const h = rnd(0.16, 0.36); if (rnd() < 0.86) put('bottle', CYL, M.dark, -12.1 + i * 0.19, 2.03 + j * 0.5 + h / 2, FZ + 0.15, 0.11, h, 0.11, pick(['#1f7a70', '#8c2c3c', '#e6d4b0', '#3c3780', '#b86a24', '#274f8c'])); }
  plank(-8.4, 1.42, FZ + 0.62, 7.9, 0.14, 0.95, '#9a5234'); for (let x = -12.3; x < -4.6; x += 0.3) plank(x, 0.68, FZ + 0.72, 0.27, 1.36, 0.1, pick(['#6a3424', '#75402a', '#5c2c22']));
  for (let i = 0; i < 9; i++) { const x = -11.8 + i * 0.86; put('bowl', lathe([[0, 0], [0.12, 0], [0.24, 0.17], [0.22, 0.17], [0, 0.09]]), M.dark, x, 1.5, FZ + 0.8, 1, 1, 1, pick(['#e9dcc4', '#b03a34', '#2f6f86'])); pipe(x + 0.3, 0.42, FZ + 1.5, 0.07, 0.8); put('stool', CYL, M.cloth, x + 0.3, 0.86, FZ + 1.5, 0.44, 0.12, 0.44, '#b8323a'); }
  for (let i = 0; i < 54; i++) put('awning', BOX, M.cloth, -12.4 + i * 0.148, 3.5, FZ + 0.72, 0.146, 0.035, 1.62, i % 4 < 2 ? '#c42f3a' : '#efe0c4', 1, 0.36); for (let i = 0; i < 54; i++) put('awning', BOX, M.cloth, -12.4 + i * 0.148, 3.12, FZ + 1.47, 0.146, 0.24, 0.02, i % 4 < 2 ? '#a82632' : '#dccdae');
  for (let i = 0; i < 9; i++) put('awning', BOX, M.cloth, -11.95 + i * 0.86, 2.85, FZ + 0.72, 0.76, 0.58, 0.02, '#a32631', 1, 0, 0, rnd(-0.02, 0.02));
  // right corner: the shuttered arcade, its neon cat and the drinks machine
  for (let i = 0; i < 26; i++) iron(8.9, 0.09 + i * 0.128, FZ + 0.1 + (i % 2) * 0.02, 5.3, 0.115, 0.08, '#7d84b4'); iron(8.9, 3.48, FZ + 0.2, 5.6, 0.42, 0.5, '#5a5578'); for (const x of [6.18, 11.6]) iron(x, 1.7, FZ + 0.16, 0.14, 3.4, 0.2, '#5a5578');
  shade(5.35, 1.3, FZ + 0.5, 1.14, 2.6, 0.9, '#0f8f86'); glow(5.2, 1.66, FZ + 0.96, 0.74, 1.4, '#b8f4ea', 0.95); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) put('can', CYL, M.dark, 4.92 + i * 0.14, 1.18 + j * 0.33, FZ + 1.02, 0.1, 0.22, 0.1, pick(['#e23a34', '#f2b824', '#2c58d0', '#27a868'])); glow(5.74, 1.7, FZ + 0.96, 0.16, 0.5, '#ff5a48', 2.4); shade(5.2, 0.5, FZ + 0.96, 0.74, 0.3, 0.04, '#06282c');
  const tube = (pts, r, c, k, closed) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), closed, 'catmullrom', 0.5), pts.length * 8, r, 6, closed), lit({ color: hdr(c, k) })); scene.add(m); return m; };
  const CZ = FZ + 0.34, cx = 8.35, cy = 1.95, cat = [[-0.95, -0.55], [-0.98, 0.2], [-0.82, 0.98], [-0.36, 0.55], [0.36, 0.55], [0.82, 0.98], [0.98, 0.2], [0.95, -0.55], [0.5, -0.92], [-0.5, -0.92]]; tube(cat.map(p => [cx + p[0], cy + p[1], CZ]), 0.035, '#ff3f8e', 4.5, true);
  for (const s of [-1, 1]) { tube([[cx + s * 0.55, cy + 0.02, CZ], [cx + s * 0.4, cy + 0.16, CZ], [cx + s * 0.24, cy + 0.02, CZ]], 0.028, '#7ff4ff', 4); for (const d of [0.08, -0.12]) tube([[cx + s * 0.5, cy - 0.38 + d * 0.4, CZ], [cx + s * 0.9, cy - 0.34 + d, CZ], [cx + s * 1.3, cy - 0.32 + d * 1.6, CZ]], 0.016, '#ff9cc8', 3); } tube([[cx - 0.2, cy - 0.34, CZ], [cx - 0.1, cy - 0.46, CZ], [cx, cy - 0.34, CZ], [cx + 0.1, cy - 0.46, CZ], [cx + 0.2, cy - 0.34, CZ]], 0.022, '#ff9cc8', 3.5);
  const wide = lit({ map: sheet(512, 64, c => { fxSeed = 99; c.fillStyle = '#0a0814'; c.fillRect(0, 0, 512, 64); c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 9; i++) glyph(c, 40 + i * 54, 32, 18); }) });
  shade(8.9, 4.02, FZ + 0.22, 5.4, 0.6, 0.3, '#17122e'); put('wide', PLANE, wide, 8.9, 4.02, FZ + 0.39, 5.2, 0.5, 1, '#ffd23c', 2.2); shade(-8.4, 4.1, FZ + 0.22, 7.4, 0.56, 0.3, '#17122e'); put('wide', PLANE, wide, -8.4, 4.1, FZ + 0.39, 7, 0.46, 1, '#ff5a3c', 2.2);
  sign(-4.05, 5.5, FZ + 0.75, 0.72, 2.3, 0, 2.8); sign(4.1, 5.35, FZ + 0.75, 0.72, 2.2, 0, 2.8);
  for (const [x, y] of [[-6.3, 7.1], [6.2, 7], [9.9, 6.9]]) { iron(x, y, FZ + 0.35, 0.9, 0.62, 0.5, '#9a9cc0'); put('fan', CYL, M.dark, x, y, FZ + 0.61, 0.46, 0.03, 0.46, '#17152a', 1, PI / 2); } for (const x of [-10.2, -4.9, 4.45, 6.35, 10.6]) pipe(x, 6, FZ + 0.25, 0.13, 4.6, '#7a6f8e');
  // the alley going back, both sides
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) hole(s, 5.3 + k * 2.6, 6.9 + k * 2.6, 0, 2.5); for (let k = 0; k < 3; k++) hole(s, 5.4 + k * 2.6, 6.6 + k * 2.6, 3.7, 5.2);
    slab(s * (AW + 0.32), 5, -33, 0.3, 11, 57, '#3b3150'); brickWall(4.7, 13, 0, 8, AW, s);
    for (let z = 13; z < 58; z += 1.02) for (let y = 0.3; y < 9; y += 0.6) slab(s * (AW + 0.1 - rnd(0, 0.05)), y, -z, 0.2, 0.56, 0.98, pick(['#5c4260', '#4c3a5c', '#6a4656', '#51405e']));
    for (let k = 0; k < 20; k++) {
      const z = -6.1 - k * 2.6, w = s * (AW - 0.02), ry = -s * PI / 2, c = pick(['#ff9d45', '#ffc46a', '#ff6f52', '#62e4da', '#ff9d45']);
      glow(w, 1.25, z, 1.6, 2.3, c, rnd(0.7, 1.7), ry); for (let i = 0; i < 5; i++) put('frame', BOX, M.dark, s * (AW - 0.06), 1.25, z - 0.8 + i * 0.4, 0.05, 2.4, 0.05, '#2a1c2c'); put('frame', BOX, M.dark, s * (AW - 0.06), 2.44, z, 0.12, 0.1, 1.8, '#2a1c2c');
      for (let i = 0; i < 10; i++) put('awning', BOX, M.cloth, s * (AW - 0.42), 2.72, z - 0.82 + i * 0.18, 0.9, 0.03, 0.17, i % 2 ? pick(['#b02c38', '#1f6f74']) : '#ddcdb0', 1, 0, 0, s * 0.32);
      for (let j = 0; j < 3; j++) windowAt(w, 4.4 + j * 1.9, z, 1.1, 1.3, ry, rnd() < 0.62, pick(['#ffb45a', '#ffd08a', '#ff8a5a', '#74e6dc']));
      sign(s * (AW - 0.55), 3.9 + rnd(0, 2.2), z + 1.3, 0.62, rnd(1.4, 2.4), 0, 2.2); if (rnd() < 0.6) sign(s * (AW - 0.12), 3.25, z, 1.5, 0.5, ry, 1.8);
      iron(s * (AW - 0.3), 6.2 + rnd(-0.5, 1), z + 1.25, 0.5, 0.5, 0.8, '#9094b8'); pipe(s * (AW - 0.12), 4.5, z + 1.25 + rnd(-0.2, 0.2), 0.1, 9, '#6f6684');
      if (rnd() < 0.75) for (let i = 0; i < 3; i++) plank(s * (AW - 0.45 - rnd(0, 0.2)), 0.2 + i * 0.36, z + 1.25, 0.5, 0.34, 0.5, pick(['#7a4a2c', '#8c5a34', '#5e3a2a']));
    }
  }
  for (let i = 0; i < 90; i++) { put('kerb', BOX, M.plaster, -12.5 + i * 0.28, 0.05, FZ + 2.05, 0.265, 0.12, 0.3, pick(['#8a86a4', '#7a7694', '#969ab4'])); } for (const s of [-1, 1]) for (let i = 0; i < 80; i++) put('kerb', BOX, M.plaster, s * (AW - 0.85), 0.05, FZ - i * 0.62, 0.2, 0.12, 0.6, '#77738f');
  slab(-8.2, 0.02, FZ + 1, 9, 0.07, 2, '#5a5674'); slab(8.2, 0.02, FZ + 1, 9, 0.07, 2, '#5a5674');
  // the gate, and the city past it
  for (const x of [-2.3, 2.3]) put('gate', CYL, M.wood, x, 2.2, -21, 0.4, 4.6, 0.4, '#c8323a'); put('wood', BOX, M.wood, 0, 4.7, -21, 6.6, 0.32, 0.55, '#c8323a'); put('wood', BOX, M.wood, 0, 3.8, -21, 5, 0.24, 0.32, '#a82a34');
  const towerTex = sheet(128, 256, c => { c.fillStyle = '#0c0a20'; c.fillRect(0, 0, 128, 256); for (let y = 4; y < 252; y += 9) for (let x = 4; x < 124; x += 9) if (rnd() < 0.36) { c.fillStyle = pick(['#ffc46a', '#ff9a5a', '#8fd8ff', '#ffe0a0', '#ff7ab0']); c.globalAlpha = rnd(0.35, 1); c.fillRect(x, y, 5, 5); } }), towerM = lit({ map: towerTex, fog: false });
  for (let i = 0; i < 46; i++) { const z = rnd(-105, -66), h = rnd(9, 30); put('tower', BOX, towerM, rnd(-34, 34), h / 2, z, rnd(3, 6), h, 3, blend('#6a5a9a', '#c05a8a', rnd()), 0.55); }
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(190, 90), lit({ fog: false, map: sheet(8, 256, c => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#0a0a24'); g.addColorStop(0.45, '#251650'); g.addColorStop(0.72, '#7a2a62'); g.addColorStop(0.82, '#e0684a'); g.addColorStop(1, '#e0684a'); c.fillStyle = g; c.fillRect(0, 0, 8, 256); }) })); sky.position.set(0, 28, -112); scene.add(sky);
  // cables and lanterns
  function cable(a, b, sag, n = 14) { let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * PI) * sag, lerp(a[2], b[2], t)], d = V3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), L = d.length(); O.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); const e = O.rotation; put('cable', CYL, M.dark, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, 0.028, L, 0.028, '#0c0a16', 1, e.x, e.y, e.z); p = q; } }
  for (let i = 0; i < 9; i++) cable([-12, rnd(6.4, 8), FZ + rnd(0.4, 1.4)], [12, rnd(6.2, 8), FZ + rnd(0.4, 1.4)], rnd(0.5, 1.4), 26);
  const LZ = -1.5, paper = lit({ map: sheet(64, 128, c => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#7a1410'); g.addColorStop(0.5, '#ffb060'); g.addColorStop(0.62, '#ffc070'); g.addColorStop(1, '#8a1a12'); c.fillStyle = g; c.fillRect(0, 0, 64, 128); c.strokeStyle = 'rgba(70,6,6,.75)'; c.lineWidth = 2.5; for (let y = 8; y < 128; y += 11) { c.beginPath(); c.moveTo(0, y); c.lineTo(64, y); c.stroke(); } }) });
  const LAMP = lathe([[0.15, -0.36], [0.27, -0.27], [0.35, -0.1], [0.36, 0.06], [0.3, 0.23], [0.15, 0.36]], 20), CAPS = THREE.mergeGeometries([new THREE.CylinderGeometry(0.17, 0.17, 0.08, 14).translate(0, 0.38, 0), new THREE.CylinderGeometry(0.17, 0.17, 0.08, 14).translate(0, -0.38, 0), new THREE.CylinderGeometry(0.045, 0.02, 0.3, 6).translate(0, -0.56, 0)]);
  const lampId = alley.lamps.map(l => put('lamp', LAMP, paper, X(l.x), Y(l.y) - 0.7, LZ, 1, 1, 1, '#ff6a40', 1.9)); alley.lamps.forEach((l, i) => put('caps', CAPS, M.dark, 0, 0, 0, 1, 1, 1, '#1a1018'));
  { let p = [-13, Y(96), LZ]; for (const l of alley.lamps) { const q = [X(l.x), Y(l.y) - drop(), LZ]; cable(p, q, 0.12, 6); p = q; } cable(p, [13, Y(96), LZ], 0.12, 6); }
  for (let k = 0; k < 17; k++) { const z = -7 - k * 2.9, y = 5.4 + (k % 3) * 0.5; cable([-AW, y, z], [AW, y, z], 0.7, 12); for (let i = 1; i < 9; i++) { const t = i / 9, x = lerp(-AW, AW, t), v = y - Math.sin(t * PI) * 0.7 - 0.42; put('lamp', LAMP, paper, x, v, z, 0.72, 0.72, 0.72, pick(['#ff6a40', '#ff6a40', '#ffa24a']), 1.3); put('caps', CAPS, M.dark, x, v, z, 0.72, 0.72, 0.72, '#1a1018'); } }
  // the crowd, under umbrellas
  const crowd = [], BODY3 = THREE.mergeGeometries([lathe([[0, 0.42], [0.25, 0.43], [0.22, 0.75], [0.27, 1.0], [0.24, 1.1], [0.09, 1.17], [0.07, 1.25]], 12).scale(1, 1, 0.62), ...[-1, 1].flatMap(s => [new THREE.CapsuleGeometry(0.075, 0.42, 3, 8).translate(s * 0.1, 0.26, 0), new THREE.CapsuleGeometry(0.06, 0.46, 3, 8).rotateZ(s * 0.13).translate(s * 0.29, 0.8, 0.03)])]), BROLLY = lathe([[0.62, 0], [0.54, 0.13], [0.36, 0.25], [0.12, 0.33], [0, 0.35]], 9);
  for (let i = 0; i < 34; i++) { const x = (i % 2 ? 1 : -1) * rnd(0.4, 3.1), z = -5.9 - rnd(0, 1) ** 1.5 * 13, s = rnd(1.05, 1.28), u = rnd() < 0.62; crowd.push({ x, z, s, u, p: rnd(0, 6), at: put('body', BODY3, M.cloth, x, 0, z, s, s, s, pick(['#26223e', '#33203a', '#1f2c44', '#40283a'])), head: put('head', BALL, M.dark, x, 1.36 * s, z, 0.27, 0.33, 0.29, pick(['#5a3a3a', '#6a4438', '#4a3034'])), cap: u ? put('brolly', BROLLY, M.cloth, x, 1.62 * s, z, 1.1, 1.1, 1.1, pick(['#7a2440', '#1f4a7a', '#7a4a1c', '#2a5a54', '#5a2a70'])) : -1 }); }
  flush();

  // ---- Lights. The lanterns' own light rises with alley.flare: the hook ----------------------------------------------
  const add = (l, x, y, z) => { l.position.set(x, y, z); scene.add(l); return l; };
  add(new THREE.HemisphereLight('#6f80d8', '#2a1636', 0.42), 0, 5, 0);
  const key = add(new THREE.SpotLight('#ffe2bd', 520, 30, 0.62, 0.8, 2), -3.4, 9.5, 8.5); key.target.position.set(0, 1, 0); scene.add(key.target); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 4; key.shadow.camera.near = 4; key.shadow.camera.far = 22;
  add(new THREE.DirectionalLight('#35d8ff', 2.4), -7, 4.5, -6); add(new THREE.DirectionalLight('#ff4a9a', 2.6), 7, 4.2, -6);
  add(new THREE.PointLight('#ff9a48', 26, 11, 1.8), -7.4, 2.7, FZ + 2.3); add(new THREE.PointLight('#ff4a96', 22, 10, 1.8), 8.2, 2.2, FZ + 1.9); add(new THREE.PointLight('#ff8a4a', 60, 22, 1.7), 0, 4, -12);
  const lampLight = add(new THREE.PointLight('#ff8a3c', 14, 16, 1.6), 0, 4.2, 0.6), flash = add(new THREE.PointLight('#ffffff', 0, 9, 1.8), 0, 1, 1.2), fire = add(new THREE.PointLight('#ff8a30', 0, 8, 1.7), 0, 1, 0.8);
  { const e = new THREE.Scene(), q = (c, k, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit({ color: hdr(c, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; e.background = new THREE.Color('#191433'); q('#ff9a48', 7, -8, 2, -3, 6, 4); q('#ff3f8e', 7, 8, 2, -3, 5, 4); q('#35d8ff', 5, -7, 5, 4, 2, 7); q('#ffd9a8', 9, 2, 9, 4, 6, 3); q('#7a5cff', 3, 0, 3, -9, 10, 3); q('#ff6a40', 5, 0, 6, -4, 12, 1); q('#223', 1, 0, -6, 0, 20, 20); const g = new THREE.PMREMGenerator(renderer); scene.environment = g.fromScene(e, 0.03).texture; scene.environmentIntensity = 0.62; g.dispose(); }

  // ---- The camera: z = 0 always lands on the stage's own pixels, so the bars, words and hits line up ------------------
  const CD = 13, CY = 2.05, camera = new THREE.PerspectiveCamera(); camera.matrixAutoUpdate = true; let camX = 0;
  const mirrorCam = new THREE.PerspectiveCamera(); mirrorCam.rotation.z = PI;
  function aim(x) {
    const n = 0.5, f = 160, k = n / CD; camera.near = mirrorCam.near = n; camera.far = mirrorCam.far = f; camera.position.set(x, CY, CD); const hw = 6.4 / view.z, bot = low(); camera.projectionMatrix.makePerspective((view.x - hw - x) * k, (view.x + hw - x) * k, (bot + 7.2 / view.z - CY) * k, (bot - CY) * k, n, f); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    mirrorCam.position.set(x, -CY, CD); mirrorCam.projectionMatrix.copy(camera.projectionMatrix); mirrorCam.projectionMatrix.elements[8] *= -1; mirrorCam.projectionMatrixInverse.copy(mirrorCam.projectionMatrix).invert();
  }
  // ---- The mirror road: the street drawn again from under the ground, then read back through the wet ------------------
  const mirrorRT = new THREE.WebGLRenderTarget(640, 360, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 });
  const RU = { tMirror: { value: mirrorRT.texture }, res: { value: new THREE.Vector2(1, 1) }, wet: { value: 1 }, time: U.time };
  const roadM = mat('road', '#4c4f70', { metalness: 0, normalScale: new THREE.Vector2(0.45, 0.45) }); roadM.metalnessMap = null;
  roadM.onBeforeCompile = s => {
    Object.assign(s.uniforms, RU);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRoad;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRoad; uniform sampler2D tMirror; uniform vec2 res; uniform float wet, time; float puddle; vec2 ripple;
      float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
      vec2 rings(vec2 p, float k) { vec2 i = floor(p), f = fract(p) - .5; float r = h21(i + k), t = fract(time * (.7 + r * .5) + r * 7.), c = h21(i + floor(time * (.7 + r * .5) + r * 7.) * 3.1); vec2 o = (vec2(c, fract(c * 17.)) - .5) * .5, d = f - o; float l = length(d); return normalize(d + 1e-4) * sin((l - t * .42) * 60.) * smoothstep(.06, 0., abs(l - t * .42)) * (1. - t); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float pn = vn(vRoad.xz * vec2(.42, .8) + 3.7) * .62 + vn(vRoad.xz * vec2(1.3, 2.3)) * .28 + vn(vRoad.xz * 5.) * .1; puddle = smoothstep(.4, .54, pn); ripple = rings(vRoad.xz * 1.5, 1.) + rings(vRoad.xz * 2.1 + 5.3, 9.); diffuseColor.rgb *= mix(.8, .34, puddle);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor * .62, .07, puddle);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, normalize(vNormal), puddle * .94));')
      .replace('#include <opaque_fragment>', `vec2 q = gl_FragCoord.xy / res; q.x = 1. - q.x; vec2 bumpy = (normal - normalize(vNormal)).xy; vec2 off = bumpy * vec2(.018, .03) * (1. - puddle * .85) + ripple * .008 * (.4 + puddle);
      float lod = mix(2.4, 0., puddle); vec3 rc = vec3(0.); float ws = 0.; for (int i = 0; i < 5; i++) { float a = (float(i) - 2.) * mix(.02, .0016, puddle), w = 1. - abs(float(i) - 2.) * .28; rc += min(textureLod(tMirror, q + off + vec2(0., a), lod).rgb, vec3(12.)) * w; ws += w; } rc /= ws;
      float fr = pow(1. - clamp(dot(normalize(vViewPosition), normalize(vNormal)), 0., 1.), 2.2); float amt = clamp(mix(.42, .95, puddle) * mix(.72, 1., fr) * wet, 0., 1.); outgoingLight = min(outgoingLight, vec3(1.6)) * mix(.62, .1, puddle) + min(rc, vec3(6.)) * amt * 1.15;
      #include <opaque_fragment>`);
  };
  const road = new THREE.Mesh(new THREE.PlaneGeometry(40, 74).rotateX(-PI / 2), roadM); { const u = road.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 20, u.getY(i) * 37); } road.position.set(0, 0, -31); road.receiveShadow = true; scene.add(road);

  // ---- Light you can see: lamp beams with drifting mist in them, and low fog ---------------------------------------------
  const MIST = `float h31(vec3 p) { p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); } float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + 1.), f.x), f.y), f.z); }`;
  const beamU = { value: 1 }, beams = [];
  function beam(from, to, r, color, k, warm = 0) {
    const a = V3(...from), b = V3(...to), L = a.distanceTo(b), g = new THREE.CylinderGeometry(r, 0.12, L, 40, 1, true).translate(0, L / 2, 0);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time: U.time, flare: U.flare, all: beamU, col: { value: new THREE.Color(color) }, k: { value: k }, warm: { value: warm }, L: { value: L } },
      vertexShader: 'varying vec3 vW, vN, vV; varying float vL; uniform float L; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vL = position.y / L; vec4 v = viewMatrix * w; vV = -v.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * v; }',
      fragmentShader: `${MIST} varying vec3 vW, vN, vV; varying float vL; uniform float time, flare, k, warm, all; uniform vec3 col; void main() { float e = pow(clamp(abs(dot(normalize(vN + 1e-5), normalize(vV))), 0., 1.), 2.4), f = pow(clamp(1. - vL, 0., 1.), 1.25) * smoothstep(0., .03, vL), m = n3(vW * 1.1 + vec3(time * .22, -time * .1, 0.)) * .6 + n3(vW * 3.1 + vec3(-time * .3, time * .12, 2.)) * .4; gl_FragColor = vec4(col * e * f * (.35 + m * 1.1) * k * all * (1. + flare * warm), 1.); }` }));
    m.position.copy(a); m.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); m.renderOrder = 5; scene.add(m); beams.push(m);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), lit({ color: hdr(color, 2.6) })); h.position.copy(a); scene.add(h); return m;
  }
  beam([-6.1, 7.3, -2.6], [1.7, -0.2, -0.7], 2.1, '#ffd2a0', 0.2, 0.9); beam([6.1, 7.3, -2.8], [-1.6, -0.2, -0.9], 2.1, '#86c8ff', 0.17, 0.2);
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, z = -8 - i * 5; beam([s * 3.1, 5.6, z], [s * 0.7, 0, z + 1], 1.5, i % 3 === 1 ? '#7fe0ff' : '#ffb066', 0.2, 0.6); }
  const fogM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: U.time, flare: U.flare }, vertexShader: 'varying vec3 vW; varying vec2 vU; void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `${MIST} varying vec3 vW; varying vec2 vU; uniform float time, flare; void main() { float m = n3(vec3(vW.x * .5 - time * .16, vW.y * 1.1, vW.z + time * .05)) * .65 + n3(vec3(vW.x * 1.5 - time * .3, vW.y * 2.4, vW.z)) * .35, a = smoothstep(.36, .85, m) * smoothstep(0., .1, vU.y) * pow(clamp(1. - vU.y, 0., 1.), 1.8); gl_FragColor = vec4(mix(vec3(.34, .17, .42), vec3(1., .45, .2), min(flare, 1.) * .6) * a * .13, 1.); }` });
  const fog = new THREE.InstancedMesh(PLANE, fogM, 7); for (let i = 0; i < 7; i++) { O.position.set(0, 0.9, [-0.9, -2.4, -3.6, -7, -12, -18, -28][i]); O.rotation.set(0, 0, 0); O.scale.set(30, 1.9, 1); O.updateMatrix(); fog.setMatrixAt(i, O.matrix); } fog.frustumCulled = false; fog.renderOrder = 4; scene.add(fog);

  // ---- Rain: two thousand streaks moved by the graphics card --------------------------------------------------------------
  const RN = 2000, rg = new THREE.InstancedBufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); rg.setIndex([0, 1, 2, 0, 2, 3]); rg.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: RN * 4 }, () => rnd()), 4)); rg.instanceCount = RN;
  const rain = new THREE.Mesh(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: U.time, flare: U.flare }, vertexShader: 'attribute vec4 seed; uniform float time; varying float vA; varying vec3 vC; void main() { float z = mix(3.5, -24., seed.z * seed.z), v = 13. + seed.w * 5., y = 10. - mod(seed.y * 10. + time * v, 10.4); vec3 p = vec3((seed.x - .5) * (17. - z * 1.1) - (10. - y) * .13, y, z); p += vec3(position.x * .013, position.y * .55, 0.) + vec3(position.y * .07, 0., 0.); vA = (.1 + seed.w * .22) * (1. - position.y * .7); vC = mix(vec3(.62, .74, 1.), vec3(1., .6, .4), smoothstep(2.5, 5.5, y) * .7); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }', fragmentShader: 'varying float vA; varying vec3 vC; uniform float flare; void main() { gl_FragColor = vec4(vC * vA * (1. + flare * .8), 1.); }' })); rain.frustumCulled = false; rain.renderOrder = 6; scene.add(rain); copies += RN;

  // ---- The fighters: solid bodies hung on the same joints the rules read -----------------------------------------------------
  function limbGeo(L, prof, zs = 1) { // a tapered limb with round ends, along y
    const p = [], r0 = prof[0][1], r1 = prof.at(-1)[1]; for (let a = 0; a < 6; a++) p.push([Math.sin(a / 6 * PI / 2) * r0, -Math.cos(a / 6 * PI / 2) * r0 * 0.9]);
    for (let i = 0; i <= 16; i++) { const t = i / 16; let k = 0; while (k < prof.length - 2 && t > prof[k + 1][0]) k++; const [a, ra] = prof[k], [b, rb] = prof[k + 1]; p.push([lerp(ra, rb, step(a, b, t)), t * L]); }
    for (let a = 1; a <= 6; a++) p.push([Math.cos(a / 6 * PI / 2) * r1 + 0.001, L + Math.sin(a / 6 * PI / 2) * r1 * 0.9]); return lathe(p, 22).scale(1, 1, zs);
  }
  const ell = (rx, ry, rz) => new THREE.SphereGeometry(1, 22, 16).scale(rx, ry, rz), ring = (R, r, zs = 1) => new THREE.TorusGeometry(R, r, 10, 30).rotateX(PI / 2).scale(1, 1, zs);
  function shoeGeo(pts, d) { const s = new THREE.Shape(); s.moveTo(...pts[0]); s.splineThru(pts.slice(1).map(p => new THREE.Vector2(...p))); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 4, bevelSize: 2.5, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -d / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 50, u.getY(i) / 50); return g; }
  class Strip { // hair, scarf and belt ends: a soft tube through the hanging chain
    constructor(n, m, flat) { this.n = n; this.flat = flat; const g = this.g = new THREE.BufferGeometry(), R = 8; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * R * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * R * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from({ length: n * R * 2 }, (_, i) => i % 2 ? ((i / 2 | 0) / R | 0) / n * 2 : ((i / 2 | 0) % R) / R), 2)); const ix = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; ix.push(a, a + R, b, b, a + R, b + R); } g.setIndex(ix); this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.castShadow = true; }
    set(pts, r0, r1, z) { const P = this.g.attributes.position, Q = this.g.attributes.normal; for (let i = 0; i < this.n; i++) { const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(this.n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, r = i === this.n - 1 ? r1 * 0.3 : lerp(r0, r1, i / (this.n - 1)); for (let j = 0; j < 8; j++) { const t = j / 8 * PI * 2, c = Math.cos(t), s = Math.sin(t), k = i * 8 + j; P.setXYZ(k, p.x + nx * c * r, p.y + ny * c * r, z + s * r * this.flat); const m = Math.hypot(c, s / this.flat); Q.setXYZ(k, nx * c / m, ny * c / m, s / this.flat / m); } } P.needsUpdate = Q.needsUpdate = true; }
  }
  const BODY_ = {
    suzu: { sz: 16, hz: 9, skin: ['skin', '#ffc29a'], top: ['cloth', '#ffbe1c', { roughness: 0.72 }], pants: ['cloth', '#d9d6e6'], accent: ['cloth', '#0fb8ac'], hair: ['hair', '#3a2466'], shoe: ['leather', '#e23428'], wrap: ['cloth', '#f4f0ea'], dark: ['cloth', '#22264c'] },
    tetsu: { sz: 29, hz: 14, skin: ['skin', '#c87c50'], pants: ['cloth', '#1f9a5c'], sash: ['cloth', '#e6d2a8'], steel: ['steel', '#ffffff'], hair: ['hair', '#2a2430'], shoe: ['leather', '#7a4c36'], belt: ['cloth', '#d8302c'] },
  };
  const GEO = {};
  const geo = (k, f) => GEO[k] || (GEO[k] = f()), Zv = V3(0, 0, 1), bx = V3(), by = V3(), bz = V3(), BM = new THREE.Matrix4();
  function makeRig(id) {
    const su = id === 'suzu', B = BODY_[id], D = DIM[id], mats = {}, root = new THREE.Group(), stand = new THREE.Group(), R = { id, root, stand, limbs: {}, strips: [], mats, k: 1 }; stand.add(root); scene.add(stand);
    for (const k in B) if (Array.isArray(B[k])) mats[k] = mat(B[k][0], B[k][1], { fine: FINE[B[k][0]][0], bump: FINE[B[k][0]][1], ...(B[k][2] || {}) }); mats.white = new THREE.MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.2 }); mats.ink = new THREE.MeshStandardMaterial({ color: '#0d0a14', roughness: 0.25 }); mats.lip = new THREE.MeshStandardMaterial({ color: '#4a1420', roughness: 0.4 });
    const part = (to, k, f, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo(id + k, f), mats[m]); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = true; to.add(q); return q; }, group = to => { const g = new THREE.Group(); to.add(g); return g; };
    const limbs = (n, L, build) => { for (const s of ['l', 'r']) { const g = group(root); g.userData.L = L; build(g, s); R.limbs[s + n] = g; } };
    if (su) {
      limbs('ua', D.ua, g => { part(g, 'ua', () => limbGeo(43, [[0, 14], [0.5, 13], [1, 11.5]]), 'top'); part(g, 'cuff', () => ring(10.6, 2.6), 'accent', 0, 40, 0); part(g, 'fold', () => ring(12.6, 1.5), 'top', 0, 26, 0, 0.15); });
      limbs('fa', D.fa, g => { part(g, 'fa', () => limbGeo(43, [[0, 9.4], [0.35, 10], [1, 7]]), 'skin'); part(g, 'wr', () => limbGeo(17, [[0, 8.4], [1, 8.8]]), 'wrap', 0, 24, 0); for (let i = 0; i < 3; i++) part(g, 'wl', () => ring(8.8, 0.9), 'wrap', 0, 25 + i * 5, 0, 0.3, 0, 0.2); fist(g, 43, 1); });
      limbs('th', D.thigh, g => part(g, 'th', () => limbGeo(62, [[0, 19], [0.45, 18], [1, 14.5]]), 'pants'));
      limbs('sh', D.shin, g => { part(g, 'shn', () => limbGeo(60, [[0, 14.4], [0.32, 14.6], [0.8, 10.4], [1, 8.8]]), 'pants'); part(g, 'ank', () => ring(9, 2.4), 'accent', 0, 50, 0); part(g, 'fo', () => ring(11, 1.8), 'pants', 0, 40, 0, 0.2); });
      for (const s of ['l', 'r']) { const g = R.limbs[s + 'f'] = group(root); part(g, 'shoe', () => shoeGeo([[-11, -5], [-12, 3], [-9, 11], [7, 11], [14, 5], [25, 1], [26, -4]], 12), 'shoe'); part(g, 'sole', () => shoeGeo([[-10, -7], [-10, -5], [25, -5], [25, -7]], 10), 'white', 0, 0, 0); for (let i = 0; i < 3; i++) part(g, 'lace', () => new THREE.CapsuleGeometry(1, 8, 3, 6).rotateX(PI / 2), 'white', 10 + i * 3.4, 8 - i * 2.4, 0); }
      const t = R.torso = group(root); part(t, 'pel', () => ell(19.5, 15, 17), 'pants', 0, -3); part(t, 'to', () => limbGeo(62, [[0, 17], [0.16, 19.5], [0.4, 18], [0.74, 22], [0.94, 17], [1, 11]], 0.86), 'top'); part(t, 'hem', () => ring(18.6, 3, 0.88), 'top', 0, 5); part(t, 'sash', () => limbGeo(8, [[0, 19], [1, 19]], 0.9).scale(1.02, 0.7, 1), 'accent', 0, -2); part(t, 'vee', () => ell(7, 21, 9), 'dark', 15.5, 43, 5, 0, 0, 0.12); part(t, 'zip', () => new THREE.CapsuleGeometry(0.9, 26, 3, 6), 'wrap', 18.5, 20, 6, 0, 0, 0.02);
      for (const q of [[-1, 46, 0.1], [1, 46, 0.1]]) part(t, 'strp', () => new THREE.CapsuleGeometry(1.5, 30, 3, 8).scale(1, 1, 0.6), 'accent', -4, q[1], q[0] * 17, 0, 0, 0.2); part(t, 'scf', () => ring(12.5, 6.4, 0.95), 'accent', 1, 64, 0, 0, 0, -0.14); part(t, 'scf2', () => ring(11.5, 5, 0.95), 'accent', 2, 70, 0, 0.1, 0, 0.1); part(t, 'knot', () => ell(6, 6, 6), 'accent', -13, 62, 3);
    } else {
      limbs('ua', D.ua, g => { part(g, 'ua', () => limbGeo(55, [[0, 22], [0.22, 23.5], [0.5, 18], [1, 15]]), 'skin'); part(g, 'bi', () => ell(11, 15, 13), 'skin', -8, 31, 0); part(g, 'band', () => ring(15.6, 2.6), 'sash', 0, 42, 0); });
      limbs('fa', D.fa, g => { part(g, 'fa', () => limbGeo(50, [[0, 18], [0.12, 20], [0.55, 22.5], [0.9, 25], [1, 23]]), 'steel', 0, 3); for (const [y, r] of [[8, 20.5], [27, 23], [48, 25.6]]) part(g, 'rg' + y, () => ring(r, 2.6), 'steel', 0, y, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; part(g, 'rv', () => ell(2.2, 2.2, 2.2), 'steel', Math.cos(a) * 24, 38, Math.sin(a) * 24); } fist(g, 57, 2.15); });
      limbs('th', D.thigh, g => part(g, 'th', () => limbGeo(60, [[0, 27], [0.4, 25], [1, 18.5]]), 'pants'));
      limbs('sh', D.shin, g => { part(g, 'shn', () => limbGeo(52, [[0, 18.5], [0.35, 21], [0.85, 16.5], [1, 15]]), 'pants'); part(g, 'fo', () => ring(16.8, 2.6), 'pants', 0, 40, 0, 0.16); part(g, 'fo2', () => ring(15, 2.6), 'pants', 0, 48, 0, -0.1); });
      for (const s of ['l', 'r']) { const g = R.limbs[s + 'f'] = group(root); part(g, 'boot', () => shoeGeo([[-15, -8], [-17, 2], [-15, 19], [12, 19], [16, 7], [31, 2], [34, -8]], 19), 'shoe'); part(g, 'sole', () => shoeGeo([[-18, -12], [-18, -8], [36, -8], [36, -12]], 22), 'ink'); part(g, 'cap', () => ell(9, 8, 14), 'steel', 27, -1); part(g, 'str', () => ring(15.4, 1.9, 0.95), 'ink', -1, 12); }
      const t = R.torso = group(root); part(t, 'pel', () => ell(29, 20, 24), 'pants', 0, -5); part(t, 'to', () => limbGeo(84, [[0, 28], [0.2, 27.5], [0.45, 32], [0.78, 41], [0.95, 33], [1, 24]], 0.78), 'skin');
      for (const s of [-1, 1]) { part(t, 'pec', () => ell(17, 14, 18), 'skin', 21, 63, s * 14, 0, 0, -0.15); part(t, 'lat', () => ell(17, 24, 11), 'skin', -8, 52, s * 23, s * 0.15); part(t, 'trap', () => ell(17, 11, 15), 'skin', -5, 86, s * 13, s * 0.3); for (let i = 0; i < 3; i++) part(t, 'ab', () => ell(6.5, 6.6, 7.6), 'skin', 25.5 + i * 1.2, 18 + i * 12.5, s * 7.4); }
      part(t, 'strap', () => ring(37, 5, 0.9).scale(1, 1.5, 1), 'sash', 1, 47, 0, 0.1, 0, 0.78); part(t, 'belt', () => limbGeo(13, [[0, 30], [1, 30]], 0.84).scale(1, 0.62, 1), 'belt', 0, -2); part(t, 'bk', () => new THREE.CapsuleGeometry(7, 5, 4, 12).rotateX(PI / 2).scale(0.45, 1, 1), 'steel', 30, 2, 5);
    }
    function fist(g, y, k) { const h = group(g); h.position.y = y; h.scale.setScalar(k); const m = su ? 'wrap' : 'steel'; part(h, 'palm', () => ell(9, 8.4, 8.4), m, 0, 2, 0); for (let i = 0; i < 4; i++) part(h, 'kn', () => new THREE.CapsuleGeometry(2.4, 6, 4, 8).rotateZ(PI / 2), su ? 'skin' : m, 0.4, 9, -5.6 + i * 3.7); part(h, 'thumb', () => new THREE.CapsuleGeometry(2.5, 6, 4, 8), su ? 'skin' : m, 6, 4, 6, 0.9, 0, 0.5); }
    R.limbs.neck = group(root); R.limbs.neck.userData.L = D.neck; part(R.limbs.neck, 'neck', () => limbGeo(D.neck, su ? [[0, 8], [1, 7.6]] : [[0, 18], [1, 15]]), 'skin');
    R.head = group(root); const h = group(R.head); h.rotation.y = -0.62; R.face = {};
    const E = su ? { x: 17.4, y: 0, z: 7.4, w: 0.86 } : { x: 19.6, y: 1, z: 7.6, w: 0.72 };
    if (su) {
      part(h, 'sk', () => ell(20, 21, 18), 'skin'); part(h, 'jaw', () => ell(14, 12, 12.5), 'skin', 4.6, -11.5); part(h, 'nose', () => ell(3.4, 2.8, 2.3), 'skin', 20, -4.4); part(h, 'nb', () => ell(2, 5, 1.7), 'skin', 18.8, -0.6);
      part(h, 'hair', () => ell(23, 22.5, 21), 'hair', -7.5, 7.5); part(h, 'hb', () => ring(20.4, 2.5, 0.9), 'shoe', -0.6, 10.5, 0, 0, 0, 0.16); [-13, -8, -2.5, 4, 10, 14].forEach((z, i) => part(h, 'bang', () => new THREE.ConeGeometry(4.2, 15, 7).rotateX(PI).scale(0.6, 1, 1), 'hair', 16.8 - Math.abs(z) * 0.33, 11 - (i % 2) * 2, z, z * 0.03, 0, 0.2)); for (const s of [-1, 1]) { part(h, 'ear', () => ell(3.6, 5, 1.8), 'skin', -0.5, -2.5, s * 17.8); part(h, 'lock', () => new THREE.ConeGeometry(4, 24, 7).rotateX(PI).scale(0.8, 1, 0.6), 'hair', 5.5, -4, s * 16.4, 0, 0, 0.1); } part(h, 'tie', () => ring(5.4, 2.4), 'shoe', -26, 14, 0, 0, 0, 1.1);
    } else {
      part(h, 'sk', () => ell(22, 24, 20), 'skin'); part(h, 'jaw', () => ell(17, 14, 16), 'skin', 4, -13); part(h, 'nose', () => ell(5, 4, 3.8), 'skin', 23, -4.5); part(h, 'nb', () => ell(3, 7, 2.6), 'skin', 21, 1); part(h, 'ridge', () => ell(4, 3.4, 14), 'skin', 18.4, 7.6);
      part(h, 'hair', () => ell(24, 22, 21.6), 'hair', -6.5, 10); part(h, 'kn0', () => ell(6.5, 7, 6.5), 'hair', -13, 31); part(h, 'knot', () => ell(10, 9, 9), 'hair', -16, 41); part(h, 'kt', () => ring(6.6, 1.9), 'belt', -13.5, 33, 0, 0, 0, 0.35);
      part(h, 'brd', () => ell(16.4, 14, 17), 'hair', 6.6, -17.5); part(h, 'brd2', () => ell(10, 13, 11), 'hair', 10, -27, 0, 0, 0, 0.2); for (const s of [-1, 1]) { part(h, 'burn', () => ell(5, 13, 3), 'hair', 3.6, -7, s * 17.6); part(h, 'ear', () => ell(4, 6, 2.2), 'skin', -2, -1, s * 19.8); part(h, 'mst', () => new THREE.CapsuleGeometry(2.3, 7, 4, 8).rotateX(PI / 2), 'hair', 21, -10, s * 4.6, s * 0.3); } part(h, 'scar', () => new THREE.CapsuleGeometry(0.8, 17, 3, 6), 'lip', 19.6, 6, 9, 0.35, 0, 0.1);
    }
    R.face.eyes = [-1, 1].map(s => { const e = group(h); e.position.set(E.x, E.y, s * E.z); e.rotation.y = -s * 0.36; part(e, 'ew', () => ell(2.6, 4.1 * E.w, 4.8), 'white'); part(e, 'ei', () => ell(1.6, 3.5 * E.w, 3), 'ink', 1.6, -0.1, -s * 0.9); part(e, 'gl', () => ell(0.6, 0.9, 0.9), 'white', 3, 1.1, 0.2); part(e, 'lid', () => ell(3.4, 2.5, 5.6), 'skin', 0.3, 3.7 * E.w, 0, s * -0.16); return e; });
    R.face.brows = [-1, 1].map(s => { const b = part(h, 'brow', () => new THREE.CapsuleGeometry(su ? 0.95 : 2.2, su ? 7 : 8, 4, 8).rotateX(PI / 2), 'hair', E.x + 1.6, E.y + (su ? 6.4 : 7.4), s * E.z); b.userData.s = s; b.userData.y = b.position.y; return b; }); R.face.mouth = part(h, 'mouth', () => ell(2, 1.6, 4), 'lip', su ? 17.4 : 21.4, su ? -11.5 : -14.4); R.face.mouth.userData.y = R.face.mouth.position.y;
    CHAINS[id].forEach(k => { const s = new Strip(k.n, mats[k.col], k.col === 'hair' ? 0.9 : 0.45); s.k = k; stand.add(s.mesh); R.strips.push(s); });
    const live = new Set([...R.face.eyes.flatMap(e => e.children), ...R.face.brows, R.face.mouth]); let gi = 0;
    for (const g of [...Object.values(R.limbs), R.torso, R.head]) { const by_ = new Map(); g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(); g.traverse(q => { if (q.isMesh && !live.has(q)) { if (!by_.has(q.material)) by_.set(q.material, []); by_.get(q.material).push(q); } }); gi++; let mi = 0;
      for (const [m, l] of by_) { const merged = geo(`${id}#${gi}.${mi++}`, () => THREE.mergeGeometries(l.map(q => { const a = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(); return a.applyMatrix4(inv.clone().multiply(q.matrixWorld)); }))); l.forEach(q => q.removeFromParent()); const q = new THREE.Mesh(merged, m); q.castShadow = true; g.add(q); } }
    return R;
  }
  function seat(o, a, b) { // stand a part on a and point it at b
    by.set(b.x - a.x, b.y - a.y, b.z - a.z); const l = by.length() || 1; by.divideScalar(l); bx.crossVectors(by, Zv).normalize(); bz.crossVectors(bx, by); BM.makeBasis(bx, by, bz); o.quaternion.setFromRotationMatrix(BM); o.position.set(a.x, a.y, a.z); o.scale.set(1, l / o.userData.L, 1);
  }
  function poseRig(R, f) {
    const id = R.id, B = BODY_[id], J = solve(id, f.pose), S = DIM[id].S * f.m / 100, P = (p, z) => ({ x: p.x, y: -p.y, z }), L = R.limbs; R.k = f.gy > GY ? CY / (CY - Y(f.gy)) : 1; R.root.visible = true; R.root.position.set(X(f.x), Y(f.gy), 0); R.root.scale.set(S * f.face, S, S);
    for (const [s, z] of [['l', -1], ['r', 1]]) { // the lead side is the far side, as in the drawings
      const a = P(J[s + 's'], z * B.sz), e = P(J[s + 'e'], z * B.sz * 1.2), h = P(J[s + 'h'], z * B.sz * 0.72); seat(L[s + 'ua'], a, e); seat(L[s + 'fa'], e, h); const p = P(J[s + 'p'], z * B.hz), k = P(J[s + 'k'], z * B.hz * 1.35), t = P(J[s + 'f'], z * B.hz * 1.3); seat(L[s + 'th'], p, k); seat(L[s + 'sh'], k, t); L[s + 'f'].position.set(t.x, t.y, t.z); L[s + 'f'].rotation.z = -J[s + 'fa'];
    }
    R.torso.position.set(J.hip.x, -J.hip.y, 0); R.torso.rotation.z = -J.lean; seat(L.neck, P(J.ch, 0), P(J.head, 0)); R.head.position.set(J.head.x, -J.head.y, 0); R.head.rotation.z = -J.headA;
    const hurt = f.expr === 'hit' || f.expr === 'ko', eff = f.expr === 'eff', win = f.expr === 'win'; R.face.eyes.forEach(e => e.scale.y = hurt ? 0.22 : win ? 0.72 : eff ? 0.8 : 1); R.face.brows.forEach(b => { b.rotation.x = b.userData.s * (hurt ? 0.42 : win ? 0.1 : -0.34 - eff * 0.14); b.position.y = b.userData.y + (win ? 2 : eff ? -1 : 0); }); const m = R.face.mouth; m.scale.set(1, hurt ? 3 : eff ? 2.4 : win ? 1.5 : 0.7, hurt ? 0.9 : win ? 1.35 : 1);
    const glowHit = f.flash > 0 ? 0.3 : 0; for (const k in R.mats) R.mats[k].emissive.setRGB(glowHit, glowHit * 0.82, glowHit * 0.6);
    R.strips.forEach((s, i) => { const c = f.chains && f.chains[i]; s.mesh.visible = !!(c && c.length); if (!s.mesh.visible) return; s.set(c.map(q => ({ x: X(q.x), y: Math.max(R.k < 1 ? -9 : 0.03, Y(q.y)) })), s.k.w[0] * S * 0.56, s.k.w[1] * S * 0.5, i ? -0.06 : -0.02); });
  }
  // the real bodies, when assets/fighters.js is there; the simple solid ones above are the fallback
  const BOD = window.FIGHTERS && window.makeBodies ? makeBodies({ skin: TX.skin, cloth: TX.cloth, leather: TX.leather, steel: TX.steel }) : null, RIMS = { suzu: new THREE.Color('#2affd0'), tetsu: new THREE.Color('#ff7a30'), hurt: new THREE.Color('#9dff3a'), guard: new THREE.Color('#58c8ff'), open: new THREE.Color('#ffd23c') };
  function makeBody(id) {
    const b = BOD.make(id), R = { id, body: b, root: new THREE.Group(), stand: new THREE.Group(), strips: [], k: 1, glow: 0 }; R.root.add(b.root); R.stand.add(R.root); scene.add(R.stand); const mats = { hair: mat('hair', '#2a1c3c', { fine: 1.5, bump: 0.35 }), accent: mat('cloth', '#0b8f80', { fine: 9, bump: 0.25 }), belt: mat('cloth', '#a01c22', { fine: 9, bump: 0.25 }) };
    CHAINS[id].forEach(k => { if (id === 'suzu' && k.col === 'hair') return; const s = new Strip(k.n, mats[k.col], 0.28); s.k = k; s.i = CHAINS[id].indexOf(k); R.stand.add(s.mesh); R.strips.push(s); }); return R;
  }
  function poseBody(R, f) {
    R.k = f.gy > GY ? CY / (CY - Y(f.gy)) : 1; R.root.position.set(X(f.x), Y(f.gy), 0); R.root.scale.set(f.face * f.m, f.m, f.m); R.root.visible = true; R.body.pose(f); const S = DIM[f.id].S * f.m / 100, strong = f.st === 'attack' && f.mv && (f.mv.includes('h') || f.mv === 's');
    const want = f.flash > 0 ? 1.9 : f.st === 'open' ? 1.5 : f.st === 'block' ? 1.3 : strong ? 1.25 : f.st === 'attack' ? 0.6 : 0.16; R.glow += (want - R.glow) * (want > R.glow ? 0.5 : 0.12); R.body.rim.k.value = R.glow; R.body.rim.f.value = f.flash > 0 ? 0.3 : 0; R.body.rim.c.value.lerp(RIMS[f.flash > 0 || f.st === 'hit' ? 'hurt' : f.st === 'open' ? 'open' : f.st === 'block' ? 'guard' : f.id], 0.35);
    R.strips.forEach(s => { const c = f.chains && f.chains[s.i]; s.mesh.visible = !!(c && c.length); if (!s.mesh.visible) return; const a = R.body.anchor(s.i).applyMatrix4(MX.compose(R.root.position, Q.identity(), R.root.scale)), dx = a.x - X(c[0].x), dy = a.y - Y(c[0].y); s.set(c.map(q => ({ x: X(q.x) + dx, y: Math.max(R.k < 1 ? -9 : 0.03, Y(q.y) + dy) })), s.k.w[0] * S * 0.42, s.k.w[1] * S * 0.55, a.z); });
  }
  const newRig = id => BOD ? makeBody(id) : makeRig(id), setRig = (R, f) => BOD ? poseBody(R, f) : poseRig(R, f);
  const pool = { suzu: [], tetsu: [] }, used = { suzu: 0, tetsu: 0 };

  // ---- Smears behind fast fists, and the thrown lantern -------------------------------------------------------------------------
  const smears = [0, 1].map(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(20 * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(20 * 3), 3)); const ix = []; for (let i = 0; i < 9; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); const m = new THREE.Mesh(g, lit({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = 7; scene.add(m); return m; }); let smearN = 0;
  function smear(f) {
    const t = f.trail; if (!t || t.length < 2 || smearN > 1) return; const m = smears[smearN++], P = m.geometry.attributes.position, C = m.geometry.attributes.color, n = Math.min(10, t.length), col = f.id === 'suzu' ? [0.06, 0.62, 0.52] : [0.8, 0.26, 0.06]; m.visible = true;
    for (let k = 0; k < 10; k++) { const i = Math.min(k, n - 1), p = t[i], q = t[Math.min(n - 1, i + 1)], o = t[Math.max(0, i - 1)], a = Math.atan2(q.y - o.y, q.x - o.x) + PI / 2, u = i / (n - 1), r = Math.sin(PI * Math.min(1, u * 0.96 + 0.04)) ** 0.8 * p.r * 0.8; P.setXYZ(k * 2, X(p.x + Math.cos(a) * r), Y(p.y + Math.sin(a) * r), 0.24); P.setXYZ(k * 2 + 1, X(p.x - Math.cos(a) * r), Y(p.y - Math.sin(a) * r), 0.24); for (const e of [0, 1]) { const v = n < 5 ? 0 : u * u * (1 - u * 0.8); C.setXYZ(k * 2 + e, col[0] * v, col[1] * v, col[2] * v); } } P.needsUpdate = C.needsUpdate = true;
  }
  const FLAME = PLANE.clone().scale(2, 1.8, 1); const ball = new THREE.Group(), core = new THREE.Mesh(LAMP, lit({ map: paper.map, color: hdr("#ffa04a", 5) })); core.scale.setScalar(0.62); ball.add(core); const FIRE = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 60; i++) { const a = rnd(0, 7), r = rnd() ** 1.4 * 40, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, q = rnd(8, 24), h = g.createRadialGradient(x, y, 0, x, y, q); h.addColorStop(0, `rgba(255,255,255,${0.32 * (1 - r / 60)})`); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.fillRect(0, 0, 128, 128); } return new THREE.CanvasTexture(c); })(), flames = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(FLAME, lit({ map: FIRE, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: hdr(i < 3 ? '#ffc860' : '#ff5a20', 0.95 - i * 0.07) })); ball.add(m); return m; }); ball.visible = false; scene.add(ball);

  // ---- Paint: a hit throws wet neon colour away from the blow --------------------------------------------------------------------------
  const ATLAS = (() => { // six shapes: two bursts, two sprays, two blobs
    const c = document.createElement('canvas'); c.width = 1536; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1536, 1024);
    const blob_ = (x, y, r) => { g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * PI * 2, q = r * rnd(0.72, 1.2); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }, streak = (x, y, a, l, w) => { g.fillStyle = `rgb(${Array(3).fill(Math.round(rnd(115, 255)))})`; const s = Math.sin(a), k = Math.cos(a), b = rnd(-0.12, 0.12) * l; g.beginPath(); g.moveTo(x - s * w, y + k * w); g.quadraticCurveTo(x + k * l * 0.5 - s * (w * 0.8 + b), y + s * l * 0.5 + k * (w * 0.8 + b), x + k * l, y + s * l); g.quadraticCurveTo(x + k * l * 0.5 + s * (w * 0.8 - b), y + s * l * 0.5 - k * (w * 0.8 - b), x + s * w, y - k * w); g.fill(); blob_(x + k * l * rnd(1.02, 1.12), y + s * l * rnd(1.02, 1.12), w * rnd(0.2, 0.6)); };
    for (let n = 0; n < 6; n++) { const ox = n % 3 * 512, oy = (n / 3 | 0) * 512; g.save(); g.beginPath(); g.rect(ox + 4, oy + 4, 504, 504); g.clip(); g.filter = 'blur(2px)'; g.fillStyle = '#fff';
      if (n < 2) { blob_(ox + 256, oy + 256, 84); for (let i = 0; i < 120; i++) { const a = rnd(0, PI * 2), q = rnd(20, 84); streak(ox + 256 + Math.cos(a) * q, oy + 256 + Math.sin(a) * q, a + rnd(-0.25, 0.25), rnd(30, 70) + rnd() ** 3 * 110, rnd(3, 15)); } for (let i = 0; i < 40; i++) { const a = rnd(0, PI * 2), r = rnd(110, 236); blob_(ox + 256 + Math.cos(a) * r, oy + 256 + Math.sin(a) * r, rnd(2, 11)); } }
      else if (n < 4) { for (let i = 0; i < 90; i++) { const a = rnd(-0.5, 0.5) * rnd(0.4, 1), r = rnd(0, 290); streak(ox + 24 + Math.cos(a) * r, oy + 256 + Math.sin(a) * r * 1.1, a * 1.1 + rnd(-0.12, 0.12), rnd(50, 190), rnd(4, 20) * (1.25 - r / 420)); } for (let i = 0; i < 90; i++) { const a = rnd(-0.55, 0.55), r = rnd(120, 480); blob_(ox + 20 + Math.cos(a) * r, oy + 256 + Math.sin(a) * r, rnd(1.5, 9)); } }
      else { blob_(ox + 256, oy + 256, 120); for (let i = 0; i < 9; i++) { const a = rnd(0, 7); blob_(ox + 256 + Math.cos(a) * 120, oy + 256 + Math.sin(a) * 120, rnd(20, 60)); } }
      g.filter = 'none'; g.globalCompositeOperation = 'multiply'; for (let i = 0; i < (n < 4 ? 26 : 4); i++) { g.fillStyle = `rgba(0,0,0,${rnd(0.5, 1)})`; blob_(ox + rnd(120, 480), oy + rnd(90, 420), rnd(4, 17)); } g.globalCompositeOperation = 'source-over'; g.restore(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; })();
  const PN = 160, paintG = new THREE.InstancedBufferGeometry(), pA = { pos: 4, box: 4, c0: 3, c1: 3, life: 2 }, pB = {}, bits = Array.from({ length: PN }, () => ({ n: 0, t: 0 })); let pNext = 0; paintG.setAttribute('position', PLANE.attributes.position); paintG.setAttribute('uv', PLANE.attributes.uv); paintG.setIndex(PLANE.index); for (const k in pA) { pB[k] = new THREE.InstancedBufferAttribute(new Float32Array(PN * pA[k]), pA[k]); pB[k].setUsage(THREE.DynamicDrawUsage); paintG.setAttribute(k, pB[k]); } paintG.instanceCount = PN;
  const paint3 = new THREE.Mesh(paintG, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: ATLAS } }, vertexShader: 'attribute vec4 pos, box; attribute vec3 c0, c1; attribute vec2 life; varying vec2 vU, vQ; varying vec3 vA, vB; varying float vD; void main() { float s = sin(pos.w), c = cos(pos.w); vec2 q = position.xy; q.x += box.z; q *= box.xy; vQ = uv; vU = (vec2(mod(life.y, 3.), 1. - floor(life.y / 3.)) + mix(vec2(.01), vec2(.99), uv)) / vec2(3., 2.); vA = c0; vB = c1; vD = life.x; gl_Position = projectionMatrix * viewMatrix * vec4(pos.xyz + vec3(q.x * c - q.y * s, q.x * s + q.y * c, 0.), 1.); }', fragmentShader: 'uniform sampler2D map; varying vec2 vU, vQ; varying vec3 vA, vB; varying float vD; void main() { float m = texture2D(map, vU).r; if (vD <= 0. || m < 1.02 - vD) discard; float g = clamp(vQ.x * 1.15 - .1 + (m - .5) * .2, 0., 1.); gl_FragColor = vec4(mix(vA, vB, g) * mix(.42, 1.3, smoothstep(.25, 1., m)), 1.); }' })); paint3.frustumCulled = false; scene.add(paint3);
  // a soft dark veil behind the fighters, so they stand out from the lit street
  const veil = new THREE.Mesh(PLANE, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0.62 } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float k; varying vec2 u; void main() { gl_FragColor = vec4(.006, .008, .03, k * smoothstep(.0, .16, u.y) * (1. - .45 * smoothstep(.45, .8, u.y))); }' })); veil.scale.set(26, 9, 1); veil.position.set(0, 4.5, -1); veil.renderOrder = 5; scene.add(veil);
  const PAL3 = { suzu: ['#28ffd8', '#19b4ff', '#2a5cff'], tetsu: ['#ffd02a', '#ff6a1a', '#ff2a6a'], punish: ['#d8ff2e', '#2cf02a', '#18c8f0'], ko: ['#fff03a', '#ff3a4a', '#b02aff'], guard: ['#c8f4ff', '#3cb4ff', '#2456ff'], fire: ['#ffd23c', '#ff7a1a', '#ff3a10'] };
  function drop3(o) { Object.assign(bits[pNext], { t: 0, vx: 0, vy: 0, gr: 0, spin: 0, gx: 0, off: 0, delay: 0 }, o); pNext = (pNext + 1) % PN; }
  function splash(px, py, dir, k, pal) {
    const x = X(px), y = Y(py), P = PAL3[pal].map(c => hdr(c, 0.62)), n = 34 + k * 14; drop3({ x, y, z: -0.42, r: rnd(0, 6), w: 2.1 * k, h: 2.1 * k, c0: P[0], c1: P[1], s: rnd() < 0.5 ? 0 : 1, n: n * 0.8 });
    const up = dir > 0 ? 0.62 : PI - 0.62; for (let i = 0; i < Math.round(2 + k * 2); i++) drop3({ x: x + dir * 0.1, y, z: -0.46 - i * 0.04, r: up + rnd(-0.55, 0.45) * (dir > 0 ? 1 : -1), w: rnd(2.2, 3.3) * k, h: rnd(1.3, 2.1) * k, c0: P[i % 2], c1: P[2 - (i % 2 ? 0 : 1)], s: 2 + (i % 2), n: n + rnd(0, 8), off: 0.5, delay: i });
    drop3({ x: x + dir * 0.05, y, z: 0.55, r: up + rnd(-0.3, 0.3), w: 1.15 * k, h: 0.8 * k, c0: P[0], c1: P[1], s: 2, n: n * 0.55, off: 0.45 });
    for (let i = 0; i < 12 + 14 * k; i++) { const a = up + rnd(-1.1, 1.1), v = rnd(2, 9.5) * Math.sqrt(k), s = rnd(0.03, 0.12); drop3({ x, y, z: rnd(-0.4, 0.6), vx: Math.cos(a) * v, vy: Math.sin(a) * v, gr: 13, w: s * rnd(1.2, 3.2), h: s, r: a, c0: P[i % 3], c1: P[(i + 1) % 3], s: 4 + i % 2, n: 46, fly: true }); }
  }
  function paintStep(n) {
    bits.forEach((b, i) => {
      let show = 0; if (b.n) { if (b.delay > 0) b.delay -= n; else { b.t += n; const u = b.t / b.n; if (u >= 1) b.n = 0; else { if (b.fly) { b.x += b.vx * n / 60; b.y += b.vy * n / 60; b.vy -= b.gr * n / 60; if (b.y < 0.03) { b.y = 0.03; b.vx = b.vy = 0; b.r = 0; } else b.r = Math.atan2(b.vy, b.vx); } const g = b.fly ? 1 : 1 - (1 - Math.min(1, b.t / 7)) ** 3; show = b.fly ? (u > 0.8 ? 0.9 * (1 - u) * 5 : 0.9) : u < 0.45 ? 0.85 : 0.85 * (1 - (u - 0.45) / 0.55); pB.pos.setXYZW(i, b.x, b.y - (b.fly ? 0 : u * u * 0.25), b.z, b.r); pB.box.setXYZW(i, b.w * (0.35 + 0.65 * g), b.h * (0.5 + 0.5 * g), b.off, 0); pB.c0.setXYZ(i, b.c0.r, b.c0.g, b.c0.b); pB.c1.setXYZ(i, b.c1.r, b.c1.g, b.c1.b); } } } pB.life.setXY(i, show, b.s || 0);
    }); for (const k in pB) pB[k].needsUpdate = true;
  }

  // ---- Bloom, then the film look --------------------------------------------------------------------------------------------------
  const composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(1280, 720, { type: THREE.HalfFloatType, samples: 4 })), bloom = new THREE.UnrealBloomPass(new THREE.Vector2(640, 360), 0.5, 0.5, 1);
  const grade = new THREE.ShaderPass({ uniforms: { tDiffuse: { value: null }, time: U.time, exposure: { value: 1 }, look: { value: 1 }, grain: { value: 1 }, dim: { value: 0 }, shake: { value: new THREE.Vector2() }, zoom: { value: 1 }, flare: U.flare }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time, exposure, look, grain, dim, zoom, flare; uniform vec2 shake; varying vec2 vUv;
    vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() { vec2 uv = (vUv - .5) / zoom + .5 - shake, c = vUv - .5; float r2 = dot(c, c); vec2 ca = c * r2 * .007 * look;
      vec3 x = vec3(texture2D(tDiffuse, uv - ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv + ca).b) * exposure * (1. - dim); x = film(x); float l = dot(x, vec3(.2126, .7152, .0722));
      vec3 g = x; g = mix(vec3(l), g, 1.1); g += (vec3(-.012, .014, .036) * (1. - smoothstep(0., .4, l)) + vec3(.05, .016, -.04) * smoothstep(.35, .95, l)); g = mix(g, smoothstep(vec3(0.), vec3(1.), g), .3); x = mix(x, max(g, 0.), look);
      x *= 1. - look * .85 * smoothstep(.16, .62, r2); x = mix(x * 12.92, 1.055 * pow(max(x, vec3(.0031308)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), x)); x += (h(gl_FragCoord.xy + fract(time * 7.13) * 311.) - .5) * .045 * grain; gl_FragColor = vec4(x, 1.); }` });
  composer.addPass(new THREE.RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(grade);

  // ---- What the game calls -------------------------------------------------------------------------------------------------------------
  let cssW = 1280, cssH = 720, quality = 1.5, ema = 16, wait = 90; const QS = [1.5, 1.2, 1, 0.8, 0.65];
  function size() { const r = Math.min(quality, devicePixelRatio || 1, 1920 * quality / 1.5 / cssW), w = Math.max(320, Math.round(cssW * r)), h = Math.max(180, Math.round(cssH * r)); renderer.setPixelRatio(1); renderer.setSize(w, h, false); composer.setPixelRatio(1); composer.setSize(w, h); mirrorRT.setSize(w >> 1, h >> 1); RU.res.value.set(w, h); }
  const Q = new THREE.Quaternion(), E3 = new THREE.Euler(), POS = V3(), SCL = V3(), MX = new THREE.Matrix4();
  const api = {
    ready: () => BOD ? BOD.ready() : Promise.resolve(),
    get copies() { return copies; }, get quality() { return quality; }, info: renderer.info, renderer,
    fit(w, h) { cssW = w; cssH = h; size(); },
    begin() { used.suzu = used.tetsu = 0; smearN = 0; smears.forEach(m => m.visible = false); ball.visible = false; fire.intensity = 0; grade.uniforms.shake.value.set(0, 0); grade.uniforms.zoom.value = 1; grade.uniforms.dim.value = 0; api.look = 0; view.wx = 0; view.wz = 1; },
    frame(a, b, still) { // keep both fighters in the picture, as close as the jump height allows
      const dx = Math.abs(a.x - b.x), top = Math.max(a.y, b.y); view.wz = clamp(Math.min(1280 / (dx + 560), 720 / (top + 440)), 1, 1.62); const m = 6.4 - 6.4 / view.wz + 0.5; view.wx = clamp(((a.x + b.x) / 2 - 640) / 100, -m, m); if (view.fresh) { view.x = view.wx; view.z = view.wz; view.fresh = 0; } },
    cut() { view.fresh = 1; }, toScreen(px, py) { return [((px - 640) / 100 - view.x) * 100 * view.z + 640, 720 - ((640 - py) / 100 - low()) * 100 * view.z]; }, get zoom() { return view.z; },
    actor(f) { const l = pool[f.id], n = used[f.id]++; if (!l[n]) l[n] = newRig(f.id); setRig(l[n], f); smear(f); },
    shot(x, y, dir, t) { ball.visible = true; ball.position.set(X(x), y / 100, 0.1); ball.scale.x = dir; core.rotation.set(0, 0, -t * 0.2); flames.forEach((m, i) => { const w = Math.sin(t * 0.7 + i * 2.1); m.position.set(-0.08 - i * 0.12, w * 0.05 * (1 + i * 0.3) + i * 0.012, 0); const s = (0.86 - i * 0.075) * (1 + w * 0.12); m.scale.set(s * 1.35, s, s); }); fire.position.set(X(x), y / 100 + 0.1, 0.9); fire.intensity = 26 + 5 * Math.sin(t * 0.9); },
    hit(x, y, col, k) { flash.position.set(X(x), Y(y), 1.1); flash.color.set(col); flash.userData.k = 15 * k; },
    splash, clean() { bits.forEach(b => b.n = 0); },
    shake(x, y, z) { grade.uniforms.shake.value.set(x / 1280, -y / 720); grade.uniforms.zoom.value = z; }, dim(v) { grade.uniforms.dim.value = v; },
    end() {
      for (const id in pool) pool[id].forEach((r, i) => { if (i >= used[id]) { r.root.visible = false; r.strips.forEach(s => s.mesh.visible = false); } });
      const f = clamp(alley.flare * tune.lantern_flare, 0, 1.6); U.time.value = alley.t / 60; U.flare.value = f; beamU.value = tune.look_beams; RU.wet.value = tune.look_mirror; bloom.strength = tune.look_bloom * (1 + f * 0.5); grade.uniforms.exposure.value = tune.look_exposure; grade.uniforms.look.value = tune.look_grade; grade.uniforms.grain.value = tune.look_grain;
      { const n = Math.min(20, Math.max(0, alley.t - view.t)), u = 1 - 0.93 ** n; view.t = alley.t; view.x += (view.wx - view.x) * u; view.z += (view.wz - view.z) * u; paintStep(n); } camX += (clamp(api.look, -1, 1) * 0.9 - camX) * 0.08; aim(camX); for (const id in pool) for (const r of pool[id]) { r.stand.scale.setScalar(r.k); r.stand.position.set(camX * (1 - r.k), CY * (1 - r.k), CD * (1 - r.k)); } lampLight.intensity = 14 + f * 95; paper.color.setRGB(1 + f * 2.2, 1 + f * 1.9, 1 + f * 1.3); flash.intensity = flash.userData.k || 0; flash.userData.k = flash.intensity < 0.5 ? 0 : flash.intensity * 0.82;
      alley.lamps.forEach((l, i) => { const a = l.a, L = l.len / 100, s = l.k * 1.05; E3.set(0, 0, a); Q.setFromEuler(E3); POS.set(X(l.x) + Math.sin(a) * (L + 0.34), Y(l.y) - drop() - Math.cos(a) * (L + 0.34), LZ); SCL.setScalar(s); MX.compose(POS, Q, SCL); built.lamp.setMatrixAt(lampId[i], MX); built.caps.setMatrixAt(i, MX); }); built.lamp.instanceMatrix.needsUpdate = built.caps.instanceMatrix.needsUpdate = true;
      Q.identity(); for (const c of crowd) { const y = Math.abs(Math.sin(alley.t * 0.16 + c.p)) * 0.2 * alley.cheer + 0.012 * Math.sin(alley.t * 0.03 + c.p); SCL.setScalar(c.s); MX.compose(POS.set(c.x, y, c.z), Q, SCL); built.body.setMatrixAt(c.at, MX); MX.compose(POS.set(c.x, y + 1.36 * c.s, c.z), Q, SCL.set(0.27, 0.33, 0.29)); built.head.setMatrixAt(c.head, MX); if (c.cap >= 0) { MX.compose(POS.set(c.x, y + 1.6 * c.s, c.z), Q, SCL.setScalar(1.1)); built.brolly.setMatrixAt(c.cap, MX); } } built.body.instanceMatrix.needsUpdate = built.head.instanceMatrix.needsUpdate = built.brolly.instanceMatrix.needsUpdate = true;
      renderer.info.autoReset = false; renderer.info.reset(); road.visible = rain.visible = false; renderer.setRenderTarget(mirrorRT); renderer.clear(); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null); road.visible = rain.visible = true; renderer.shadowMap.autoUpdate = false; composer.render(); renderer.shadowMap.autoUpdate = true;
    },
    pace(ms) { if (ms > 200) return; ema += (ms - ema) * 0.05; if (wait-- > 0) return; const i = QS.indexOf(quality); if (ema > 21 && i < QS.length - 1) { quality = QS[i + 1]; size(); wait = 90; ema = 16; } }, // a slow computer gets a softer picture, never a slower fight
    portrait(id, expr, px = 208, zoom = 1) { // the face beside the health bar
      const R = pool[id][0] || (pool[id][0] = newRig(id)), f = posed(id, 640, GY, 1, 1, 'idle', expr), hidden = scene.children.filter(o => o.visible && !o.isLight && o !== R.stand), J = solve(id, f.pose), S = DIM[id].S / 100; hidden.forEach(o => o.visible = false); setRig(R, f); const bg = scene.background; scene.background = new THREE.Color(id === 'suzu' ? '#0e4a5c' : '#5c1a2a'); const w = (BOD ? 0.27 : 0.38) / zoom, h0 = BOD ? R.body.face() : null, cam = new THREE.OrthographicCamera(-w, w, w, -w, 0.1, 30); cam.position.set(h0 ? h0.x : J.head.x * S + 0.02, h0 ? h0.y - 0.07 : -J.head.y * S - 0.04, 10); fog.visible = false; paint3.visible = false; veil.visible = false;
      renderer.setPixelRatio(1); renderer.setSize(px, px, false); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.setRenderTarget(null); renderer.render(scene, cam); const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(canvas, 0, 0); renderer.toneMapping = THREE.NoToneMapping; scene.background = bg; hidden.forEach(o => o.visible = true); size(); return c;
    },
  };
  return api;
};
