'use strict';

// =====================================================================
// 5. WORLD
// =====================================================================
const C = {
  ground: 0x8f866f, road: 0x4e5055, path: 0x8e8a83, pave: 0x9c968b, mark: 0xd2d1c9,
  lawn: 0x4a7a3c, lawnDark: 0x3f6c34, hedge: 0x35662f, cpWhite: 0xf5f2ea, cpTrim: 0xdcd7cb,
  stone: 0xdcc197, stoneDark: 0xc2a475, red: 0xa8432c, redDark: 0x8c3524, cream: 0xf3efe6,
  water: 0x3f93c8, plaza: 0xa88e76, plazaLine: 0xbfa58c, jm: 0xb5402c, jmLight: 0xe8d9c0
};
const TREE_COLS = [0x4f7f3a, 0x5c8a40, 0x466f36, 0x6a9448, 0x3f6a34, 0x587f3c];
const BLD = [0xe8dcc0, 0xd9c7a3, 0xe3b8a0, 0xc9d3d8, 0xd6c08a, 0xb9c4a8, 0xe6d2b8, 0xc7a98f, 0xd0d0c8, 0xe0c9d0, 0xb8c6d6, 0xdccfae];
const SHOPC = [0xd95f4b, 0xe0a030, 0x3c8dbc, 0x5aa55a, 0xc060a0, 0xe87f3a, 0x7b68c8, 0x2aa198, 0xf2c94c];
const OLDC = [0xe2c15a, 0xd98c5f, 0x7fb2c9, 0xe7d7b5, 0xc97b7b, 0x9cc29a, 0xd9a6c2, 0xf0e0c0, 0xb9a6d6, 0xe6b07a];
const GLASS = [0x3f7fa6, 0x2f6f8a, 0x4a8a9c, 0x5b7fb0, 0x2d5d7a, 0x4f8f88];

const gG = new GB(), gB = new GB(), gP = new GB(), gBrick = new GB(), gConc = new GB();     // roads + lawns, buildings, pavements
const mapRects = [], mapLawns = [], mapArcs = [], metroPts = [], busStops = [];
const mapLabels = [
  ['Connaught Place', 0, 0], ['Janpath', 0, 292], ['Kartavya Path', -170, 420], ['India Gate', 350, 420],
  ['Jantar Mantar', -280, 295], ['Barakhamba Road', 330, 0], ['Chandni Chowk', 0, -330], ['Red Fort', 0, -575],
  ['Mandi House', 490, 34], ['Karol Bagh', -430, -420], ['Daryaganj', 430, -420], ['Chanakyapuri', -430, 540], ['Pragati Maidan', 500, 250]
];
const reserved = [];
const zoneCircles = [[0, 0, 190], [ARCH.x, ARCH.z, 68], [RBT.x, RBT.z, 34]];

// invented shop / place names painted onto small canvas textures
const SIGN_TEXT = [
  ['CHAI ADDA', '#7a1f1f', '#ffe9a8', '\u091A\u093E\u092F \u0905\u0921\u094D\u0921\u093E'],
  ['MITHAI GHAR', '#b3261e', '#fff3d6', '\u092E\u093F\u0920\u093E\u0908 \u0918\u0930'],
  ['KITAB KONA', '#1f3f7a', '#f4f0e0', '\u0915\u093F\u0924\u093E\u092C \u0915\u094B\u0928\u093E'],
  ['RANGOLI SAREES', '#8a1f6b', '#ffe3f4', '\u0930\u0902\u0917\u094B\u0932\u0940 \u0938\u093E\u0921\u093C\u0940'],
  ['DILLI CHAAT', '#e0a020', '#3a1a00', '\u0926\u093F\u0932\u094D\u0932\u0940 \u091A\u093E\u091F'],
  ['MASALA BAZAAR', '#1f6b3a', '#fff6c8', '\u092E\u0938\u093E\u0932\u093E \u092C\u093E\u091C\u093C\u093E\u0930'],
  ['PATANG TOYS', '#f2c94c', '#7a1f1f', '\u092A\u0924\u0902\u0917 \u0916\u093F\u0932\u094C\u0928\u0947'],
  ['NAYA TAILORS', '#2a2a2a', '#f5d76e', '\u0928\u092F\u093E \u091F\u0947\u0932\u0930\u094D\u0938'],
  ['LASSI POINT', '#f4f0e0', '#1f5fa8', '\u0932\u0938\u094D\u0938\u0940 \u092A\u0949\u0907\u0902\u091F'],
  ['CYCLE DUKAAN', '#c9461f', '#ffffff', '\u0938\u093E\u0907\u0915\u093F\u0932 \u0926\u0941\u0915\u093E\u0928'],
  ['PHOTO STUDIO 99', '#112233', '#8fe3ff', '\u092B\u094B\u091F\u094B \u0938\u094D\u091F\u0942\u0921\u093F\u092F\u094B 99'],
  ['GUPSHUP CAFE', '#5a2d82', '#ffd9a0', '\u0917\u092A\u0936\u092A \u0915\u0948\u092B\u093C\u0947'],
  ['CHANDNI SILKS', '#111111', '#ffffff', '\u091A\u093E\u0902\u0926\u0928\u0940 \u0938\u093F\u0932\u094D\u0915\u094D\u0938'],
  ['BADAL SHOES', '#c21d1d', '#ffffff', '\u092C\u093E\u0926\u0932 \u0936\u0942\u091C\u093C'],
  ['TARA WATCHES', '#0f2f66', '#ffffff', '\u0924\u093E\u0930\u093E \u0935\u0949\u091A\u0947\u091C\u093C'],
  ['MOR PANKH CAFE', '#0d4d44', '#f6e7b0', '\u092E\u094B\u0930 \u092A\u0902\u0916 \u0915\u0948\u092B\u093C\u0947'],
  ['SAAZ MUSIC', '#111111', '#f2c94c', '\u0938\u093E\u091C\u093C \u092E\u094D\u092F\u0942\u091C\u093C\u093F\u0915'],
  ['ROSHNI OPTICS', '#f4f0e0', '#b3261e', '\u0930\u094B\u0936\u0928\u0940 \u0911\u092A\u094D\u091F\u093F\u0915\u094D\u0938'],
  ['METRO', '#1d4fa3', '#ffffff', '\u092E\u0947\u091F\u094D\u0930\u094B'], ['BUS STOP', '#1c7c45', '#ffe36e', '\u092C\u0938 \u0938\u094D\u091F\u0949\u092A'],
  ['NOVEX TOWER', '#101820', '#9fe8ff'], ['MERU HOUSE', '#101820', '#ffd27a'], ['AAROH CENTRE', '#f4f0e0', '#1b2a44'],
  ['POLICE STATION', '#12306b', '#ffffff', '\u092A\u0941\u0932\u093F\u0938 \u0925\u093E\u0928\u093E'],
  ['PETROL PUMP', '#c21d1d', '#ffffff', '\u092A\u0947\u091F\u094D\u0930\u094B\u0932 \u092A\u0902\u092A'],
  ['JUGAAD MOTORS', '#f2c94c', '#15181c', '\u091C\u0941\u0917\u093E\u0921\u093C \u092E\u094B\u091F\u0930\u094D\u0938'],
  ['APNA DHABA', '#b3261e', '#ffe36e', '\u0905\u092A\u0928\u093E \u0922\u093E\u092C\u093E'],
  ['SHUBH VIVAH BANQUET', '#7a1f4f', '#ffd27a', '\u0936\u0941\u092D \u0935\u093F\u0935\u093E\u0939'],
  ['GOLD FLAKE  WILLS  CLASSIC', '#12306b', '#f2c94c', '\u0938\u093F\u0917\u0930\u0947\u091F  \u092A\u093E\u0928'],
  ['DELHI KE FAMOUS MOMOS', '#b3261e', '#fff6d6', '\u092E\u094B\u092E\u094B\u091C\u093C'],
  ['STEAM  FRIED  TANDOORI', '#f2e6c8', '#a3150f']
];
const SIGN_POLICE = 23, SIGN_PUMP = 24, SIGN_MECH = 25, SIGN_DHABA = 26, SIGN_BANQUET = 27, SIGN_SUTTA = 28, SIGN_MOMO = 29, SIGN_MOMO2 = 30;
const SIGN_SHOPS = 18, SIGN_METRO = 18, SIGN_BUS = 19, SIGN_TOWER = 20;
const signLists = SIGN_TEXT.map(() => []);
function sign(idx, x, y, z, w, h, nx, nz) { signLists[idx].push([x + nx * 0.12, y, z + nz * 0.12, w, h, 1, Math.atan2(nx, nz), -1]); }
function win(x, y, z, w, h, nx, nz, lit) { put(lit ? I.winLit : I.winDark, x + nx * 0.07, y, z + nz * 0.07, w, h, 1, Math.atan2(nx, nz)); }

