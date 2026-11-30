'use strict';

// =====================================================================
// 5b. DELHI STREET LIFE — the things that make it read as Delhi
// =====================================================================
// ---------------- painted kerbs on the main avenues ----------------
for (const r of roads) {
  const main = r.avenue || (!r.vert && r.z1 === 0) || (r.vert && r.x1 === 0 && !r.narrow);
  if (!main) continue;
  const L = r.vert ? r.z2 - r.z1 : r.x2 - r.x1, off = r.w / 2 - 0.28;
  let i = 0;
  for (let d = 0; d + 1.7 <= L; d += 1.7, i++) {
    for (const sd of [-1, 1]) {
      const ax = r.vert ? r.x1 + sd * off : r.x1 + d, az = r.vert ? r.z1 + d : r.z1 + sd * off;
      const bx = r.vert ? ax : ax + 1.7, bz = r.vert ? az + 1.7 : az;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (hyp(mx, mz) < 184 || hyp(mx - ARCH.x, mz - ARCH.z) < 62 || hyp(mx - RBT.x, mz - RBT.z) < 29 || roadAt(mx, mz, 0.3, r)) continue;
      gG.rectFlat(ax, az, bx, bz, 0.56, Y_MARK, (i % 2) ? 0x26282c : 0xf0c419);
    }
  }
}

// ---------------- central verge with railing on the two big east-west avenues ----------------
function median(x0, x1, z, self) {
  let run = null;
  const flush = () => { if (run) { const b = addBox(run[0], run[1], z - 0.5, z + 0.5, 1.1); b.low = true; run = null; } };
  for (let x = x0; x + 6 <= x1; x += 6) {
    const mx = x + 3;
    if (roadAt(mx, z, 5, self) || hyp(mx - RBT.x, z - RBT.z) < 34) { flush(); continue; }
    gB.box(mx, 0.2, z, 6, 0.4, 0.95, 0xb9b3a6);
    gB.box(mx, 0.42, z, 6, 0.04, 0.6, 0x4a7a3c);
    gB.box(mx, 1.0, z, 6, 0.07, 0.07, 0x2f6b3a);
    gB.box(mx, 0.7, z, 6, 0.05, 0.05, 0x2f6b3a);
    for (const e of [-2, 0, 2]) gB.box(mx + e, 0.7, z, 0.08, 0.62, 0.08, 0x2f6b3a);
    if ((x / 6) % 2 === 0) gB.cyl(mx + 1, 0.4, z, 0.25, 0.42, 0.75, 6, 0x3f7a38);
    if (run) run[1] = x + 6; else run = [x, x + 6];
  }
  flush();
}
median(222, 462, 0, roads.find((r) => !r.vert && r.z1 === 0 && r.x1 > 0));
median(-600, -228, 0, roads.find((r) => !r.vert && r.z1 === 0 && r.x1 < 0));

// ---------------- elevated metro line on concrete piers ----------------
const METRO = { z: -350, y: 9, station: -270 };
(function () {
  const Z = METRO.z, Y = METRO.y, CON = 0xbab7af, CON2 = 0xa9a69e;
  const self = roads.find((r) => !r.vert && r.z1 === Z);
  for (let x = -616; x <= 616; x += 28) {
    if (roadAt(x, Z, 5, self)) continue;
    gB.cyl(x, 0, Z, 0.95, 1.08, Y - 1.6, 8, CON, true);
    gB.box(x, Y - 1.15, Z, 2.3, 0.9, 6.6, CON2);
    addCircle(x, Z, 1.2, Y, { solid: true });
    gB.beam(x, Y + 0.6, Z + 4.1, x, Y + 5.6, Z + 4.1, 0.14, 0x6f747a);              // overhead-line mast
    gB.beam(x, Y + 5.5, Z + 4.1, x, Y + 5.5, Z - 1, 0.1, 0x6f747a);
  }
  gB.box(0, Y - 0.35, Z, 1376, 0.7, 8.6, CON);                                       // deck
  for (const s of [-1, 1]) gB.box(0, Y + 0.55, Z + s * 4.2, 1376, 1.1, 0.22, 0xc9c6be); // parapets
  for (const s of [-1.9, -0.9, 0.9, 1.9]) gB.box(0, Y + 0.06, Z + s, 1376, 0.1, 0.12, 0x5a5d62);   // rails
  gB.beam(-686, Y + 5.3, Z - 1, 686, Y + 5.3, Z - 1, 0.05, 0x2a2c30);                // contact wire
  // station: wider platforms under a long roof
  const SX = METRO.station;
  gB.box(SX, Y - 0.2, Z, 64, 0.5, 19.6, CON);
  for (const s of [-1, 1]) {
    gB.box(SX, Y + 0.75, Z + s * 7.6, 64, 1.5, 0.2, 0x9fc4d6);
    gB.box(SX, Y + 0.35, Z + s * 5.6, 64, 0.6, 3.4, 0xcfccc4);                       // platform
    gB.box(SX, Y + 0.67, Z + s * 4.05, 64, 0.04, 0.3, 0xf0c419);                     // yellow safety line
    for (let x = SX - 28; x <= SX + 28; x += 14) {
      gB.cyl(x, 0, Z + s * 9.45, 0.42, 0.46, Y - 0.4, 8, CON, true);
      addCircle(x, Z + s * 9.45, 0.5, Y, { solid: true });
      gB.beam(x, Y + 0.6, Z + s * 7.2, x, Y + 5.6, Z + s * 7.2, 0.18, 0x4a4f57);
    }
    sign(SIGN_METRO, SX, Y + 0.8, Z + s * 7.7, 7, 1.3, 0, s);
  }
  gB.box(SX, Y + 5.75, Z, 66, 0.3, 16.4, 0xd9dde0);
  gB.box(SX, Y + 6.05, Z, 66, 0.3, 9, 0xc6cbd0);
  mapRects.push([SX - 32, Z - 7.7, 64, 15.4, 4]);
})();

