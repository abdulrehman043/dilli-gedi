'use strict';

// =====================================================================
// 7b. SHOP SPOTS AND WALK-IN INTERIORS
// Runs after the world is laid out and before 08-services bakes the static meshes (gB.build).
// 'stall' shops are small buildings you can walk into: a doorway in the front wall, a floor, roof,
// side and back walls, a full-width counter (it blocks the way) with the shopkeeper behind it, and shelves.
// The other shops (Connaught Place colonnades, old-city market) keep a counter at the pavement,
// because their buildings are solid masses (CP) or tall multi-storey blocks.
// =====================================================================
const shopSpots = [];
function shopFree(x, z) { return !roadAt(x, z, 0.6) && !pointBlocked(x, z, 0.7); }

// box in a stall's local frame: u = metres into the shop from the front wall, z = along the street
function stallBox(st, u0, u1, z0, z1, y0, y1, col, solidH) {
  const xa = st.fx + st.din * u0, xb = st.fx + st.din * u1, minX = Math.min(xa, xb), maxX = Math.max(xa, xb);
  gB.box((minX + maxX) / 2, (y0 + y1) / 2, (z0 + z1) / 2, maxX - minX, y1 - y0, z1 - z0, col);
  if (solidH) addBox(minX, maxX, z0, z1, solidH);
}
function buildStallShop(side, zs, T) {
  const H = 3.3, W = 5, D = 4, din = side, fx = side * 9.2, zc = zs + W / 2, doorW = 1.9;
  const st = { fx, din };
  const wall = pick(STALLC), inner = 0xf6efdc, wood = 0x8a6a3c, floor = 0xc9c2b2;
  // floor and roof (the roof overhangs the front a little)
  stallBox(st, 0, D, zs, zs + W, 0, Y_PATH + 0.03, floor);
  stallBox(st, -0.3, D + 0.15, zs, zs + W, H, H + 0.2, shade(wall, 0.84));
  // back wall and side walls
  stallBox(st, D - 0.2, D, zs, zs + W, 0, H, inner, H);
  stallBox(st, 0, D, zs, zs + 0.15, 0, H, wall, H);
  stallBox(st, 0, D, zs + W - 0.15, zs + W, 0, H, wall, H);
  // front wall with a doorway (colliders only on the two wall pieces, so you can walk through the door)
  stallBox(st, 0, 0.2, zs, zc - doorW / 2, 0, H, wall, H);
  stallBox(st, 0, 0.2, zc + doorW / 2, zs + W, 0, H, wall, H);
  stallBox(st, 0, 0.2, zc - doorW / 2, zc + doorW / 2, 2.4, H, shade(wall, 0.9));       // lintel over the door
  // the shop picture on each wall piece, an awning over the front, and the shutter box
  const nx = -din, ry = Math.atan2(nx, 0), kind = Math.floor(rnd() * SHOP_KINDS) % SHOP_KINDS;
  const pw = Math.max(0.8, (W - doorW) / 2 - 0.3);
  for (const zm of [(zs + zc - doorW / 2) / 2, (zc + doorW / 2 + zs + W) / 2]) put(I.shopLit[kind], fx + nx * 0.07, 1.3, zm, pw, 2.1, 1, ry);
  awning(fx, zc, 0, 1, nx, 0, W - 0.4, 0.7, 3.15, 0.35, pick(SHOPC));
  // counter across the whole width (blocks the way), till and goods on top
  stallBox(st, 2.05, 2.75, zs + 0.15, zs + W - 0.15, 0, 1.12, wood, 1.15);
  stallBox(st, 2.0, 2.8, zs + 0.15, zs + W - 0.15, 1.05, 1.12, shade(wood, 1.25));
  stallBox(st, 2.2, 2.6, zc + 1.4, zc + 1.9, 1.12, 1.32, 0x26282c);                     // the till
  for (let i = 0; i < 5; i++) stallBox(st, 2.2, 2.55, zs + 0.5 + i * 0.55, zs + 0.78 + i * 0.55, 1.12, 1.12 + rr(0.1, 0.28), pick(T.goods));
  // shelves on the back wall (4 levels) and on one side wall
  for (const y of [0.45, 1.1, 1.75, 2.4]) {
    stallBox(st, 3.45, D - 0.2, zs + 0.3, zs + W - 0.3, y, y + 0.05, wood);
    for (let z = zs + 0.4; z < zs + W - 0.5; z += 0.34) stallBox(st, 3.55, 3.8, z, z + 0.26, y + 0.05, y + 0.05 + rr(0.18, 0.4), pick(T.goods));
  }
  for (const y of [0.9, 1.7]) {
    stallBox(st, 0.35, 1.9, zs + W - 0.5, zs + W - 0.15, y, y + 0.05, wood);
    for (let u = 0.45; u < 1.8; u += 0.32) stallBox(st, u, u + 0.24, zs + W - 0.46, zs + W - 0.2, y + 0.05, y + 0.05 + rr(0.15, 0.35), pick(T.goods));
  }
  mapRects.push([Math.min(fx, fx + din * D), zs, D, W, 5]);
  // the shopkeeper stands behind the counter facing the door
  staticPeople.push([fx + din * 3.0, zc - 0.4, din > 0 ? PI : 0, Math.floor(rnd() * 14), 'stand']);
}

