'use strict';

// =====================================================================
// 5c. SERVICES — police station, petrol pumps, mechanics, dhaba, banquet hall, metro stops
// =====================================================================
const services = [];      // { type, x, z, r, name, col, letter }
function lotGeom(L) { const cx = (L[0] + L[1]) / 2, cz = (L[2] + L[3]) / 2, bz = L[4] === 'N' ? L[2] : L[3], dz = L[4] === 'N' ? 1 : -1; return { cx, cz, bz, dz }; }
function forecourt(L, col) { gP.flat(L[0], L[1], L[2], L[3], Y_PATH + 0.005, col); mapRects.push([L[0], L[2], L[1] - L[0], L[3] - L[2], 0]); }

// ---------------- petrol pumps ----------------
LOT.pump.forEach((L) => {
  const g = lotGeom(L), cx = g.cx, cz = g.cz - g.dz * 2;
  forecourt(L, 0x8a8a86);
  gB.box(cx, 5.3, cz, 17, 0.5, 11.5, 0xf2f2ee);
  gB.box(cx, 5.3, cz, 17.1, 0.3, 11.6, 0xc21d1d);
  for (const sx of [-6.5, 6.5]) for (const sz of [-3.8, 3.8]) { gB.cyl(cx + sx, 0, cz + sz, 0.22, 0.26, 5.05, 8, 0xd9d9d9, true); addCircle(cx + sx, cz + sz, 0.32, 5); }
  for (const sx of [-3.3, 3.3]) {
    gB.box(cx + sx, 0.12, cz, 1.1, 0.24, 4.2, 0xb9b3a6);
    for (const sz of [-1.1, 1.1]) { gB.box(cx + sx, 1.0, cz + sz, 0.75, 1.55, 0.5, 0xc21d1d); gB.box(cx + sx, 1.45, cz + sz, 0.77, 0.4, 0.52, 0x1c1e22); gB.box(cx + sx, 1.85, cz + sz, 0.8, 0.14, 0.55, 0xf2f2ee); }
    addBox(cx + sx - 0.55, cx + sx + 0.55, cz - 2.1, cz + 2.1, 2);
  }
  const oz = g.bz + g.dz * 3.4;
  building(cx - 7, cx + 7, Math.min(g.bz, g.bz + g.dz * 6), Math.max(g.bz, g.bz + g.dz * 6), 3.8, 0xe9e2d0, { fronts: [L[4] === 'N' ? 'S' : 'N'], shop: true, sign: 0, plain: true });
  sign(SIGN_PUMP, cx, 5.3, cz - g.dz * 5.82, 7, 0.44, 0, -g.dz); sign(SIGN_PUMP, cx, 5.3, cz + g.dz * 5.82, 7, 0.44, 0, g.dz);
  gB.box(cx - 12, 4, g.cz + g.dz * 11.5, 0.3, 8, 0.3, 0x3a3f46); gB.box(cx - 12, 7.2, g.cz + g.dz * 11.5, 3.4, 1.5, 0.25, 0xc21d1d);
  sign(SIGN_PUMP, cx - 12, 7.2, g.cz + g.dz * 11.5 + 0.13 * g.dz, 3.2, 1.1, 0, g.dz); sign(SIGN_PUMP, cx - 12, 7.2, g.cz + g.dz * 11.5 - 0.13 * g.dz, 3.2, 1.1, 0, -g.dz);
  addCircle(cx - 12, g.cz + g.dz * 11.5, 0.3, 8);
  staticPeople.push([cx + 3.3, cz + 2.9, PI / 2, 4, 'stand']);
  services.push({ type: 'fuel', x: cx, z: cz, r: 7.5, name: 'Petrol pump', col: '#ff5a4d', letter: 'P' });
});