// ---------------- Old Delhi: utility poles with tangled overhead wires ----------------
(function () {
  const wire = (ax, ay, az, bx, by, bz, sag) => {
    const m1x = ax + (bx - ax) / 3, m1z = az + (bz - az) / 3, m2x = ax + (bx - ax) * 2 / 3, m2z = az + (bz - az) * 2 / 3;
    const y1 = ay + (by - ay) / 3 - sag, y2 = ay + (by - ay) * 2 / 3 - sag;
    gB.beam(ax, ay, az, m1x, y1, m1z, 0.045, 0x1c1c1c); gB.beam(m1x, y1, m1z, m2x, y2, m2z, 0.045, 0x1c1c1c); gB.beam(m2x, y2, m2z, bx, by, bz, 0.045, 0x1c1c1c);
  };
  const poles = [];
  for (let z = -204; z > -476; z -= 21) {
    if (Math.abs(z + 210) < 12 || Math.abs(z + 350) < 12) continue;
    const s = (poles.length % 2) ? 1 : -1, x = s * 4.3;
    gB.box(x, 4.1, z, 0.22, 8.2, 0.22, 0x6a6258);
    gB.box(x, 7.5, z, 1.5, 0.1, 0.1, 0x4a443c); gB.box(x, 6.9, z, 1.1, 0.1, 0.1, 0x4a443c);
    if (poles.length % 3 === 0) gB.box(x - s * 0.1, 5.6, z + 0.35, 0.6, 0.9, 0.5, 0x7d8288);        // transformer / junction box
    addCircle(x, z, 0.22, 8);
    poles.push([x, z]);
  }
  for (let i = 0; i < poles.length - 1; i++) {
    const a = poles[i], b = poles[i + 1];
    for (let k = 0; k < 3; k++) wire(a[0] + (k - 1) * 0.5, 7.5 - k * 0.02, a[1], b[0] + (1 - k) * 0.5, 7.5, b[1], 0.5 + k * 0.25);
    wire(a[0], 6.9, a[1], b[0], 6.9, b[1], 1.1);
    wire(a[0], 7.0, a[1], -a[0] * 1.45, 5.5 + rr(0, 2), a[1] - rr(3, 12), 0.5);                       // drops to shop fronts
    wire(a[0], 6.6, a[1], a[0] * 1.42, 4.8 + rr(0, 2.5), a[1] - rr(2, 9), 0.3);
  }
})();

