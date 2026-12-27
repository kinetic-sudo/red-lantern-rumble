// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is blocking a heavy and punishing it satisfying enough to want a rematch?
// Date: 2026-12-27
// The drawing: two jointed fighters posed by hand and foot targets, and the lantern alley.
// Nothing here changes the rules of the fight; index.html reads the poses to place its hits.
'use strict';
const INK = '#0b0a16', GY = 640, PI = Math.PI; // GY: the ground line on screen
let fxSeed = 77; // looks only: never read by the rules, which use rng()
function frnd(a = 0, b = 1) { fxSeed = (Math.imul(fxSeed, 1664525) + 1013904223) | 0; return a + (b - a) * ((fxSeed >>> 0) / 4294967296); }
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function blend(a, b, t) { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const pair = (l, s) => ({ l, s, fl: blend(l, '#1c2358', 0.3), fs: blend(s, '#1c2358', 0.38) }); // near and far tones

// ---- Fighters: sizes, colours, poses --------------------------------------------------------
const DIM = {
  suzu: { S: 1.16, thigh: 62, shin: 62, spine: 62, ua: 43, fa: 43, neck: 27, sh: 9, hipw: 6, w: 36, h: 235, ch: 168 },
  tetsu: { S: 1.2, thigh: 60, shin: 58, spine: 84, ua: 55, fa: 57, neck: 26, sh: 22, hipw: 12, w: 52, h: 262, ch: 195 },
};
const PAL = {
  suzu: { skin: pair('#f8bd90', '#cc7a5e'), top: pair('#ffd23c', '#e08c1c'), pants: pair('#f7f4ee', '#aaa6cc'), accent: pair('#1fd0be', '#0f8290'), hair: pair('#3a2c5c', '#1d1433'), shoe: pair('#f2483f', '#9c2435'), wrap: pair('#ffffff', '#b9b4d6'), dark: pair('#2c3060', '#1a1c40') },
  tetsu: { skin: pair('#df9668', '#a05840'), pants: pair('#35c07c', '#19755f'), sash: pair('#f9ecd0', '#bfa58c'), steel: pair('#dbe5f4', '#7a8ab0'), hair: pair('#33304a', '#15131f'), shoe: pair('#7a5648', '#442e34'), belt: pair('#f2483f', '#9c2435') },
};
// [hipX, hipY, lean, head, leadHandX, Y, rearHandX, Y, leadFootX, Y, angle, rearFootX, Y, angle]
// Hands are measured from the chest, feet from the ground under the fighter; y is up.
const POSE = {
  suzu: {
    idle: [0, 106, 8, 0, 46, -4, 26, -14, 40, 8, 0, -38, 14, -25],
    crouch: [-2, 60, 24, -8, 44, -2, 26, -10, 42, 8, 0, -34, 16, -35],
    guard: [-8, 102, -4, 8, 32, 20, 24, 4, 40, 8, 0, -42, 14, -22],
    cguard: [-8, 58, 12, 8, 32, 20, 26, 2, 40, 8, 0, -36, 16, -35],
    jump: [0, 112, 6, 0, 34, 10, -20, -10, 22, 44, -30, -16, 24, -40],
    lW: [-2, 105, 2, 0, 20, -8, 18, -12, 40, 8, 0, -38, 14, -25], lH: [12, 103, 16, 4, 86, 2, 12, -14, 54, 8, 0, -36, 18, -38],
    hW: [-10, 106, -12, 0, 34, 0, -12, -20, 8, 8, 0, 0, 74, -30], hH: [6, 116, -32, 16, -8, -18, 32, -26, 2, 8, 0, 120, 158, 62],
    clW: [-4, 58, 18, -8, 18, -8, 20, -12, 42, 8, 0, -34, 16, -35], clH: [8, 58, 30, -10, 86, -22, 16, -8, 46, 8, 0, -32, 16, -35],
    chW: [-6, 54, 10, 0, 22, 0, -24, -10, 34, 8, 0, -62, 12, 0], chH: [-14, 50, -28, 16, 14, -30, -34, -44, 4, 8, 0, 108, 12, 14],
    jlW: [0, 110, 8, 0, 30, 0, 10, -14, 10, 52, -10, -10, 30, -40], jlH: [4, 108, -6, 0, 12, 12, -26, 0, 80, 50, 8, -12, 46, -50],
    jhW: [0, 110, -10, 0, 22, 12, -22, 0, 16, 50, -20, -30, 62, -60], jhH: [8, 104, -26, 8, -8, 16, -42, 6, 4, 62, -50, 106, 44, 0],
    sW: [-14, 98, -14, 0, -12, -24, -28, -30, 40, 8, 0, -46, 10, 0], sH: [16, 95, 24, -8, 82, 4, 74, -12, 60, 8, 0, -46, 16, -30],
    hit: [-14, 102, -24, -22, 28, -34, -8, -42, 36, 8, 10, -44, 8, 0], hitlow: [-8, 88, 34, 20, 30, -44, 8, -48, 36, 8, 0, -42, 8, 0],
    open: [6, 90, 36, 20, 38, -60, -22, -60, 52, 8, 0, -38, 16, -25],
    fall: [0, 70, -70, -10, 24, 24, -24, 26, 62, 80, 30, 42, 58, 10], down: [0, 20, -88, -4, 34, -10, -28, -10, 80, 10, 60, 60, 10, 40],
    win: [0, 112, -4, -6, 6, 84, -20, -50, 20, 8, 0, -20, 8, 0],
  },
  tetsu: {
    idle: [0, 100, 10, -4, 66, -14, 46, -38, 50, 12, 0, -46, 12, 0],
    crouch: [0, 62, 26, -10, 62, -12, 44, -32, 54, 12, 0, -46, 14, -20],
    guard: [-8, 96, -2, 10, 48, 24, 40, 0, 50, 12, 0, -50, 12, 0],
    cguard: [-8, 60, 14, 8, 48, 22, 40, -2, 54, 12, 0, -48, 14, -20],
    jump: [0, 104, 10, 0, 52, 20, -32, 10, 28, 40, -20, -22, 26, -30],
    lW: [-4, 98, 2, 0, 30, -6, 40, -34, 50, 12, 0, -46, 12, 0], lH: [16, 94, 20, 0, 108, 2, 28, -32, 64, 12, 0, -44, 14, -20],
    hW: [-16, 98, -20, -6, 52, 8, -46, 74, 46, 12, 0, -52, 12, 0], hH: [26, 86, 34, 4, 8, -44, 102, -30, 78, 12, 0, -44, 18, -35],
    clW: [-4, 60, 18, -6, 28, -10, 34, -30, 54, 12, 0, -46, 14, -20], clH: [12, 60, 32, -10, 106, -34, 28, -30, 62, 12, 0, -44, 14, -20],
    chW: [-12, 60, 8, 0, 42, 0, -62, -20, 50, 12, 0, -52, 14, -20], chH: [14, 54, 52, 0, 20, -34, 84, -72, 64, 12, 0, -52, 16, -25],
    jlW: [0, 102, 6, 0, 40, 34, 10, -20, 28, 40, -20, -22, 28, -30], jlH: [4, 100, 22, 0, 88, -48, 6, -20, 24, 42, -20, -28, 32, -30],
    jhW: [0, 104, -16, 0, 14, 84, -10, 84, 28, 44, -20, -22, 32, -30], jhH: [6, 98, 36, 8, 74, -66, 64, -78, 20, 48, -30, -32, 42, -40],
    sW: [-24, 86, -8, 0, 42, -10, -20, -44, 40, 12, 0, -62, 12, 0], sH: [20, 84, 48, -14, 30, -58, -26, -54, 50, 14, 0, -50, 24, -30],
    hit: [-14, 96, -20, -18, 42, -42, -22, -54, 46, 12, 8, -52, 12, 0], hitlow: [-6, 84, 36, 20, 42, -58, 8, -64, 48, 12, 0, -50, 12, 0],
    open: [16, 80, 46, 16, 52, -82, -4, -88, 72, 12, 0, -42, 18, -30],
    fall: [0, 64, -70, -10, 40, 30, -30, 34, 62, 74, 30, 40, 54, 10], down: [0, 30, -88, -2, 44, -16, -36, -16, 86, 14, 60, 64, 14, 50],
    win: [0, 104, -6, -4, 60, 52, -56, 50, 42, 12, 0, -42, 12, 0],
  },
};
const mixPose = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function ik(a, t, l1, l2, s) { // two bones to a target; s picks which way the joint bends
  let dx = t.x - a.x, dy = t.y - a.y, D = Math.hypot(dx, dy) || 0.001; const m = (l1 + l2) * 0.995;
  if (D > m) { dx *= m / D; dy *= m / D; D = m; }
  const q = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - q * q)), ux = dx / D, uy = dy / D;
  return { j: { x: a.x + ux * q - uy * h * s, y: a.y + uy * q + ux * h * s }, e: { x: a.x + dx, y: a.y + dy } };
}
function solve(id, p) { // pose numbers to joints, in fighter units, y down for the canvas
  const d = DIM[id], r = PI / 180, L = p[2] * r, sn = Math.sin(L), cs = Math.cos(L);
  const hip = { x: p[0], y: p[1] }, ch = { x: hip.x + d.spine * sn, y: hip.y + d.spine * cs };
  const rot = (x, y) => ({ x: ch.x + x * cs + y * sn, y: ch.y - x * sn + y * cs });
  const hn = (p[2] * 0.65 + p[3] * 0.4) * r, head = { x: ch.x + d.neck * Math.sin(hn), y: ch.y + d.neck * Math.cos(hn) };
  const ls = rot(d.sh, -6), rs = rot(-d.sh, -8);
  const la = ik(ls, { x: ch.x + p[4], y: ch.y + p[5] }, d.ua, d.fa, -1), ra = ik(rs, { x: ch.x + p[6], y: ch.y + p[7] }, d.ua, d.fa, -1);
  const lh = { x: hip.x + d.hipw, y: hip.y }, rh = { x: hip.x - d.hipw, y: hip.y };
  const ll = ik(lh, { x: p[8], y: p[9] }, d.thigh, d.shin, 1), rl = ik(rh, { x: p[11], y: p[12] }, d.thigh, d.shin, 1);
  const f = o => ({ x: o.x, y: -o.y });
  return {
    hip: f(hip), ch: f(ch), head: f(head), lean: L, headA: (p[2] * 0.4 + p[3]) * r,
    ls: f(ls), le: f(la.j), lh: f(la.e), rs: f(rs), re: f(ra.j), rh: f(ra.e),
    lp: f(lh), lk: f(ll.j), lf: f(ll.e), lfa: -p[10] * r, rp: f(rh), rk: f(rl.j), rf: f(rl.e), rfa: -p[13] * r,
    sh: f(rot(d.sh + 26, 0)),
  };
}