// ---------------- roadside mechanics ----------------
LOT.mech.forEach((L, i) => {
  const g = lotGeom(L), cx = g.cx, bz = g.bz, dz = g.dz, TIN = 0x8a8f96;
  forecourt(L, 0x77736c);
  gB.box(cx, 1.7, bz + dz * 0.2, 16, 3.4, 0.3, 0x9c8f7a); addBox(cx - 8, cx + 8, bz + dz * 0.2 - 0.3, bz + dz * 0.2 + 0.3, 3.4);
  for (const sx of [-8, 8]) { gB.box(cx + sx, 1.7, bz + dz * 3.6, 0.3, 3.4, 7, 0x9c8f7a); addBox(cx + sx - 0.3, cx + sx + 0.3, Math.min(bz, bz + dz * 7.1), Math.max(bz, bz + dz * 7.1), 3.4); }
  gB.box(cx, 3.5, bz + dz * 4.2, 17, 0.12, 9, TIN);
  for (const sx of [-7.6, 7.6]) gB.beam(cx + sx, 0, bz + dz * 8.4, cx + sx, 3.45, bz + dz * 8.4, 0.14, 0x4a4f57);
  sign(SIGN_MECH, cx, 3.95, bz + dz * 8.7, 6.5, 0.8, 0, dz);
  for (const t of [[-6.2, 2], [-5.2, 2.2], [5.8, 1.6]]) { for (let k = 0; k < 4; k++) gB.cyl(cx + t[0], k * 0.26, bz + dz * t[1], 0.44, 0.44, 0.24, 10, 0x18191b); addCircle(cx + t[0], bz + dz * t[1], 0.5, 1.1); }
  gB.box(cx + 3.2, 0.4, bz + dz * 1.4, 1.6, 0.8, 0.7, 0xc8322b); gB.box(cx - 2, 0.25, bz + dz * 1.6, 0.9, 0.5, 0.6, 0x2f6fb5);
  gB.box(cx + 1, 0.5, bz + dz * 2.4, 2.2, 0.08, 1.0, 0x6b4a2f); gB.cyl(cx + 0.4, 0.54, bz + dz * 2.4, 0.2, 0.2, 0.3, 8, 0x26282c);
  staticPeople.push([cx + 5, bz + dz * 9.4, dz > 0 ? PI / 2 : -PI / 2, 13, 'stand']);
  services.push({ type: 'fix', x: cx, z: bz + dz * 14, r: 6, name: 'Mechanic', col: '#ffd23f', letter: 'M' });
});

// ---------------- police station ----------------
const PSTN = (function () {
  const L = LOT.police, g = lotGeom(L);
  forecourt(L, 0x8a8a86);
  building(L[0] + 2, L[1], g.bz - 16, g.bz, 8.5, 0xe6dcc6, { fronts: ['N', 'W'], plain: true, mumty: true });
  gB.box((L[0] + 2 + L[1]) / 2, 4.3, g.bz - 16.06, L[1] - L[0] - 2, 0.6, 0.12, 0xb3261e);
  gB.box((L[0] + 2 + L[1]) / 2, 3.7, g.bz - 16.06, L[1] - L[0] - 2, 0.6, 0.12, 0x12306b);
  sign(SIGN_POLICE, g.cx + 1, 6.3, g.bz - 16, 9, 1.5, 0, -1);
  gB.box(g.cx + 1, 1.6, g.bz - 16.1, 3, 3.2, 0.1, 0x3a2418);
  barricade(L[0] + 6, L[2] + 2.2, 0); barricade(L[1] - 6, L[2] + 2.2, 0);
  staticPeople.push([g.cx - 3, L[2] + 6.5, -PI / 2, 'cop', 'stand']); staticPeople.push([g.cx + 5, L[2] + 6.5, -PI / 2, 'cop', 'stand']);
  services.push({ type: 'police', x: g.cx, z: L[2] + 6, r: 0, name: 'Police station', col: '#3b82ff', letter: 'T' });
  return { x: g.cx + 1, z: L[2] + 4.2, h: -PI / 2 };
})();