// ---------------- street vendors' carts, and a few resting cows ----------------
const vendorSpots = [], stallSpots = [];
const momoSpots = [];       // momo carts: { x, z, vx, vz, rot, lidX, lidY, lidZ } (steam, vendor talk and minimap dots: 23d-momos.js, 18-hud.js)
const smokerSpots = [];     // seated chai-stall customers who smoke: [mouthX, mouthY, mouthZ, facing] (puffs are made in 23c-sutta.js)
function cart(x, z, rot, goods) {
  const c = Math.cos(rot), s = Math.sin(rot), P = (lx, lz) => [x + lx * c - lz * s, z + lx * s + lz * c];
  gB.box(x, 0.92, z, 1.9, 0.1, 1.1, 0x8a6a3c, rot);
  gB.box(x, 0.8, z, 1.8, 0.16, 1.0, 0x1f5fa8, rot);
  for (const e of [[-0.6, 0.58], [-0.6, -0.58], [0.6, 0.58], [0.6, -0.58]]) { const p = P(e[0], e[1]); gB.box(p[0], 0.4, p[1], 0.72, 0.72, 0.05, 0x25272b, rot); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const p = P(-0.66 + i * 0.44, -0.26 + j * 0.52);
    gB.box(p[0], 1.08, p[1], 0.36, 0.22 + rnd() * 0.14, 0.42, goods[(i + j) % goods.length], rot);
  }
  const u = P(0.75, 0);
  gB.box(u[0], 1.85, u[1], 0.06, 1.9, 0.06, 0x6f747a);
  gB.cyl(u[0], 2.75, u[1], 0, 1.5, 0.5, 8, pick(SHOPC));
  const v = P(0, 0.95);
  vendorSpots.push([v[0], v[1], rot - PI / 2]);
  stallSpots.push([x, z, goods === FRUIT ? 'Juice' : 'Golgappa', goods === FRUIT ? 20 : 15]);
  addCircle(x, z, 1.05, 2);
}
const FRUIT = [0xf08a24, 0xc8322b, 0x6aa84f, 0xf2c94c], SNACK = [0xe8e2d0, 0xd9a05b, 0xb3261e, 0x5aa55a];
for (const z of [228, 262, 301, 340]) cart(5.25, z, PI / 2, FRUIT);
for (const z of [245, 285, 322]) cart(-5.25, z, -PI / 2, SNACK);
for (const z of [-240, -400]) cart(3.45, z, PI / 2, FRUIT);
for (const z of [-300, -440]) cart(-3.45, z, -PI / 2, SNACK);
for (let k = 0; k < 5; k++) { const a = 0.5 + k * 1.2; cart(ARCH.x + 34.5 * Math.cos(a), ARCH.z + 34.5 * Math.sin(a), a + PI / 2, k % 2 ? SNACK : FRUIT); }
function cow(x, z, rot, col) {
  const c = Math.cos(rot), s = Math.sin(rot), P = (lx, lz) => [x + lx * c - lz * s, z + lx * s + lz * c];
  gB.box(x, 1.02, z, 1.8, 0.78, 0.68, col, rot);
  let p = P(0.55, 0); gB.box(p[0], 1.5, p[1], 0.45, 0.25, 0.4, col, rot);
  p = P(1.15, 0); gB.box(p[0], 1.2, p[1], 0.55, 0.42, 0.38, col, rot);
  p = P(1.42, 0); gB.box(p[0], 1.1, p[1], 0.14, 0.26, 0.3, shade(col, 0.7), rot);
  for (const e of [0.17, -0.17]) { p = P(1.02, e); gB.box(p[0], 1.5, p[1], 0.07, 0.2, 0.07, 0x3a3328, rot); }
  for (const e of [[0.7, 0.24], [0.7, -0.24], [-0.7, 0.24], [-0.7, -0.24]]) { p = P(e[0], e[1]); gB.box(p[0], 0.32, p[1], 0.16, 0.64, 0.16, shade(col, 0.85), rot); }
  p = P(-0.95, 0); gB.box(p[0], 0.85, p[1], 0.06, 0.7, 0.06, shade(col, 0.6), rot);
  addCircle(x, z, 0.95, 1.5);
}
cow(-14, -512, 0.4, 0xe9e4d8); cow(-60, 392, 2.2, 0x8a6a4a); cow(216.6, 150, 1.5, 0xe9e4d8); cow(-3.3, -420, -1.4, 0xcfc4ae);

// ---------------- blinking amber signals at the big junctions ----------------
for (const n of nodes) {
  if (!n.grid || n.blocked || n.adj.length < 3 || hyp(n.x, n.z) < 200) continue;
  if (Math.abs(n.z - METRO.z) < 2 || (Math.abs(n.x) < 2 && n.z < 0)) continue;
  if (isCamJ(n.x, n.z)) continue;
  for (const sg of [1, -1]) {
    const x = n.x + sg * 8.3, z = n.z + sg * 8.3;
    if (pointBlocked(x, z, 0.5) || roadAt(x, z, -0.3)) continue;
    gB.box(x, 2.6, z, 0.16, 5.2, 0.16, 0x3a3f46);
    gB.box(x, 4.7, z, 0.42, 1.3, 0.42, 0x1c1e22);
    put(I.amber, x, 4.7, z, 1.45, 1, 4.2);
    addCircle(x, z, 0.2, 5);
  }
}