const SHUTC = [0xd9d9d9, 0x9fb7c9, 0x8fb39a, 0xc9a27c, 0xb9b9b9, 0x6f8fa8, 0xd8c58a, 0xa9a9a9];
// a ground-floor shop: either a pulled-down shutter or an open front you can see into
function shopWin(x, y, z, w, h, nx, nz, shutP) {
  const ry = Math.atan2(nx, nz), px = x + nx * 0.07, pz = z + nz * 0.07, t = rnd();
  if (t < shutP) put(I.shutter, px, y, pz, w, h, 1, ry, pick(SHUTC));
  else put((t < shutP + (1 - shutP) * 0.65 ? I.shopLit : I.shopDark)[Math.floor(rnd() * SHOP_KINDS) % SHOP_KINDS], px, y, pz, w, h, 1, ry);
}
function band(x, y, z, w, h, nx, nz, lit) { put(lit ? I.bandLit : I.bandDark, x + nx * 0.07, y, z + nz * 0.07, w, h, 1, Math.atan2(nx, nz)); }
// rooftop advertising hoarding on two posts; (nx, nz) is the way it faces
function hoarding(x, y, z, w, h, nx, nz) {
  const alongX = nz !== 0, tx = alongX ? 1 : 0, tz = alongX ? 0 : 1;
  for (const e of [-w * 0.36, w * 0.36]) gB.box(x + tx * e - nx * 0.2, y + (h + 1.3) / 2, z + tz * e - nz * 0.2, 0.2, h + 1.3, 0.2, 0x3a3f46);
  gB.box(x, y + 1.3 + h / 2, z, alongX ? w : 0.16, h, alongX ? 0.16 : w, 0x2b2f35);
  put(I.hoard[Math.floor(rnd() * I.hoard.length) % I.hoard.length], x + nx * 0.1, y + 1.3 + h / 2, z + nz * 0.1, w - 0.3, h - 0.3, 1, Math.atan2(nx, nz));
}
function inZoneCircle(x, z, pad) {
  for (const c of zoneCircles) if (hyp(x - c[0], z - c[1]) < c[2] + pad) return true;
  return false;
}
function addTree(x, z, s) {
  if (Math.abs(x) > EDGE - 3 || Math.abs(z) > EDGE - 3) return false;
  if (pointBlocked(x, z, 1.2)) return false;
  s = s || rr(0.85, 1.3);
  const th = 3.1 * s;
  put(I.trunk, x, 0, z, s, th, s);
  put(I.crown, x, th * 0.82, z, 2.7 * s, 3.3 * s, 2.7 * s, rnd() * TAU, pick(TREE_COLS));
  addCircle(x, z, 0.4, 5);
  return true;
}
function addAshoka(x, z) {
  if (Math.abs(x) > EDGE - 3 || Math.abs(z) > EDGE - 3 || pointBlocked(x, z, 1.0)) return false;
  const s = rr(0.85, 1.2);
  put(I.trunk, x, 0, z, 0.8, 1.4, 0.8);
  put(I.ashoka, x, 1.0, z, 1.5 * s, 8.6 * s, 1.5 * s, rnd() * TAU, pick([0x2f5f2c, 0x356a30, 0x2a5628]));
  addCircle(x, z, 0.4, 8);
  return true;
}
function addLamp(x, z) {
  if (Math.abs(x) > EDGE - 2 || Math.abs(z) > EDGE - 2) return false;
  if (pointBlocked(x, z, 0.6)) return false;
  put(I.pole, x, 0, z, 1, 6.2, 1);
  put(I.head, x, 6.3, z, 1, 1, 1);
  put(I.glow, x, 0.24, z, 10, 1, 10);
  addCircle(x, z, 0.28, 6);
  return true;
}
function awning(px, pz, tx, tz, nx, nz, w, depth, yTop, drop, col) {
  const hw = w / 2;
  const a = [px - tx * hw, yTop, pz - tz * hw], b = [px + tx * hw, yTop, pz + tz * hw];
  const c = [b[0] + nx * depth, yTop - drop, b[2] + nz * depth], d = [a[0] + nx * depth, yTop - drop, a[2] + nz * depth];
  gB.quad(a, b, c, d, col);
  gB.quad(d, c, [c[0], c[1] - 0.3, c[2]], [d[0], d[1] - 0.3, d[2]], shade(col, 0.8));
}
const SIDE = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
function facade(minX, maxX, minZ, maxZ, h, side, o) {
  const nx = SIDE[side][0], nz = SIDE[side][1];
  const alongX = nz !== 0;
  const L = alongX ? maxX - minX : maxZ - minZ;
  const fx = nx > 0 ? maxX : (nx < 0 ? minX : (minX + maxX) / 2);
  const fz = nz > 0 ? maxZ : (nz < 0 ? minZ : (minZ + maxZ) / 2);
  const tx = alongX ? 1 : 0, tz = alongX ? 0 : 1;
  let startFloor = 0;
  if (o.shop) {
    startFloor = 1;
    const sh = Math.min(2.5, h - 0.9), nb = Math.max(1, Math.round(L / 7)), bw = L / nb;
    for (let i = 0; i < nb; i++) {
      const t = -L / 2 + bw * (i + 0.5), bx = fx + tx * t, bz = fz + tz * t;
      shopWin(bx, sh / 2 + 0.15, bz, Math.max(1, bw - 1.0), sh, nx, nz, 0.38);
      awning(bx, bz, tx, tz, nx, nz, Math.max(1, bw - 0.4), 1.5, Math.min(3.15, h - 0.15), 0.55, pick(SHOPC));
      if (h >= 4.8 && rnd() < (o.sign === undefined ? 0.5 : o.sign)) {
        sign(Math.floor(rnd() * SIGN_SHOPS) % SIGN_SHOPS, bx, 3.85, bz, Math.max(1.5, Math.min(bw - 0.8, 4.6)), 0.95, nx, nz);
      }
    }
  }
  if (!o.plain) {     // bill posters and paan stains at street level
    const ry = Math.atan2(nx, nz);
    if (!o.shop && L > 6 && rnd() < 0.45) { const pt = rr(-L / 2 + 2.2, L / 2 - 2.2); put(I.posters, fx + tx * pt + nx * 0.06, 1.75, fz + tz * pt + nz * 0.06, 3.2, 1.6, 1, ry); }
    if (rnd() < 0.55) { const st = (rnd() < 0.5 ? -1 : 1) * (L / 2 - 0.9); put(I.stain, fx + tx * st + nx * 0.05, 0.75, fz + tz * st + nz * 0.05, 1.6, 1.5, 1, ry); }
  }
  const floors = Math.max(1, Math.floor((h - 0.5) / 3.3));
  const nw = Math.max(1, Math.floor((L - 1) / 4.2));
  const sp = L / nw, ww = Math.min(2.1, sp * 0.55);
  const balc = o.balcony && floors > 1;
  for (let f = startFloor; f < floors; f++) {
    const y = f * 3.3 + 2.15;
    if (y + 1 > h || (o.winMinY && y < o.winMinY)) continue;
    // chajja: the concrete sunshade over each row of windows
    gB.box(fx + nx * 0.3, y + 1.02, fz + nz * 0.3, alongX ? L - 0.5 : 0.6, 0.1, alongX ? 0.6 : L - 0.5, shade(o.col || 0xd8d2c4, 0.88));
    if (balc && f > 0 && rnd() < 0.55) {      // washing hung out to dry
      for (let k = 0; k < 4; k++) { const ct = rr(-L / 2 + 1.2, L / 2 - 1.2); gB.box(fx + tx * ct + nx * 0.92, y - 0.82, fz + tz * ct + nz * 0.92, alongX ? rr(0.5, 0.9) : 0.04, rr(0.6, 0.95), alongX ? 0.04 : rr(0.5, 0.9), pick(SHOPC.concat([0xf4f4f4, 0xf4f4f4]))); }
    }
    if (balc && f > 0) {      // a shallow balcony slab with a railing
      const bx = fx + nx * 0.45, bz = fz + nz * 0.45, bl = L - 1.2;
      gB.box(bx, y - 1.2, bz, alongX ? bl : 0.9, 0.12, alongX ? 0.9 : bl, 0xcfc9bb);
      gB.box(fx + nx * 0.86, y - 0.75, fz + nz * 0.86, alongX ? bl : 0.07, 0.8, alongX ? 0.07 : bl, o.rail || 0x5b6168);
    }
    for (let i = 0; i < nw; i++) {
      const t = -L / 2 + sp * (i + 0.5);
      win(fx + tx * t, y, fz + tz * t, ww, 1.55, nx, nz, rnd() < 0.42);
      if (!o.plain && rnd() < 0.2) gB.box(fx + tx * (t + ww * 0.5 + 0.6) + nx * 0.3, y - 0.55, fz + tz * (t + ww * 0.5 + 0.6) + nz * 0.3, alongX ? 0.85 : 0.5, 0.52, alongX ? 0.5 : 0.85, 0xd9d9d2);   // AC unit
    }
  }
}
function building(minX, maxX, minZ, maxZ, h, col, o) {
  o = o || {};
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2, sx = maxX - minX, sz = maxZ - minZ;
  (o.style === 'brick' ? gBrick : (o.style === 'conc' ? gConc : gB)).boxAO(cx, h / 2, cz, sx, h, sz, col);
  if (o.parapet !== false) gB.box(cx, h + 0.22, cz, sx + 0.3, 0.44, sz + 0.3, shade(col, 0.84));
  if (o.tank) gB.cyl(cx + sx * 0.2, h + 0.44, cz - sz * 0.2, 0.85, 0.9, 1.3, 8, 0x1e2226);
  addBox(minX, maxX, minZ, maxZ, h);
  mapRects.push([minX, minZ, sx, sz, o.map || 0]);
  o.col = col;
  if (o.mumty) gB.boxAO(cx - sx * 0.2, h + 0.44 + 1.25, cz + sz * 0.18, Math.min(3.4, sx * 0.36), 2.5, Math.min(3.8, sz * 0.36), shade(col, 0.93));   // stair-head room
  if (o.hoard && o.fronts && o.fronts.length) {
    const sd = SIDE[o.fronts[0]], L = sd[1] !== 0 ? sx : sz, w = Math.min(L - 3, 9);
    if (w > 4) hoarding(cx + sd[0] * (sx / 2 - 0.6), h + 0.44, cz + sd[1] * (sz / 2 - 0.6), w, 3.6, sd[0], sd[1]);
  }
  if (o.fronts) for (const s of o.fronts) facade(minX, maxX, minZ, maxZ, h, s, o);
}
function rectCircle(minX, maxX, minZ, maxZ, cx, cz, r) {
  const qx = clamp(cx, minX, maxX), qz = clamp(cz, minZ, maxZ);
  return (qx - cx) * (qx - cx) + (qz - cz) * (qz - cz) < r * r;
}