// ---------------- highway-style dhaba (night food deliveries start here) ----------------
const DHABA = (function () {
  const L = LOT.dhaba, g = lotGeom(L);
  forecourt(L, 0x9a8f7c);
  building(L[0], L[1], g.bz, g.bz + 9, 4.6, 0xd9a23c, { fronts: ['S'], shop: true, sign: 0, plain: true, tank: true });
  sign(SIGN_DHABA, g.cx, 5.3, g.bz + 9, 10, 1.3, 0, 1);
  gB.box(g.cx, 3.6, g.bz + 14, 26, 0.12, 9.6, 0x8a8f96);
  for (const sx of [-12.5, 0, 12.5]) gB.beam(g.cx + sx, 0, g.bz + 18.6, g.cx + sx, 3.55, g.bz + 18.6, 0.16, 0x4a4f57);
  for (let i = 0; i < 4; i++) {
    const x = L[0] + 4.5 + i * 6.4, z = g.bz + 13.5;
    gB.box(x, 0.45, z, 2.0, 0.08, 1.0, 0x8a6a3c); for (const e of [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]]) gB.box(x + e[0], 0.22, z + e[1], 0.08, 0.44, 0.08, 0x6b4a2f);
    if (i % 2 === 0) staticPeople.push([x - 0.4, z, PI / 2, [0, 5, 13][i % 3], 'sit']);
    addCircle(x, z, 1.0, 1);
  }
  gB.cyl(L[1] - 3, 0, g.bz + 11, 0.7, 0.85, 1.1, 10, 0xa8563a); gB.cyl(L[1] - 3, 1.1, g.bz + 11, 0.45, 0.7, 0.15, 10, 0x2a2622); addCircle(L[1] - 3, g.bz + 11, 0.95, 1.2);
  staticPeople.push([L[1] - 4.6, g.bz + 11.4, 0, 9, 'stand']);
  return { x: g.cx, z: g.bz + 23 };
})();

// ---------------- banquet hall (wedding car job starts here) ----------------
const BANQUET = (function () {
  const L = LOT.banquet, g = lotGeom(L), W = 0xf3ead8, GOLD = 0xd9a23c;
  forecourt(L, 0xa89a86);
  building(L[0], L[1], g.bz - 17, g.bz, 10, W, { fronts: [], plain: true });
  gB.box(g.cx, 10.6, g.bz - 17.2, 30.4, 1.2, 0.5, GOLD);
  gB.arch(g.cx, 0.1, g.bz - 17, 0, -1, 6, 7.4, 0x3a1830, 0.06);
  gB.arch(g.cx, 0.1, g.bz - 17, 0, -1, 7, 8.2, GOLD, 0.03);
  for (const sx of [-9.5, 9.5]) { gB.arch(g.cx + sx, 2.4, g.bz - 17, 0, -1, 3.2, 5, 0x2c3e50, 0.06); gB.cyl(g.cx + sx * 0.56, 0, g.bz - 17.6, 0.4, 0.46, 9.6, 10, W, true); }
  sign(SIGN_BANQUET, g.cx, 9.1, g.bz - 17, 14, 1.5, 0, -1);
  const LC = [0xff5a4d, 0xffd23f, 0x5fe08f, 0x5bc0de, 0xe04fd0];
  for (let i = 0; i < 26; i++) gB.box(L[0] + 0.8 + i * 1.16, 9.85 - Math.abs(Math.sin(i * 0.9)) * 0.5, g.bz - 17.25, 0.22, 0.22, 0.1, LC[i % LC.length]);
  for (const sx of [-4.5, 4.5]) { gB.cyl(g.cx + sx, 0, L[2] + 2.2, 0.5, 0.6, 0.5, 8, 0xa8563a); gB.cyl(g.cx + sx, 0.5, L[2] + 2.2, 0.75, 0.3, 0.9, 7, 0x3f7a38); addCircle(g.cx + sx, L[2] + 2.2, 0.7, 1.4); }
  return { x: g.cx, z: L[2] + 5, carX: g.cx, carZ: 427.2 };
})();

