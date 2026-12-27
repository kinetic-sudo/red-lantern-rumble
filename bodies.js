// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is blocking a heavy and punishing it satisfying enough to want a rematch?
// Date: 2026-12-27
// The fighters' real bodies (assets/fighters.js, from MakeHuman's CC0 models), moved by the same
// poses the rules read. The hands and feet go exactly where the fight says; the rest follows.
'use strict';
window.makeBodies = function (detail) { // detail: small tiling bump textures, { skin, cloth, leather, steel }
  const D = window.FIGHTERS, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), loads = [];
  const raw = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
  const pics = new Map();
  function pic(src, srgb) { if (!src) return null; if (pics.has(src)) return pics.get(src); const t = new THREE.Texture(), im = new Image(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; loads.push(new Promise(r => { im.onload = () => { t.image = im; t.needsUpdate = true; r(); }; im.onerror = r; })); im.src = src; pics.set(src, t); return t; }
  const kinds = { skin: { roughness: 0.5, metalness: 0 }, cloth: { roughness: 0.8, metalness: 0 }, leather: { roughness: 0.45, metalness: 0 }, steel: { roughness: 1, metalness: 1 }, hair: { roughness: 0.42, metalness: 0 }, eye: { roughness: 0.12, metalness: 0 } };
  const GEOS = {};
  function geometry(id, k) {
    const q = id + k; if (GEOS[q]) return GEOS[q]; const d = D[id].meshes[k], g = GEOS[q] = new THREE.BufferGeometry(); const n = raw(d.n, Int8Array);
    g.setAttribute('position', new THREE.BufferAttribute(raw(d.p, Float32Array), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(n, v => v / 127), 3)); g.setAttribute('uv', new THREE.BufferAttribute(raw(d.uv, Float32Array), 2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(raw(d.si, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(raw(d.sw, Uint8Array), 4, true)); if (d.c) g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(raw(d.c, Uint8Array), v => (v / 204) ** 1.6), 3)); g.setIndex(new THREE.BufferAttribute(raw(d.i, Uint32Array), 1)); return g;
  }
  function material(d, rim) {
    const m = new THREE.MeshStandardMaterial({ ...kinds[d.kind], color: d.color || '#ffffff', map: pic(d.map, true), side: d.double ? THREE.DoubleSide : THREE.FrontSide, vertexColors: !!d.c }), t = detail[d.detail || d.kind];
    if (d.rough !== undefined) m.roughness = d.rough; if (d.normal) { m.normalMap = pic(d.normal); m.normalScale.setScalar(d.bump || 1); } if (d.cut) { m.alphaTest = d.cut; m.alphaToCoverage = true; }
    if (d.kind === 'steel' && t) { m.map = t.map; m.normalMap = t.normalMap; m.roughnessMap = m.metalnessMap = t.roughnessMap; m.normalScale.setScalar(0.7); }
    const grain = d.kind !== 'steel' && t && d.grain; m.onBeforeCompile = s => { // a glowing edge, fine grain, and rain-dark lower cloth
      s.uniforms.rimC = rim.c; s.uniforms.rimK = rim.k; s.uniforms.flashK = rim.f; let F = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC; uniform float rimK, flashK;' + (grain ? 'uniform sampler2D tGrain; uniform vec2 grainK; varying vec2 vGrain;' : ''));
      if (grain) { s.uniforms.tGrain = { value: t.normalMap }; s.uniforms.grainK = { value: new THREE.Vector2(d.grain[0], d.grain[1]) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGrain;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvGrain = uv;'); F = F.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec2 gr = texture2D(tGrain, vGrain * grainK.x).xy * 2. - 1.; normal = normalize(normal + vec3(gr * grainK.y, 0.));'); }
      s.fragmentShader = F.replace('#include <opaque_fragment>', 'float rimE = pow(clamp(1. - abs(dot(normalize(vViewPosition), normal)), 0., 1.), 2.6); outgoingLight += rimC * rimE * rimK + vec3(1., .82, .6) * flashK * (.12 + rimE); \n#include <opaque_fragment>');
    }; m.customProgramCacheKey = () => 'body' + (grain ? 'g' : ''); return m;
  }

  // ---- Turning joints into bone matrices ---------------------------------------------------------------------
  const A = new THREE.Matrix4(), B = new THREE.Matrix4(), C = new THREE.Matrix4(), x_ = V(), y_ = V(), z_ = V();
  function basis(M, axis, pole) { y_.copy(axis).normalize(); z_.copy(pole).addScaledVector(y_, -pole.dot(y_)); if (z_.lengthSq() < 1e-6) z_.set(y_.y, -y_.x, 0.01); z_.normalize(); x_.crossVectors(y_, z_); return M.makeBasis(x_, y_, z_); }
  function bend(a, t, l1, l2, pole) { // two bones from a to t, the joint pushed towards pole
    const d = V().subVectors(t, a); let L = d.length() || 1e-4; const grow = Math.max(1, L / ((l1 + l2) * 0.985)); l1 *= grow; l2 *= grow; d.divideScalar(L); const q = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - q * q)), p = V().copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); return V().copy(a).addScaledVector(d, q).addScaledVector(p, h);
  }
  class Body {
    constructor(id) {
      const d = D[id], S = DIM[id].S / 100; this.id = id; this.S = S; this.k = d.height / (d.joints.top[1] - d.joints.floor[1]); this.rim = { c: { value: new THREE.Color('#38ffd2') }, k: { value: 0.2 }, f: { value: 0 } };
      const j = this.j = {}; for (const n in d.joints) j[n] = V(...d.joints[n]); j.hipC = V().addVectors(j['hip.L'], j['hip.R']).multiplyScalar(0.5); j.shoC = V().addVectors(j['sho.L'], j['sho.R']).multiplyScalar(0.5);
      this.bones = D.bones.map(n => { const b = new THREE.Bone(); b.name = n; b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }); this.at = Object.fromEntries(D.bones.map((n, i) => [n, this.bones[i].matrixWorld]));
      this.skeleton = new THREE.Skeleton(this.bones, this.bones.map(() => new THREE.Matrix4())); this.root = new THREE.Group(); this.meshes = Object.keys(d.meshes).map(k => { const m = new THREE.SkinnedMesh(geometry(id, k), material(d.meshes[k], this.rim)); m.bindMode = 'detached'; m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = !d.meshes[k].cut; m.receiveShadow = false; m.name = k; this.root.add(m); return m; });
      this.yaw = null;
    }
    set(n, rest, R, pos, stretch = 1, axisR) { // rest point goes to pos, turned by R, stretched along its own axis
      const M = this.at[n]; M.makeScale(this.k, this.k, this.k); C.makeTranslation(-rest.x, -rest.y, -rest.z); M.multiply(C); if (stretch !== 1 && axisR) { A.copy(axisR).transpose(); M.premultiply(A); C.makeScale(1, stretch, 1); M.premultiply(C); M.premultiply(axisR); } M.premultiply(R); C.makeTranslation(pos.x, pos.y, pos.z); M.premultiply(C); return M;
    }
    bone(n, r0, r1, restPole, t0, t1, pole, rAxis) { // one long bone from t0 to t1
      const ax = V().subVectors(r1, r0), tx = V().subVectors(t1, t0), rb = basis(new THREE.Matrix4(), ax, restPole), tb = basis(new THREE.Matrix4(), tx, pole), st = tx.length() / (ax.length() * this.k); const R = tb.clone().multiply(rb.clone().transpose()); return this.set(n, r0, R, t0, rAxis ? 1 : st, rb);
    }
    anchor(i) { const j = this.j, u = 1 / this.k; return this.id === 'suzu' ? V(j.neck.x + 0.15, j.neck.y + 0.1, j.neck.z - 0.75).applyMatrix4(this.at.chest) : V(j.hipC.x - 1.0, j.spine1.y - 0.35, j.hipC.z - 0.9).applyMatrix4(this.at.hips); }
    face() { return V().lerpVectors(this.j.head, this.j.top, 0.5).setX(0).setZ(this.j.head.z + 0.35).applyMatrix4(this.at.head); }
    pose(f) {
      const { id, S, j, k, at } = this, p = f.pose, J = solve(id, p), P = (q, z = 0) => V(q.x * S, -q.y * S, z), W = (M, v) => v.clone().applyMatrix4(M), r = PI / 180;
      // turn the hips and shoulders into the blow
      const t = clamp((p[6] - p[4]) / 90, -1, 1), q = (p[11] - p[8]) / 110, aim = [clamp(0.12 - 0.8 * q, -0.85, 0.95), 0]; aim[1] = clamp(0.36 - 0.85 * t, -0.55, 1.15) * 0.72 + aim[0] * 0.28;
      if (!this.yaw || Math.abs(aim[0] - this.yaw[0]) > 2.2) this.yaw = aim; else this.yaw = this.yaw.map((v, i) => v + (aim[i] - v) * 0.4);
      const lean = p[2] * r, turn = (th, l) => new THREE.Matrix4().makeRotationZ(-l).multiply(B.makeRotationY(PI / 2 - th)), dir = (th, l) => V(Math.cos(th), 0, Math.sin(th)).applyMatrix4(C.makeRotationZ(-l)), Rp = turn(this.yaw[0], lean * 0.55), Rc = turn(this.yaw[1], lean * 1.06);
      const hip = P(J.hip), ch = P(J.ch), Mp = this.set('hips', j.hipC, Rp, hip).clone(), off = V().subVectors(j.chest, j.shoC).multiplyScalar(k).applyMatrix4(Rc), Mc = this.set('chest', j.chest, Rc, off.add(ch)).clone();
      const qp = new THREE.Quaternion().setFromRotationMatrix(Rp), qc = new THREE.Quaternion().setFromRotationMatrix(Rc); for (const [n, u] of [['spine1', 0.38], ['spine2', 0.72]]) this.set(n, j[n], new THREE.Matrix4().makeRotationFromQuaternion(qp.clone().slerp(qc, u)), W(Mp, j[n]).lerp(W(Mc, j[n]), u));
      // head: towards the rival, a little to the camera
      const hl = J.headA, Rh = turn(0.52 + (this.yaw[1] - 0.5) * 0.18, hl), nb = W(Mc, j.neck), nl = V().subVectors(j.head, j.neck).multiplyScalar(k), hb = nb.clone().add(nl.clone().applyMatrix4(Rc).lerp(nl.clone().applyMatrix4(Rh), 0.55)); this.set('head', j.head, Rh, hb); this.bone('neck', j.neck, j.head, V(0, 0, 1), nb, hb, dir(this.yaw[1] * 0.5 + 0.25, lean * 0.5));
      const back = V(0, 0, -1), fwd = V(0, 0, 1), FC = dir(this.yaw[1], lean), up = V(0, 1, 0);
      for (const [s, c, z] of [['.L', 'l', -1], ['.R', 'r', 1]]) {
        const out = V(z < 0 ? Math.sin(this.yaw[1]) : -Math.sin(this.yaw[1]), 0, z * Math.cos(this.yaw[1])), hand = P(J[c + 'h']), ex = clamp((hand.distanceTo(ch) / (S * (DIM[id].ua + DIM[id].fa)) - 0.62) / 0.4); hand.z = z * (d_(id).guard * (1 - ex) + 0.04 * ex);
        const cl = W(Mc, j['clav' + s]), sh = W(Mc, j['sho' + s]), reach = V().subVectors(hand, sh); sh.addScaledVector(reach.normalize(), 0.05 + 0.09 * ex); this.bone('clav' + s, j['clav' + s], j['sho' + s], up, cl, sh, V().copy(up).applyMatrix4(C.makeRotationZ(-lean)));
        const ul = j['sho' + s].distanceTo(j['elb' + s]) * k, fl = j['elb' + s].distanceTo(j['wri' + s]) * k, hw = j['wri' + s].distanceTo(j['knu' + s]) * k * 0.72, pole = V(0, -1, 0).addScaledVector(FC, -0.35).addScaledVector(out, 0.42 + 0.5 * ex);
        const wr = hand.clone().addScaledVector(reach, -hw); let el = bend(sh, wr, ul, fl, pole); wr.copy(hand).addScaledVector(V().subVectors(hand, el).normalize(), -hw); el = bend(sh, wr, ul, fl, pole);
        const ep = V().copy(el).sub(sh.clone().add(wr).multiplyScalar(0.5)); if (ep.lengthSq() < 1e-4) ep.copy(pole); this.bone('ua' + s, j['sho' + s], j['elb' + s], back, sh, el, ep); this.bone('fa' + s, j['elb' + s], j['wri' + s], back, el, wr, ep);
        const kn = V().subVectors(wr, el).normalize().multiplyScalar(j['wri' + s].distanceTo(j['knu' + s]) * k).add(wr), bk = V().copy(out).lerp(up, 0.25 + 0.6 * ex), rb = j['back' + s]; this.bone('hand' + s, j['wri' + s], j['knu' + s], rb, wr, kn, bk, true);
        { const m0 = this.at['fa' + s], md = j['mid' + s]; const mid = W(m0, md), a = new THREE.Quaternion(), b = new THREE.Quaternion(), ps = V(), sc = V(); m0.decompose(ps, a, sc); this.at['hand' + s].decompose(ps, b, sc); this.set('fw' + s, md, new THREE.Matrix4().makeRotationFromQuaternion(a.slerp(b, 0.5)), mid); }
        // legs
        const hj = W(Mp, j['hip' + s]), an = P(J[c + 'f']), high = clamp((p[c === 'l' ? 9 : 12] - 34) / 40), ang = p[c === 'l' ? 10 : 13] * r; an.z = z * d_(id).stance * (1 - 0.6 * high); an.y += d_(id).sole * (1 - high);
        const fy = lerp_(c === 'l' ? 0.3 : 0.85, this.yaw[0] * 0.6 + 0.1, high), kp = V(Math.cos(fy), 0.12, Math.sin(fy) + z * 0.25), kl = j['hip' + s].distanceTo(j['knee' + s]) * k, sl = j['knee' + s].distanceTo(j['ank' + s]) * k, gl = S * (DIM[id].thigh + DIM[id].shin) / (kl + sl), kn2 = bend(hj, an, kl * gl, sl * gl, kp), kpp = V().copy(kn2).sub(hj.clone().add(an).multiplyScalar(0.5)); if (kpp.lengthSq() < 1e-3) kpp.copy(kp);
        this.bone('th' + s, j['hip' + s], j['knee' + s], fwd, hj, kn2, kpp.clone().lerp(kp, 0.3)); this.bone('sh' + s, j['knee' + s], j['ank' + s], fwd, kn2, an, kpp.clone().lerp(kp, 0.5));
        const Rf = new THREE.Matrix4().makeRotationZ(ang).multiply(B.makeRotationY(PI / 2 - fy)), Mf = this.set('foot' + s, j['ank' + s], Rf, an); const ball = W(Mf, j['ball' + s]); this.set('toe' + s, j['ball' + s], ang < 0 && !high ? new THREE.Matrix4().makeRotationZ(ang * 0.15).multiply(B.makeRotationY(PI / 2 - fy)) : Rf, ball);
      }
    }
  }
  const lerp_ = (a, b, u) => a + (b - a) * u, d_ = id => D[id].fit;
  return { make: id => new Body(id), ready: () => Promise.all(loads), has: !!D };
};