// ---- Ink drawing: outline first, then shade, then light ---------------------------------------
let TINT = null; // a hit flash draws the whole fighter in one colour
const T = c => TINT || c;
function cap(c, a, b, ra, rb, ox = 0, oy = 0) {
  const g = Math.atan2(b.y - a.y, b.x - a.x);
  c.beginPath(); c.arc(a.x + ox, a.y + oy, ra, g + PI / 2, g + PI * 1.5); c.arc(b.x + ox, b.y + oy, rb, g - PI / 2, g + PI / 2); c.closePath(); c.fill();
}
const RIM = '#ff7a55';
function limb(c, caps, far) { // [from, to, radius, radius, colour pair] drawn as one inked shape
  c.fillStyle = INK; for (const k of caps) cap(c, k[0], k[1], k[2] + 4.5, k[3] + 4.5);
  if (!far) { c.fillStyle = T(RIM); for (const k of caps) cap(c, k[0], k[1], k[2], k[3]); }
  for (const k of caps) { c.fillStyle = T(far ? k[4].fs : k[4].s); cap(c, k[0], k[1], k[2] - (far ? 0 : 1), k[3] - (far ? 0 : 1), far ? 0 : 1.6, 0.4); }
  for (const k of caps) { c.fillStyle = T(far ? k[4].fl : k[4].l); cap(c, k[0], k[1], k[2] * 0.74, k[3] * 0.74, k[2] * 0.12, -k[2] * 0.17); }
}
const P2 = s => new Path2D(s);
function blob(c, path, col, far, ox = 3, oy = -4, ink = 9) {
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = ink; c.stroke(path);
  c.fillStyle = T(far ? col.fs : col.s); c.fill(path);
  c.save(); c.clip(path); c.translate(ox, oy); c.fillStyle = T(far ? col.fl : col.l); c.fill(path); c.restore();
}
function at(c, p, a, fn) { c.save(); c.translate(p.x, p.y); c.rotate(a); fn(); c.restore(); }
function line(c, w, col, d) { c.lineWidth = w; c.strokeStyle = TINT ? blend(TINT, INK, 0.25) : col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(typeof d === 'string' ? P2(d) : d); }
const ART = {
  shoe: P2('M-10-9L9-9Q12-2 24 0Q29 4 27 9L-11 9Q-14 1-10-9Z'), boot: P2('M-15-14L13-14Q17-4 31 0Q36 6 34 13L-17 13Q-20 0-15-14Z'),
  fist: P2('M-7-9Q5-13 13-8Q17 0 13 8Q4 12-7 9Z'), iron: P2('M-8-19Q12-24 23-14Q29 0 23 14Q8 22-8 18Z'),
  jacket: P2('M-17 3C-21-20-24-44-19-62Q-8-75 8-73Q23-67 23-48C23-30 16-16 18 3Q0 9-17 3Z'), shirt: P2('M4-74L19-68L21-46L9-22L2-50Z'),
  sashS: P2('M-20-7L20-7L20 7Q0 13-20 7Z'), scarf: P2('M-19-62Q0-52 21-60Q27-74 15-81Q-8-84-19-76Z'),
  chest: P2('M-28 6C-32-20-44-50-40-78Q-24-102 4-100Q36-96 42-66C43-40 28-18 28 6Q0 14-28 6Z'), strap: P2('M-36-86L-14-100L33-12L28 6L12 6Z'), belt: P2('M-31-8L31-8L31 8Q0 17-31 8Z'),
  faceS: P2('M-13-8C-14-24 16-26 17-8L18-1L21 4L17 7Q17 15 8 20Q-4 19-11 9Z'), hairS: P2('M18-9Q18-29-2-30Q-25-29-24-6Q-23 6-14 12L-10 2L-9-8Q0-7 5-14L8-6L12-13L15-5Z'), bandS: P2('M-24-10Q-4-20 19-13L18-7Q-4-14-23-4Z'),
  faceT: P2('M-17-14Q-14-27 4-27Q20-26 21-12L21-4L26 4L21 8L20 18Q12 28-2 24L-16 10Z'), hairT: P2('M22-14Q18-33-2-33Q-25-31-23-6L-16 5L-13-8Q-4-16 4-18Q14-20 22-14Z'), knot: P2('M-12-29Q-27-34-25-46Q-12-54-3-43Q1-34-4-29Z'),
  beard: P2('M-18 1L-11 10L2 10Q8 5 14 7L23 9Q27 21 18 33Q4 43-9 32Q-19 20-18 1Z'),
  lantern: P2('M-15-36Q-36-26-36 0Q-36 26-15 36L15 36Q36 26 36 0Q36-26 15-36Z'),
};
function face(c, id, e) { // eyes, brow and mouth for each expression
  const s = id === 'suzu', y = s ? 0 : -5, hurt = e === 'hit' || e === 'ko';
  if (hurt) { line(c, 3, INK, `M4 ${y - 5}L12 ${y - 1}L4 ${y + 3}`); line(c, 3, INK, `M20 ${y - 4}L16 ${y - 1}L20 ${y + 2}`); }
  else {
    c.fillStyle = T('#ffffff'); c.fill(P2(`M4 ${y - 1}Q9 ${y - 6} 14 ${y - 3}L13 ${y + 3}Q8 ${y + 4} 5 ${y + 2}Z`)); c.fill(P2(`M16 ${y - 3}L20 ${y - 3}L19 ${y + 2}L16 ${y + 2}Z`));
    c.fillStyle = INK; c.fill(P2(`M9 ${y - 4}L13 ${y - 3}L12 ${y + 3}L9 ${y + 3}Z`)); c.fill(P2(`M18 ${y - 3}L20 ${y - 3}L19 ${y + 2}L18 ${y + 2}Z`));
    line(c, 2.4, INK, `M4 ${y - 1}Q9 ${y - 6} 14 ${y - 3}`);
  }
  const d = e === 'win' ? 3 : 0;
  line(c, s ? 3.2 : 5.5, INK, hurt ? `M3 ${y - 8}L13 ${y - 11}` : `M2 ${y - 10 + d}L13 ${y - 6 - d}`); line(c, s ? 2.6 : 4.5, INK, `M17 ${y - 6 - d}L21 ${y - 8}`);
  if (s) {
    if (e === 'eff' || hurt) { c.fillStyle = INK; c.fill(P2('M8 9L16 8Q15 15 10 14Z')); c.fillStyle = T('#ffffff'); c.fill(P2('M9 9.5L15 9L14 11L10 11Z')); }
    else line(c, 2.4, INK, e === 'win' ? 'M7 9Q12 14 17 8' : 'M9 11L16 10');
  } else if (e === 'eff' || hurt || e === 'win') { c.fillStyle = INK; c.fill(P2('M6 13L20 12Q19 23 9 22Z')); c.fillStyle = T('#ffffff'); c.fill(P2('M8 14L19 13L18 16L9 17Z')); }
  else line(c, 2.6, T('#d98a78'), 'M7 16L19 15');
}

