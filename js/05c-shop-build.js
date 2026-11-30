'use strict';

// =====================================================================
// 5c. SHOP BUILDERS: geometry and colliders for walk-in shops.
// Loaded before the world because cpBlocks() in 06-world.js calls buildCpBay() while it builds.
// These functions only touch gB / addBox / addSector at call time, never at load time.
//   buildShopRoom  a room on a straight street frontage (Janpath stalls, old-city shops)
//   buildCpBay     a bay carved into a curved Connaught Place block (06-world.js carves the mass and collision)
// Each returns where the player stands (spot), the shopkeeper and the pavement signboard.
// =====================================================================
const SHOP_BAY_D = 4.6;      // depth of a CP bay
const SHOP_CH = 3.5;         // ceiling height of a CP bay

// box in a room's frame: u = metres into the shop from the front wall, z = along the street
function roomBox(fr, u0, u1, z0, z1, y0, y1, col, solidH) {
  const xa = fr.fx + fr.din * u0, xb = fr.fx + fr.din * u1, minX = Math.min(xa, xb), maxX = Math.max(xa, xb);
  gB.box((minX + maxX) / 2, (y0 + y1) / 2, (z0 + z1) / 2, maxX - minX, y1 - y0, z1 - z0, col);
  if (solidH) addBox(minX, maxX, z0, z1, solidH);
}
// fr = { fx, din, zs }: front wall at x = fx, interior goes toward din (+1 east, -1 west), street runs along z from zs
function buildShopRoom(fr, W, D, H, T, wall) {
  const din = fr.din, fx = fr.fx, zs = fr.zs, zc = zs + W / 2, doorW = 1.9;
  const inner = 0xf6efdc, wood = 0x8a6a3c, floor = 0xc9c2b2;
  roomBox(fr, 0, D, zs, zs + W, 0, Y_PATH + 0.03, floor);                              // floor
  roomBox(fr, -0.3, D + 0.15, zs, zs + W, H, H + 0.2, shade(wall, 0.84));              // roof, overhanging the front a little
  roomBox(fr, D - 0.2, D, zs, zs + W, 0, H, inner, H);                                  // back wall
  roomBox(fr, 0, D, zs, zs + 0.15, 0, H, wall, H);                                      // side walls
  roomBox(fr, 0, D, zs + W - 0.15, zs + W, 0, H, wall, H);
  roomBox(fr, 0, 0.2, zs, zc - doorW / 2, 0, H, wall, H);                               // front wall in two pieces, so you can walk through the door
  roomBox(fr, 0, 0.2, zc + doorW / 2, zs + W, 0, H, wall, H);
  roomBox(fr, 0, 0.2, zc - doorW / 2, zc + doorW / 2, 2.4, H, shade(wall, 0.9));       // lintel over the door
  const nx = -din, ry = Math.atan2(nx, 0), kind = Math.floor(rnd() * SHOP_KINDS) % SHOP_KINDS;
  const pw = Math.max(0.8, (W - doorW) / 2 - 0.3);
  for (const zm of [(zs + zc - doorW / 2) / 2, (zc + doorW / 2 + zs + W) / 2]) put(I.shopLit[kind], fx + nx * 0.07, 1.3, zm, pw, 2.1, 1, ry);
  awning(fx, zc, 0, 1, nx, 0, W - 0.4, 0.7, 3.15, 0.35, pick(SHOPC));
  const c0 = D - 1.95, c1 = D - 1.25;                                                   // counter across the whole width (blocks the way)
  roomBox(fr, c0, c1, zs + 0.15, zs + W - 0.15, 0, 1.12, wood, 1.15);
  roomBox(fr, c0 - 0.05, c1 + 0.05, zs + 0.15, zs + W - 0.15, 1.05, 1.12, shade(wood, 1.25));
  roomBox(fr, c0 + 0.15, c0 + 0.55, zc + 1.4, zc + 1.9, 1.12, 1.32, 0x26282c);          // the till
  for (let i = 0; i < 5; i++) roomBox(fr, c0 + 0.15, c0 + 0.5, zs + 0.5 + i * 0.55, zs + 0.78 + i * 0.55, 1.12, 1.12 + rr(0.1, 0.28), pick(T.goods));
  for (const y of [0.45, 1.1, 1.75, 2.4]) {                                             // shelves on the back wall
    roomBox(fr, D - 0.55, D - 0.2, zs + 0.3, zs + W - 0.3, y, y + 0.05, wood);
    for (let z = zs + 0.4; z < zs + W - 0.5; z += 0.34) roomBox(fr, D - 0.45, D - 0.2, z, z + 0.26, y + 0.05, y + 0.05 + rr(0.18, 0.4), pick(T.goods));
  }
  for (const y of [0.9, 1.7]) {                                                         // and on one side wall
    roomBox(fr, 0.35, 1.9, zs + W - 0.5, zs + W - 0.15, y, y + 0.05, wood);
    for (let u = 0.45; u < 1.8; u += 0.32) roomBox(fr, u, u + 0.24, zs + W - 0.46, zs + W - 0.2, y + 0.05, y + 0.05 + rr(0.15, 0.35), pick(T.goods));
  }
  return {
    x: fx + din * 1.3, z: zc, dx: din, dz: 0,
    keeper: { x: fx + din * (D - 1.0), z: zc - 0.4, head: din > 0 ? PI : 0 },
    board: { x: fx - din * 0.8, z: zs + W - 1.0 }
  };
}