(function buildShops() {
  const leg = new THREE.BoxGeometry(0.06, 0.55, 0.06), legMat = new THREE.MeshBasicMaterial({ color: 0x2b2d31 });
  for (const d of SHOP_DEFS) {
    let x, z, dx, dz, bx, bz;
    const T = SHOP_TYPES[d[3]];
    if (d[0] === 'stall') {
      const side = d[1], zs = d[2], fx = side * 9.2;
      buildStallShop(side, zs, T);
      dx = side; dz = 0; x = fx + side * 1.3; z = zs + 2.5;                         // inside, in front of the counter
      bx = fx - side * 0.8; bz = zs + 4.0;                                          // signboard on the pavement beside the door
    } else if (d[0] === 'cp') {
      const ca = Math.cos(d[2]), sa = Math.sin(d[2]), out = d[5];                   // out = +1: shop is toward the centre
      dx = -ca * out; dz = -sa * out;
      let r = d[1];
      for (let i = 0; i < 8 && !shopFree(r * ca, r * sa); i++) r += out * 0.5;
      x = r * ca; z = r * sa;
    } else {
      dx = d[5]; dz = 0; x = d[1]; z = d[2];
      for (let i = 0; i < 16 && !shopFree(x, z); i++) x += dx * 0.5;
    }
    const s = { x, z, type: d[3], name: d[4], T, dx, dz, inside: d[0] === 'stall', keeper: { x: x + dx * (d[0] === 'stall' ? 1.7 : 2.3), z: z + dz * (d[0] === 'stall' ? 1.7 : 2.3) }, refuseT: 0, tillT: 0 };
    shopSpots.push(s);
    // a little signboard beside the shop, facing the street, so you can see where it is
    const tex = makeTex(256, 80, (g, w, h) => {
      g.fillStyle = T.board; g.fillRect(0, 0, w, h);
      g.fillStyle = T.col; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8);
      g.fillStyle = '#fffbe8'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = 34; g.font = 'bold ' + fs + 'px Trebuchet MS, Segoe UI, sans-serif';
      while (g.measureText(s.name).width > w - 20 && fs > 14) { fs -= 2; g.font = 'bold ' + fs + 'px Trebuchet MS, Segoe UI, sans-serif'; }
      g.fillText(s.name, w / 2, h / 2 + 1);
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.3, 0.06), new THREE.MeshBasicMaterial({ map: tex }));
    if (bx === undefined) { bx = x + dx * 1.1 - dz * 1.3; bz = z + dz * 1.1 + dx * 1.3; }
    board.position.set(bx, 1.0, bz);
    board.rotation.y = Math.atan2(-dx, -dz);
    scene.add(board);
    const post = new THREE.Mesh(leg, legMat);
    post.position.set(bx, 0.5, bz);
    scene.add(post);
  }
})();