// ---- Cloth and hair: small hanging chains ----------------------------------------------------
const CHAINS = {
  suzu: [{ n: 7, len: 12, w: [15, 5], col: 'hair', on: (J) => off(J.head, J.headA, -20, -14) }, { n: 8, len: 13, w: [15, 11], col: 'accent', on: (J) => off(J.ch, J.lean, -15, -6) }],
  tetsu: [{ n: 5, len: 13, w: [14, 10], col: 'belt', on: (J) => off(J.hip, J.lean, -27, 0) }],
};
function off(p, a, x, y) { return { x: p.x + x * Math.cos(a) - y * Math.sin(a), y: p.y + x * Math.sin(a) + y * Math.cos(a) }; }
function mkActor(id, x, gy, face_ = 1, m = 1) {
  const a = { id, x, gy, face: face_, m, pose: POSE[id].idle.slice(), expr: 'n', flash: 0, t: 0, chains: null };
  for (let i = 0; i < 40; i++) hang(a); return a;
}
function hang(a) { // one step of the cloth, in screen space
  a.t++; const J = solve(a.id, a.pose), S = DIM[a.id].S * a.m;
  if (!a.chains) a.chains = CHAINS[a.id].map(() => []);
  CHAINS[a.id].forEach((k, i) => {
    const o = k.on(J), ax = a.x + a.face * S * o.x, ay = a.gy + S * o.y, L = k.len * S; let c = a.chains[i];
    if (!c.length || Math.hypot(c[0].x - ax, c[0].y - ay) > 220) { c = a.chains[i] = Array.from({ length: k.n }, (_, j) => ({ x: ax - a.face * j * L * 0.6, y: ay + j * L * 0.7, u: 0, v: 0 })); }
    c[0].x = ax; c[0].y = ay;
    for (let j = 1; j < c.length; j++) {
      const p = c[j], q = c[j - 1], wind = -a.face * (0.34 + 0.26 * Math.sin(a.t * 0.07 + j * 0.9)) * S;
      const ox = p.x, oy = p.y; p.x += p.u * 0.88 + wind; p.y += p.v * 0.88 + 0.42 * S;
      const dx = p.x - q.x, dy = p.y - q.y, D = Math.hypot(dx, dy) || 1; p.x = q.x + dx / D * L; p.y = Math.min(q.y + dy / D * L, a.floor || 9999); p.u = clamp(p.x - ox, -26, 26); p.v = clamp(p.y - oy, -26, 26);
    }
  });
}
function ribbon(c, pts, w0, w1, col) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [pad, tone, dy] of [[9, INK, 0], [0, T(col.s), 0], [-0.45, T(col.l), -0.14]]) {
    c.strokeStyle = tone;
    for (let i = 1; i < pts.length; i++) {
      const w = w0 + (w1 - w0) * i / pts.length; c.lineWidth = Math.max(1, pad < 0 ? w * 0.55 : w + pad);
      c.beginPath(); c.moveTo(pts[i - 1].x, pts[i - 1].y + w * dy); c.lineTo(pts[i].x, pts[i].y + w * dy); c.stroke();
    }
  }
}