// ---------------- Red Fort wall: blind arches along the front ----------------
for (let x = -306; x <= 306; x += 12) {
  if (Math.abs(x) < 26 || Math.abs(Math.abs(x) - 165) < 13) continue;
  gB.arch(x, 1.6, -549, 0, 1, 5.6, 9.6, C.redDark, 0.05);
}

// ---------------- India Gate: canopy behind the arch ----------------
(function () {
  const cx = ARCH.x + 25, cz = ARCH.z, S = C.stone;
  gB.cyl(cx, 0.2, cz, 3.4, 3.7, 0.5, 8, C.stoneDark);
  for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2; gB.cyl(cx + 2.2 * Math.cos(a), 0.7, cz + 2.2 * Math.sin(a), 0.32, 0.38, 6.2, 8, S, true); }
  gB.cyl(cx, 6.9, cz, 3.3, 3.3, 0.5, 8, C.stoneDark);
  gB.cyl(cx, 7.4, cz, 1.2, 2.9, 1.5, 8, S);
  gB.cyl(cx, 8.9, cz, 0, 1.2, 1.1, 8, S);
  addCircle(cx, cz, 3.5, 9, { solid: true });
})();

// ---------------- people who stand about: [x, z, facing, preset index or 'cop', pose] ----------------
const staticPeople = [];

// ---------------- road damage, manholes and litter ----------------
for (const r of roads) {
  const L = r.vert ? r.z2 - r.z1 : r.x2 - r.x1, hw = r.w / 2;
  for (let d = 12; d < L - 12; d += rr(13, 28)) {
    const t = rnd();
    let kind, off, sx, sz;
    if (t < 0.28) { kind = 0; off = rr(-hw + 1.6, hw - 1.6); sx = rr(1.6, 3.2); sz = sx * rr(0.7, 1); }
    else if (t < 0.5) { kind = 3; off = rr(-hw + 2, hw - 2); sx = rr(2.5, 5); sz = rr(2, 3.2); }
    else if (t < 0.6) { kind = 2; off = (rnd() < 0.5 ? -1 : 1) * rr(1.2, 2.5); sx = 1.0; sz = 1.0; }
    else { kind = 1; off = (rnd() < 0.5 ? -1 : 1) * (hw + rr(-1.3, 1.5)); sx = rr(2.2, 4); sz = rr(1.8, 3); }
    const x = r.vert ? r.x1 + off : r.x1 + d, z = r.vert ? r.z1 + d : r.z1 + off;
    if (!markOK(x, z, r)) continue;
    put(I.decal[kind], x, Y_MARK + 0.02 + kind * 0.003, z, sx, 1, sz, rnd() * TAU);
  }
}
for (const R of RING) for (let i = 0; i < 14; i++) {
  const a = rnd() * TAU, kind = i % 4 === 0 ? 0 : (i % 4 === 1 ? 3 : 1), rr2 = R.c + rr(-R.w / 2 + 1.5, R.w / 2 - 1.5);
  put(I.decal[kind], rr2 * Math.cos(a), Y_MARK + 0.02 + kind * 0.003, rr2 * Math.sin(a), rr(1.8, 3.4), 1, rr(1.6, 2.8), rnd() * TAU);
}

// ---------------- rubbish heaps on street corners ----------------
function garbage(x, z, s) {
  if (pointBlocked(x, z, 1.2)) return;
  gB.cyl(x, 0, z, 0.35 * s, 1.7 * s, 0.75 * s, 7, 0x4d463a, true);
  gB.cyl(x + 0.5 * s, 0, z - 0.4 * s, 0.2 * s, 1.0 * s, 0.5 * s, 6, 0x5a5144);
  const bits = [0xf4f4f4, 0x3c8dbc, 0xe05a9a, 0xf2c94c, 0x26282c, 0xd9d9d9, 0x7ac27a];
  for (let i = 0; i < 16; i++) {
    const a = rnd() * TAU, d = rnd() * 1.5 * s;
    gB.box(x + Math.cos(a) * d, 0.12 + (1.5 * s - d) * 0.42 * rnd(), z + Math.sin(a) * d, rr(0.2, 0.5), rr(0.1, 0.3), rr(0.2, 0.45), pick(bits), rnd() * 3);
  }
  put(I.decal[1], x, Y_MARK + 0.03, z, 5.5 * s, 1, 5 * s, rnd() * TAU);
  addCircle(x, z, 1.1 * s, 1);
}
(function () {
  let k = 0;
  for (const n of nodes) {
    if (!n.grid || n.blocked || n.adj.length < 3 || hyp(n.x, n.z) < 200) continue;
    if (isCamJ(n.x, n.z)) continue;
    if ((k++) % 2) continue;
    const sx = (k % 4 < 2) ? 1 : -1;
    const x = n.x + sx * 8.9, z = n.z - sx * 8.9;
    if (!roadAt(x, z, 0)) garbage(x, z, rr(0.8, 1.25));
  }
  garbage(-22, -492.5, 1.5); garbage(42, 374, 1.2); garbage(212.5, -498, 1.4);
})();

