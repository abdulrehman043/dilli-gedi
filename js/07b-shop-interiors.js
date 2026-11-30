'use strict';

// =====================================================================
// 7b. SHOP SPOTS AND WALK-IN INTERIORS
// Runs after the world is laid out and before 08-services bakes the static meshes (gB.build).
// Every shop is a room you can walk into: a doorway, floor, roof, side and back walls, a wall-to-wall counter
// (it blocks the way) with the shopkeeper behind it, and shelves with goods. The builders are in 05c-shop-build.js.
//   'stall'  replaces one Janpath stall building (06-world.js skips that slot)
//   'old'    the ground floor of one old-city building; the upper floors stay as a visual-only block above it
//   'cp'     a bay carved into a Connaught Place block by cpBlocks() in 06-world.js
// =====================================================================
const shopSpots = [];

function buildOldShop(d, T) {
  const sg = d.seg, side = d[1], D = 4, H = 3.5, W = sg.z1 - sg.z0, fx = side > 0 ? sg.x0 : sg.x1, cz = (sg.z0 + sg.z1) / 2;
  const front = side > 0 ? 'W' : 'E';
  // the back of the building stays solid; the front four metres are the shop with the upper floors floating over it
  if (side > 0) building(sg.x0 + D, sg.x1, sg.z0, sg.z1, sg.h, sg.col, { map: 5 }); else building(sg.x0, sg.x1 - D, sg.z0, sg.z1, sg.h, sg.col, { map: 5 });
  const cx = fx + side * D / 2;
  gB.boxAO(cx, (H + 0.2 + sg.h) / 2, cz, D, sg.h - H - 0.2, W, sg.col);
  gB.box(cx, sg.h + 0.22, cz, D + 0.3, 0.44, W + 0.3, shade(sg.col, 0.84));
  facade(sg.x0, sg.x1, sg.z0, sg.z1, sg.h, front, { col: sg.col, plain: true, winMinY: 4.5, balcony: true, rail: 0x3f6b5a });
  mapRects.push([sg.x0, sg.z0, sg.x1 - sg.x0, W, 5]);
  return buildShopRoom({ fx, din: side, zs: sg.z0 }, W, D, H, T, 0xe9dcc2);
}

(function buildShops() {
  const leg = new THREE.BoxGeometry(0.06, 0.55, 0.06), legMat = new THREE.MeshBasicMaterial({ color: 0x2b2d31 });
  for (const d of SHOP_DEFS) {
    const T = SHOP_TYPES[d[3]];
    let info = null;
    if (d[0] === 'stall') {
      const side = d[1], zs = d[2];
      info = buildShopRoom({ fx: side * 9.2, din: side, zs }, 5, 4, 3.3, T, pick(STALLC));
      mapRects.push([Math.min(side * 9.2, side * 13.2), zs, 4, 5, 5]);
    } else if (d[0] === 'old') info = d.seg ? buildOldShop(d, T) : null;
    else if (d[0] === 'cp') info = d.bay ? d.bay.info : null;
    if (!info) continue;                                   // the building it belongs in was not found: skip this shop
    const s = { x: info.x, z: info.z, type: d[3], name: d[4], T, dx: info.dx, dz: info.dz, keeper: info.keeper, refuseT: 0, tillT: 0 };
    shopSpots.push(s);
    staticPeople.push([info.keeper.x, info.keeper.z, info.keeper.head, Math.floor(rnd() * 14), 'stand']);
    // a little signboard on the pavement beside the shop, so you can see where it is
    const tex = makeTex(256, 80, (g, w, h) => {
      g.fillStyle = T.board; g.fillRect(0, 0, w, h);
      g.fillStyle = T.col; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8);
      g.fillStyle = '#fffbe8'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = 34; g.font = 'bold ' + fs + 'px Trebuchet MS, Segoe UI, sans-serif';
      while (g.measureText(s.name).width > w - 20 && fs > 14) { fs -= 2; g.font = 'bold ' + fs + 'px Trebuchet MS, Segoe UI, sans-serif'; }
      g.fillText(s.name, w / 2, h / 2 + 1);
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.3, 0.06), new THREE.MeshBasicMaterial({ map: tex }));
    board.position.set(info.board.x, 1.0, info.board.z);
    board.rotation.y = Math.atan2(-s.dx, -s.dz);
    scene.add(board);
    const post = new THREE.Mesh(leg, legMat);
    post.position.set(info.board.x, 0.5, info.board.z);
    scene.add(post);
  }
})();