function drawFighter(c, a) {
  const S = DIM[a.id].S * a.m, J = solve(a.id, a.pose), C = PAL[a.id], su = a.id === 'suzu';
  TINT = a.flash > 0 ? '#fff6dc' : null;
  CHAINS[a.id].forEach((k, i) => { if (a.chains && a.chains[i].length) ribbon(c, a.chains[i], k.w[0] * S, k.w[1] * S, C[k.col]); });
  c.save(); c.translate(a.x, a.gy); c.scale(a.face * S, S);
  const leg = (h, k, f, fa, far) => {
    limb(c, su ? [[h, k, 18, 16, C.pants], [k, f, 17, 12, C.pants]] : [[h, k, 28, 24, C.pants], [k, f, 24, 17, C.pants]], far);
    at(c, k, Math.atan2(f.y - k.y, f.x - k.x), () => line(c, 2.4, INK, su ? 'M4-9Q10-3 6 6' : 'M4-14Q14-4 8 10'));
    at(c, f, fa, () => { blob(c, su ? ART.shoe : ART.boot, C.shoe, far, 2, -4); line(c, 3, far ? '#a9a6c4' : '#ffffff', su ? 'M-9 8L25 8' : 'M-14 12L31 12'); });
    if (su) at(c, f, Math.atan2(f.y - k.y, f.x - k.x), () => { c.fillStyle = T(far ? C.accent.fs : C.accent.l); c.fillRect(-16, -12, 6, 24); });
  };
  const arm = (s, e, h, far) => {
    const g = Math.atan2(h.y - e.y, h.x - e.x);
    if (su) {
      limb(c, [[s, e, 13, 11, C.top], [e, h, 9, 8, C.skin]], far);
      at(c, e, g, () => { c.fillStyle = T(far ? C.accent.fs : C.accent.l); c.fillRect(1, -11, 5, 22); });
      at(c, h, g, () => { c.fillStyle = T(far ? C.wrap.fs : C.wrap.l); c.fillRect(-16, -8, 12, 16); line(c, 1.8, INK, 'M-13-8L-10 8M-8-8L-5 8'); blob(c, ART.fist, C.wrap, far, 2, -3, 8); line(c, 2, INK, 'M13-4L7-3M14 1L8 2'); });
    } else {
      limb(c, [[s, e, 25, 20, C.skin]], far);
      limb(c, [[{ x: e.x + Math.cos(g) * 6, y: e.y + Math.sin(g) * 6 }, { x: h.x - Math.cos(g) * 6, y: h.y - Math.sin(g) * 6 }, 19, 24, C.steel]], far);
      at(c, h, g, () => { line(c, 3, INK, 'M-12-23Q-7 0-12 23M-28-21Q-23 0-28 21'); blob(c, ART.iron, C.steel, far, 3, -6); line(c, 3, INK, 'M22-7L10-6M25 1L12 2M22 9L10 9'); });
    }
  };
  arm(J.ls, J.le, J.lh, true); leg(J.lp, J.lk, J.lf, J.lfa, true); leg(J.rp, J.rk, J.rf, J.rfa, false);
  limb(c, [[J.ch, J.head, su ? 8 : 16, su ? 8 : 16, C.skin]], false);
  at(c, J.hip, J.lean, () => {
    if (su) {
      blob(c, ART.jacket, C.top, false, 4, -5); c.save(); c.clip(ART.jacket); blob(c, ART.shirt, C.dark, false, 2, -2, 6); c.restore();
      line(c, 2.4, INK, 'M-14-34Q-6-30-3-20M-16-18Q-8-14-2-14'); blob(c, ART.sashS, C.accent, false, 2, -4, 8); blob(c, ART.scarf, C.accent, false, 3, -5, 8); line(c, 2.2, INK, 'M-12-70Q2-64 17-69');
    } else {
      blob(c, ART.chest, C.skin, false, 5, -7); line(c, 3, INK, 'M-6-62Q14-50 34-60M4-60Q8-40 4-14M-10-34Q0-30 16-34M-12-20Q0-16 16-20M-30-60Q-24-50-14-52');
      c.save(); c.clip(ART.chest); blob(c, ART.strap, C.sash, false, 3, -4, 8); c.restore(); blob(c, ART.belt, C.belt, false, 3, -5, 8); line(c, 3, INK, 'M-6-7L0 13M6-7L12 11');
    }
  });
  at(c, J.head, J.headA, () => {
    if (su) { blob(c, ART.faceS, C.skin, false, 3, -4, 8); face(c, 'suzu', a.expr); blob(c, ART.hairS, C.hair, false, 4, -5, 8); blob(c, ART.bandS, C.shoe, false, 1, -2, 6); }
    else { blob(c, ART.knot, C.hair, false, 3, -4, 8); blob(c, ART.faceT, C.skin, false, 4, -5, 8); blob(c, ART.beard, C.hair, false, 4, -6, 7); face(c, 'tetsu', a.expr); blob(c, ART.hairT, C.hair, false, 4, -5, 8); line(c, 3, T('#8d3c36'), 'M2-14L8 5'); }
  });
  arm(J.rs, J.re, J.rh, false);
  c.restore(); TINT = null;
}