// ---------------- ground layers: Connaught Place ----------------
gG.ringFlat(0, 0, 0, PARK_R, 0, TAU, Y_LAWN, C.lawn, 96);
mapLawns.push(['c', 0, 0, PARK_R]);
gP.ringFlat(0, 0, PARK_R, cpEdge(0, -1), 0, TAU, Y_PATH, C.path, 96);
gP.ringFlat(0, 0, cpEdge(0, 1), cpEdge(1, -1), 0, TAU, Y_PATH, C.pave, 96);
gP.ringFlat(0, 0, cpEdge(1, 1), cpEdge(2, -1), 0, TAU, Y_PATH, C.pave, 96);
gP.ringFlat(0, 0, 182, 186, 0, TAU, Y_PATH, C.path, 96);
for (const R of RING) {
  gG.ringFlat(0, 0, R.c - R.w / 2, R.c + R.w / 2, 0, TAU, Y_ROAD, C.road, 96);
  const nd = Math.floor(TAU * R.c / 10);
  for (let i = 0; i < nd; i++) {
    const a = TAU * i / nd;
    gG.ringFlat(0, 0, R.c - 0.16, R.c + 0.16, a, a + 4 / R.c, Y_MARK, C.mark, 2);
  }
}
for (const a of CP_RADIALS) {
  const ca = Math.cos(a), sa = Math.sin(a);
  gG.rectFlat(RING[0].c * ca, RING[0].c * sa, RING[2].c * ca, RING[2].c * sa, CP_RADIAL_W, Y_ROAD, C.road);
  for (const seg of [[cpEdge(0, 1) + 8, cpEdge(1, -1) - 7], [cpEdge(1, 1) + 7, cpEdge(2, -1) - 7]]) {
    for (let d = seg[0]; d + 4 <= seg[1]; d += 9) gG.rectFlat(d * ca, d * sa, (d + 4) * ca, (d + 4) * sa, 0.3, Y_MARK, C.mark);
  }
  // zebra crossings where the footpaths cross each radial road
  for (const rc of [cpEdge(0, 1) + 3, cpEdge(1, -1) - 3, cpEdge(1, 1) + 3, cpEdge(2, -1) - 3]) {
    for (let o = -4.5; o <= 4.51; o += 1.5) {
      const ox = -sa * o, oz = ca * o;
      gG.rectFlat((rc - 1.4) * ca + ox, (rc - 1.4) * sa + oz, (rc + 1.4) * ca + ox, (rc + 1.4) * sa + oz, 0.7, Y_MARK, C.mark);
    }
  }
}
// yellow-and-black painted kerbs around the circles (very Delhi)
function kerbRing(r, skipHalf, gapAngles) {      // gapAngles: where roads cross the kerb
  const n = Math.round(TAU * r / 1.7), da = TAU / n;
  for (let i = 0; i < n; i++) {
    const a = i * da + da / 2;
    if (skipHalf && gapAngles.some((g) => Math.abs(wrapAngle(a - g)) * r < skipHalf)) continue;
    gG.ringFlat(0, 0, r - 0.28, r + 0.28, a - da / 2, a + da / 2, Y_MARK, (i % 2) ? 0x26282c : 0xf0c419, 1);
  }
}
kerbRing(cpEdge(0, -1) + 0.28, 0); kerbRing(cpEdge(0, 1) - 0.28, 6.4, CP_RADIALS);
kerbRing(cpEdge(1, -1) + 0.28, 6.4, CP_RADIALS); kerbRing(cpEdge(1, 1) - 0.28, 6.4, CP_RADIALS);
kerbRing(cpEdge(2, -1) + 0.28, 6.4, CP_RADIALS); kerbRing(cpEdge(2, 1) - 0.28, 8.6, [0, PI / 2, PI, 3 * PI / 2]);
// ---------------- ground layers: straight roads ----------------
for (const r of roads) {
  // laid in 70-unit lengths so no triangle is long enough to lose depth precision
  const e = r.w / 2, L = r.vert ? r.z2 - r.z1 : r.x2 - r.x1, n = Math.max(1, Math.ceil((L + 2 * e) / 70));
  for (let i = 0; i < n; i++) {
    const t0 = -e + (L + 2 * e) * i / n, t1 = -e + (L + 2 * e) * (i + 1) / n;
    const ax = r.vert ? r.x1 : r.x1 + t0, az = r.vert ? r.z1 + t0 : r.z1, bx = r.vert ? r.x1 : r.x1 + t1, bz = r.vert ? r.z1 + t1 : r.z1;
    gP.rectFlat(ax, az, bx, bz, r.w + 2 * r.fp, Y_PATH, C.path, i === 0 || i === n - 1 ? 0 : 0);
    gG.rectFlat(ax, az, bx, bz, r.w, Y_ROAD, C.road);
  }
  // footpath ends reach a little further than the carriageway
  if (r.vert) { gP.flat(r.x1 - e - r.fp, r.x1 + e + r.fp, r.z1 - e - r.fp, r.z1 - e, Y_PATH, C.path); gP.flat(r.x1 - e - r.fp, r.x1 + e + r.fp, r.z2 + e, r.z2 + e + r.fp, Y_PATH, C.path); }
  else { gP.flat(r.x1 - e - r.fp, r.x1 - e, r.z1 - e - r.fp, r.z1 + e + r.fp, Y_PATH, C.path); gP.flat(r.x2 + e, r.x2 + e + r.fp, r.z1 - e - r.fp, r.z1 + e + r.fp, Y_PATH, C.path); }
}
function markOK(x, z, self) {
  if (roadAt(x, z, 1.5, self)) return false;
  if (hyp(x, z) < 184) return false;
  if (hyp(x - ARCH.x, z - ARCH.z) < 63 || hyp(x - RBT.x, z - RBT.z) < 29) return false;
  return true;
}
for (const r of roads) {
  const L = r.vert ? r.z2 - r.z1 : r.x2 - r.x1;
  const offs = r.avenue ? [-5, 0, 5] : [0];
  for (let d = 2; d + 4 <= L; d += 9) {
    for (const o of offs) {
      const ax = r.vert ? r.x1 + o : r.x1 + d, az = r.vert ? r.z1 + d : r.z1 + o;
      const bx = r.vert ? ax : ax + 4, bz = r.vert ? az + 4 : az;
      if (!markOK((ax + bx) / 2, (az + bz) / 2, r)) continue;
      gG.rectFlat(ax, az, bx, bz, o === 0 && r.avenue ? 0.4 : 0.3, Y_MARK, C.mark);
    }
  }
}
// stone arch plaza (a big roundabout) and the tower-avenue roundabout
gG.ringFlat(ARCH.x, ARCH.z, 40, 60, 0, TAU, Y_ROAD, C.road, 64);
gP.ringFlat(ARCH.x, ARCH.z, 60, 64, 0, TAU, Y_PATH, C.path, 64);
gP.ringFlat(ARCH.x, ARCH.z, 0, 40, 0, TAU, Y_PLAZA, C.plaza, 64);
gP.ringFlat(ARCH.x, ARCH.z, 25, 26.2, 0, TAU, Y_PLAZA + 0.02, C.plazaLine, 64);
gP.ringFlat(ARCH.x, ARCH.z, 0, 13, 0, TAU, Y_PLAZA + 0.02, C.plazaLine, 40);
gG.ringFlat(RBT.x, RBT.z, 0, 27, 0, TAU, Y_ROAD, C.road, 40);
gP.ringFlat(RBT.x, RBT.z, 27, 30, 0, TAU, Y_PATH, C.path, 40);