// ---------------- yellow police barricades ----------------
function barricade(x, z, rot) {     // rot: the direction the board runs along
  const c = Math.cos(rot), s = Math.sin(rot);
  for (const e of [-0.95, 0.95]) {
    const px = x + c * e, pz = z + s * e;
    gB.beam(px - s * 0.38, 0, pz + c * 0.38, px, 1.5, pz, 0.07, 0x3a3f46);
    gB.beam(px + s * 0.38, 0, pz - c * 0.38, px, 1.5, pz, 0.07, 0x3a3f46);
  }
  gB.box(x, 0.98, z, 2.2, 1.0, 0.05, 0xd9b21a, rot);
  put(I.barr, x - s * 0.04, 0.98, z + c * 0.04, 2.2, 1.0, 1, Math.atan2(-s, c));
  put(I.barr, x + s * 0.04, 0.98, z - c * 0.04, 2.2, 1.0, 1, Math.atan2(s, -c));
  for (const e of [-0.8, 0, 0.8]) addCircle(x + c * e, z + s * e, 0.34, 1.5);
}
barricade(-1.9, 178, 0); barricade(1.9, 184, 0);
staticPeople.push([-4.2, 181, 0.2, 'cop', 'stand']);
for (const k of [0, 2, 4, 6]) {      // a police check on every other radial, just outside the Inner Circle
  const a = CP_RADIALS[k], ux = Math.cos(a), uz = Math.sin(a), lx = -uz, lz = ux, r0 = cpEdge(0, 1);
  barricade((r0 + 9) * ux - 2.6 * lx, (r0 + 9) * uz - 2.6 * lz, a + PI / 2);
  barricade((r0 + 13.5) * ux + 2.6 * lx, (r0 + 13.5) * uz + 2.6 * lz, a + PI / 2);
  staticPeople.push([(r0 + 11) * ux + 4.6 * lx, (r0 + 11) * uz + 4.6 * lz, a + PI, 'cop', 'stand']);
}
for (let k = 0; k < 16; k++) {
  const a = (k + 0.5) * TAU / 16;
  barricade(ARCH.x + 43 * Math.cos(a), ARCH.z + 43 * Math.sin(a), a + PI / 2);
  if (k % 4 === 0) staticPeople.push([ARCH.x + 40.6 * Math.cos(a + 0.1), ARCH.z + 40.6 * Math.sin(a + 0.1), a, 'cop', 'stand']);
}
barricade(-3.3, -198, PI / 2); barricade(3.3, -198, PI / 2); barricade(-3.3, -476, PI / 2); barricade(3.3, -476, PI / 2);
barricade(-8, -541, 0); barricade(8, -541, 0);
staticPeople.push([-10.5, -539.5, PI / 2, 'cop', 'stand']); staticPeople.push([5.2, -200, PI / 2, 'cop', 'stand']);
for (const nk of [[-120, 210, 0], [124, -210, 0], [-350, -100, PI / 2], [490, 300, PI / 2], [-490, 120, PI / 2]]) {
  const c = Math.cos(nk[2]), s = Math.sin(nk[2]);
  barricade(nk[0], nk[1], nk[2]); barricade(nk[0] + c * 5, nk[1] + s * 5, nk[2]);
  staticPeople.push([nk[0] + c * 2.5, nk[1] + s * 2.5, nk[2] + PI / 2, 'cop', 'stand']);
}