// d.bay = { rw, sgn, aS, aE } was set by cpBlocks(): the face radius, +1 outer / -1 inner face, and the angle span
function buildCpBay(d, T) {
  const b = d.bay, rw = b.rw, sgn = b.sgn, aS = b.aS, aE = b.aE, am = (aS + aE) / 2, Dp = SHOP_BAY_D;
  const wood = 0x8a6a3c, R = (u) => rw - sgn * u;
  const sec = (u0, u1, y0, y1, col, a0, a1, segs) => {
    const ra = R(u0), rb = R(u1);
    gB.sector(0, 0, Math.min(ra, rb), Math.max(ra, rb), a0 === undefined ? aS : a0, a1 === undefined ? aE : a1, y0, y1, col, segs || 3);
  };
  sec(0, Dp, 0, Y_PATH + 0.03, 0xc9c2b2);                                               // floor
  for (const y of [0.45, 1.1, 1.75, 2.4]) {                                             // shelves along the back wall
    sec(Dp - 0.55, Dp - 0.2, y, y + 0.05, wood, aS + 0.004, aE - 0.004);
    const step = 0.36 / R(Dp - 0.3);
    for (let a = aS + 0.35 / R(Dp - 0.3); a < aE - 0.5 / R(Dp - 0.3); a += step) sec(Dp - 0.45, Dp - 0.2, y + 0.05, y + 0.05 + rr(0.18, 0.4), pick(T.goods), a, a + step * 0.72, 1);
  }
  sec(2.3, 2.9, 0, 1.12, wood);                                                          // counter, wall to wall
  sec(2.25, 2.95, 1.05, 1.12, shade(wood, 1.25));
  addSector(0, 0, Math.min(R(2.25), R(2.95)), Math.max(R(2.25), R(2.95)), aS, aE, 1.15);
  const cs = 0.5 / R(2.6);
  for (let a = aS + 0.5 / R(2.6), n = 0; a < aE - 0.8 / R(2.6) && n < 5; a += cs * 1.2, n++) sec(2.4, 2.75, 1.12, 1.12 + rr(0.1, 0.28), pick(T.goods), a, a + cs * 0.7, 1);
  const kr = R(3.6), sr = R(1.2), br = R(-3.3), ba = am + 1.9 / br;
  return {
    x: sr * Math.cos(am), z: sr * Math.sin(am), dx: -sgn * Math.cos(am), dz: -sgn * Math.sin(am),
    keeper: { x: kr * Math.cos(am), z: kr * Math.sin(am), head: sgn > 0 ? am : am + PI },
    board: { x: br * Math.cos(ba), z: br * Math.sin(ba) }
  };
}