// ---------------- Central Park ----------------
for (let k = 0; k < 4; k++) {
  const a0 = k * PI / 2 + 0.07, a1 = (k + 1) * PI / 2 - 0.07;
  gB.sector(0, 0, PARK_R, PARK_R + 1, a0, a1, 0, 0.9, C.hedge, 20);
  addSector(0, 0, PARK_R, PARK_R + 1, a0, a1, 0.9);
  const a = k * PI / 2, ca = Math.cos(a), sa = Math.sin(a);
  gP.rectFlat(9 * ca, 9 * sa, cpEdge(0, -1) * ca, cpEdge(0, -1) * sa, 3.6, Y_PATH, C.pave);
}
addCircle(0, 0, PARK_R + 1.5, 1, { vehOnly: true });      // vehicles stay out of the park
gP.ringFlat(0, 0, 15, 18, 0, TAU, Y_PATH, C.pave, 48);
gP.ringFlat(0, 0, 0, 9.5, 0, TAU, Y_PATH, C.pave, 32);
gB.cyl(0, 0, 0, 6, 6.3, 0.9, 16, C.stone);
gB.ringFlat(0, 0, 0, 5.4, 0, TAU, 0.95, C.water, 16);
gB.cyl(0, 0.9, 0, 0.7, 0.9, 2.2, 8, C.stone);
gB.cyl(0, 3.1, 0, 2.2, 0.6, 0.5, 10, C.stone);
gB.ringFlat(0, 0, 0, 1.9, 0, TAU, 3.65, C.water, 10);
gB.cyl(0, 3.6, 0, 0, 0.35, 1.3, 6, C.water);
addCircle(0, 0, 6.5, 3, { solid: true });
for (let i = 0; i < 34; i++) {
  const r = rr(21, PARK_R - 3), a = rnd() * TAU;
  const off = Math.abs(wrapAngle(a * 4) / 4);        // angular distance to the nearest axis path
  if (off * r < 4.5) continue;
  addTree(r * Math.cos(a), r * Math.sin(a));
}
for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2; addLamp(12 * Math.cos(a), 12 * Math.sin(a)); }

