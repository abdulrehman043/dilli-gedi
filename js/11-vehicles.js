'use strict';

// =====================================================================
// 7. VEHICLES — geometry and handling definitions
// =====================================================================
const VT = {
  car:     { name: 'Sedan',         len: 4.2, wid: 1.9, rad: 1.5,  accel: 17, vmax: 40, rev: 12, brake: 34, yaw: 2.1, grip: 9,   drift: 1.5, drag: 0.32, hlY: 0.72, hlZ: [0.62, -0.62], pitch: 1.0,  aiAcc: 6 },
  auto:    { name: 'Auto-rickshaw', len: 2.9, wid: 1.5, rad: 1.15, accel: 10, vmax: 23, rev: 7,  brake: 26, yaw: 2.9, grip: 6.5, drift: 2.2, drag: 0.5,  hlY: 0.72, hlZ: [0],           pitch: 1.75, aiAcc: 4.5 },
  scooter: { name: 'Scooter',       len: 1.9, wid: 0.7, rad: 0.8,  accel: 14, vmax: 31, rev: 4,  brake: 28, yaw: 3.3, grip: 12,  drift: 3.0, drag: 0.42, hlY: 1.0,  hlZ: [0],           pitch: 2.3,  aiAcc: 6 },
  bus:     { name: 'Bus',           len: 10,  wid: 2.6, rad: 1.7,  accel: 6,  vmax: 20, rev: 5,  brake: 20, yaw: 1.2, grip: 9,   drift: 3,   drag: 0.4,  hlY: 0.95, hlZ: [0.9, -0.9],   pitch: 0.7,  aiAcc: 3.2, colOff: [-3.3, 0, 3.3] },
  rick:    { name: 'Cycle rickshaw', len: 2.5, wid: 1.15, rad: 0.85, accel: 5,  vmax: 9,  rev: 2.5, brake: 14, yaw: 2.6, grip: 10,  drift: 6,   drag: 0.9,  hlY: 0.7,  hlZ: [],            pitch: 1.0,  aiAcc: 2.5, silent: true },
  bike:    { name: 'Motorbike',      len: 2.0, wid: 0.75, rad: 0.8,  accel: 18, vmax: 37, rev: 3,   brake: 30, yaw: 3.0, grip: 11,  drift: 2.6, drag: 0.4,  hlY: 0.92, hlZ: [0],           pitch: 2.0,  aiAcc: 7 },
  erick:   { name: 'E-rickshaw',     len: 2.8, wid: 1.35, rad: 1.0,  accel: 6,  vmax: 13, rev: 4,   brake: 16, yaw: 2.6, grip: 9,   drift: 4,   drag: 0.7,  hlY: 0.7,  hlZ: [0],           pitch: 1.5,  aiAcc: 3.5 },
  truck:   { name: 'Truck',          len: 6.4, wid: 2.3,  rad: 1.5,  accel: 5,  vmax: 18, rev: 4,   brake: 18, yaw: 1.2, grip: 9,   drift: 3,   drag: 0.4,  hlY: 0.95, hlZ: [0.8, -0.8],   pitch: 0.6,  aiAcc: 2.8, colOff: [-1.7, 1.7] },
  baraat:  { name: 'Baraat',         len: 13,  wid: 3.2,  rad: 1.6,  accel: 1,  vmax: 2,  rev: 1,   brake: 6,  yaw: 1,   grip: 9,   drift: 3,   drag: 1,    hlY: 0.7,  hlZ: [],            pitch: 1.0,  aiAcc: 1, silent: true, colOff: [-4.2, 0, 4.2] },
  police:  { name: 'Police car',    len: 4.3, wid: 1.9, rad: 1.5,  accel: 15, vmax: 38, rev: 10, brake: 34, yaw: 2.3, grip: 9,   drift: 1.5, drag: 0.32, hlY: 0.72, hlZ: [0.62, -0.62], pitch: 1.0,  aiAcc: 6 }
};
// mostly whites, silvers and greys with the odd colour, like a real Delhi street
const CAR_COLS = [0xc8322b, 0x23408e, 0xf2f2ee, 0xb9bec4, 0x6f747a, 0xf2f2ee, 0x25272b, 0x6b1f24, 0x7fa3c7, 0xcabf9f, 0xf2f2ee, 0xb9bec4];
const AUTO_GREEN = 0x1f8a4c, AUTO_YELLOW = 0xf5c518;
const _geoCache = {};
let _wrec = null, _noWheels = false;
const WSPEC = {};
function wheel(g, x, z, r, w) {
  if (_wrec) _wrec.push([x, z, r, w]);
  if (_noWheels) return;
  g.cylZ(x, r, z, r, w, 10, 0x141517);
  g.cylZ(x, r, z, r * 0.58, w + 0.03, 8, 0xb4b9bf);
  g.cylZ(x, r, z, r * 0.2, w + 0.05, 6, 0x4a4d52);
}
function vehGeo(type, col, opt, noWheels) {
  const key = type + ':' + col + ':' + (opt || '') + (noWheels ? ':nw' : '');
  if (_geoCache[key]) return _geoCache[key];
  const g = new GB();
  let ws = null;
  _wrec = []; _noWheels = !!noWheels;
  const SH = 0x2b2d31, TY = 0x15171a, GL = 0x18232e, HL = 0xf5f0d0, TL = 0xb02a20, DK = 0x2a2c30, CH = 0xc9cdd2;
  if (type === 'car' || type === 'police') {
    const kind = (opt === 'suv' || opt === 'vip') ? 'suv' : (opt === 'hatch' ? 'hatch' : 'sedan');
    const roof = opt === 'taxi' ? 0xf0c020 : col;
    let body, green, zb = 0.92, zg = 0.8, wx = 1.34, wr = 0.37, ly = 0.7;
    if (kind === 'suv') {
      body = [[-2.14, 0.36], [-2.19, 0.78], [-2.12, 1.07], [0.95, 1.05], [1.93, 0.97], [2.17, 0.74], [2.15, 0.36]];
      green = [[-2.06, 1.07], [-1.88, 1.73], [0.32, 1.75], [0.98, 1.05]];
      zb = 0.95; zg = 0.84; wx = 1.38; wr = 0.42; ly = 0.84;
    } else if (kind === 'hatch') {
      body = [[-1.8, 0.3], [-1.87, 0.7], [-1.82, 0.97], [0.7, 0.95], [1.66, 0.82], [1.87, 0.6], [1.84, 0.3]];
      green = [[-1.8, 0.97], [-1.44, 1.5], [0.16, 1.53], [0.8, 0.95]];
      zb = 0.86; zg = 0.76; wx = 1.2; wr = 0.34; ly = 0.7;
    } else {
      body = [[-2.12, 0.3], [-2.17, 0.64], [-2.07, 0.9], [-1.2, 0.96], [0.82, 0.94], [1.94, 0.81], [2.17, 0.6], [2.14, 0.3]];
      green = [[-1.26, 0.96], [-0.8, 1.45], [0.3, 1.48], [0.92, 0.94]];
    }
    const front = body[body.length - 2][0], rear = body[1][0];
    g.flat(rear - 0.1, front + 0.1, -zb - 0.12, zb + 0.12, 0.03, SH);
    g.profile(body, zb, col);
    g.profile(green, zg, roof, { seg: [GL, roof, GL, -1], side: GL });
    ws = [green[3][0], green[3][1], green[2][0], green[2][1], zg];
    if (opt === 'vip') { g.box(green[1][0] + 0.9, green[1][1] + 0.1, 0, 0.3, 0.16, 0.3, 0xff2a2a); g.box(front - 0.5, ly + 0.36, zb * 0.75, 0.03, 0.4, 0.03, CH); }
    if (opt === 'wed') {      // marigold garlands and a ribbon for the wedding car
      for (let i = 0; i < 7; i++) { const t = i / 6; g.box(lerp(green[3][0] + 0.1, front - 0.15, t), lerp(green[3][1] + 0.03, ly + 0.14, t) + Math.sin(t * PI) * -0.02, lerp(-zb + 0.1, zb - 0.1, t), 0.2, 0.09, 0.2, i % 2 ? 0xf08a24 : 0xf2c94c); g.box(lerp(green[3][0] + 0.1, front - 0.15, t), lerp(green[3][1] + 0.03, ly + 0.14, t), lerp(zb - 0.1, -zb + 0.1, t), 0.2, 0.09, 0.2, i % 2 ? 0xf2c94c : 0xf08a24); }
      for (const sz of [zb + 0.02, -zb - 0.02]) for (let x = rear + 0.5; x < front - 0.4; x += 0.45) g.box(x, gy0Wed(green) - 0.2, sz, 0.2, 0.1, 0.06, Math.round(x * 10) % 2 ? 0xf08a24 : 0xb3261e);
      g.box((green[1][0] + green[2][0]) / 2, green[1][1] + 0.1, 0, 0.5, 0.14, 0.5, 0xb3261e);
    }
    // pillars, sills, bumpers, grille
    const gx0 = green[0][0], gx1 = green[3][0], gy0 = green[0][1], gy1 = green[1][1];
    for (const sz of [zg + 0.005, -zg - 0.005]) {
      g.box((gx0 + gx1) / 2 - 0.1, (gy0 + gy1) / 2, sz, 0.1, gy1 - gy0, 0.03, roof);
      g.beam(green[0][0], green[0][1], sz, green[1][0], green[1][1], sz, 0.09, roof);
      g.beam(green[3][0], green[3][1], sz, green[2][0], green[2][1], sz, 0.09, roof);
      g.box((gx0 + gx1) / 2, gy1 - 0.02, sz, green[2][0] - green[1][0], 0.07, 0.03, roof);
    }
    g.box((front + rear) / 2, 0.33, 0, front - rear - 0.3, 0.12, zb * 2 + 0.02, DK);
    g.box(front + 0.02, 0.44, 0, 0.12, 0.24, zb * 2 - 0.04, DK); g.box(rear - 0.02, 0.44, 0, 0.12, 0.24, zb * 2 - 0.04, DK);
    g.box(front + 0.01, ly - 0.02, 0, 0.05, 0.16, zb * 0.9, 0x1c1e22);
    g.box(front - 0.02, ly + 0.1, 0, 0.05, 0.03, zb * 1.0, CH);
    for (const sx of [wx, -wx]) for (const sz of [zb - 0.06, -zb + 0.06]) wheel(g, sx, sz, wr, 0.26);
    for (const sz of [zb * 0.72, -zb * 0.72]) { g.box(front + 0.01, ly, sz, 0.06, 0.17, 0.4, HL); g.box(rear - 0.01, ly + 0.06, sz, 0.06, 0.16, 0.36, TL); }
    g.box(front + 0.09, 0.47, 0, 0.03, 0.14, 0.52, 0xf4f4f4); g.box(rear - 0.09, 0.47, 0, 0.03, 0.14, 0.52, opt === 'taxi' ? 0xf0c020 : 0xf4f4f4);
    for (const sz of [zb + 0.07, -zb - 0.07]) g.box(gx1 - 0.18, gy0 + 0.14, sz, 0.14, 0.1, 0.16, col);
    for (const sz of [zb + 0.012, -zb - 0.012]) { g.box(gx1 - 0.75, gy0 - 0.12, sz, 0.16, 0.035, 0.02, CH); if (kind !== 'hatch' || true) g.box(gx0 + 0.55, gy0 - 0.12, sz, 0.16, 0.035, 0.02, CH); }
    if (type === 'police') {
      g.box(0, 0.62, 0, front - rear + 0.02, 0.17, zb * 2 + 0.03, 0x1f4fa8);
      g.box(-0.28, 1.53, 0, 0.34, 0.1, 1.2, DK);
    }
    if (opt === 'taxi') g.box(-0.28, 1.57, 0, 0.5, 0.16, 0.3, 0xf0c020);
  } else if (type === 'auto') {
    g.flat(-1.55, 1.55, -0.8, 0.8, 0.03, SH);
    g.profile([[-1.4, 0.28], [-1.43, 1.0], [0.5, 1.0], [0.98, 0.92], [1.36, 0.66], [1.4, 0.3]], 0.68, AUTO_GREEN);
    // yellow hood: open at the sides so you can see the bench and the driver
    g.profile([[-1.43, 1.0], [-1.43, 1.72], [-1.22, 1.87], [0.5, 1.87], [0.86, 1.72], [1.02, 1.02]], 0.7, AUTO_YELLOW, { open: true, seg: [null, null, null, null, GL, -1] });
    g.box(-1.42, 1.36, 0, 0.05, 0.7, 1.36, 0x1c1e22);
    g.box(-0.35, 1.02, 0, 1.9, 0.05, 1.38, AUTO_YELLOW);
    for (const sz of [0.69, -0.69]) { g.beam(0.5, 1.0, sz, 0.5, 1.87, sz, 0.07, DK); g.beam(-0.55, 1.0, sz, -0.55, 1.87, sz, 0.06, DK); }
    g.box(-0.95, 1.2, 0, 0.6, 0.3, 1.2, 0x3a2f2a); g.box(-1.28, 1.5, 0, 0.12, 0.5, 1.2, 0x3a2f2a);
    g.box(0.1, 1.1, 0, 0.36, 0.16, 0.6, 0x3a2f2a);
    g.beam(0.75, 1.0, 0, 0.6, 1.3, 0, 0.05, DK); g.box(0.6, 1.3, 0, 0.05, 0.05, 0.5, DK);
    wheel(g, 1.12, 0, 0.3, 0.18);
    for (const sz of [0.66, -0.66]) wheel(g, -0.92, sz, 0.3, 0.2);
    g.box(1.39, 0.72, 0, 0.06, 0.2, 0.3, HL);
    for (const sz of [0.55, -0.55]) g.box(-1.44, 0.72, sz, 0.05, 0.14, 0.22, TL);
    g.box(-1.45, 0.48, 0, 0.03, 0.14, 0.46, 0xf0c020);
    g.box(1.2, 0.62, 0, 0.5, 0.05, 0.9, 0x141517);
  } else if (type === 'scooter') {
    g.flat(-0.95, 0.95, -0.38, 0.38, 0.03, SH);
    wheel(g, 0.72, 0, 0.3, 0.14); wheel(g, -0.72, 0, 0.3, 0.14);
    g.profile([[-0.95, 0.5], [-0.95, 0.78], [-0.1, 0.8], [0.02, 0.5], [-0.1, 0.36], [-0.8, 0.36]], 0.21, col);
    g.box(0.18, 0.37, 0, 0.6, 0.08, 0.4, DK);
    g.profile([[0.5, 0.36], [0.56, 1.05], [0.7, 1.08], [0.74, 0.36]], 0.22, col);
    g.beam(0.66, 1.0, 0, 0.6, 1.2, 0, 0.07, DK); g.box(0.6, 1.2, 0, 0.1, 0.07, 0.7, DK);
    g.box(-0.48, 0.84, 0, 0.8, 0.09, 0.36, 0x1c1c1c);
    g.box(0.75, 0.98, 0, 0.06, 0.15, 0.2, HL);
    g.box(-0.97, 0.66, 0, 0.05, 0.12, 0.2, TL);
    g.box(-0.9, 0.46, 0, 0.03, 0.12, 0.26, 0xf4f4f4);
  } else if (type === 'rick') {
    g.flat(-1.3, 1.3, -0.6, 0.6, 0.03, SH);
    g.cylZ(0.98, 0.37, 0, 0.37, 0.05, 10, TY); g.cylZ(0.98, 0.37, 0, 0.32, 0.055, 10, 0x8a8f96);
    for (const sz of [0.52, -0.52]) { g.cylZ(-0.75, 0.37, sz, 0.37, 0.05, 10, TY); g.cylZ(-0.75, 0.37, sz, 0.32, 0.055, 10, 0x8a8f96); }
    g.beam(0.98, 0.37, 0, 0.82, 1.15, 0, 0.06, DK); g.beam(0.82, 0.62, 0, -0.3, 0.52, 0, 0.06, col); g.beam(0.2, 0.55, 0, 0.2, 0.95, 0, 0.06, col);
    g.box(0.82, 1.17, 0, 0.06, 0.06, 0.62, DK);
    g.box(0.18, 0.99, 0, 0.3, 0.08, 0.22, 0x1c1c1c);
    g.box(-0.35, 0.47, 0, 0.55, 0.06, 0.92, col);
    g.box(-0.82, 0.78, 0, 0.72, 0.14, 0.96, 0xb3261e);
    g.box(-1.17, 1.12, 0, 0.1, 0.62, 0.96, 0xb3261e);
    for (const sz of [0.5, -0.5]) { g.box(-0.82, 0.62, sz, 0.8, 0.34, 0.05, col); g.beam(-0.45, 0.8, sz, -0.5, 1.85, sz, 0.05, DK); g.beam(-1.2, 0.8, sz, -1.25, 1.85, sz, 0.05, DK); }
    g.profile([[-1.32, 1.3], [-1.3, 1.82], [-1.0, 1.93], [-0.4, 1.9]], 0.53, 0x1f3f7a, { open: true, seg: [null, null, null, -1] });
  } else if (type === 'bike') {
    g.flat(-1.0, 1.0, -0.35, 0.35, 0.03, SH);
    wheel(g, 0.74, 0, 0.33, 0.1); wheel(g, -0.7, 0, 0.33, 0.13);
    g.beam(0.74, 0.33, 0.07, 0.46, 1.0, 0.07, 0.05, CH); g.beam(0.74, 0.33, -0.07, 0.46, 1.0, -0.07, 0.05, CH);
    g.box(0.45, 1.06, 0, 0.07, 0.06, 0.68, DK);
    g.profile([[-0.12, 0.76], [-0.02, 0.96], [0.36, 0.94], [0.46, 0.78], [0.2, 0.64]], 0.15, col);
    g.box(-0.45, 0.82, 0, 0.78, 0.1, 0.28, 0x1c1c1c);
    g.box(0.06, 0.47, 0, 0.5, 0.34, 0.26, 0x4a4d52);
    g.beam(-0.1, 0.38, 0.17, -0.9, 0.44, 0.19, 0.08, CH);
    g.beam(-0.7, 0.33, 0, -0.15, 0.72, 0, 0.07, DK);
    g.box(-0.82, 0.66, 0, 0.42, 0.05, 0.2, col);
    g.box(0.5, 0.42, 0, 0.3, 0.04, 0.12, DK);
    g.box(0.53, 0.9, 0, 0.1, 0.17, 0.18, HL); g.box(-1.02, 0.72, 0, 0.05, 0.1, 0.14, TL); g.box(-1.0, 0.56, 0, 0.03, 0.12, 0.24, 0xf4f4f4);
  } else if (type === 'erick') {
    g.flat(-1.4, 1.4, -0.7, 0.7, 0.03, SH);
    wheel(g, 1.05, 0, 0.25, 0.12);
    for (const sz of [0.58, -0.58]) wheel(g, -0.85, sz, 0.25, 0.14);
    g.box(-0.2, 0.42, 0, 2.3, 0.14, 1.25, col);
    g.profile([[0.9, 0.4], [0.95, 1.02], [1.2, 0.98], [1.32, 0.45]], 0.5, col);
    g.box(1.02, 1.5, 0, 0.05, 0.85, 1.1, GL);
    g.box(-0.15, 1.98, 0, 2.55, 0.08, 1.32, col);
    for (const sx of [0.98, -1.3]) for (const sz of [0.6, -0.6]) g.beam(sx, 0.48, sz, sx, 1.96, sz, 0.06, DK);
    g.box(0.3, 0.72, 0, 0.36, 0.1, 0.7, 0x26282c);
    g.box(-0.85, 0.74, 0, 0.42, 0.12, 1.15, 0x26282c); g.box(-1.12, 1.08, 0, 0.1, 0.6, 1.15, 0x26282c);
    g.box(-0.2, 0.6, 0.62, 2.2, 0.3, 0.04, col); g.box(-0.2, 0.6, -0.62, 2.2, 0.3, 0.04, col);
    g.box(1.33, 0.72, 0, 0.05, 0.14, 0.2, HL); g.box(-1.36, 0.6, 0, 0.04, 0.12, 0.6, TL);
  } else if (type === 'truck') {
    g.flat(-3.35, 3.35, -1.3, 1.3, 0.03, SH);
    g.box(-0.2, 0.78, 0, 6.3, 0.26, 1.9, DK);
    g.profile([[1.45, 0.6], [1.45, 2.55], [2.62, 2.55], [3.08, 1.95], [3.14, 0.6]], 1.12, col, { seg: [null, null, GL, null, null] });
    g.box(2.05, 2.8, 0, 1.2, 0.42, 2.1, 0xe8b21a); g.box(2.05, 2.8, 0, 1.22, 0.14, 2.12, 0xb3261e);
    g.box(-1.0, 1.95, 0, 4.7, 2.1, 2.3, opt === 'b' ? 0x2f6fb5 : 0xc9461f);
    for (let x = -3.1; x <= 1.2; x += 0.86) g.box(x, 1.95, 0, 0.1, 2.12, 2.33, 0xf2c94c);
    g.box(-1.0, 1.25, 0, 4.72, 0.14, 2.33, 0x1f6b3a); g.box(-1.0, 2.7, 0, 4.72, 0.14, 2.33, 0x1f6b3a);
    for (const sz of [1.0, -1.0]) { wheel(g, 2.3, sz, 0.5, 0.3); wheel(g, -1.6, sz, 0.5, 0.4); wheel(g, -2.6, sz, 0.5, 0.4); }
    g.box(3.16, 0.7, 0, 0.1, 0.3, 2.2, DK);
    for (const sz of [0.8, -0.8]) { g.box(3.16, 0.98, sz, 0.06, 0.2, 0.36, HL); g.box(-3.36, 0.9, sz, 0.05, 0.16, 0.3, TL); }
  } else if (type === 'bus') {
    g.flat(-5.15, 5.15, -1.4, 1.4, 0.03, SH);
    g.profile([[-5.0, 0.5], [-5.0, 3.15], [-4.8, 3.3], [4.6, 3.3], [4.95, 3.0], [5.02, 1.1], [4.95, 0.5]], 1.26, col);
    g.box(0, 2.35, 0, 9.4, 0.95, 2.56, GL);
    for (let x = -4.2; x <= 4.2; x += 1.2) g.box(x, 2.35, 0, 0.12, 0.97, 2.58, col);
    g.box(0, 1.25, 0, 10.0, 0.16, 2.56, 0xf2d24a);
    g.box(5.0, 2.2, 0, 0.08, 1.35, 2.3, GL);
    g.box(5.03, 3.05, 0, 0.05, 0.28, 1.7, 0x151515);
    for (const sz of [1.27, -1.27]) for (const dx of [3.6, -1.2]) g.box(dx, 1.5, sz, 0.95, 1.9, 0.03, shade(col, 0.82));
    g.box(-0.5, 3.42, 0, 4.2, 0.24, 1.7, 0xd9d9d9);
    for (const sx of [3.2, -3.2]) for (const sz of [1.14, -1.14]) wheel(g, sx, sz, 0.5, 0.34);
    for (const sz of [0.9, -0.9]) { g.box(5.04, 0.95, sz, 0.06, 0.22, 0.4, HL); g.box(-5.02, 0.95, sz, 0.06, 0.22, 0.36, TL); }
  }
  WSPEC[type + ':' + (opt || '')] = _wrec; _wrec = null; _noWheels = false;
  const geo = g.build();
  geo.userData.ws = ws;
  return (_geoCache[key] = geo);
}
function gy0Wed(green) { return green[0][1]; }
const _glowCache = {};
function glowGeo(type) {
  if (_glowCache[type]) return _glowCache[type];
  const T = VT[type], g = new GB(), fx = T.len / 2 + 0.05, hw = T.wid / 2;
  for (const z of T.hlZ) {
    g.quad([fx, T.hlY - 0.16, z - 0.24], [fx, T.hlY + 0.16, z - 0.24], [fx, T.hlY + 0.16, z + 0.24], [fx, T.hlY - 0.16, z + 0.24], 0xfff2c0);
    g.quad([-fx, T.hlY - 0.12, z - 0.2], [-fx, T.hlY + 0.12, z - 0.2], [-fx, T.hlY + 0.12, z + 0.2], [-fx, T.hlY - 0.12, z + 0.2], 0xff2010);
  }
  if (T.silent) g.quad([fx, 0.5, -0.06], [fx, 0.62, -0.06], [fx, 0.62, 0.06], [fx, 0.5, 0.06], 0xfff2c0);     // just a small lantern
  else g.quadGrad([fx + 0.4, 0.06, -hw], [fx + 15, 0.06, -hw - 3.2], [fx + 15, 0.06, hw + 3.2], [fx + 0.4, 0.06, hw], 0x8a7e5a, 0x000000);
  return (_glowCache[type] = g.build());
}

