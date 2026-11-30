'use strict';

// =====================================================================
// 4. GEOMETRY BUILDER (merged flat-colour meshes) + INSTANCE LISTS
// =====================================================================
function GB() { this.p = []; this.n = []; this.c = []; this.u = []; }
const _gc = new THREE.Color();
GB.prototype.tri = function (ax, ay, az, bx, by, bz, cx, cy, cz, col) {
  const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (!(l > 1e-9)) return;
  nx /= l; ny /= l; nz /= l;
  _gc.setHex(col);
  this.p.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  this.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  this.c.push(_gc.r, _gc.g, _gc.b, _gc.r, _gc.g, _gc.b, _gc.r, _gc.g, _gc.b);
  // world-space texture coordinates: floors map on (x, z), walls on (along, height)
  if (Math.abs(ny) > 0.6) this.u.push(ax, az, bx, bz, cx, cz);
  else if (Math.abs(nx) > Math.abs(nz)) this.u.push(az, ay, bz, by, cz, cy);
  else this.u.push(ax, ay, bx, by, cx, cy);
};
GB.prototype.tri3 = function (a, b, c, col) { this.tri(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], col); };
GB.prototype.quad = function (a, b, c, d, col) { this.tri3(a, b, c, col); this.tri3(a, c, d, col); };
// quad whose far edge (b, c) fades to colour c2 — used for additive light pools
GB.prototype.quadGrad = function (a, b, c, d, c1, c2) {
  const start = this.c.length;
  this.quad(a, b, c, d, c1);
  if (this.c.length - start !== 18) return;
  _gc.setHex(c2);
  for (const vi of [1, 2, 4]) { const o = start + vi * 3; this.c[o] = _gc.r; this.c[o + 1] = _gc.g; this.c[o + 2] = _gc.b; }
};
GB.prototype.flat = function (x0, x1, z0, z1, y, col) { this.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], col); };
GB.prototype.rectFlat = function (x1, z1, x2, z2, w, y, col, ext) {
  let dx = x2 - x1, dz = z2 - z1;
  const L = Math.sqrt(dx * dx + dz * dz);
  if (L < 1e-6) return;
  dx /= L; dz /= L;
  const e = ext || 0;
  x1 -= dx * e; z1 -= dz * e; x2 += dx * e; z2 += dz * e;
  const px = -dz * w / 2, pz = dx * w / 2;
  this.quad([x1 + px, y, z1 + pz], [x2 + px, y, z2 + pz], [x2 - px, y, z2 - pz], [x1 - px, y, z1 - pz], col);
};
GB.prototype.ringFlat = function (cx, cz, r0, r1, a0, a1, y, col, segs) {
  const n = Math.max(1, segs | 0);
  for (let i = 0; i < n; i++) {
    const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n;
    const c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
    if (r0 <= 1e-6) this.tri(cx, y, cz, cx + r1 * c1, y, cz + r1 * s1, cx + r1 * c0, y, cz + r1 * s0, col);
    else this.quad([cx + r0 * c0, y, cz + r0 * s0], [cx + r0 * c1, y, cz + r0 * s1], [cx + r1 * c1, y, cz + r1 * s1], [cx + r1 * c0, y, cz + r1 * s0], col);
  }
};
// box: rot turns local +x towards (cos rot, sin rot) on the ground plane
GB.prototype.box = function (cx, cy, cz, sx, sy, sz, col, rot, bottom) {
  const hx = sx / 2, hz = sz / 2, y0 = cy - sy / 2, y1 = cy + sy / 2;
  const c = rot ? Math.cos(rot) : 1, s = rot ? Math.sin(rot) : 0;
  const P = (lx, lz, y) => [cx + lx * c - lz * s, y, cz + lx * s + lz * c];
  const a0 = P(-hx, -hz, y0), b0 = P(hx, -hz, y0), c0 = P(hx, hz, y0), d0 = P(-hx, hz, y0);
  const a1 = P(-hx, -hz, y1), b1 = P(hx, -hz, y1), c1 = P(hx, hz, y1), d1 = P(-hx, hz, y1);
  this.quad(a1, d1, c1, b1, col);
  this.quad(a0, a1, b1, b0, col); this.quad(b0, b1, c1, c0, col);
  this.quad(c0, c1, d1, d0, col); this.quad(d0, d1, a1, a0, col);
  if (bottom) this.quad(a0, b0, c0, d0, col);
};
// vertical cylinder / cone (rTop = 0 gives a cone)
GB.prototype.cyl = function (cx, y0, cz, rTop, rBot, h, segs, col, noCap) {
  const y1 = y0 + h;
  for (let i = 0; i < segs; i++) {
    const t0 = TAU * i / segs, t1 = TAU * (i + 1) / segs;
    const c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
    const A = [cx + rBot * c0, y0, cz + rBot * s0], B = [cx + rBot * c1, y0, cz + rBot * s1];
    if (rTop > 1e-6) {
      const Cc = [cx + rTop * c1, y1, cz + rTop * s1], Dd = [cx + rTop * c0, y1, cz + rTop * s0];
      this.quad(A, Dd, Cc, B, col);
      if (!noCap) this.tri(cx, y1, cz, Dd[0], Dd[1], Dd[2], Cc[0], Cc[1], Cc[2], col);
    } else this.tri(A[0], A[1], A[2], cx, y1, cz, B[0], B[1], B[2], col);
  }
};
// cylinder with its axis along local z (wheels)
GB.prototype.cylZ = function (cx, cy, cz, r, len, segs, col) {
  const z0 = cz - len / 2, z1 = cz + len / 2;
  for (let i = 0; i < segs; i++) {
    const t0 = TAU * i / segs, t1 = TAU * (i + 1) / segs;
    const x0 = cx + r * Math.cos(t0), y0 = cy + r * Math.sin(t0), x1 = cx + r * Math.cos(t1), y1 = cy + r * Math.sin(t1);
    this.quad([x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1], col);
    this.tri(cx, cy, z0, x1, y1, z0, x0, y0, z0, col);
    this.tri(cx, cy, z1, x0, y0, z1, x1, y1, z1, col);
  }
};
// solid ring sector (curved block)
GB.prototype.sector = function (cx, cz, r0, r1, a0, a1, y0, y1, col, segs) {
  const n = Math.max(1, segs | 0);
  const P = (r, a, y) => [cx + r * Math.cos(a), y, cz + r * Math.sin(a)];
  for (let i = 0; i < n; i++) {
    const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n;
    this.quad(P(r0, t0, y1), P(r0, t1, y1), P(r1, t1, y1), P(r1, t0, y1), col);
    this.quad(P(r1, t0, y0), P(r1, t0, y1), P(r1, t1, y1), P(r1, t1, y0), col);
    if (r0 > 1e-6) this.quad(P(r0, t1, y0), P(r0, t1, y1), P(r0, t0, y1), P(r0, t0, y0), col);
  }
  if (Math.abs(a1 - a0) < TAU - 1e-4) {
    this.quad(P(r0, a0, y0), P(r0, a0, y1), P(r1, a0, y1), P(r1, a0, y0), col);
    this.quad(P(r1, a1, y0), P(r1, a1, y1), P(r0, a1, y1), P(r0, a1, y0), col);
  }
};
// right-triangle prism: starts at ground level at (x,z) and rises to H after length L along rot
GB.prototype.wedge = function (x, z, rot, L, T, H, col) {
  const c = Math.cos(rot), s = Math.sin(rot), px = -s * T / 2, pz = c * T / 2;
  const ex = x + c * L, ez = z + s * L;
  const A1 = [x + px, 0, z + pz], A2 = [x - px, 0, z - pz];
  const B1 = [ex + px, 0, ez + pz], B2 = [ex - px, 0, ez - pz];
  const C1 = [ex + px, H, ez + pz], C2 = [ex - px, H, ez - pz];
  this.tri3(A1, B1, C1, col); this.tri3(A2, C2, B2, col);
  this.quad(A1, C1, C2, A2, col); this.quad(B1, B2, C2, C1, col);
};
// box whose walls darken towards the ground (cheap contact shading)
GB.prototype.boxAO = function (cx, cy, cz, sx, sy, sz, col, k) {
  const hx = sx / 2, hz = sz / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, dk = shade(col, k || 0.74);
  const ym = sy > 4 ? y0 + 2.6 : y1;
  const ring = (y) => [[cx - hx, y, cz - hz], [cx + hx, y, cz - hz], [cx + hx, y, cz + hz], [cx - hx, y, cz + hz]];
  const b = ring(y0), m = ring(ym), t = ring(y1);
  this.quad(t[0], t[3], t[2], t[1], col);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    this.quadGrad(b[i], m[i], m[j], b[j], dk, col);
    if (ym < y1) this.quad(m[i], t[i], t[j], m[j], col);
  }
};
// vertical arched panel (rectangle with a half-round top) on a wall facing (nx, nz)
GB.prototype.arch = function (x, y0, z, nx, nz, w, h, col, off) {
  const tx = -nz, tz = nx, hw = w / 2, o = off === undefined ? 0.06 : off;
  x += nx * o; z += nz * o;
  const hr = Math.max(0.01, h - hw), yt = y0 + hr;
  this.quad([x - tx * hw, y0, z - tz * hw], [x + tx * hw, y0, z + tz * hw], [x + tx * hw, yt, z + tz * hw], [x - tx * hw, yt, z - tz * hw], col);
  const N = 8;
  for (let i = 0; i < N; i++) {
    const c0 = Math.cos(PI * i / N) * hw, s0 = Math.sin(PI * i / N) * hw, c1 = Math.cos(PI * (i + 1) / N) * hw, s1 = Math.sin(PI * (i + 1) / N) * hw;
    this.tri(x, yt, z, x + tx * c0, yt + s0, z + tz * c0, x + tx * c1, yt + s1, z + tz * c1, col);
  }
};
// box that narrows towards the top along x (car cabins): bottom length lb, top length lt shifted by sh
GB.prototype.taper = function (cx, y0, cz, lb, lt, sh, sy, sz, col) {
  const y1 = y0 + sy, hz = sz / 2, hzt = hz * 0.9;
  const a0 = [cx - lb / 2, y0, -hz + cz], b0 = [cx + lb / 2, y0, -hz + cz], c0 = [cx + lb / 2, y0, hz + cz], d0 = [cx - lb / 2, y0, hz + cz];
  const a1 = [cx + sh - lt / 2, y1, -hzt + cz], b1 = [cx + sh + lt / 2, y1, -hzt + cz], c1 = [cx + sh + lt / 2, y1, hzt + cz], d1 = [cx + sh - lt / 2, y1, hzt + cz];
  this.quad(a1, d1, c1, b1, col);
  this.quad(a0, a1, b1, b0, col); this.quad(b0, b1, c1, c0, col);
  this.quad(c0, c1, d1, d0, col); this.quad(d0, d1, a1, a0, col);
};
// thin square beam between two points in space (wires, rails, frames)
GB.prototype.beam = function (ax, ay, az, bx, by, bz, t, col) {
  let dx = bx - ax, dy = by - ay, dz = bz - az;
  const L = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (L < 1e-6) return;
  dx /= L; dy /= L; dz /= L;
  let sx = -dz, sz = dx;
  const sl = Math.sqrt(sx * sx + sz * sz);
  if (sl < 1e-6) { sx = 1; sz = 0; } else { sx /= sl; sz /= sl; }
  const h = t / 2, ux = dy * sz * h, uy = (dz * sx - dx * sz) * h, uz = -dy * sx * h;
  sx *= h; sz *= h;
  const A = [[ax - sx - ux, ay - uy, az - sz - uz], [ax + sx - ux, ay - uy, az + sz - uz], [ax + sx + ux, ay + uy, az + sz + uz], [ax - sx + ux, ay + uy, az - sz + uz]];
  const B = A.map((p) => [p[0] + dx * L, p[1] + dy * L, p[2] + dz * L]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(A[i], B[i], B[j], A[j], col); }
};
// extrude a side silhouette (points [x, y] in order round the outline) across the width of a vehicle
GB.prototype.profile = function (pts, zh, col, o) {
  o = o || {};
  const n = pts.length;
  let cx = 0, cy = 0;
  for (const p of pts) { cx += p[0]; cy += p[1]; }
  cx /= n; cy /= n;
  const sc = o.side === undefined ? col : o.side;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const c = (o.seg && o.seg[i] !== undefined && o.seg[i] !== null) ? o.seg[i] : col;
    if (c >= 0) this.quad([a[0], a[1], -zh], [b[0], b[1], -zh], [b[0], b[1], zh], [a[0], a[1], zh], c);
    if (!o.open) { this.tri(cx, cy, -zh, b[0], b[1], -zh, a[0], a[1], -zh, sc); this.tri(cx, cy, zh, a[0], a[1], zh, b[0], b[1], zh, sc); }
  }
};
GB.prototype.build = function () {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
  g.computeBoundingSphere();
  return g;
};