// ---------------- second elevated metro station, and street-level entry points ----------------
(function () {
  const Z = METRO.z, Y = METRO.y, CON = 0xbab7af, SX = 270;
  gB.box(SX, Y - 0.2, Z, 64, 0.5, 19.6, CON);
  for (const s of [-1, 1]) {
    gB.box(SX, Y + 0.75, Z + s * 7.6, 64, 1.5, 0.2, 0x9fc4d6);
    gB.box(SX, Y + 0.35, Z + s * 5.6, 64, 0.6, 3.4, 0xcfccc4);
    gB.box(SX, Y + 0.67, Z + s * 4.05, 64, 0.04, 0.3, 0xf0c419);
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
  // stairs up from the footpath at both stations
  for (const sx of [-270, 270]) { gB.wedge(sx + 4, Z + 8.6, 0, 13, 1.5, Y - 0.3, 0x9a978f); gB.box(sx + 17.4, (Y - 0.3) / 2, Z + 8.6, 0.8, Y - 0.3, 1.5, 0x9a978f); }
})();
const METRO_STOPS = [
  { name: 'Karol Bagh', x: -276, z: METRO.z + 8.4 }, { name: 'Daryaganj', x: 264, z: METRO.z + 8.4 }, { name: 'Rajiv Chowk', x: 190.6, z: 70 }
];
for (const m of METRO_STOPS) services.push({ type: 'metro', x: m.x, z: m.z, r: 1.7, name: m.name + ' metro', col: '#3c7bd6', letter: 'M', stop: m });

// ---------------- working signals with red-light cameras ----------------
for (const c of CAMJ) {
  for (const k of [[1, 1, 0], [-1, -1, 0], [1, -1, 1], [-1, 1, 1]]) {
    const x = c[0] + k[0] * 8.3, z = c[1] + k[1] * 8.3;
    gB.box(x, 2.9, z, 0.16, 5.8, 0.16, 0x3a3f46);
    gB.box(x, 5.0, z, 0.46, 1.5, 0.46, 0x1c1e22);
    put(k[2] ? I.sigEW : I.sigNS, x, 5.0, z, 1.5, 2.6, 1.5);
    addCircle(x, z, 0.2, 5);
  }
  const x = c[0] + 8.3, z = c[1] + 8.3;      // the camera on its arm
  gB.beam(x, 5.8, z, x - 2.6, 6.3, z - 2.6, 0.1, 0x3a3f46);
  gB.box(x - 2.6, 6.3, z - 2.6, 0.5, 0.3, 0.3, 0xe9e9e4, PI / 4); gB.box(x - 2.85, 6.3, z - 2.85, 0.12, 0.16, 0.16, 0x15181c, PI / 4);
}

// ---------------- gully cricket pitch in the back lane ----------------
const GULLY = { x: 0, z: 522 };
for (const k of [0, 1, 2]) gB.box(GULLY.x - 0.25 + k * 0.25, 0.5, GULLY.z - 7, 0.06, 1.0, 0.06, 0xd9c9a0);
gB.box(GULLY.x, 0.12, GULLY.z + 7, 0.5, 0.24, 0.3, 0xa8563a); gB.box(GULLY.x, 0.34, GULLY.z + 7, 0.4, 0.2, 0.26, 0xb5633f);
gP.flat(GULLY.x - 1.1, GULLY.x + 1.1, GULLY.z - 8, GULLY.z + 8, Y_PATH + 0.01, 0xb7a98f);

// ---------------- more overhead wires across ordinary streets ----------------
(function () {
  let n = 0;
  for (const r of roads) {
    if (r.avenue || r.narrow) continue;
    const L = r.vert ? r.z2 - r.z1 : r.x2 - r.x1, off = r.w / 2 + 3.6;
    for (let d = 40; d < L - 40; d += rr(70, 130)) {
      const a = (r.vert ? r.z1 : r.x1) + d;
      const x1 = r.vert ? r.x1 - off : a, z1 = r.vert ? a : r.z1 - off, x2 = r.vert ? r.x1 + off : a + rr(-4, 4), z2 = r.vert ? a + rr(-4, 4) : r.z1 + off;
      if (hyp(x1, z1) < 200 || roadAt(x1, z1, 2, r) || Math.abs((r.vert ? 0 : r.z1) - METRO.z) < 2 && !r.vert) continue;
      const y1 = rr(6, 8.5), y2 = rr(6, 8.5), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, my = Math.min(y1, y2) - rr(0.5, 1.1);
      gB.beam(x1, y1, z1, mx, my, mz, 0.05, 0x1c1c1c); gB.beam(mx, my, mz, x2, y2, z2, 0.05, 0x1c1c1c);
      if (++n > 70) return;
    }
  }
})();

// ---------------- Build the static meshes ----------------
// roads and pavements use a shinier material so they can glisten when it rains
const matGround = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, map: TEX.asphalt, shininess: 70, specular: 0x000000 });
const matPave = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, map: TEX.paver, shininess: 50, specular: 0x000000 });
const matSigNS = new THREE.MeshBasicMaterial({ color: 0x2fe06a }), matSigEW = new THREE.MeshBasicMaterial({ color: 0xff3020 });
const matBuild = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: TEX.plaster });
(function () {
  // base ground: a grid of modest quads under the city (huge triangles lose depth precision and
  // can bleed through the lawns), with four big skirts outside the wall where nothing overlaps
  for (let x = -800; x < 800; x += 100) for (let z = -800; z < 800; z += 100) gG.flat(x, x + 100, z, z + 100, 0, C.ground);
  gG.flat(-2600, 2600, -2600, -800, 0, C.ground); gG.flat(-2600, 2600, 800, 2600, 0, C.ground);
  gG.flat(-2600, -800, -800, 800, 0, C.ground); gG.flat(800, 2600, -800, 800, 0, C.ground);
  const gm = new THREE.Mesh(gG.build(), matGround); gm.frustumCulled = false; gm.receiveShadow = SHADOWS; scene.add(gm);
  const pv = new THREE.Mesh(gP.build(), matPave); pv.frustumCulled = false; pv.receiveShadow = SHADOWS; scene.add(pv);
  const bm = new THREE.Mesh(gB.build(), matBuild); bm.frustumCulled = false; bm.castShadow = SHADOWS; bm.receiveShadow = SHADOWS; scene.add(bm);
  for (const pr of [[gBrick, TEX.brick], [gConc, TEX.concrete]]) {
    const m = new THREE.Mesh(pr[0].build(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: pr[1] }));
    m.frustumCulled = false; m.castShadow = SHADOWS; m.receiveShadow = SHADOWS; scene.add(m);
  }
})();
const matWinLit = new THREE.MeshBasicMaterial({ map: TEX.winDark, side: THREE.DoubleSide });
const matWinDark = new THREE.MeshBasicMaterial({ map: TEX.winDark, side: THREE.DoubleSide });
const matShopLit = TEX.shopDark.map((t) => new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
const matShopDark = TEX.shopDark.map((t) => new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
const matBandLit = new THREE.MeshBasicMaterial({ map: TEX.bandDark, side: THREE.DoubleSide });
const matBandDark = new THREE.MeshBasicMaterial({ map: TEX.bandDark, side: THREE.DoubleSide });
const matShutter = new THREE.MeshLambertMaterial({ map: TEX.shutter, side: THREE.DoubleSide });
const matAmber = new THREE.MeshBasicMaterial({ color: 0xffb020 });
const matLampHead = new THREE.MeshBasicMaterial({ color: 0xd8d8d0 });
const matLampGlow = new THREE.MeshBasicMaterial({ color: 0xffd28a, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
let lampGlowMesh = null;
(function () {
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const tb = new GB(); tb.cyl(0, 0, 0, 0.2, 0.3, 1, 4, 0xffffff, true);
  const trunkG = tb.build();
  // broad, rounded canopy: a fat drum with a tapered cap
  const cb = new GB();
  cb.cyl(0, 0, 0, 1.0, 0.7, 0.45, 6, 0xe6e6e6, true);
  cb.cyl(0, 0.45, 0, 0.4, 1.0, 0.55, 6, 0xffffff);
  const crownG = cb.build();
  const poleG = new THREE.CylinderGeometry(0.08, 0.13, 1, 5); poleG.translate(0, 0.5, 0);
  const headG = new THREE.BoxGeometry(0.75, 0.25, 0.75);
  // flat disc that fades from white at the centre to black at the rim (additive = soft pool of light)
  const glowG = new THREE.BufferGeometry();
  (function () {
    const pos = [], col = [], nor = [], N = 16;
    for (let i = 0; i < N; i++) {
      const a0 = TAU * i / N, a1 = TAU * (i + 1) / N;
      pos.push(0, 0, 0, Math.cos(a1), 0, Math.sin(a1), Math.cos(a0), 0, Math.sin(a0));
      col.push(1, 1, 1, 0, 0, 0, 0, 0, 0);
      nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    }
    glowG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    glowG.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    glowG.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  })();
  const pillarG = new THREE.CylinderGeometry(0.36, 0.42, 1, 8); pillarG.translate(0, 0.5, 0);
  const bollG = new THREE.CylinderGeometry(0.22, 0.26, 0.9, 6); bollG.translate(0, 0.45, 0);
  const planeG = new THREE.PlaneGeometry(1, 1);
  const cast = (m) => { m.castShadow = SHADOWS; return m; };
  cast(buildInst(trunkG, new THREE.MeshLambertMaterial({ color: 0x6b5a45, side: THREE.DoubleSide }), I.trunk, false));
  const leafMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, map: TEX.leaf });
  cast(buildInst(crownG, leafMat, I.crown, true));
  const ab = new GB();
  ab.cyl(0, 0, 0, 0.5, 0.3, 0.12, 7, 0xe0e0e0, true); ab.cyl(0, 0.12, 0, 0.42, 0.5, 0.4, 7, 0xffffff, true); ab.cyl(0, 0.52, 0, 0, 0.42, 0.48, 7, 0xf2f2f2);
  cast(buildInst(ab.build(), leafMat, I.ashoka, true));
  cast(buildInst(poleG, lam(0x3a4047), I.pole, false));
  buildInst(headG, matLampHead, I.head, false);
  lampGlowMesh = buildInst(glowG, matLampGlow, I.glow, false);
  lampGlowMesh.visible = false;
  const pm = cast(buildInst(pillarG, lam(C.cpWhite), I.pillar, false)); pm.receiveShadow = SHADOWS;
  buildInst(bollG, lam(0x4a4f57), I.bollard, false);
  buildInst(planeG, matWinLit, I.winLit, false);
  buildInst(planeG, matWinDark, I.winDark, false);
  for (let k = 0; k < SHOP_KINDS; k++) { buildInst(planeG, matShopLit[k], I.shopLit[k], false); buildInst(planeG, matShopDark[k], I.shopDark[k], false); }
  // decals: flat on the road, or pasted on walls
  const flatG = new THREE.PlaneGeometry(1, 1); flatG.rotateX(-PI / 2);
  const dmat = (t) => new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (let k = 0; k < I.decal.length; k++) { const m = buildInst(flatG, dmat(TEX.decal[k]), I.decal[k], false); m.receiveShadow = SHADOWS; }
  buildInst(planeG, dmat(TEX.posters), I.posters, false);
  buildInst(planeG, dmat(TEX.stain), I.stain, false);
  buildInst(planeG, new THREE.MeshLambertMaterial({ map: TEX.barricade, side: THREE.DoubleSide }), I.barr, false);
  buildInst(planeG, matBandLit, I.bandLit, false);
  buildInst(planeG, matBandDark, I.bandDark, false);
  buildInst(planeG, matShutter, I.shutter, true);
  buildInst(new THREE.BoxGeometry(0.34, 0.34, 0.12), matAmber, I.amber, false);
  buildInst(new THREE.BoxGeometry(0.34, 0.34, 0.34), matSigNS, I.sigNS, false);
  buildInst(new THREE.BoxGeometry(0.34, 0.34, 0.34), matSigEW, I.sigEW, false);
  for (let i = 0; i < I.hoard.length; i++) buildInst(planeG, new THREE.MeshBasicMaterial({ map: TEX.hoard[i] }), I.hoard[i], false);
  // signs: one instanced mesh per painted texture
  for (let i = 0; i < SIGN_TEXT.length; i++) {
    if (!signLists[i].length) continue;
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 64;
    const cx = cv.getContext('2d');
    if (cx) {
      const t = SIGN_TEXT[i];
      cx.fillStyle = t[1]; cx.fillRect(0, 0, 256, 64);
      cx.strokeStyle = t[2]; cx.lineWidth = 3; cx.strokeRect(3, 3, 250, 58);
      cx.fillStyle = t[2]; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      const fit = (txt, fs, y) => {
        cx.font = 'bold ' + fs + 'px ' + UIFONT;
        const mw = cx.measureText(txt).width;
        if (mw > 232) cx.font = 'bold ' + Math.max(12, Math.floor(fs * 232 / mw)) + 'px ' + UIFONT;
        cx.fillText(txt, 128, y);
      };
      if (t[3] && HINDI_OK) { fit(t[3], 25, 21); fit(t[0], 21, 46); }     // Hindi over English, as on real Delhi shop boards
      else fit(t[0], 34, 34);
    }
    const tex = new THREE.CanvasTexture(cv);
    buildInst(planeG, new THREE.MeshBasicMaterial({ map: tex }), signLists[i], false);
  }
})();

// ---------------- Sky: hazy at the horizon, blue overhead ----------------
const skyMat = new THREE.MeshBasicMaterial({ color: 0xd5e0e6, vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
const skyDome = (function () {
  const rings = [[-60, 430, 1, 1, 1], [12, 430, 0.93, 0.96, 1], [70, 420, 0.66, 0.81, 0.99], [170, 350, 0.42, 0.63, 0.95], [280, 150, 0.34, 0.56, 0.93], [300, 0.01, 0.32, 0.54, 0.92]];
  const pos = [], col = [], N = 24;
  for (let j = 0; j < rings.length - 1; j++) {
    const A = rings[j], B = rings[j + 1];
    for (let i = 0; i < N; i++) {
      const t0 = TAU * i / N, t1 = TAU * (i + 1) / N;
      const q = (R, t) => [R[1] * Math.cos(t), R[0], R[1] * Math.sin(t)];
      const v = [q(A, t0), q(A, t1), q(B, t1), q(A, t0), q(B, t1), q(B, t0)], c = [A, A, B, A, B, B];
      for (let k = 0; k < 6; k++) { pos.push(v[k][0], v[k][1], v[k][2]); col.push(c[k][2], c[k][3], c[k][4]); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, skyMat);
  m.frustumCulled = false; m.renderOrder = -10;
  scene.add(m);
  return m;
})();

const smogDome = new THREE.Mesh(new THREE.CylinderGeometry(300, 415, 380, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xb7a98f, transparent: true, opacity: 0, fog: false, depthWrite: false, side: THREE.BackSide }));
smogDome.position.y = 120; smogDome.renderOrder = -8; smogDome.frustumCulled = false;
skyDome.add(smogDome);
const smogCap = new THREE.Mesh(new THREE.CylinderGeometry(300, 300, 1, 20), smogDome.material);
smogCap.position.y = 310; smogCap.renderOrder = -8; smogCap.frustumCulled = false;
skyDome.add(smogCap);
const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 0.1, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, fog: false, depthWrite: false }));
sunDisc.geometry.rotateX(PI / 2);
sunDisc.renderOrder = -7; sunDisc.frustumCulled = false;
skyDome.add(sunDisc);
// a few flat clouds that ride with the sky
const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, fog: false, depthWrite: false, side: THREE.DoubleSide });
(function () {
  const cg = new THREE.CylinderGeometry(1, 1, 0.01, 12);
  for (let i = 0; i < 9; i++) {
    const a = rnd() * TAU, r = 150 + rnd() * 230, y = 150 + rnd() * 60, x = r * Math.cos(a), z = r * Math.sin(a);
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(cg, cloudMat);
      m.position.set(x + (k - 1) * 22 + rnd() * 8, y + k * 0.4, z + rnd() * 14);
      m.scale.set(26 + rnd() * 22, 1, 12 + rnd() * 10);
      m.renderOrder = -9; m.frustumCulled = false;
      skyDome.add(m);
    }
  }
})();