const allVehicles = [];
function makeVehicle(type, col, kind, opt) {
  const T = VT[type];
  const grp = new THREE.Group();
  const body = type === 'baraat' ? new THREE.Mesh(baraatGeo(), matPeople) : new THREE.Mesh(vehGeo(type, col, opt), matVeh);
  body.castShadow = SHADOWS;
  grp.add(body);
  const glow = new THREE.Mesh(glowGeo(type), matGlow);
  glow.visible = false;
  grp.add(glow);
  const addFig = (P, pose, x, y, z) => { const f = new THREE.Mesh(posedFigure(P, pose), matPeople); f.position.set(x, y, z); f.castShadow = SHADOWS; f.isRider = true; body.add(f); };
  if (opt === 'rider' || opt === 'driver' || opt === 'rider2' || opt === 'rider3') {
    const young = [PRESETS[3], PRESETS[1], PRESETS[11], PRESETS[15], PRESETS[5], PRESETS[0]];
    if (type === 'rick') addFig(rpick([PRESETS[2], PRESETS[9], PRESETS[4]]), 'pedal', 0.18, 0.1, 0);
    else if (type === 'auto') addFig(rpick([PRESETS[0], PRESETS[4], PRESETS[13]]), 'ride', 0.12, 0.26, 0);
    else if (type === 'erick') { addFig(rpick([PRESETS[0], PRESETS[4], PRESETS[9]]), 'ride', 0.32, -0.12, 0); addFig(rpick([PRESETS[6], PRESETS[10], PRESETS[14]]), 'sit', -0.86, -0.1, 0.28); if (Math.random() < 0.6) addFig(rpick(young), 'sit', -0.86, -0.1, -0.3); }
    else {
      const x0 = type === 'bike' ? -0.22 : -0.48, n = opt === 'rider3' ? 3 : (opt === 'rider2' ? 2 : 1);
      addFig(rpick(young), 'ride', x0 + (n === 3 ? 0.14 : 0), 0, 0);
      if (n >= 2) addFig(rpick([PRESETS[6], PRESETS[10], PRESETS[3], PRESETS[15]]), 'sit', x0 - 0.36 + (n === 3 ? 0.1 : 0), 0.03, 0);
      if (n === 3) addFig(rpick(young), 'sit', x0 - 0.66, 0.05, 0);
    }
  }
  if (type === 'truck') {
    const tb = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.95), new THREE.MeshLambertMaterial({ map: TEX.horn }));
    tb.position.set(-3.37, 1.95, 0); tb.rotation.y = -PI / 2;
    body.add(tb);
  }
  scene.add(grp);
  const v = { type, T, kind, grp, body, glow, x: 0, z: 0, h: 0, vx: 0, vz: 0, speed: 0, roll: 0, active: true, driven: false,
    col, opt, hp: 100, fuel: 45 + Math.random() * 55, pitch: 0, bob: 0, side: 0, scuffs: 0 };
  allVehicles.push(v);
  return v;
}
function syncVeh(v) {
  v.grp.position.set(v.x, Y_ENT, v.z);
  v.grp.rotation.y = -v.h;
  v.body.rotation.x = v.roll; v.body.rotation.z = v.pitch; v.body.position.y = v.bob;
}
// collision circles of a vehicle (buses use three)
const _vc = [0, 0, 0, 0, 0, 0];
function vehCircles(v) {
  const off = v.T.colOff;
  if (!off) { _vc[0] = v.x; _vc[1] = v.z; return 1; }
  const fx = Math.cos(v.h), fz = Math.sin(v.h);
  for (let i = 0; i < off.length; i++) { _vc[i * 2] = v.x + fx * off[i]; _vc[i * 2 + 1] = v.z + fz * off[i]; }
  return off.length;
}
const vhit = { x: 0, z: 0 };
// push circle p (radius r) out of every vehicle except self; returns the vehicle hit hardest
function pushFromVehicles(p, r, self) {
  let hitV = null, deep = 0;
  for (let i = 0; i < allVehicles.length; i++) {
    const v = allVehicles[i];
    if (v === self || !v.active) continue;
    const dx0 = p.x - v.x, dz0 = p.z - v.z, far = r + v.T.len;
    if (dx0 * dx0 + dz0 * dz0 > far * far) continue;
    const n = vehCircles(v);
    for (let k = 0; k < n; k++) {
      const dx = p.x - _vc[k * 2], dz = p.z - _vc[k * 2 + 1], R = r + v.T.rad, d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;
      let nx = 1, nz = 0, d = 0;
      if (d2 > 1e-10) { d = Math.sqrt(d2); nx = dx / d; nz = dz / d; }
      p.x = _vc[k * 2] + nx * (R + 0.001); p.z = _vc[k * 2 + 1] + nz * (R + 0.001);
      if (R - d > deep) { deep = R - d; hitV = v; vhit.x = nx; vhit.z = nz; }
    }
  }
  return hitV;
}