// ---------------- Connaught Place: white two-storey colonnaded blocks ----------------
// Each curved block: a ground-floor colonnade with a shaded arcade behind it, a band of
// shop boards on the fascia, a first-floor verandah with its own columns and balustrade,
// a parapet, and a taller pavilion with arched openings at each end by the radial roads.
function panel(x, yc, z, nx, nz, w, h, col, off) {
  const tx = -nz, tz = nx, hw = w / 2, hh = h / 2;
  x += nx * off; z += nz * off;
  gB.quad([x - tx * hw, yc - hh, z - tz * hw], [x + tx * hw, yc - hh, z + tz * hw], [x + tx * hw, yc + hh, z + tz * hw], [x - tx * hw, yc + hh, z - tz * hw], col);
}
function cpBlocks(r0, r1, gap) {
  const VD = 2.6, G = 5.2, U0 = 5.8, UH = 4.6, TOP = U0 + UH, PH = TOP + 2.4, SEG = 14;
  const WH = C.cpWhite, WS = C.cpTrim, DARK = 0x242931, FRAME = 0x2f5d50, GLASSD = 0x2c3e50;
  const rm = (r0 + r1) / 2, pavA = 9 / rm;
  const band = (ra, rb, y0, y1, col, t0, t1) => gB.sector(0, 0, Math.min(ra, rb), Math.max(ra, rb), t0, t1, y0, y1, col, SEG);
  for (let k = 0; k < CP_RADIALS.length; k++) {
    const a0 = CP_RADIALS[k] + gap, a1 = (k + 1 < CP_RADIALS.length ? CP_RADIALS[k + 1] : CP_RADIALS[0] + TAU) - gap;
    const b0 = a0 + pavA, b1 = a1 - pavA;                         // colonnade span between the two pavilions
    // shop bays: each CP shop is a room cut into the mass behind one shopfront division (see 05c-shop-build.js)
    const carves = [];
    for (const d of SHOP_DEFS) {
      if (d[0] !== 'cp') continue;
      const outer = d[1] > r1 && d[1] < r1 + VD + 8, inner = d[1] < r0 && d[1] > r0 - VD - 8;
      if (!(outer || inner) || d[2] < b0 || d[2] > b1) continue;
      const rw = outer ? r1 : r0, sgn = outer ? 1 : -1, rp = rw + sgn * (VD - 0.45);
      const nbF = Math.max(2, Math.round((b1 - b0) * rp / 4.6)), daF = (b1 - b0) / nbF;
      const i = Math.max(0, Math.min(nbF - 1, Math.floor((d[2] - b0) / daF)));
      d.bay = { rw, sgn, i, aS: b0 + daF * i + 0.002, aE: b0 + daF * (i + 1) - 0.002 };
      carves.push(d.bay);
    }
    carves.sort((p, q) => p.aS - q.aS);
    let cur = b0;
    for (const c of carves) {
      if (c.aS > cur) band(r0, r1, 0, TOP, WH, cur, c.aS);
      if (c.sgn > 0) { band(r0, r1 - SHOP_BAY_D, 0, TOP, WH, c.aS, c.aE); band(r1 - SHOP_BAY_D, r1, SHOP_CH, TOP, WH, c.aS, c.aE); }
      else { band(r0 + SHOP_BAY_D, r1, 0, TOP, WH, c.aS, c.aE); band(r0, r0 + SHOP_BAY_D, SHOP_CH, TOP, WH, c.aS, c.aE); }
      cur = c.aE;
    }
    if (cur < b1) band(r0, r1, 0, TOP, WH, cur, b1);              // main mass
    for (const d of SHOP_DEFS) if (d.bay && carves.includes(d.bay) && !d.bay.info) d.bay.info = buildCpBay(d, SHOP_TYPES[d[3]]);
    band(r0 - VD, r1 + VD, TOP, TOP + 0.6, WH, b0, b1);           // roof slab over both verandahs
    band(r0 - VD + 0.3, r1 + VD - 0.3, TOP + 0.6, TOP + 0.66, 0xb9b3a6, b0, b1);
    for (const f of [[r1, 1], [r0, -1]]) {
      const rw = f[0], sgn = f[1], rE = rw + sgn * VD;
      band(rw, rE, G, U0, WH, b0, b1);                            // verandah floor
      band(rE, rE - sgn * 0.35, G - 0.95, G, WH, b0, b1);         // fascia beam that carries the shop boards
      band(rE, rE - sgn * 0.22, U0, U0 + 0.95, WH, b0, b1);       // first-floor balustrade
      band(rE, rE - sgn * 0.25, TOP + 0.6, TOP + 1.45, WH, b0, b1);   // roof parapet
      let dc = b0;                                                // shaded arcade wall, with an opening in front of each shop bay
      for (const c of carves) {
        if (c.sgn !== sgn) continue;
        if (c.aS > dc) band(rw, rw + sgn * 0.04, 0.15, G - 0.2, DARK, dc, c.aS);
        band(rw, rw + sgn * 0.04, SHOP_CH, G - 0.2, DARK, c.aS, c.aE);
        dc = c.aE;
      }
      if (dc < b1) band(rw, rw + sgn * 0.04, 0.15, G - 0.2, DARK, dc, b1);
      band(rw, rw + sgn * 0.04, U0, TOP, WS, b0, b1);             // shaded verandah wall
      const rp = rw + sgn * (VD - 0.45);
      const nb = Math.max(2, Math.round((b1 - b0) * rp / 4.6)), da = (b1 - b0) / nb;
      for (let i = 0; i <= nb; i++) {
        const a = b0 + da * i, x = rp * Math.cos(a), z = rp * Math.sin(a);
        put(I.pillar, x, 0, z, 1, G, 1);
        put(I.pillar, x, U0, z, 0.78, UH, 0.78);
      }
      for (let i = 0; i < nb; i++) {
        const am = b0 + da * (i + 0.5), ca = Math.cos(am), sa = Math.sin(am);
        const nx = ca * sgn, nz = sa * sgn, bw = da * rw, rg = rw + sgn * 0.05;
        if (!carves.some((c) => c.sgn === sgn && c.i === i)) shopWin(rg * ca, 2.25, rg * sa, Math.min(3.6, bw * 0.76), 3.5, nx, nz, 0.1);   // shopfront behind the columns (a shop bay is open instead)
        const fw = Math.min(1.9, bw * 0.42);
        panel(rw * ca, U0 + 2.25, rw * sa, nx, nz, fw + 0.4, 3.4, FRAME, 0.07);                      // green window frame
        win(rg * ca, U0 + 2.25, rg * sa, fw, 3.0, nx, nz, rnd() < 0.35);
        if (rnd() < 0.8) {
          const rs = rE + sgn * 0.02;
          sign(Math.floor(rnd() * SIGN_SHOPS) % SIGN_SHOPS, rs * ca, G - 0.3, rs * sa, Math.min(4.2, bw * 0.84), 0.95, nx, nz);
        }
        if (rnd() < 0.2) {
          const col = pick(SHOPC), rb = rE + sgn * 1.2, t0 = am - da * 0.42, t1 = am + da * 0.42;
          const p0 = [rE * Math.cos(t0), G - 0.95, rE * Math.sin(t0)], p1 = [rE * Math.cos(t1), G - 0.95, rE * Math.sin(t1)];
          const p2 = [rb * Math.cos(t1), G - 1.6, rb * Math.sin(t1)], p3 = [rb * Math.cos(t0), G - 1.6, rb * Math.sin(t0)];
          gB.quad(p0, p1, p2, p3, col);
          gB.quad(p3, p2, [p2[0], G - 1.9, p2[2]], [p3[0], G - 1.9, p3[2]], shade(col, 0.8));
        }
      }
    }
    // end pavilions
    for (const pv of [[a0, b0, a0, -1], [b1, a1, a1, 1]]) {
      const p0 = pv[0], p1 = pv[1], ea = pv[2], sg = pv[3], pm = (p0 + p1) / 2;
      gB.sector(0, 0, r0 - VD, r1 + VD, p0, p1, 0, PH, WH, 3);
      gB.sector(0, 0, r0 - VD - 0.25, r1 + VD + 0.25, p0, p1, TOP + 0.45, TOP + 0.9, WS, 3);
      gB.sector(0, 0, r0 - VD + 1.1, r1 + VD - 1.1, p0 + 0.9 / rm, p1 - 0.9 / rm, PH, PH + 0.9, WH, 2);
      for (const f of [[r1 + VD, 1], [r0 - VD, -1]]) {
        const rf = f[0], sgn = f[1], ca = Math.cos(pm), sa = Math.sin(pm), nx = ca * sgn, nz = sa * sgn;
        gB.arch(rf * ca, 0.1, rf * sa, nx, nz, 3.4, 4.6, DARK);
        gB.arch(rf * ca, U0 + 0.55, rf * sa, nx, nz, 3.5, 5.3, FRAME, 0.05);
        gB.arch(rf * ca, U0 + 0.75, rf * sa, nx, nz, 3.1, 4.9, GLASSD, 0.09);
        sign(Math.floor(rnd() * SIGN_SHOPS) % SIGN_SHOPS, rf * ca, G + 0.02, rf * sa, 4.4, 1.0, nx, nz);
        for (const e of [-2.9, 2.9]) {
          const ap = pm + e / rf, rc = rf + sgn * 0.2;
          put(I.pillar, rc * Math.cos(ap), 0, rc * Math.sin(ap), 0.9, TOP + 0.45, 0.9);
        }
      }
      // the flat side that faces the radial road
      const ex = Math.cos(ea), ez = Math.sin(ea), nx = -ez * sg, nz = ex * sg;
      for (const dt of [-9, 0, 9]) {
        const t = rm + dt, x = t * ex, z = t * ez;
        gB.arch(x, 0.1, z, nx, nz, 3.2, 4.5, DARK);
        gB.arch(x, U0 + 0.55, z, nx, nz, 3.1, 5.0, FRAME, 0.05);
        gB.arch(x, U0 + 0.75, z, nx, nz, 2.7, 4.6, GLASSD, 0.09);
      }
      sign(Math.floor(rnd() * SIGN_SHOPS) % SIGN_SHOPS, rm * ex, G + 0.02, rm * ez, 5.2, 1.05, nx, nz);
      for (const dt of [-13.4, -4.5, 4.5, 13.4]) {
        const t = rm + dt;
        put(I.pillar, t * ex + nx * 0.2, 0, t * ez + nz * 0.2, 0.9, TOP + 0.45, 0.9);
      }
    }
    // roof clutter: water tanks, and one lattice mast
    for (let i = 0; i < 2; i++) {
      const a = rr(b0 + 0.02, b1 - 0.02), r = rr(r0 + 3, r1 - 3);
      gB.cyl(r * Math.cos(a), TOP + 0.66, r * Math.sin(a), 0.85, 0.9, 1.4, 8, 0x1e2226);
    }
    if (k === 6 && r0 > 100) {
      const a = (b0 + b1) / 2, x = rm * Math.cos(a), z = rm * Math.sin(a);
      gB.cyl(x, TOP + 0.66, z, 0.12, 1.5, 12, 4, 0x8a8f96);
      gB.box(x, TOP + 8.5, z, 2.2, 0.15, 2.2, 0x6f747a);
      gB.box(x, TOP + 10.6, z, 1.5, 0.15, 1.5, 0x6f747a);
    }
    let cc = a0;      // collision: solid everywhere except the shop bays (the bay and the verandah in front of it stay open)
    for (const c of carves) {
      if (c.aS > cc) addSector(0, 0, r0 - VD, r1 + VD, cc, c.aS, PH + 1);
      if (c.sgn > 0) addSector(0, 0, r0 - VD, r1 - SHOP_BAY_D, c.aS, c.aE, PH + 1); else addSector(0, 0, r0 + SHOP_BAY_D, r1 + VD, c.aS, c.aE, PH + 1);
      cc = c.aE;
    }
    addSector(0, 0, r0 - VD, r1 + VD, cc, a1, PH + 1);
    mapArcs.push([rm, r1 - r0 + 2 * VD, a0, a1]);
  }
}
for (const b of CP_BLOCKS) cpBlocks(b.r0, b.r1, b.gap);
function ringLamps(r, n) { for (let k = 0; k < n; k++) { const a = (k + 0.5) * TAU / n; if (clearOfRadials(r, a, CP_RADIAL_W / 2 + 1.5)) addLamp(r * Math.cos(a), r * Math.sin(a)); } }
ringLamps(cpEdge(0, 1) + 1.2, 8); ringLamps(cpEdge(1, -1) - 1.2, 16); ringLamps(cpEdge(1, 1) + 1.2, 16); ringLamps(cpEdge(2, -1) - 1.2, 16); ringLamps(cpEdge(2, 1) + 1.2, 24);
for (let k = 0; k < 40; k++) {
  const a = (k + 0.5) * TAU / 40, x = 189.5 * Math.cos(a), z = 189.5 * Math.sin(a);
  if (!roadAt(x, z, 3.4)) { if (k % 3 === 1) addAshoka(x, z); else addTree(x, z); }
}

// ---------------- South: market street with stalls ----------------
reserved.push([-41, 41, 188, 371]);
const STALLC = [0xf1e6d0, 0xe9dcc2, 0xdfe8ea, 0xf3e2c0];
for (const s of [-1, 1]) {
  const front = s > 0 ? 'W' : 'E';
  for (let z = 190; z + 5 <= 369; z += 5) {
    if (z < 222 && z + 5 > 198) continue;                     // keep the z=210 crossing clear
    if (isShopSlot(s, z)) continue;                           // a walk-in shop is built here instead (07b-shop-interiors.js)
    const x0 = s > 0 ? 9.2 : -13.2;
    building(x0, x0 + 4, z, z + 5, rr(3.1, 3.6), pick(STALLC), { fronts: [front], shop: true, sign: 0, parapet: false, map: 5 });
  }
  const bx0 = s > 0 ? 14.2 : -40, bx1 = s > 0 ? 40 : -14.2;
  building(bx0, bx1, 190, 198, rr(9, 12), C.cpWhite, { fronts: [front], winMinY: 4.5, map: 1 });
  for (let z = 222; z + 21 <= 369; z += 21) {
    building(bx0, bx1, z, z + 21, rr(10, 17), pick([C.cpWhite, 0xe9e2d0, 0xe3d8c2]), { fronts: [front], winMinY: 4.5, map: 1, tank: rnd() < 0.4, hoard: rnd() < 0.35 });
  }
}