// ---------------- tea stalls with a bench and plastic stools ----------------
let chaiN = 0;
// a seated customer with a cigarette: a tiny white stick with an orange tip at the mouth (head is 1.675 m up, minus 0.42 for sitting)
function smoker(px, pz, h) {
  const ch = Math.cos(h), sh = Math.sin(h), my = Y_ENT + 1.2;
  gB.box(px + ch * 0.16, my, pz + sh * 0.16, 0.09, 0.012, 0.012, 0xf4f1e8, h);
  gB.box(px + ch * 0.215, my, pz + sh * 0.215, 0.016, 0.014, 0.014, 0xff6a14, h);
  smokerSpots.push([px + ch * 0.225, my, pz + sh * 0.225, h]);
}
function chaiStall(x, z, rot) {
  const k = chaiN++;
  const c = Math.cos(rot), s = Math.sin(rot), P = (lx, lz) => [x + lx * c - lz * s, z + lx * s + lz * c];
  gB.boxAO(x, 1.1, z, 1.3, 2.2, 2.3, pick([0x1f6b8a, 0x2f8f4f, 0x8a3a2a]), rot);
  let p = P(0.85, 0); gB.box(p[0], 0.98, p[1], 0.5, 0.08, 2.3, 0x8a6a3c, rot);
  p = P(0.66, 0); put(I.shopLit[2], p[0] + c * 0.02, 1.55, p[1] + s * 0.02, 2.0, 1.1, 1, Math.atan2(c, s));
  sign(0, p[0], 2.05, p[1], 2.1, 0.5, c, s);
  p = P(1.1, 0); gB.box(p[0], 2.3, p[1], 1.9, 0.06, 2.7, 0x8a8f96, rot);
  p = P(0.85, 0.6); gB.cyl(p[0], 1.02, p[1], 0.13, 0.19, 0.26, 8, 0xa9a9a9);
  p = P(0.85, 0.15); gB.box(p[0], 1.1, p[1], 0.3, 0.16, 0.36, 0x26282c, rot);
  for (const e of [-0.3, -0.5, -0.7]) { p = P(0.9, e); gB.cyl(p[0], 1.02, p[1], 0.04, 0.035, 0.1, 6, 0xd9c9a0); }
  p = P(2.5, 0); gB.box(p[0], 0.46, p[1], 0.42, 0.07, 1.9, 0x8a6a3c, rot);
  for (const e of [-0.8, 0.8]) { p = P(2.5, e); gB.box(p[0], 0.22, p[1], 0.36, 0.44, 0.07, 0x6b4a2f, rot); }
  for (const e of [[1.9, 1.5], [3.0, -1.4]]) { p = P(e[0], e[1]); gB.cyl(p[0], 0, p[1], 0.2, 0.25, 0.46, 8, 0xc8322b); }
  p = P(2.5, 0.45); staticPeople.push([p[0], p[1], rot + PI, 3, 'sit']); if (k % 2 === 0) smoker(p[0], p[1], rot + PI);
  p = P(2.5, -0.45); staticPeople.push([p[0], p[1], rot + PI, 14, 'sit']); if (k % 3 === 1) smoker(p[0], p[1], rot + PI);
  if (k % 2 === 0) {          // a small hanging cigarette-brand board at the corner of the awning, made like the sign above
    p = P(2.08, -1.15); const q1 = P(2.08, -1.5), q2 = P(2.08, -0.8);
    gB.box(q1[0], 2.15, q1[1], 0.012, 0.3, 0.012, 0x3a3f46, rot); gB.box(q2[0], 2.15, q2[1], 0.012, 0.3, 0.012, 0x3a3f46, rot);
    gB.box(p[0] - c * 0.02, 1.93, p[1] - s * 0.02, 0.03, 0.3, 0.92, 0x15181c, rot);
    sign(SIGN_SUTTA, p[0], 1.93, p[1], 0.86, 0.26, c, s);
  }
  p = P(0.95, 1.55); staticPeople.push([p[0], p[1], rot, 9, 'stand']);
  addCircle(x, z, 1.35, 2.3, { solid: true });
  p = P(2.5, 0); addCircle(p[0], p[1], 1.0, 1);
  p = P(1.4, 0); stallSpots.push([p[0], p[1], 'Chai', 10]);
}
chaiStall(192, -42, PI); chaiStall(-192, 42, 0); chaiStall(52, -193, PI / 2); chaiStall(-30, 391, PI / 2);
chaiStall(120, 451, -PI / 2); chaiStall(62, -512, PI / 2); chaiStall(-306, 228, PI / 2); chaiStall(ARCH.x - 20, ARCH.z + 30, -PI / 2);