// ---- The stage: painted once at screen size ---------------------------------------------------
function glyph(c, x, y, s) { // invented sign strokes, not letters
  c.beginPath(); const n = 3 + Math.floor(frnd(0, 3));
  for (let i = 0; i < n; i++) { const h = frnd() < 0.55, u = frnd(-0.8, 0.1), v = frnd(-0.9, 0.9); c.moveTo(x + (h ? u : v) * s, y + (h ? v : u) * s); c.lineTo(x + (h ? u + frnd(0.7, 1) : v + frnd(-0.2, 0.2)) * s, y + (h ? v : u + frnd(0.7, 1)) * s); }
  c.stroke();
}
function box(c, x, y, w, h, fill, lw = 5) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + 1); c.lineTo(x + w - 1, y + h); c.lineTo(x + 1, y + h - 1); c.closePath(); c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); } }
function poly(c, pts, fill, lw = 5) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); } }
function dots(c, x, y, w, h, gap, col, up) { c.fillStyle = col; for (let j = 0, r = 0; j < h; j += gap, r++) for (let i = (r % 2) * gap / 2; i < w; i += gap) { const s = gap * 0.36 * (up ? 1 - j / h : j / h); if (s > 0.4) { c.beginPath(); c.arc(x + i, y + j, s, 0, 7); c.fill(); } } }
function neon(c, col, w, fn) { c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.shadowColor = col; c.shadowBlur = 24; c.strokeStyle = col; c.lineWidth = w; fn(); fn(); c.shadowBlur = 0; c.strokeStyle = blend(col, '#ffffff', 0.72); c.lineWidth = w * 0.42; fn(); c.restore(); }
function paintStage(W, H, r) {
  const cv = document.createElement('canvas'); cv.width = Math.round(W * r); cv.height = Math.round(H * r);
  const c = cv.getContext('2d'); c.scale(r, r); fxSeed = 4242;
  let g = c.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#0c1033'); g.addColorStop(0.55, '#2a1d5a'); g.addColorStop(1, '#7a2a58'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 15; i++) { const x = 380 + i * 36, h = frnd(120, 330), w = frnd(34, 58); box(c, x, 470 - h, w, h + 40, blend('#221f58', '#5a2a66', frnd(0, 0.6)), 0); c.fillStyle = 'rgba(255,196,110,.5)'; for (let y = 480 - h; y < 440; y += 15) for (let q = x + 6; q < x + w - 8; q += 11) if (frnd() < 0.34) c.fillRect(q, y, 5, 7); }
  g = c.createRadialGradient(640, 470, 10, 640, 470, 270); g.addColorStop(0, 'rgba(255,150,96,.85)'); g.addColorStop(0.5, 'rgba(255,80,110,.32)'); g.addColorStop(1, 'rgba(255,80,110,0)'); c.fillStyle = g; c.fillRect(340, 180, 600, 400);
  // the lane going back: walls, small far lanterns, a gate
  poly(c, [[400, 40], [545, 250], [545, 500], [400, 562]], '#241f5c'); poly(c, [[880, 40], [735, 250], [735, 500], [880, 562]], '#2c1c55');
  for (const [a, b, m] of [[400, 545, 1], [880, 735, -1]]) for (let k = 0; k < 3; k++) { const x = a + (b - a) * (0.16 + k * 0.29), h = 92 - k * 22, y = 260 + k * 32; poly(c, [[x, y], [x + m * (30 - k * 7), y + 10], [x + m * (30 - k * 7), y + h], [x, y + h + 8]], k === 1 ? '#ffb858' : '#3e3580', 3); }
  poly(c, [[400, 560], [545, 500], [735, 500], [880, 560]], '#4a2458', 0);
  poly(c, [[560, 342], [720, 342], [728, 326], [552, 326]], '#c2343c', 4); box(c, 574, 342, 13, 162, '#a52a38', 4); box(c, 693, 342, 13, 162, '#a52a38', 4); box(c, 568, 366, 144, 11, '#a52a38', 4);
  for (let i = 0; i < 6; i++) { const x = 586 + i * 21, y = 394 + (i % 2) * 7; c.fillStyle = '#ff6a4a'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 6, 8, 0, 0, 7); c.fill(); c.stroke(); }
  // left: the noodle bar
  box(c, -20, 30, 424, 534, '#262c70', 6); dots(c, 0, 40, 398, 260, 13, 'rgba(11,10,22,.34)', true);
  for (let y = 52; y < 300; y += 22) { c.strokeStyle = 'rgba(11,10,22,.28)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, y); c.lineTo(400, y); c.stroke(); }
  for (const [x, lit] of [[34, 1], [150, 0], [262, 1]]) { box(c, x, 122, 84, 104, lit ? '#ffc766' : '#1b2052'); if (lit) { c.fillStyle = '#ff9d3f'; c.fillRect(x + 4, 178, 76, 45); poly(c, [[x + 24, 226], [x + 27, 184], [x + 38, 172], [x + 50, 184], [x + 56, 226]], '#5b2a4a', 0); } c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 42, 124); c.lineTo(x + 42, 224); c.moveTo(x, 172); c.lineTo(x + 84, 172); c.stroke(); }
  poly(c, [[-20, 268], [410, 268], [432, 312], [-20, 312]], '#b52f3c', 6); for (let x = 6; x < 420; x += 38) poly(c, [[x, 270], [x + 19, 270], [x + 22, 310], [x + 2, 310]], '#f3e3c4', 0);
  box(c, 14, 314, 372, 250, '#5b2c3a', 6); g = c.createLinearGradient(0, 316, 0, 470); g.addColorStop(0, '#ffe39a'); g.addColorStop(1, '#ff8c3a'); box(c, 24, 322, 352, 146, g, 5);
  for (let i = 0; i < 9; i++) { const x = 38 + i * 37, h = frnd(18, 34); box(c, x, 412 - h, 22, h, ['#2e8f86', '#8c3040', '#f3e3c4', '#46408a'][i % 4], 3); } c.fillStyle = INK; c.fillRect(26, 412, 348, 6);
  poly(c, [[166, 468], [170, 398], [188, 380], [214, 380], [232, 398], [236, 468]], '#f3e3c4', 5); poly(c, [[184, 380], [182, 354], [190, 340], [212, 340], [220, 354], [217, 380]], '#c98262', 5); poly(c, [[180, 350], [184, 326], [218, 326], [223, 350]], '#ffffff', 5);
  for (let i = 0; i < 5; i++) poly(c, [[26 + i * 70, 320], [94 + i * 70, 320], [92 + i * 70, 374 + (i % 2) * 6], [60 + i * 70, 366], [28 + i * 70, 376]], '#c3353f', 4);
  c.strokeStyle = '#f3e3c4'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 5; i++) glyph(c, 60 + i * 70, 344, 15);
  box(c, 6, 466, 388, 26, '#8d4a35', 6); box(c, 14, 492, 372, 72, '#4a2536', 6); for (let x = 34; x < 380; x += 32) { c.strokeStyle = 'rgba(11,10,22,.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 496); c.lineTo(x, 562); c.stroke(); }
  // right: the shuttered arcade and the drinks machine
  box(c, 876, 14, 430, 550, '#33225f', 6); dots(c, 884, 24, 404, 280, 13, 'rgba(11,10,22,.36)', true);
  for (const [x, y, lit] of [[908, 118, 0], [1020, 118, 1], [1180, 118, 0]]) { box(c, x, y, 76, 118, lit ? '#8ff0e4' : '#221a4a'); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 38, y); c.lineTo(x + 38, y + 118); c.moveTo(x, y + 44); c.lineTo(x + 76, y + 44); c.stroke(); }
  box(c, 1108, 190, 58, 44, '#8a87b8', 5); for (let i = 0; i < 4; i++) { c.fillStyle = INK; c.fillRect(1114, 198 + i * 9, 34, 3); } c.strokeStyle = INK; c.lineWidth = 11; c.beginPath(); c.moveTo(1137, 234); c.lineTo(1137, 300); c.stroke(); c.strokeStyle = '#6f6aa6'; c.lineWidth = 5; c.stroke();
  box(c, 1010, 316, 250, 248, '#6b6fa8', 6); for (let y = 326; y < 560; y += 15) { c.fillStyle = 'rgba(11,10,22,.42)'; c.fillRect(1014, y, 242, 5); }
  neon(c, '#ff3f8e', 9, () => { c.beginPath(); c.moveTo(1050, 498); c.bezierCurveTo(1044, 396, 1126, 356, 1138, 430); c.bezierCurveTo(1150, 372, 1236, 398, 1214, 494); c.moveTo(1096, 470); c.quadraticCurveTo(1134, 510, 1172, 466); c.stroke(); });
  box(c, 992, 284, 288, 34, '#1d1744', 6); neon(c, '#ffd23c', 6, () => { fxSeed = 99; for (let i = 0; i < 8; i++) glyph(c, 1018 + i * 34, 301, 10); });
  box(c, 896, 352, 96, 212, '#17a69c', 6); box(c, 906, 364, 58, 118, '#d8fff6', 4); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) box(c, 911 + i * 13, 371 + j * 38, 9, 27, ['#f2483f', '#ffd23c', '#3a5fd0', '#35c07c'][(i + j) % 4], 2); box(c, 906, 500, 70, 32, '#0c4a52', 4);
  // neon signs on the corners
  box(c, 352, 74, 66, 176, '#15123a', 6); neon(c, '#25e0e8', 6, () => { fxSeed = 11; c.strokeRect(361, 84, 48, 156); for (let i = 0; i < 4; i++) glyph(c, 385, 104 + i * 38, 13); });
  box(c, 862, 92, 66, 160, '#15123a', 6); neon(c, '#ff4f9a', 6, () => { fxSeed = 23; c.strokeRect(871, 102, 48, 140); for (let i = 0; i < 3; i++) glyph(c, 895, 126 + i * 44, 14); });
  c.strokeStyle = INK; for (let i = 0; i < 6; i++) { c.lineWidth = 2 + (i % 3); c.beginPath(); c.moveTo(-10, 20 + i * 13); c.quadraticCurveTo(frnd(400, 860), 90 + i * 20, 1290, 8 + i * 17); c.stroke(); }
  // the wet street: a smeared reflection of all of it, then the kerb and puddles
  c.fillStyle = '#10143a'; c.fillRect(0, 560, W, 160);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const R = Math.ceil(r); for (let y = 0; y < 160 * r; y += R) { const d = y / (160 * r), sy = (556 - (y / r) * 2.3) * r, sx = (Math.sin(y / r * 0.9) * 3 + Math.sin(y / r * 0.31) * 7) * d * r; c.globalAlpha = 0.62 * (1 - d * 0.75); c.drawImage(cv, 0, sy, cv.width, R, sx - 8 * r * d, 560 * r + y, cv.width + 16 * r * d, R); } c.restore();
  g = c.createLinearGradient(0, 560, 0, 720); g.addColorStop(0, 'rgba(16,18,58,.25)'); g.addColorStop(1, 'rgba(6,7,24,.86)'); c.fillStyle = g; c.fillRect(0, 560, W, 160);
  c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 562); c.lineTo(W, 562); c.stroke(); c.strokeStyle = 'rgba(160,170,240,.4)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 568); c.lineTo(W, 568); c.stroke();
  for (let i = 0; i < 26; i++) { const y = frnd(585, 712), w = frnd(30, 130); c.strokeStyle = `rgba(190,200,255,${frnd(0.06, 0.2)})`; c.lineWidth = frnd(1.5, 3.5); c.beginPath(); const x = frnd(0, W); c.moveTo(x, y); c.lineTo(x + w, y + frnd(-1, 1)); c.stroke(); }
  dots(c, 0, 640, W, 80, 14, 'rgba(6,7,22,.5)', false);
  g = c.createRadialGradient(640, 380, 330, 640, 380, 800); g.addColorStop(0, 'rgba(6,6,26,0)'); g.addColorStop(1, 'rgba(6,6,26,.62)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  return cv;
}
const GLOW = (() => { const v = document.createElement('canvas'); v.width = v.height = 128; const c = v.getContext('2d'), g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,190,110,.9)'); g.addColorStop(0.35, 'rgba(255,96,60,.36)'); g.addColorStop(1, 'rgba(255,60,50,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return v; })();