// shared materials
const matWorld = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const matVeh = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 55, specular: 0x3a3a3a });   // a little shine for vehicles
const matGlow = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

// instance lists: [x, y, z, sx, sy, sz, rotY, colour]
const I = { trunk: [], crown: [], pole: [], head: [], glow: [], pillar: [], winLit: [], winDark: [], bollard: [],
  shopLit: [[], [], [], [], [], []], shopDark: [[], [], [], [], [], []], shutter: [], ashoka: [],
  decal: [[], [], [], []], posters: [], stain: [], barr: [], sigNS: [], sigEW: [], bandLit: [], bandDark: [], amber: [], hoard: [[], [], [], [], [], []] };
function put(list, x, y, z, sx, sy, sz, ry, col) { list.push([x, y, z, sx, sy, sz, ry || 0, col === undefined ? -1 : col]); }
const _dummy = new THREE.Object3D(), _ic = new THREE.Color();
function buildInst(geo, mat, list, useColor) {
  const n = list.length;
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
  for (let i = 0; i < n; i++) {
    const a = list[i];
    _dummy.position.set(a[0], a[1], a[2]);
    _dummy.rotation.set(0, a[6], 0);
    _dummy.scale.set(a[3], a[4], a[5]);
    _dummy.updateMatrix();
    m.setMatrixAt(i, _dummy.matrix);
    if (useColor) { _ic.setHex(a[7] >= 0 ? a[7] : 0xffffff); m.setColorAt(i, _ic); }
  }
  m.count = n;
  m.instanceMatrix.needsUpdate = true;
  if (useColor && m.instanceColor) m.instanceColor.needsUpdate = true;
  m.frustumCulled = false;
  scene.add(m);
  return m;
}