// ---------------- momo carts (thela): red wheeled counter, aluminium steamer with a lid, chutney bottles, a banner ----------------
// rot: the way the customers face; local +x is the customer side, +z runs along the cart. See refs/momos/ for the photos.
function momoThela(x, z, rot) {
  const c = Math.cos(rot), s = Math.sin(rot), P = (lx, lz) => [x + lx * c - lz * s, z + lx * s + lz * c];
  const STEEL = 0xbcc2c8, STEEL2 = 0xaab0b6, DARK = 0x26282c;
  let p = P(0, 0);
  gB.box(p[0], 0.34, p[1], 0.86, 0.05, 1.46, 0x4a4f57, rot);                                  // lower shelf
  gB.box(p[0], 0.66, p[1], 0.9, 0.5, 1.5, 0xb3261e, rot);                                     // the red counter
  gB.box(p[0], 0.945, p[1], 1.0, 0.04, 1.6, 0xd2d6da, rot);                                   // steel top
  for (const e of [-1, 1]) { p = P(0.455 * e, 0); gB.box(p[0], 0.66, p[1], 0.02, 0.34, 1.3, e > 0 ? 0xf2e6c8 : 0x8a1a12, rot); }     // painted panel on the front
  p = P(0.47, 0); sign(SIGN_MOMO2, p[0] - c * 0.1, 0.66, p[1] - s * 0.1, 1.2, 0.3, c, s);
  p = P(-0.16, 0.38); gB.cyl(p[0], 0.37, p[1], 0.16, 0.17, 0.5, 8, 0xd9531e); gB.cyl(p[0], 0.87, p[1], 0.05, 0.07, 0.06, 6, 0x6f747a);   // gas cylinder on the shelf
  for (const e of [-1, 1]) {                                                                  // wheels either side, a prop leg at the far end, push handles
    const w = P(0.52 * e, -0.15), lz = [-s, c], N = 12, ox = c * 0.04, oz = s * 0.04;
    const R = (a, r) => [w[0] + lz[0] * Math.cos(a) * r, 0.34 + Math.sin(a) * r, w[1] + lz[1] * Math.cos(a) * r];
    for (let k = 0; k < N; k++) {
      const a0 = TAU * k / N, a1 = TAU * (k + 1) / N, A = R(a0, 0.34), B = R(a1, 0.34), A2 = R(a0, 0.22), B2 = R(a1, 0.22), f = e;     // f: which face is the outside
      gB.quad([A[0] + ox * f, A[1], A[2] + oz * f], [B[0] + ox * f, B[1], B[2] + oz * f], [B2[0] + ox * f, B2[1], B2[2] + oz * f], [A2[0] + ox * f, A2[1], A2[2] + oz * f], DARK);    // tyre
      gB.tri(w[0] + ox * f, 0.34, w[1] + oz * f, A2[0] + ox * f, A2[1], A2[2] + oz * f, B2[0] + ox * f, B2[1], B2[2] + oz * f, k % 2 ? 0x8a8f96 : 0x6f747a);                       // hub
      gB.quad([A[0] + ox, A[1], A[2] + oz], [B[0] + ox, B[1], B[2] + oz], [B[0] - ox, B[1], B[2] - oz], [A[0] - ox, A[1], A[2] - oz], 0x1c1c1c);                                 // tread
    }
    p = P(0.34 * e, -0.7); gB.box(p[0], 0.2, p[1], 0.05, 0.4, 0.05, 0x4a4f57, rot);
    const h0 = P(0.3 * e, 0.7), h1 = P(0.3 * e, 1.35); gB.beam(h0[0], 0.62, h0[1], h1[0], 0.78, h1[1], 0.06, 0x6b4a2f);
  }
  p = P(-0.1, -0.4);                                                                           // the stacked aluminium steamer: pot, tray, domed lid, knob
  gB.cyl(p[0], 0.965, p[1], 0.34, 0.31, 0.34, 10, STEEL); gB.cyl(p[0], 1.305, p[1], 0.33, 0.34, 0.2, 10, STEEL2); gB.cyl(p[0], 1.505, p[1], 0.33, 0.33, 0.2, 10, STEEL);
  gB.cyl(p[0], 1.705, p[1], 0.1, 0.34, 0.14, 10, STEEL2); gB.cyl(p[0], 1.845, p[1], 0.05, 0.05, 0.07, 6, DARK);
  for (const e of [-1, 1]) { const h = P(-0.1, -0.4 + 0.38 * e); gB.box(h[0], 1.12, h[1], 0.06, 0.04, 0.14, DARK, rot); gB.box(h[0], 1.52, h[1], 0.06, 0.04, 0.14, DARK, rot); }
  const lid = P(-0.1, -0.4);
  p = P(-0.1, 0.28); gB.cyl(p[0], 0.965, p[1], 0.22, 0.17, 0.1, 10, DARK); gB.cyl(p[0], 1.06, p[1], 0.17, 0.17, 0.012, 8, 0xd9a05b);      // a pan of fried momos
  for (let i = 0; i < 4; i++) { p = P(0.34, -0.3); gB.cyl(p[0], 0.965 + i * 0.013, p[1], 0.11, 0.11, 0.012, 8, 0xf4f4f4); }               // stack of white plates
  p = P(0.28, 0.45); gB.cyl(p[0], 0.965, p[1], 0.14, 0.14, 0.012, 8, 0xf4f4f4);
  for (let i = 0; i < 5; i++) { const a = i * 1.26, q = P(0.28 + Math.cos(a) * 0.065, 0.45 + Math.sin(a) * 0.065); gB.cyl(q[0], 0.977, q[1], 0.0, 0.04, 0.045, 5, 0xefe3c4); }   // momos on a plate
  p = P(0.12, 0.78); gB.cyl(p[0], 0.965, p[1], 0.03, 0.05, 0.22, 7, 0xd01c14); gB.cyl(p[0], 1.185, p[1], 0.0, 0.03, 0.05, 6, 0xf2c94c);   // red chutney bottle
  p = P(0.26, 0.8); gB.cyl(p[0], 0.965, p[1], 0.03, 0.045, 0.18, 7, 0xf4f1e8); gB.cyl(p[0], 1.145, p[1], 0.0, 0.03, 0.05, 6, 0xd01c14);  // mayonnaise
  p = P(0.34, 0.0); gB.cyl(p[0], 0.965, p[1], 0.1, 0.09, 0.07, 8, 0xbcc2c8); gB.cyl(p[0], 1.03, p[1], 0.09, 0.09, 0.012, 8, 0xc8201a);      // bowl of red chutney
  for (const e of [-1, 1]) { p = P(0, 0.82 * e); gB.beam(p[0], 0.95, p[1], p[0], 2.5, p[1], 0.045, 0x3a3f46); }     // banner poles and a canvas banner on both faces
  p = P(0, 0); gB.box(p[0], 2.22, p[1], 0.05, 0.4, 1.66, 0x8a1a12, rot);
  p = P(-0.07, 0); sign(SIGN_MOMO, p[0], 2.22, p[1], 1.56, 0.36, c, s);
  p = P(0.07, 0); sign(SIGN_MOMO, p[0], 2.22, p[1], 1.56, 0.36, -c, -s);
  const v = P(-0.95, 0), cs = P(1.15, 0);
  staticPeople.push([v[0], v[1], rot, [9, 13, 2, 4][momoSpots.length % 4], 'stand']);           // the vendor, facing his customers
  if (momoSpots.length % 2 === 0) { const q = P(1.1, -0.9); staticPeople.push([q[0], q[1], rot + PI + 0.3, [5, 10, 0][momoSpots.length % 3], 'stand']); }
  addCircle(x, z, 1.0, 2, { solid: true }); addCircle(v[0], v[1], 0.32, 2);
  stallSpots.push([cs[0], cs[1], 'Momos', 50]);
  momoSpots.push({ x, z, vx: v[0], vz: v[1], rot, lidX: lid[0], lidY: 1.95, lidZ: lid[1], talkT: 4 + rnd() * 8, steamT: rnd() });
}
momoThela(192, 66, PI); momoThela(-282, -339, PI / 2); momoThela(10, 186, 0);
momoThela(-8, 218, PI); momoThela(5, -220, PI); momoThela(-5, -336, 0);