// ---- What moves in the alley: lanterns, the crowd, the rain -----------------------------------
const alley = {
  t: 0, flare: 0, cheer: 0,
  lamps: [92, 236, 392, 540, 744, 890, 1046, 1190].map((x, i) => ({ x, y: 112 + 18 * Math.sin(x / 1280 * PI), len: 46 + (i % 3) * 13, a: 0, v: 0, k: 0.86 + (i % 2) * 0.16 })),
  crowd: [432, 474, 520, 566, 716, 762, 806, 850].map((x, i) => ({ x, s: 0.62 + (i * 7 % 5) * 0.035, u: i % 3 !== 1, p: i * 1.7 })),
  rain: Array.from({ length: 130 }, () => ({ x: frnd(-60, 1340), y: frnd(-20, 720), z: frnd(0.5, 1) })), rings: [],
  kick(x, f) { for (const l of this.lamps) l.v += f * Math.sign(l.x - x || 1) * clamp(1.25 - Math.abs(l.x - x) / 900, 0.25, 1); },
  step() {
    this.t++; this.flare *= 0.965; this.cheer *= 0.97;
    for (const l of this.lamps) { l.v += -l.a * 0.012 + 0.00035 * Math.sin(this.t * 0.02 + l.x); l.v *= 0.982; l.a = clamp(l.a + l.v, -1.1, 1.1); }
    for (const d of this.rain) { d.y += 21 * d.z; d.x -= 3.4 * d.z; if (d.y > 580 + 140 * d.z) { if (d.z > 0.8) this.rings.push({ x: d.x, y: d.y - 10, t: 0 }); d.y = frnd(-90, -10); d.x = frnd(-20, 1360); } }
    for (const q of this.rings) q.t++; this.rings = this.rings.filter(q => q.t < 16);
  },
  back(c) {
    for (const m of this.crowd) {
      const y = 566 - Math.abs(Math.sin(this.t * 0.16 + m.p)) * 16 * this.cheer - 1.5 * Math.sin(this.t * 0.03 + m.p);
      c.save(); c.translate(m.x, y); c.scale(m.s, m.s); c.lineJoin = 'round'; c.strokeStyle = blend('#ff8a5e', '#ffe08a', clamp(this.flare)); c.lineWidth = 5; c.fillStyle = m.u ? '#1a1746' : '#221848';
      for (const s of CROWD.body) { c.stroke(s); c.fill(s); }
      if (m.u) { c.lineWidth = 4; c.stroke(CROWD.stick); c.fillStyle = ['#5a2460', '#1f3f7c', '#7a2c4a'][m.x % 3]; c.stroke(CROWD.dome); c.fill(CROWD.dome); c.strokeStyle = 'rgba(11,10,22,.7)'; c.lineWidth = 3; c.stroke(CROWD.ribs); }
      c.restore();
    }
    c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(-10, 108); for (const l of this.lamps) c.lineTo(l.x, l.y); c.lineTo(1290, 108); c.stroke();
    const f = clamp(this.flare * tune.lantern_flare, 0, 1.6);
    for (const l of this.lamps) this.lamp(c, l, f);
  },
  lamp(c, l, f) {
    const cx = l.x + Math.sin(l.a) * l.len * 1.5, cy = l.y + Math.cos(l.a) * l.len * 1.5, g = (150 + 190 * f) * (1 + 0.03 * Math.sin(this.t * 0.3 + l.x));
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = clamp(0.5 + f * 0.4); c.drawImage(GLOW, cx - g, cy - g, g * 2, g * 2); c.globalAlpha = clamp(0.2 + f * 0.4); c.drawImage(GLOW, cx - g * 0.9, 650 - g * 0.2, g * 1.8, g * 0.4); c.restore();
    c.save(); c.translate(l.x, l.y); c.rotate(-l.a); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, l.len); c.stroke(); c.translate(0, l.len + 26); c.scale(l.k * 0.82, l.k * 0.82); lanternBody(c, f); c.restore();
  },
  front(c) {
    c.strokeStyle = 'rgba(190,205,255,.34)'; c.lineWidth = 1.6; c.beginPath(); for (const d of this.rain) { c.moveTo(d.x, d.y); c.lineTo(d.x + 5 * d.z, d.y - 32 * d.z); } c.stroke();
    c.lineWidth = 1.6; for (const q of this.rings) { c.strokeStyle = `rgba(200,212,255,${0.5 * (1 - q.t / 16)})`; c.beginPath(); c.ellipse(q.x, q.y, 2 + q.t * 1.1, 0.8 + q.t * 0.36, 0, 0, 7); c.stroke(); }
    if (this.flare > 0.03) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,140,50,${clamp(0.17 * this.flare * tune.lantern_flare, 0, 0.4)})`; c.fillRect(-60, -60, 1400, 840); c.restore(); }
  },
};
const CROWD = {
  body: [P2('M-30 6Q-34-58-8-68L8-68Q34-58 30 6Z'), P2('M-17-88Q-18-112 0-114Q18-112 17-88Q14-68 0-66Q-14-68-17-88Z')], stick: P2('M20-40L20-150'),
  dome: P2('M-48-128Q-36-186 20-190Q76-186 88-128Q72-138 54-128Q38-138 20-128Q2-138-14-128Q-32-138-48-128Z'), ribs: P2('M20-190L20-128M20-190Q-10-170-14-130M20-190Q50-170 54-130'),
};
function lanternBody(c, f) {
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 10; c.stroke(ART.lantern);
  c.fillStyle = blend('#c4242e', '#ff9a2e', clamp(f)); c.fill(ART.lantern);
  c.save(); c.clip(ART.lantern); const g = c.createRadialGradient(0, 6, 3, 0, 4, 40); g.addColorStop(0, f > 0.25 ? '#fffbe0' : '#ffd98a'); g.addColorStop(0.5, blend('#ff6a3a', '#ffe070', clamp(f))); g.addColorStop(1, 'rgba(255,60,40,0)'); c.fillStyle = g; c.fillRect(-40, -40, 80, 80); c.restore();
  c.strokeStyle = 'rgba(80,10,24,.62)'; c.lineWidth = 3; c.stroke(P2('M-32-14Q0-6 32-14M-36 2Q0 12 36 2M-31 18Q0 28 31 18')); c.lineWidth = 4; c.stroke(P2('M0-20L0 18M-12-8Q0-14 12-8M-10 8L10 6'));
  c.fillStyle = INK; c.fill(P2('M-18-42L18-42L16-32L-16-32ZM-16 32L16 32L18 42L-18 42Z')); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(P2('M0 42L0 62')); c.strokeStyle = '#ffb648'; c.lineWidth = 3; c.stroke(P2('M0 44L0 64M-4 50L-4 62M4 50L4 62'));
}