// ---------------- South: ceremonial avenue lawns ----------------
reserved.push([-486, 290, 370, 470]);
for (const zz of [[372, 407], [433, 468]]) {
  const z0 = zz[0], z1 = zz[1], zm = (z0 + z1) / 2;
  gG.flat(-480, 286, z0, z1, Y_LAWN, C.lawn);
  mapLawns.push(['r', -480, z0, 766, z1 - z0]);
  gG.flat(-474, 280, zm - 1.6, zm + 1.6, Y_LAWN + 0.015, C.water);
  for (const tz of [z0 + 6, z1 - 6]) {
    let tk = 0;
    for (let x = -472; x <= 280; x += 17, tk++) { if (roadAt(x, tz, 5)) continue; if (tk % 3 === 1) addAshoka(x, tz); else addTree(x, tz, rr(0.95, 1.25)); }
  }
}

// ---------------- Stone arch in its pedestrian plaza ----------------
(function () {
  const AX = ARCH.x, AZ = ARCH.z, S = C.stone, SD = C.stoneDark;
  for (const s of [-1, 1]) {
    gB.box(AX, 11, AZ + s * 7, 8, 22, 5, S);                       // piers
    gB.box(AX, 0.5, AZ + s * 7, 9.2, 1.0, 6.2, SD);                // pier bases
    for (const st of [[4.1, 20.25, 3.5, 0.8], [3.7, 21.1, 1.8, 1.6], [3.2, 21.6, 0.8, 2.6], [2.7, 21.83, 0.35, 3.6]]) gB.box(AX, st[1], AZ + s * st[0], 8, st[2], st[3], S);   // corbelled arch
    gB.arch(AX, 1.2, AZ + s * 9.5, 0, s, 2.6, 9, SD, 0.05);                         // side archways
    for (const e of [-1, 1]) gB.arch(AX + e * 4, 1.2, AZ + s * 7, e, 0, 2.4, 8.4, SD, 0.05);
    addBox(AX - 4.6, AX + 4.6, AZ + s * 7 - 3.1, AZ + s * 7 + 3.1, 36);
  }
  gB.box(AX, 22.3, AZ, 8.9, 0.5, 19.95, SD);
  gB.box(AX, 28.9, AZ, 9.1, 0.35, 20.1, SD);
  gB.box(AX, 26, AZ, 8.6, 8, 19.6, S);
  gB.box(AX, 30.35, AZ, 10, 0.7, 21, SD);
  gB.box(AX, 32.3, AZ, 7.6, 3.2, 15, S);
  gB.box(AX, 34.7, AZ, 6, 1.6, 10, S);
  gB.cyl(AX, 35.5, AZ, 2.7, 1.2, 1.1, 10, SD);
  mapRects.push([AX - 5, AZ - 10, 10, 20, 6]);
  addCircle(AX, AZ, 38, 1, { vehOnly: true });                     // pedestrian plaza: vehicles stay out
  for (let k = 0; k < 40; k++) { const a = k * TAU / 40; put(I.bollard, AX + 38.6 * Math.cos(a), Y_PLAZA, AZ + 38.6 * Math.sin(a), 1, 1, 1); }
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) * TAU / 8; addLamp(AX + 33 * Math.cos(a), AZ + 33 * Math.sin(a)); }
  for (let k = 0; k < 16; k++) {
    const a = (k + 0.5) * TAU / 16, x = AX + 66.5 * Math.cos(a), z = AZ + 66.5 * Math.sin(a);
    if (!roadAt(x, z, 4)) addTree(x, z);
  }
})();

// ---------------- South-west: sundial park with red geometric structures ----------------
(function () {
  const X0 = -338, X1 = -222, Z0 = 222, Z1 = 368, R = C.jm, RL = C.jmLight;
  reserved.push([X0, X1, Z0, Z1]);
  gG.flat(X0, X1, Z0, Z1, Y_LAWN, C.lawn);
  mapLawns.push(['r', X0, Z0, X1 - X0, Z1 - Z0]);
  gP.flat(X0, X1, 293, 297, Y_PATH, C.pave);
  gP.flat(-282, -278, Z0, Z1, Y_PATH, C.pave);
  // great triangular gnomon with two curved quadrant walls
  gB.wedge(-330, 258, 0, 34, 4, 22, R);
  gB.cyl(-296, 22, 258, 1.3, 1.3, 1.6, 8, RL);
  addBox(-330, -296, 256, 260, 22);
  mapRects.push([-330, 256, 34, 4, 2]);
  for (const s of [-1, 1]) {
    const a0 = s > 0 ? 0.35 : -PI + 0.35, a1 = s > 0 ? PI - 0.35 : -0.35;
    gB.sector(-308, 258, 13, 15, a0, a1, 0, 3.2, R, 14);
    gB.sector(-308, 258, 12.9, 15.1, a0, a1, 3.2, 3.5, RL, 14);
    addSector(-308, 258, 13, 15, a0, a1, 3.5);
  }
  // two open cylindrical instruments
  for (const cz of [250, 282]) {
    const cx = -250;
    gB.sector(cx, cz, 7.6, 9, 0, TAU, 0, 6.5, R, 20);
    gB.sector(cx, cz, 7.5, 9.1, 0, TAU, 6.5, 7, RL, 20);
    gB.cyl(cx, 0, cz, 0.8, 0.8, 6.5, 8, R);
    gP.ringFlat(cx, cz, 0, 7.6, 0, TAU, Y_PATH, C.pave, 20);
    addCircle(cx, cz, 9.2, 7, { solid: true });
    mapLawns.push(['d', cx, cz, 9]);
  }
  // twin-stair instrument with a curved wall behind
  gB.box(-300, 4.5, 335, 12, 9, 3.2, R);
  gB.wedge(-317, 335, 0, 11, 3.2, 9, R);
  gB.wedge(-283, 335, PI, 11, 3.2, 9, R);
  gB.box(-300, 9.3, 335, 4, 0.6, 3.6, RL);
  addBox(-317, -283, 333.4, 336.6, 9);
  mapRects.push([-317, 333.4, 34, 3.2, 2]);
  gB.sector(-300, 338, 10, 11.5, 0.25, PI - 0.25, 0, 4.5, R, 14);
  addSector(-300, 338, 10, 11.5, 0.25, PI - 0.25, 4.5);
  // two shallow bowls
  for (const b of [[-250, 322], [-258, 347]]) {
    gB.cyl(b[0], 0, b[1], 5.5, 6, 1.5, 16, R);
    gB.ringFlat(b[0], b[1], 0, 4.6, 0, TAU, 1.56, 0x7a2a1c, 16);
    addCircle(b[0], b[1], 6.1, 1.5);
    mapLawns.push(['d', b[0], b[1], 6]);
  }
  for (let x = X0 + 6; x <= X1 - 6; x += 18) { addTree(x, Z0 + 4); addTree(x, Z1 - 4); }
  for (let z = Z0 + 22; z <= Z1 - 22; z += 20) { addTree(X0 + 4, z); addTree(X1 - 4, z); }
  addLamp(-284, 291); addLamp(-276, 299); addLamp(-284, 299); addLamp(-276, 291);
})();

// ---------------- East: avenue of glass towers + roundabout ----------------
reserved.push([218, 342, -48, 48]);
reserved.push([362, 446, -48, 48]);
for (const sgn of [-1, 1]) {
  [238, 280, 322, 378, 418].forEach((cx, ti) => {
    const H = rr(52, 96), col = pick(GLASS), z0 = sgn > 0 ? 13 : -43, z1 = z0 + 30, cz = (z0 + z1) / 2;
    gB.box(cx, 2.6, cz, 28, 5.2, 30, 0x8f959c);
    gB.box(cx, 5.2 + (H - 5.2) / 2, cz, 25, H - 5.2, 27, col);
    gB.box(cx, H + 1.2, cz, 11, 2.4, 11, 0x66707a);
    addBox(cx - 14, cx + 14, z0, z1, H + 2);
    mapRects.push([cx - 14, z0, 28, 30, 3]);
    for (let y = 7.6; y < H - 1.2; y += 3.3) {
      band(cx, y, cz - 13.5, 24.6, 2.7, 0, -1, rnd() < 0.4);
      band(cx, y, cz + 13.5, 24.6, 2.7, 0, 1, rnd() < 0.4);
      band(cx - 12.5, y, cz, 26.6, 2.7, -1, 0, rnd() < 0.4);
      band(cx + 12.5, y, cz, 26.6, 2.7, 1, 0, rnd() < 0.4);
    }
    const nz = -sgn, fz = sgn > 0 ? z0 : z1;
    win(cx, 2.2, fz, 9, 3.6, 0, nz, true);
    sign(SIGN_TOWER + ((ti + (sgn > 0 ? 1 : 0)) % 3), cx, 4.55, fz, 8, 1.1, 0, nz);
  });
}
gB.cyl(RBT.x, 0, RBT.z, 10, 10, 0.45, 24, C.pave);
gB.ringFlat(RBT.x, RBT.z, 0, 9, 0, TAU, 0.5, C.lawn, 24);
gB.box(RBT.x, 1.05, RBT.z, 3, 1.2, 3, C.stone);
gB.cyl(RBT.x, 1.65, RBT.z, 0.55, 1.0, 8, 4, C.stone);
gB.cyl(RBT.x, 9.65, RBT.z, 0, 0.55, 1, 4, C.stone);
addCircle(RBT.x, RBT.z, 10.2, 0.5);
addCircle(RBT.x, RBT.z, 1.9, 10, { solid: true });
mapLawns.push(['c', RBT.x, RBT.z, 10]);