// ---------------- mannequins outside the cloth shops, and knots of people chatting ----------------
for (let z = -222, i = 0; z > -470; z -= 31, i++) {
  if (Math.abs(z + 350) < 14) continue;
  const sd = i % 2 ? 1 : -1;
  gB.cyl(sd * 5.55, 0, z, 0.26, 0.3, 0.07, 8, 0x1c1c1c);
  staticPeople.push([sd * 5.55, z, sd > 0 ? PI : 0, [7, 8, 6, 10][i % 4], 'stand']);
}
function chatGroup(x, z, ids) {
  for (let k = 0; k < ids.length; k++) {
    const a = k * TAU / ids.length + 0.4;
    staticPeople.push([x + 0.75 * Math.cos(a), z + 0.75 * Math.sin(a), a + PI, ids[k], 'stand']);
  }
}
chatGroup(22, 22, [0, 6, 11]); chatGroup(-25, 18, [3, 10]); chatGroup(20, -26, [1, 5, 15]);
chatGroup(ARCH.x - 14, ARCH.z - 20, [6, 8, 2]); chatGroup(ARCH.x + 12, ARCH.z + 24, [11, 3, 15]); chatGroup(ARCH.x - 26, ARCH.z + 8, [0, 10]);
chatGroup(-40, -520, [2, 9, 12]); chatGroup(90, -528, [7, 4]); chatGroup(-150, 398, [1, 6, 13]); chatGroup(60, 446, [8, 14]);
chatGroup(-262, 310, [5, 10, 0]); chatGroup(0, 187.5, [13, 15]);