// ---- parked, driveable vehicles ----
const driveables = [];
function park(type, col, x, z, h, opt) {
  const v = makeVehicle(type, col, 'parked', opt);
  v.x = x; v.z = z; v.h = h; v.home = { x, z, h };
  syncVeh(v);
  driveables.push(v);
  return v;
}
const N_ = -PI / 2, S_ = PI / 2, E_ = 0, W_ = PI;
park('car', CAR_COLS[0], 4.4, 190, N_);
const fareAuto = park('auto', 0, -4.6, 193, N_);
park('scooter', 0x2b62c8, 4.9, 201, N_);
park('car', CAR_COLS[1], 215.9, -100, S_);
park('car', CAR_COLS[2], -215.9, 120, N_);
park('car', CAR_COLS[3], 100, 215.9, W_);
park('car', CAR_COLS[4], -300, -215.9, E_);
park('car', CAR_COLS[5], 495.9, 300, S_);
park('car', CAR_COLS[6], -495.9, -300, N_);
park('car', CAR_COLS[7], -240, 5.9, W_);
park('car', CAR_COLS[9], 198, -6.6, E_);
park('auto', 0, -100, 215.6, W_);
park('auto', 0, 355.6, -420, S_);
park('scooter', 0xc8322b, 140, -215.6, E_);
park('scooter', 0xe07a2a, -355.6, 300, N_);
park('scooter', 0x2e8b57, 3.5, -318, S_);
park('rick', 0x2f8f4f, 3.45, -262, S_);
park('bike', 0x25272b, -4.9, 203, N_);
// Faizu's black bike on the market street (12b-characters.js): when he rides any bike two friends sit behind him
const faizuBike = park('bike', 0x141416, -4.6, 226, N_);
const PILLION_P = [PRESETS[3], PRESETS[11], PRESETS[15], PRESETS[5], PRESETS[1], PRESETS[0]];
function setPillions(bike, on) {
  if (on && !bike.pillion) {
    bike.pillion = [];
    const mk = (P, x, y) => { const f = new THREE.Mesh(posedFigure(P, 'sit'), matPeople); f.position.set(x, y, 0); f.castShadow = SHADOWS; f.isRider = true; bike.body.add(f); bike.pillion.push(f); };
    const a = Math.floor(Math.random() * PILLION_P.length);
    mk(PILLION_P[a], -0.48, 0.03); mk(PILLION_P[(a + 2) % PILLION_P.length], -0.88, 0.05);
  }
  if (bike.pillion) for (const f of bike.pillion) f.visible = !!on;
  bike.triple = !!on;
}
// Monu's black Scorpio-style SUV near the spawn: NOIDA in white on the rear windscreen, and a deeper horn (hornMul, used in Snd.update)
const monuSUV = park('car', 0x1a1a1a, 4.5, 214, N_, 'suv');
monuSUV.hornMul = 0.6;
{
  const tex = makeTex(256, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.font = 'bold 50px Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillText('NOIDA', w / 2 + 2, h / 2 + 3);
    g.fillStyle = '#ffffff'; g.fillText('NOIDA', w / 2, h / 2 + 1);
  });
  const st = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.325), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  st.position.set(-1.968, 1.5, 0); st.rotation.y = -PI / 2; st.rotateX(-0.27);        // on the slanted rear glass (it leans 15 degrees)
  monuSUV.body.add(st);
}
// two-wheelers left along the market streets
for (const sp of [[5.2, 236, N_, 'scooter', 0xb9bec4], [5.2, 271, N_, 'bike', 0x6b1f24], [-5.2, 256, S_, 'scooter', 0x23408e], [-5.2, 310, S_, 'bike', 0x25272b], [5.2, 352, N_, 'scooter', 0xc8322b], [215.5, 30, S_, 'scooter', 0x2e8b57], [-215.5, -30, N_, 'scooter', 0xf2f2ee], [60, 215.5, W_, 'bike', 0x23408e]]) park(sp[3], sp[4], sp[0], sp[1], sp[2]);
park('bike', 0xc8322b, 215.5, 60, S_);
park('bike', 0x23408e, -215.5, -60, N_);
park('rick', 0x1f5fa8, -3.45, -372, N_);
park('scooter', 0x7a3fa8, -190, 4.6, W_);
// kerb-side parking on the radial roads of Connaught Place
(function () {
  const kinds = [['car', 0xf2f2ee, 'suv'], ['car', 0x23408e, 'hatch'], ['auto', 0], ['car', 0xb9bec4], ['car', 0x25272b, 'suv'], ['scooter', 0x6b1f24], ['car', 0xf2f2ee, 'hatch'], ['bike', 0x6f747a], ['car', 0x6f747a, 'hatch'], ['bike', 0x1c1c1c]];
  let n = 0;
  const e0 = cpEdge(0, 1), e1 = cpEdge(1, 1);
  for (let k = 0; k < CP_RADIALS.length; k++) {
    const a = CP_RADIALS[k], ux = Math.cos(a), uz = Math.sin(a), lx = Math.sin(a), lz = -Math.cos(a);
    [[e0 + 12, 1], [e0 + 24, -1], [e1 + 9, 1], [e1 + 20, -1]].forEach((sp, i) => {
      if ((k + i) % 4 === 3) return;
      const kd = kinds[n++ % kinds.length], off = sp[1] * (kd[0] === 'scooter' || kd[0] === 'bike' ? 5.2 : 4.75);
      const v = park(kd[0], kd[1], sp[0] * ux + lx * off, sp[0] * uz + lz * off, sp[1] > 0 ? a : a + PI, kd[2]);
      v.h = wrapAngle(v.h); syncVeh(v);
    });
  }
})();