// ---------------- North: old-city market street ----------------
reserved.push([-40, 40, -484, -190]);
(function () {
  const crossZ = [-210, -350];
  function run(s, x0, x1, lenA, lenB, make) {
    let z = -194, guard = 0;
    while (z > -478 && guard++ < 400) {
      let z2 = z - rr(lenA, lenB), hitCross = false;
      for (const zc of crossZ) if (z2 < zc + 10.5 && z > zc - 10.5) { z = zc - 10.5; hitCross = true; }
      if (hitCross) continue;
      if (z2 < -479) z2 = -479;
      if (z - z2 < 3) break;
      make(x0, x1, z2, z);
      z = z2;
    }
  }
  for (const s of [-1, 1]) {
    const front = s > 0 ? 'W' : 'E';
    run(s, s > 0 ? 6 : -14, s > 0 ? 14 : -6, 5.5, 8, (x0, x1, z0, z1) => {
      const od = SHOP_DEFS.find((d) => d[0] === 'old' && d[1] === s && !d.seg && d[2] > z0 && d[2] < z1);
      if (od) { od.seg = { x0, x1, z0, z1, h: rr(7, 14.5), col: pick(OLDC) }; return; }      // a walk-in shop is built here instead (07b-shop-interiors.js)
      building(x0, x1, z0, z1, rr(7, 14.5), pick(OLDC), { fronts: [front], shop: true, sign: 0.85, tank: rnd() < 0.4, map: 5, balcony: true, rail: 0x3f6b5a, mumty: rnd() < 0.4 });
    });
    run(s, s > 0 ? 14.2 : -38, s > 0 ? 38 : -14.2, 13, 20, (x0, x1, z0, z1) => {
      building(x0, x1, z0, z1, rr(10, 16), pick(BLD), { fronts: [front], winMinY: 8.5, tank: rnd() < 0.5, mumty: rnd() < 0.5, hoard: rnd() < 0.3, balcony: true });
    });
  }
  for (let z = -226; z > -470; z -= 27) {
    if (Math.abs(z + 350) < 14) continue;
    gB.box(0, 7.4, z, 12, 0.06, 0.06, 0x2a2a2a);
    for (let i = 0; i < 7; i++) gB.box(-4.5 + 1.5 * i, 7.05, z, 0.5, 0.6, 0.05, pick(SHOPC));
  }
})();

// ---------------- North: long red sandstone fort wall ----------------
reserved.push([-332, 332, -622, -500]);
(function () {
  const FZ = -554, W = C.cream;
  gG.flat(-330, 330, -545, -504, Y_LAWN, C.lawn);
  gG.flat(-330, 330, -618, -562, Y_LAWN, C.lawnDark);
  mapLawns.push(['r', -330, -545, 660, 41]); mapLawns.push(['r', -330, -618, 660, 56]);
  gP.flat(-6, 6, -545, -497, Y_PATH, C.pave);
  gB.box(0, 7.5, FZ, 640, 15, 10, C.red);
  gB.box(0, 15.3, FZ, 640, 0.6, 10.6, C.redDark);
  addBox(-320, 320, FZ - 5, FZ + 5, 16);
  mapRects.push([-320, FZ - 5, 640, 10, 2]);
  for (let x = -316; x <= 316; x += 4.4) { if (Math.abs(x) >= 18) gB.box(x, 16.4, FZ + 4.6, 2.4, 1.6, 0.8, C.red); }
  for (const x of [-320, -165, 165, 320]) {
    const z = FZ + 3;
    gB.cyl(x, 0, z, 8.2, 9.2, 20, 8, C.red);
    gB.cyl(x, 20, z, 9.4, 9.4, 1.2, 8, C.redDark);
    gB.cyl(x, 21.2, z, 3.6, 3.6, 3.4, 8, W);
    gB.cyl(x, 24.6, z, 0, 4.6, 3, 8, W);
    addCircle(x, z, 9.5, 22, { solid: true });
    mapLawns.push(['t', x, z, 9]);
  }
  // main gate facing the market street
  gB.box(0, 11.5, -553, 30, 23, 18, C.red);
  gB.box(0, 23.3, -553, 31, 0.6, 19, C.redDark);
  gB.box(0, 6.5, -543.9, 9, 13, 0.3, 0x3a2418);
  gB.box(0, 13.7, -543.9, 6, 1.4, 0.3, 0x3a2418);
  gB.box(0, 15.7, -543.85, 13, 0.7, 0.3, W);
  addBox(-15, 15, -562, -544, 24);
  mapRects.push([-15, -562, 30, 18, 2]);
  for (const x of [-11, -5.5, 0, 5.5, 11]) { gB.box(x, 24.6, -546, 2.2, 2, 2.2, W); gB.cyl(x, 25.6, -546, 0, 1.9, 1.5, 4, W); }
  for (const x of [-17.5, 17.5]) {
    gB.cyl(x, 0, -544.5, 2.8, 3.2, 28, 8, C.red);
    gB.cyl(x, 28, -544.5, 3.4, 3.4, 0.8, 8, C.redDark);
    gB.cyl(x, 28.8, -544.5, 2, 2, 2.4, 8, W);
    gB.cyl(x, 31.2, -544.5, 0, 2.8, 2.4, 8, W);
    addCircle(x, -544.5, 3.4, 30, { solid: true });
    addBox(x > 0 ? 15 : -21, x > 0 ? 21 : -15, -549.5, -544.5, 16);   // close the sliver between turret and wall
  }
  for (let x = -310; x <= 310; x += 24) { if (Math.abs(x) < 16) continue; addTree(x, -512); addAshoka(x + 12, -533); }
  for (let i = 0; i < 22; i++) addTree(rr(-320, 320), rr(-612, -570));
  for (const x of [-12, 12]) { addLamp(x, -508); addLamp(x, -530); }
})();

// ---------------- Metro entrances and bus stops ----------------
function metro(x, z, alongX) {
  const sx = alongX ? 8 : 5, sz = alongX ? 5 : 8;
  gB.box(x, 0.2, z, sx, 0.4, sz, 0x8f959c);
  gB.box(x, 1.7, z, sx - 0.6, 3, sz - 0.6, 0x9fc4d6);
  gB.box(x, 3.37, z, sx + 0.5, 0.35, sz + 0.5, 0x3a4047);
  addBox(x - sx / 2, x + sx / 2, z - sz / 2, z + sz / 2, 3.6);
  mapRects.push([x - sx / 2, z - sz / 2, sx, sz, 4]);
  const px = x + (alongX ? sx / 2 + 0.9 : 0), pz = z + (alongX ? 0 : sz / 2 + 0.9);
  gB.box(px, 2.6, pz, 0.35, 5.2, 0.35, 0x3a4047);
  gB.box(px, 5.6, pz, alongX ? 3.3 : 0.2, 1.0, alongX ? 0.2 : 3.3, 0x1d4fa3);
  if (alongX) { sign(SIGN_METRO, px, 5.6, pz, 3.2, 0.9, 0, 1); sign(SIGN_METRO, px, 5.6, pz, 3.2, 0.9, 0, -1); }
  else { sign(SIGN_METRO, px, 5.6, pz, 3.2, 0.9, 1, 0); sign(SIGN_METRO, px, 5.6, pz, 3.2, 0.9, -1, 0); }
  addCircle(px, pz, 0.4, 6);
  metroPts.push([x, z]);
}
metro(196, 70, false); metro(-196, -70, false); metro(70, -196, true); metro(-70, 196, true);
metro(224.5, -225, true); metro(-364.5, -365, true); metro(504.5, 225, true); metro(-504.5, -225, true);