// ---------------- Metro train: four silver coaches shuttling along the viaduct ----------------
const train = (function () {
  const g = new GB(), Y0 = METRO.y + 0.25, BODY = 0xd9dde2, STRIPE = 0x2f6fb5, GL = 0x18222e;
  for (let c = 0; c < 4; c++) {
    const x = (c - 1.5) * 21.6;
    g.box(x, Y0 + 1.75, 0, 21, 3.1, 2.9, BODY, 0, true);
    g.box(x, Y0 + 2.3, 0, 20.2, 1.0, 2.94, GL);
    g.box(x, Y0 + 1.05, 0, 21.02, 0.3, 2.94, STRIPE);
    g.box(x, Y0 + 3.4, 0, 19.6, 0.25, 2.2, 0xb9bec4);
    for (const d of [-6.5, 0, 6.5]) g.box(x + d, Y0 + 1.75, 0, 1.5, 2.6, 2.96, 0xc3c8ce);
    for (const b of [-7, 7]) g.box(x + b, Y0 + 0.1, 0, 3, 0.4, 2.2, 0x2a2c30);
    if (c === 1) { g.beam(x, Y0 + 3.5, 0, x + 1.4, Y0 + 5.0, 0, 0.1, 0x2a2c30); g.box(x + 1.4, Y0 + 5.02, 0, 0.2, 0.06, 1.6, 0x2a2c30); }   // pantograph
  }
  for (const e of [-1, 1]) g.box(e * 43.3, Y0 + 2.2, 0, 0.1, 1.3, 2.4, GL);
  const m = new THREE.Mesh(g.build(), matVeh);
  m.castShadow = SHADOWS; m.frustumCulled = false;
  m.position.set(200, 0, METRO.z + 1.4);
  scene.add(m);
  return { mesh: m, x: 200, dir: 1, v: 0, wait: 0, served: false };
})();
function updateTrain(dt) {
  const t = train, ds = Math.abs(t.x - METRO.station);
  if (t.wait > 0) { t.wait -= dt; t.v = 0; return; }
  let target = 26;
  if (!t.served && ds < 70) target = Math.max(2.5, ds * 0.5);
  const toEnd = t.dir > 0 ? 560 - t.x : t.x + 560;
  if (toEnd < 60) target = Math.min(target, Math.max(2.5, toEnd * 0.5));
  t.v += clamp(target - t.v, -14 * dt, 6 * dt);
  t.x += t.dir * t.v * dt;
  if (!t.served && ds < 0.8) { t.served = true; t.wait = 6; }
  if (ds > 90) t.served = false;
  if (toEnd <= 0.5) { t.dir = -t.dir; t.wait = 3; t.x = clamp(t.x, -560, 560); }
  t.mesh.position.x = t.x;
}

// ---------------- black kites wheeling over the city (a very Delhi sky) ----------------
const kites = (function () {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0.5, 0, 0, -0.35, 0.12, 1.5, -0.25, 0, 0.1, 0.5, 0, 0, -0.25, 0, -0.1, -0.35, 0.12, -1.5, 0.5, 0, 0, -0.25, 0, 0.1, -0.7, 0, 0.18, 0.5, 0, 0, -0.7, 0, -0.18, -0.25, 0, -0.1], 3));
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x2b2622, side: THREE.DoubleSide }), 16);
  m.frustumCulled = false;
  scene.add(m);
  const list = [], spots = [[0, 0], [0, -330], [0, -540], [350, 420], [-280, 300], [330, 0], [-300, -300], [300, -300]];
  for (let i = 0; i < 16; i++) {
    const sp = spots[i % spots.length];
    list.push({ cx: sp[0] + rr(-40, 40), cz: sp[1] + rr(-40, 40), r: rr(18, 55), y: rr(38, 95), w: rr(0.12, 0.3) * (rnd() < 0.5 ? 1 : -1), a: rnd() * TAU });
  }
  return { mesh: m, list };
})();
function updateKites(dt) {
  for (let i = 0; i < kites.list.length; i++) {
    const k = kites.list[i];
    k.a += k.w * dt;
    _dummy.position.set(k.cx + k.r * Math.cos(k.a), k.y + Math.sin(k.a * 3 + i) * 2, k.cz + k.r * Math.sin(k.a));
    _dummy.rotation.set(k.w > 0 ? 0.35 : -0.35, -(k.a + (k.w > 0 ? PI / 2 : -PI / 2)), 0);
    _dummy.scale.set(1.5, 1.5, 1.5);
    _dummy.updateMatrix();
    kites.mesh.setMatrixAt(i, _dummy.matrix);
  }
  kites.mesh.instanceMatrix.needsUpdate = true;
}