function busStop(x, z, nx, nz) {   // (nx, nz) points from the road towards the buildings
  const alongX = nz !== 0, L = 6, tx = alongX ? 1 : 0, tz = alongX ? 0 : 1;
  gB.box(x, 2.65, z, alongX ? L + 0.3 : 2, 0.14, alongX ? 2 : L + 0.3, 0x1c7c45);
  const bx = x + nx * 0.75, bz = z + nz * 0.75;
  gB.box(bx, 1.35, bz, alongX ? L : 0.14, 2.5, alongX ? 0.14 : L, 0xd9e3e8);
  gB.box(x + nx * 0.25, 0.5, z + nz * 0.25, alongX ? 3.4 : 0.5, 0.12, alongX ? 0.5 : 3.4, 0x6b4a2f);
  for (const e of [-2.9, 2.9]) gB.box(x + tx * e - nx * 0.7, 1.3, z + tz * e - nz * 0.7, 0.12, 2.6, 0.12, 0x2f343a);
  sign(SIGN_BUS, bx - nx * 0.07, 2.05, bz - nz * 0.07, 2.6, 0.7, -nx, -nz);
  if (alongX) addBox(x - 3, x + 3, bz - 0.2, bz + 0.2, 2.7); else addBox(bx - 0.2, bx + 0.2, z - 3, z + 3, 2.7);
  busStops.push([x, z]);
}
busStop(-420, -621.5, 0, 1); busStop(140, -621.5, 0, 1); busStop(-140, 621.5, 0, -1); busStop(420, 621.5, 0, -1);
busStop(-621.5, -280, 1, 0); busStop(-621.5, 315, 1, 0); busStop(621.5, -105, -1, 0); busStop(621.5, 525, -1, 0);
busStop(300, -9.5, 0, -1); busStop(-400, 8.5, 0, 1); busStop(100, 218.5, 0, 1); busStop(-100, -218.5, 0, -1);

// ---------------- lots kept free for the police station, petrol pumps, mechanics, dhaba and banquet hall ----------------
const LOT = {
  police: [222, 252, 222, 250, 'S'],
  pump: [[-252, -222, -250, -222, 'N'], [362, 392, 222, 250, 'S'], [222, 252, -392, -362, 'N']],
  mech: [[362, 390, -250, -222, 'N'], [-252, -222, -392, -362, 'N'], [-476, -448, 222, 250, 'S']],
  dhaba: [502, 530, -250, -222, 'N'],
  banquet: [502, 532, 434, 462, 'S']
};
for (const L of [LOT.police, LOT.dhaba, LOT.banquet].concat(LOT.pump, LOT.mech)) reserved.push([L[0] - 1, L[1] + 1, L[2] - 1, L[3] + 1]);
// junctions with working signals and red-light cameras
const CAMJ = [[-210, -210], [210, -210], [-210, 210], [210, 210], [-350, -210], [350, 210]];
function isCamJ(x, z) { for (const c of CAMJ) if (Math.abs(c[0] - x) < 2 && Math.abs(c[1] - z) < 2) return true; return false; }

// ---------------- Filler: grid blocks of mixed low buildings ----------------
(function () {
  const nSpecial = boxes.length;
  function lotFree(minX, maxX, minZ, maxZ) {
    for (const zc of zoneCircles) if (rectCircle(minX, maxX, minZ, maxZ, zc[0], zc[1], zc[2])) return false;
    for (const r of reserved) if (minX < r[1] && maxX > r[0] && minZ < r[3] && maxZ > r[2]) return false;
    for (const r of roads) {
      const pad = r.w / 2 + r.fp + 0.5;
      const rx0 = r.x1 - pad, rx1 = r.x2 + pad, rz0 = r.z1 - pad, rz1 = r.z2 + pad;
      if (minX < rx1 && maxX > rx0 && minZ < rz1 && maxZ > rz0) return false;
    }
    for (let i = 0; i < nSpecial; i++) {
      const b = boxes[i];
      if (minX < b.maxX + 0.3 && maxX > b.minX - 0.3 && minZ < b.maxZ + 0.3 && maxZ > b.minZ - 0.3) return false;
    }
    return true;
  }
  const XL = [[-EDGE, 3], [-630, 11], [-490, 11], [-350, 11], [-210, 11], [0, 10], [210, 11], [350, 11], [490, 11], [630, 11], [EDGE, 3]];
  const ZL = [[-EDGE, 3], [-630, 11], [-490, 11], [-350, 11], [-210, 11], [0, 12], [210, 11], [420, 14], [630, 11], [EDGE, 3]];
  for (let i = 0; i < XL.length - 1; i++) for (let j = 0; j < ZL.length - 1; j++) {
    const bx0 = XL[i][0] + XL[i][1], bx1 = XL[i + 1][0] - XL[i + 1][1];
    const bz0 = ZL[j][0] + ZL[j][1], bz1 = ZL[j + 1][0] - ZL[j + 1][1];
    const W = bx1 - bx0, D = bz1 - bz0;
    if (W < 12 || D < 12) continue;
    const nx = W < 52 ? 1 : Math.round(W / 30), nz = D < 52 ? 1 : Math.round(D / 30);
    const lw = W / nx, ld = D / nz;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      let x0 = bx0 + a * lw, x1 = x0 + lw, z0 = bz0 + b * ld, z1 = z0 + ld;
      const per = a === 0 || a === nx - 1 || b === 0 || b === nz - 1;
      if (!per) { if (rnd() < 0.3) addTree((x0 + x1) / 2 + rr(-6, 6), (z0 + z1) / 2 + rr(-6, 6)); continue; }
      if (!lotFree(x0, x1, z0, z1)) continue;
      if (rnd() < 0.06) { addTree((x0 + x1) / 2, (z0 + z1) / 2, 1.3); addTree(x0 + 5, z0 + 5); continue; }
      const fronts = [];
      if (a === 0 && i > 0) { fronts.push('W'); x0 += rr(0, 1.8); }
      if (a === nx - 1 && i < XL.length - 2) { fronts.push('E'); x1 -= rr(0, 1.8); }
      if (b === 0 && j > 0) { fronts.push('N'); z0 += rr(0, 1.8); }
      if (b === nz - 1 && j < ZL.length - 2) { fronts.push('S'); z1 -= rr(0, 1.8); }
      const t = rnd();
      const h = t < 0.58 ? rr(5, 9.5) : (t < 0.9 ? rr(9.5, 16) : rr(16, 25));
      const st = rnd(), style = st < 0.26 ? 'brick' : (st < 0.4 ? 'conc' : 'plaster');
      building(x0, x1, z0, z1, h, style === 'brick' ? pick([0xb0603f, 0xa55537, 0xb86a45, 0x9c4f34]) : (style === 'conc' ? pick([0xb9b6ae, 0xa9a69e, 0xc4c1b8]) : pick(BLD)), { style, fronts, shop: rnd() < 0.5, tank: h < 14 && rnd() < 0.4, balcony: h < 17 && rnd() < 0.55, mumty: rnd() < 0.6, hoard: h > 8 && rnd() < 0.09 });
    }
  }
})();

// ---------------- Street furniture: lamps and trees along the roads ----------------
function furnOK(x, z, self) {
  if (hyp(x, z) < 188 || hyp(x - ARCH.x, z - ARCH.z) < 66 || hyp(x - RBT.x, z - RBT.z) < 32) return false;
  return !roadAt(x, z, 3.6, self);
}
for (const r of roads) {
  const L = r.vert ? r.z2 - r.z1 : r.x2 - r.x1, hw = r.w / 2;
  let k = 0;
  for (let d = 15; d < L - 10; d += 20, k++) {
    const along = (r.vert ? r.z1 : r.x1) + d;
    if (k % 2 === 0) {
      const off = ((Math.floor(k / 2) % 2) ? 1 : -1) * (hw + 0.75);
      const x = r.vert ? r.x1 + off : along, z = r.vert ? along : r.z1 + off;
      if (furnOK(x, z, r)) addLamp(x, z);
    } else if (!r.noTrees && r.fp >= 3) {
      for (const sd of [1, -1]) {
        const off = sd * (hw + 2.1), al = along + (sd > 0 ? 0 : 9);
        const x = r.vert ? r.x1 + off : al, z = r.vert ? al : r.z1 + off;
        if (furnOK(x, z, r)) addTree(x, z);
      }
    }
  }
}

// ---------------- Boundary wall ----------------
gB.box(0, 3.5, EDGE + 1.5, EDGE * 2 + 6, 7, 3, C.stoneDark);
gB.box(0, 3.5, -EDGE - 1.5, EDGE * 2 + 6, 7, 3, C.stoneDark);
gB.box(EDGE + 1.5, 3.5, 0, 3, 7, EDGE * 2 + 6, C.stoneDark);
gB.box(-EDGE - 1.5, 3.5, 0, 3, 7, EDGE * 2 + 6, C.stoneDark);
