'use strict';

// =====================================================================
// 7a. PEOPLE MODELS — smooth-shaded low-poly humans with painted faces and clothes
// =====================================================================
// PB builds smooth meshes from parametric grids (tubes, ellipsoids, lathed torsos).
function PB() { this.p = []; this.n = []; this.c = []; this.u = []; this.tf = null; }   // tf = [x, y, z, heading, scale] places what is built next
PB.prototype.grid = function (R, Cn, col, f) {
  _gc.setHex(col);
  const cr = _gc.r, cg = _gc.g, cb = _gc.b, V = [], o = [0, 0, 0, 0, 0, 0, 0, 0], W = Cn + 1;
  const tf = this.tf, tc = tf ? Math.cos(tf[3]) : 1, ts = tf ? Math.sin(tf[3]) : 0, sc = tf ? (tf[4] || 1) : 1;
  for (let i = 0; i <= R; i++) for (let j = 0; j <= Cn; j++) {
    f(i / R, j / Cn, o);
    const v = o.slice();
    if (tf) {
      const x = v[0] * sc, z = v[2] * sc, nx = v[3], nz = v[5];
      v[0] = tf[0] + x * tc - z * ts; v[1] = tf[1] + v[1] * sc; v[2] = tf[2] + x * ts + z * tc;
      v[3] = nx * tc - nz * ts; v[5] = nx * ts + nz * tc;
    }
    V.push(v);
  }
  const put = (v) => {
    const l = Math.sqrt(v[3] * v[3] + v[4] * v[4] + v[5] * v[5]) || 1;
    this.p.push(v[0], v[1], v[2]); this.n.push(v[3] / l, v[4] / l, v[5] / l); this.c.push(cr, cg, cb); this.u.push(v[6], v[7]);
  };
  const tri = (a, b, c) => {
    // keep the winding consistent with the outward normals
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
    if (gx * gx + gy * gy + gz * gz < 1e-14) return;
    if (gx * (a[3] + b[3] + c[3]) + gy * (a[4] + b[4] + c[4]) + gz * (a[5] + b[5] + c[5]) < 0) { put(a); put(c); put(b); } else { put(a); put(b); put(c); }
  };
  for (let i = 0; i < R; i++) for (let j = 0; j < Cn; j++) {
    const a = V[i * W + j], b = V[(i + 1) * W + j], c = V[(i + 1) * W + j + 1], d = V[i * W + j + 1];
    tri(a, b, c); tri(a, c, d);
  }
};
PB.prototype.tube = function (ax, ay, az, bx, by, bz, r0, r1, col, cell) {
  let dx = bx - ax, dy = by - ay, dz = bz - az;
  const L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  dx /= L; dy /= L; dz /= L;
  let sx = dy, sy = -dx, sz = 0;
  const sl = Math.sqrt(sx * sx + sy * sy);
  if (sl < 1e-5) { sx = 1; sy = 0; } else { sx /= sl; sy /= sl; }
  const tx = dy * sz - dz * sy, ty = dz * sx - dx * sz, tz = dx * sy - dy * sx;
  const cu = (cell.u0 + cell.u1) / 2, cv = (cell.v0 + cell.v1) / 2;
  this.grid(1, 7, col, (a, b, o) => {
    const th = b * TAU, r = r0 + (r1 - r0) * a, c = Math.cos(th), s = Math.sin(th);
    const nx = sx * c + tx * s, ny = sy * c + ty * s, nz = sz * c + tz * s;
    o[0] = ax + dx * L * a + nx * r; o[1] = ay + dy * L * a + ny * r; o[2] = az + dz * L * a + nz * r;
    o[3] = nx; o[4] = ny; o[5] = nz; o[6] = cu; o[7] = cv;
  });
};
PB.prototype.ellip = function (cx, cy, cz, rx, ry, rz, col, cell, face) {
  const cu = (cell.u0 + cell.u1) / 2, cv = (cell.v0 + cell.v1) / 2;
  this.grid(face ? 8 : 5, face ? 12 : 8, col, (a, b, o) => {
    const ph = a * PI, th = (b - 0.5) * TAU, sp = Math.sin(ph), cp = Math.cos(ph), ct = Math.cos(th), st = Math.sin(th);
    o[0] = cx + rx * sp * ct; o[1] = cy + ry * cp; o[2] = cz + rz * sp * st;
    o[3] = sp * ct / rx; o[4] = cp / ry; o[5] = sp * st / rz;
    if (face) { o[6] = cell.u0 + (cell.u1 - cell.u0) * clamp(0.5 + th / PI, 0, 1); o[7] = cell.v1 + (cell.v0 - cell.v1) * a; }
    else { o[6] = cu; o[7] = cv; }
  });
};
// torso / skirt: stacked elliptical rings [y, depthRadius, widthRadius]
PB.prototype.lathe = function (rings, col, cell) {
  const n = rings.length - 1, y0 = rings[0][0], y1 = rings[n][0];
  this.grid(n, 10, col, (a, b, o) => {
    const rg = rings[Math.min(n, Math.round(a * n))], th = (b - 0.5) * TAU, c = Math.cos(th), s = Math.sin(th);
    o[0] = rg[1] * c; o[1] = rg[0]; o[2] = rg[2] * s;
    o[3] = c / rg[1]; o[4] = 0; o[5] = s / rg[2];
    o[6] = cell.u0 + (cell.u1 - cell.u0) * b; o[7] = cell.v0 + (cell.v1 - cell.v0) * (rg[0] - y0) / ((y1 - y0) || 1);
  });
};
PB.prototype.build = function () {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
  g.computeBoundingSphere();
  return g;
};

// ---- one painted atlas: faces on the top row, clothing fronts on the bottom row ----
const CS = 128, ATW = 2048, ATH = 256;      // 16 cells per row: faces on the top row, clothing fronts below
function cellUV(col, row) {
  return { u0: (col * CS + 2) / ATW, u1: ((col + 1) * CS - 2) / ATW, v0: 1 - ((row + 1) * CS - 2) / ATH, v1: 1 - (row * CS + 2) / ATH };
}
const FACES = [
  { skin: '#c68e5f', hair: '#17120e' },
  { skin: '#a8703f', hair: '#120e0b', moustache: true },
  { skin: '#bf8553', hair: '#14100c', beard: true, moustache: true, turban: true },
  { skin: '#d2a070', hair: '#1a120c', female: true, bindi: true },
  { skin: '#b07848', hair: '#9a9a96', moustache: true, old: true },
  { skin: '#8f5f38', hair: '#0f0c0a', glasses: true },
  { skin: '#c08a5a', hair: '#201610', female: true },
  { skin: '#9a6a40', hair: '#15100c', stubble: true },
  { skin: '#c8946a', hair: '#1c110c', female: true, sun: true, lip: '#b4545e' },         // 8: Shanaya (12b-characters.js): big black sunglasses, nude lip
  { skin: '#b4825a', hair: '#0e0a08', stubble: true, moustache: true, thick: true, aviators: true },  // 9: Monu: stubble, thick moustache, aviators
  { skin: '#b68a60', hair: '#15100c', moustache: true, thin: true }                                       // 10: Faizu: a thin moustache
];
const CLOTH = { plain: 0, shirt: 1, kurta: 2, tee: 3, sari: 4, check: 5, stripe: 6, jeans: 7, cami: 8, logo: 9 };
const texPeople = makeTex(ATW, ATH, (g) => {
  const ell = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
  FACES.forEach((F, i) => {
    g.save(); g.translate(i * CS, 0);
    g.beginPath(); g.rect(0, 0, CS, CS); g.clip();
    g.fillStyle = F.skin; g.fillRect(0, 0, CS, CS);
    const sh = g.createLinearGradient(0, 0, CS, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0.25)'); sh.addColorStop(0.24, 'rgba(0,0,0,0)'); sh.addColorStop(0.76, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.25)');
    g.fillStyle = sh; g.fillRect(0, 0, CS, CS);
    g.fillStyle = 'rgba(255,255,255,0.07)'; ell(64, 74, 22, 30);
    const side = F.female ? 112 : 72;                                  // hair: cap and sides
    g.fillStyle = F.hair;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(CS, 0); g.lineTo(CS, side); g.lineTo(CS - 13, side - 4);
    g.quadraticCurveTo(CS - 17, 36, 64, F.female ? 30 : 34); g.quadraticCurveTo(17, 36, 13, side - 4); g.lineTo(0, side); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(14, 56, 5, 15); g.fillRect(CS - 19, 56, 5, 15);      // ears
    g.strokeStyle = F.old ? '#77726a' : '#17110c'; g.lineWidth = 4; g.lineCap = 'round';             // brows
    g.beginPath(); g.moveTo(34, 51); g.lineTo(54, 49); g.moveTo(74, 49); g.lineTo(94, 51); g.stroke();
    for (const ex of [44, 84]) {                                                                      // eyes
      g.fillStyle = '#f4f1ea'; ell(ex, 61, 8, 4.6);
      g.fillStyle = '#2a1a10'; ell(ex, 61, 3.7, 3.7); g.fillStyle = '#000'; ell(ex, 61, 1.7, 1.7);
      g.fillStyle = 'rgba(255,255,255,0.8)'; ell(ex + 1.3, 59.8, 0.9, 0.9);
      g.strokeStyle = 'rgba(20,10,5,0.85)'; g.lineWidth = F.female ? 2.4 : 1.6;
      g.beginPath(); g.moveTo(ex - 8.5, 60); g.quadraticCurveTo(ex, 54, ex + 8.5, 60); g.stroke();
    }
    g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2;                                              // nose
    g.beginPath(); g.moveTo(61, 63); g.quadraticCurveTo(57.5, 79, 60, 83); g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.25)'; ell(64, 85, 7, 2.4);
    if (F.beard || F.stubble) {
      g.fillStyle = F.beard ? F.hair : 'rgba(20,15,10,0.3)';
      g.beginPath(); g.moveTo(13, 68); g.lineTo(30, 86); g.quadraticCurveTo(64, 82, 98, 86); g.lineTo(115, 68); g.lineTo(CS, 72); g.lineTo(CS, CS); g.lineTo(0, CS); g.lineTo(0, 72); g.closePath(); g.fill();
    }
    g.strokeStyle = F.lip || (F.female ? '#a02c3c' : (F.beard ? '#7a4a40' : 'rgba(95,40,32,0.9)')); g.lineWidth = F.female ? 4.2 : 3;   // mouth
    g.beginPath(); g.moveTo(52, 99); g.quadraticCurveTo(64, 103.5, 76, 99); g.stroke();
    if (F.moustache) { g.strokeStyle = F.hair; g.lineWidth = F.thick ? 11 : (F.thin ? 3.4 : 6.5); g.beginPath(); g.moveTo(F.thick ? 42 : 47, 93.5); g.quadraticCurveTo(64, F.thick ? 84 : 87, F.thick ? 86 : 81, 93.5); g.stroke(); }
    if (F.bindi) { g.fillStyle = '#c21d1d'; ell(64, 46, 2.7, 2.7); }
    if (F.glasses) {
      g.fillStyle = '#0d0d0f'; g.fillRect(32, 54, 24, 14); g.fillRect(72, 54, 24, 14); g.fillRect(56, 58, 16, 3); g.fillRect(12, 58, 20, 3); g.fillRect(96, 58, 20, 3);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(35, 56, 8, 4); g.fillRect(75, 56, 8, 4);
    }
    if (F.aviators) {                                                                                 // aviators: two teardrop lenses in thin gold frames
      const drop = (x0) => { g.beginPath(); g.moveTo(x0 + 2, 52); g.lineTo(x0 + 30, 52); g.quadraticCurveTo(x0 + 34, 64, x0 + 24, 76); g.quadraticCurveTo(x0 + 12, 82, x0 + 3, 66); g.quadraticCurveTo(x0 - 2, 56, x0 + 2, 52); g.closePath(); };
      g.fillStyle = 'rgba(28,30,26,0.95)'; g.strokeStyle = '#d9b24a'; g.lineWidth = 2;
      drop(26); g.fill(); g.stroke(); drop(72); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(56, 55); g.lineTo(72, 55); g.stroke(); g.fillStyle = '#d9b24a'; g.fillRect(8, 54, 20, 2.5); g.fillRect(100, 54, 20, 2.5);
      g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(34, 56, 8, 3); g.fillRect(80, 56, 8, 3);
    }
    if (F.sun) {                                                                                      // big dark sunglasses: two wide lenses, a bridge, temples
      const lens = (x0) => { g.beginPath(); g.moveTo(x0 + 6, 50); g.lineTo(x0 + 30, 50); g.quadraticCurveTo(x0 + 36, 50, x0 + 35, 58); g.lineTo(x0 + 31, 71); g.quadraticCurveTo(x0 + 28, 78, x0 + 20, 77); g.lineTo(x0 + 8, 76); g.quadraticCurveTo(x0 - 1, 74, x0 + 1, 62); g.quadraticCurveTo(x0 + 1, 51, x0 + 6, 50); g.fill(); };
      g.fillStyle = '#09090b'; lens(24); lens(69); g.fillRect(58, 54, 12, 3.5); g.fillRect(8, 54, 18, 3.5); g.fillRect(102, 54, 18, 3.5);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(31, 54, 11, 3); g.fillRect(76, 54, 11, 3);
    }
    g.restore();
  });
  const cloth = (i, fn) => {
    g.save(); g.translate(i * CS, CS); g.beginPath(); g.rect(0, 0, CS, CS); g.clip();
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, CS, CS);
    fn();
    const sd = g.createLinearGradient(0, 0, CS, 0);                    // darker towards the back and under the arms
    sd.addColorStop(0, 'rgba(0,0,0,0.22)'); sd.addColorStop(0.3, 'rgba(0,0,0,0.02)'); sd.addColorStop(0.5, 'rgba(255,255,255,0)'); sd.addColorStop(0.7, 'rgba(0,0,0,0.02)'); sd.addColorStop(1, 'rgba(0,0,0,0.22)');
    g.fillStyle = sd; g.fillRect(0, 0, CS, CS);
    const vd = g.createLinearGradient(0, 0, 0, CS); vd.addColorStop(0, 'rgba(0,0,0,0)'); vd.addColorStop(1, 'rgba(0,0,0,0.16)');
    g.fillStyle = vd; g.fillRect(0, 0, CS, CS);
    g.restore();
  };
  const LINE = 'rgba(0,0,0,0.38)';
  const placket = (len) => { g.strokeStyle = LINE; g.lineWidth = 1.5; g.beginPath(); g.moveTo(61, 14); g.lineTo(61, len); g.moveTo(67, 14); g.lineTo(67, len); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.5)'; for (let y = 26; y < len; y += 19) ell(64, y, 1.8, 1.8); };
  const collar = () => { g.fillStyle = 'rgba(0,0,0,0.12)'; g.strokeStyle = LINE; g.lineWidth = 1.5; g.beginPath(); g.moveTo(44, 0); g.lineTo(64, 20); g.lineTo(84, 0); g.lineTo(74, 0); g.lineTo(64, 11); g.lineTo(54, 0); g.closePath(); g.fill(); g.stroke(); };
  cloth(CLOTH.plain, () => {});
  cloth(CLOTH.shirt, () => { placket(CS); collar(); g.strokeStyle = LINE; g.lineWidth = 1.3; g.strokeRect(76, 38, 17, 18); });
  cloth(CLOTH.kurta, () => { placket(58); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3; g.beginPath(); g.moveTo(48, 0); g.quadraticCurveTo(64, 16, 80, 0); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 120); g.lineTo(CS, 120); g.stroke(); });
  cloth(CLOTH.tee, () => { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(48, 0); g.quadraticCurveTo(64, 15, 80, 0); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(40, 44, 48, 9); g.fillRect(40, 58, 48, 4); });
  cloth(CLOTH.sari, () => {
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, 0, CS, 9);
    g.fillStyle = 'rgba(0,0,0,0.13)'; g.beginPath(); g.moveTo(20, CS); g.lineTo(52, CS); g.lineTo(104, 76); g.lineTo(104, 62); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 1; for (let x = 6; x < CS; x += 11) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 5, 70); g.stroke(); }
  });
  cloth(CLOTH.check, () => { g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 3; for (let k = 4; k < CS; k += 13) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, CS); g.moveTo(0, k); g.lineTo(CS, k); g.stroke(); } placket(CS); collar(); });
  cloth(CLOTH.stripe, () => { g.fillStyle = 'rgba(0,0,0,0.17)'; for (let x = 2; x < CS; x += 10) g.fillRect(x, 0, 4, CS); placket(CS); collar(); });
  cloth(CLOTH.cami, () => {                                   // cream lace-trimmed cami with a tie at the chest (Shanaya)
    g.fillStyle = 'rgba(130,100,70,0.22)';
    for (let x = 0; x < CS; x += 8) { g.beginPath(); g.arc(x + 4, 4, 4.5, 0, PI); g.fill(); g.beginPath(); g.arc(x + 4, CS - 3, 4.5, PI, TAU); g.fill(); }
    g.strokeStyle = 'rgba(130,100,70,0.42)'; g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(64, 12); g.lineTo(58, 44); g.moveTo(64, 12); g.lineTo(70, 44); g.moveTo(64, 20); g.lineTo(54, 30); g.moveTo(64, 20); g.lineTo(74, 30); g.stroke();
    g.fillStyle = 'rgba(130,100,70,0.2)'; for (let x = 6; x < CS; x += 5) { g.fillRect(x, 10, 1.4, 5); }
  });
  cloth(CLOTH.logo, () => {                                    // a tee with a big logo (Faizu): dark print, so it shows on the bright tee colour
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(48, 0); g.quadraticCurveTo(64, 15, 80, 0); g.stroke();
    g.fillStyle = 'rgba(15,15,15,0.92)'; g.font = 'bold 24px Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('KING', 64, 52);
    g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = 'rgba(15,15,15,0.92)'; g.beginPath(); g.moveTo(46, 78); g.quadraticCurveTo(64, 90, 84, 68); g.stroke();
    g.fillRect(48, 100, 32, 3);
  });
  cloth(CLOTH.jeans, () => { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(64, CS); g.lineTo(64, 70); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, CS - 10, CS, 10); });
});
texPeople.anisotropy = 4;
const matPeople = new THREE.MeshLambertMaterial({ map: texPeople, vertexColors: true, side: THREE.DoubleSide });

// ---- wardrobe: what people on a Delhi street actually wear ----
const PRESETS = [
  { face: 0, top: 'shirt',  topCol: 0xe9e6dc, botCol: 0x4a4f5a, shoe: 0x2a2420 },
  { face: 1, top: 'check',  topCol: 0x7fa3d0, botCol: 0x2c3550, shoe: 0x1c1c1c },
  { face: 1, top: 'kurta',  topCol: 0xefe7d2, botCol: 0xf0ece2, shoe: 0x6b4a2f, long: true, longSleeve: true },
  { face: 7, top: 'tee',    topCol: 0xc0392b, botCol: 0x34466b, shoe: 0xe8e8e8 },
  { face: 0, top: 'stripe', topCol: 0xd9d2b8, botCol: 0x6b5d49, shoe: 0x2a2420 },
  { face: 2, top: 'shirt',  topCol: 0xa9c4e4, botCol: 0x3a3f4a, shoe: 0x1c1c1c, turban: 0x1f3f7a },
  { face: 3, top: 'kurta',  topCol: 0xc2408f, botCol: 0xf3efe6, shoe: 0x8a5a36, long: true, longSleeve: true, hair: 'long', dupatta: 0xf2c94c },
  { face: 6, top: 'sari',   topCol: 0x2f8f6a, botCol: 0x2f8f6a, shoe: 0x8a5a36, sari: true, hair: 'bun', pallu: 0x2f8f6a },
  { face: 3, top: 'sari',   topCol: 0xb3261e, botCol: 0xb3261e, shoe: 0x8a5a36, sari: true, hair: 'bun', pallu: 0xb3261e },
  { face: 4, top: 'kurta',  topCol: 0xf4f1ea, botCol: 0xf4f1ea, shoe: 0x6b4a2f, long: true, longSleeve: true },
  { face: 6, top: 'kurta',  topCol: 0x2aa198, botCol: 0x2c3550, shoe: 0xd9d9d9, long: true, hair: 'long', dupatta: 0xe87f3a },
  { face: 5, top: 'tee',    topCol: 0x26282c, botCol: 0x3a4d78, shoe: 0xe8e8e8 },
  { face: 2, top: 'kurta',  topCol: 0xe0a030, botCol: 0xf0ece2, shoe: 0x6b4a2f, long: true, longSleeve: true, turban: 0x8a1f1f },
  { face: 7, top: 'shirt',  topCol: 0xc9a23c, botCol: 0x4a3a2a, shoe: 0x2a2420 },
  { face: 4, top: 'shirt',  topCol: 0xd9e3e8, botCol: 0x55524a, shoe: 0x2a2420, longSleeve: true },
  { face: 0, top: 'tee',    topCol: 0x3c8dbc, botCol: 0x2f3a55, shoe: 0xf0f0f0 }
];
const P_COP = { face: 1, top: 'shirt', topCol: 0xb89b68, botCol: 0xa88c5c, shoe: 0x1c1c1c, cap: 0x2a3350, belt: 0x3a2a1a, id: 'cop' };
// Shanaya, from the reference photo: long wavy dark hair, big black sunglasses, cream lace cami, dark denim mini skirt with a brown belt, brown designer bag
const P_SHANAYA = { face: 8, top: 'cami', topCol: 0xefe3cf, botCol: 0x2b3548, shoe: 0xf6f6f6, hair: 'long', hairVol: true, cami: true, bare: true, skirt: true, bareLegs: true, belt: 0x6b4423, beltGold: true, hipBag: 0x7a4a26, id: 'shanaya' };
// Monu Bhati from Noida (12b-characters.js): big, stubble, thick moustache, aviators, tight black shirt with the sleeves rolled, gold chain, white sports shoes
const P_MONU = { face: 9, top: 'shirt', topCol: 0x16171a, botCol: 0x17181c, shoe: 0xf4f4f4, chain: 0xe2b53c, scale: 1.1, id: 'monu' };
// Faizu 'Blade' from Seelampur (12b-characters.js): skinny, puffy side-cut with a brown streak, thin moustache, bright red fake-brand tee, ripped skinny jeans, neon sneakers, black thread on the wrist
const P_FAIZU = { face: 10, top: 'logo', topCol: 0xd91f26, botCol: 0x3b5b8c, shoe: 0x3dff2a, puff: 0x8a5a2e, rips: true, thread: true, scale: [0.9, 0.94, 0.9], id: 'faizu' };
const P_PLAYER = { face: 7, top: 'tee', topCol: 0xf2b705, botCol: 0x30456e, shoe: 0xf2f2f2, backpack: 0x7a2a22, id: 'player' };
PRESETS.push(
  { face: 0, top: 'shirt', topCol: 0xf4f4f2, botCol: 0x1f2f55, shoe: 0x1c1c1c, small: 0.84, bag: 0x2f6fb5 },                    // school uniform
  { face: 6, top: 'shirt', topCol: 0xf4f4f2, botCol: 0x1f2f55, shoe: 0x1c1c1c, small: 0.82, hair: 'long', bag: 0xc2408f },      // school uniform
  { face: 7, top: 'tee',   topCol: 0xe8501f, botCol: 0x26282c, shoe: 0x1c1c1c, backpack: 0x1c1c1c, cap: 0xe8501f },             // delivery jacket and bag
  { face: 5, top: 'tee',   topCol: 0x1fa055, botCol: 0x26282c, shoe: 0x1c1c1c, backpack: 0x1c1c1c },                             // delivery jacket
  { face: 3, top: 'sari',  topCol: 0xe0a030, botCol: 0xe0a030, shoe: 0x8a5a36, sari: true, hair: 'bun', pallu: 0xc9461f },
  { face: 1, top: 'kurta', topCol: 0x6f8fa8, botCol: 0xe8e2d0, shoe: 0x6b4a2f, long: true, longSleeve: true }
);
PRESETS.forEach((p, i) => { p.id = 'p' + i; });
const P_BAND = { face: 1, top: 'shirt', topCol: 0xb3261e, botCol: 0xf2f2ee, shoe: 0x1c1c1c, longSleeve: true, cap: 0xb3261e, belt: 0xd9a23c, id: 'band' };
const P_GROOM = { face: 0, top: 'kurta', topCol: 0xf3e6c4, botCol: 0xf3e6c4, shoe: 0x8a5a36, long: true, longSleeve: true, turban: 0xd9a23c, id: 'groom' };
const P_KID = { face: 7, top: 'tee', topCol: 0x3c8dbc, botCol: 0x4a4036, shoe: 0xd9d9d9, id: 'kid' };
const P_KID2 = { face: 0, top: 'stripe', topCol: 0xe0a030, botCol: 0x2f3a55, shoe: 0xd9d9d9, id: 'kid2' };
const PLAIN = cellUV(CLOTH.plain, 1);
function skinOf(P) { return parseInt(FACES[P.face].skin.slice(1), 16); }
function hairOf(P) { return parseInt(FACES[P.face].hair.slice(1), 16); }
function figBody(pb, P, seated) {
  const skin = skinOf(P), cell = cellUV(CLOTH[P.top], 1);
  let rings;
  if (P.sari && !seated) rings = [[0.05, 0.2, 0.23], [0.5, 0.15, 0.2], [0.88, 0.112, 0.172], [1.08, 0.098, 0.152], [1.32, 0.116, 0.186], [1.45, 0.1, 0.2], [1.5, 0.055, 0.07]];
  else if (P.long && !seated) rings = [[0.5, 0.14, 0.205], [0.86, 0.113, 0.176], [1.08, 0.1, 0.156], [1.32, 0.118, 0.19], [1.45, 0.1, 0.2], [1.5, 0.055, 0.07]];
  else rings = [[0.84, 0.106, 0.166], [1.08, 0.097, 0.152], [1.32, 0.117, 0.188], [1.45, 0.1, 0.2], [1.5, 0.055, 0.07]];
  if (P.cami) {                                                   // fitted cami: cloth up to the chest, bare shoulders above, thin straps
    pb.lathe([[0.84, 0.106, 0.166], [1.08, 0.097, 0.152], [1.30, 0.114, 0.184]], P.topCol, cell);
    pb.lathe([[1.30, 0.114, 0.184], [1.45, 0.1, 0.2], [1.5, 0.055, 0.07]], skin, PLAIN);
    for (const s of [1, -1]) pb.tube(0, 1.31, s * 0.09, 0, 1.46, s * 0.15, 0.013, 0.013, P.topCol, PLAIN);
  } else pb.lathe(rings, P.topCol, cell);
  if (P.skirt) pb.lathe([[0.62, 0.17, 0.25], [0.74, 0.135, 0.2], [0.88, 0.108, 0.168]], P.botCol, PLAIN);      // a mini skirt
  if (!P.sari || seated) pb.lathe([[0.72, 0.085, 0.14], [0.86, 0.108, 0.168]], P.long || P.sari ? P.topCol : P.botCol, PLAIN);     // hips
  pb.tube(0, 1.47, 0, 0.006, 1.6, 0, 0.05, 0.046, skin, PLAIN);                                                                // neck
  pb.ellip(0.012, 1.675, 0, 0.1, 0.126, 0.093, 0xffffff, cellUV(P.face, 0), true);                                            // head
  for (const s of [1, -1]) pb.ellip(0, 1.425, s * 0.215, 0.06, 0.06, 0.06, P.bare ? skin : P.topCol, PLAIN);                                  // shoulders
  const hair = hairOf(P);
  if (P.hair === 'long') pb.ellip(-0.05, 1.57, 0, 0.075, 0.2, 0.1, hair, PLAIN);
  if (P.puff) {                                                   // a puffy side-cut with a colour block on top
    pb.ellip(0.0, 1.805, 0, 0.1, 0.075, 0.098, hair, PLAIN);
    pb.ellip(0.035, 1.86, 0, 0.07, 0.04, 0.075, P.puff, PLAIN);
  }
  if (P.hairVol) {                                                // long, full, wavy hair past the shoulders
    pb.ellip(-0.06, 1.5, 0, 0.095, 0.3, 0.125, hair, PLAIN); pb.ellip(-0.01, 1.76, 0, 0.1, 0.05, 0.1, hair, PLAIN);
    for (const s of [1, -1]) pb.ellip(-0.01, 1.52, s * 0.105, 0.05, 0.22, 0.045, hair, PLAIN);
  }
  if (P.hair === 'bun') pb.ellip(-0.105, 1.71, 0, 0.055, 0.055, 0.06, hair, PLAIN);
  if (P.turban) { pb.ellip(0.0, 1.752, 0, 0.122, 0.088, 0.116, P.turban, PLAIN); pb.ellip(0.02, 1.80, 0, 0.085, 0.05, 0.08, P.turban, PLAIN); }
  if (P.dupatta) { pb.tube(0.07, 1.44, -0.16, 0.085, 1.0, 0.15, 0.04, 0.045, P.dupatta, PLAIN); pb.tube(-0.08, 1.44, -0.17, -0.11, 0.85, -0.17, 0.04, 0.05, P.dupatta, PLAIN); }
  if (P.pallu) { pb.tube(0.08, 1.46, 0.16, 0.09, 1.0, -0.14, 0.042, 0.05, shade(P.pallu, 0.85), PLAIN); pb.tube(-0.08, 1.46, 0.17, -0.12, 0.7, 0.17, 0.045, 0.07, shade(P.pallu, 0.85), PLAIN); }
  if (P.cap) { pb.ellip(0.008, 1.79, 0, 0.112, 0.05, 0.106, P.cap, PLAIN); pb.ellip(0.1, 1.762, 0, 0.065, 0.014, 0.085, 0x15181c, PLAIN); }
  if (P.belt) pb.lathe([[0.86, 0.11, 0.17], [0.92, 0.106, 0.166]], P.belt, PLAIN);
  if (P.chain) {                                                   // a thick gold chain: ring round the neck, a V down the chest, a pendant
    pb.lathe([[1.43, 0.064, 0.064], [1.46, 0.064, 0.064]], P.chain, PLAIN);
    for (const s of [1, -1]) pb.tube(0.07, 1.42, s * 0.075, 0.127, 1.27, 0, 0.014, 0.014, P.chain, PLAIN);
    pb.ellip(0.132, 1.245, 0, 0.016, 0.028, 0.022, P.chain, PLAIN);
  }
  if (P.beltGold) pb.ellip(0.112, 0.89, 0, 0.02, 0.027, 0.04, 0xd9b24a, PLAIN);                // belt buckle
  if (P.hipBag) {                                                  // a small designer shoulder bag: strap across the back, bag at the hip, gold clasp
    pb.tube(-0.1, 1.42, 0.15, -0.15, 1.02, -0.12, 0.014, 0.014, P.hipBag, PLAIN);
    pb.ellip(-0.15, 0.98, -0.12, 0.045, 0.075, 0.095, P.hipBag, PLAIN); pb.ellip(-0.19, 1.02, -0.12, 0.012, 0.02, 0.03, 0xd9b24a, PLAIN);
  }
  if (P.backpack) pb.ellip(-0.17, 1.2, 0, 0.085, 0.21, 0.15, P.backpack, PLAIN);
  if (P.bag) pb.ellip(-0.16, 1.22, 0, 0.075, 0.17, 0.14, P.bag, PLAIN);
}
// a leg hanging from the hip at (ox, oy, oz); positive angles swing forward
function figLeg(pb, P, ox, oy, oz, hipA, kneeA) {
  const L1 = 0.44, L2 = 0.42, kx = ox + Math.sin(hipA) * L1, ky = oy - Math.cos(hipA) * L1, a2 = hipA + kneeA;
  const ax = kx + Math.sin(a2) * L2, ay = ky - Math.cos(a2) * L2, fx = Math.cos(a2), fy = Math.sin(a2);
  const col = P.bareLegs ? skinOf(P) : (P.sari ? P.topCol : P.botCol);
  pb.tube(ox, oy, oz, kx, ky, oz, 0.084, 0.066, col, PLAIN);
  pb.ellip(kx, ky, oz, 0.066, 0.066, 0.066, col, PLAIN);
  if (P.rips) pb.ellip(kx + 0.05, ky, oz, 0.022, 0.05, 0.045, skinOf(P), PLAIN);                   // ripped knee
  pb.tube(kx, ky, oz, ax, ay, oz, 0.064, 0.047, col, PLAIN);
  pb.ellip(ax + fx * 0.06 + Math.sin(a2) * 0.03, ay + fy * 0.06 - Math.cos(a2) * 0.03, oz, 0.125, 0.05, 0.058, P.shoe, PLAIN);
}
function figArm(pb, P, ox, oy, oz, shA, elA) {
  const ex = ox + Math.sin(shA) * 0.27, ey = oy - Math.cos(shA) * 0.27, a2 = shA + elA;
  const hx = ex + Math.sin(a2) * 0.25, hy = ey - Math.cos(a2) * 0.25, skin = skinOf(P);
  pb.tube(ox, oy, oz, ex, ey, oz, 0.057, 0.047, P.bare ? skin : P.topCol, PLAIN);
  pb.ellip(ex, ey, oz, 0.047, 0.047, 0.047, P.longSleeve ? P.topCol : skin, PLAIN);
  pb.tube(ex, ey, oz, hx, hy, oz, 0.045, 0.036, P.longSleeve ? P.topCol : skin, PLAIN);
  pb.ellip(hx + Math.sin(a2) * 0.05, hy - Math.cos(a2) * 0.05, oz, 0.04, 0.055, 0.032, skin, PLAIN);
  if (P.thread) pb.ellip(hx, hy, oz, 0.043, 0.018, 0.043, 0x111111, PLAIN);                          // a black thread on the wrist
}
const HIP_Y = 0.93, HIP_Z = 0.092, SH_Y = 1.425, SH_Z = 0.225;
const _figCache = {};
function figParts(P) {
  if (_figCache[P.id]) return _figCache[P.id];
  const b = new PB(); figBody(b, P, false);
  const l = new PB(); figLeg(l, P, 0, 0, 0, 0, -0.07);
  const a = new PB(); figArm(a, P, 0, 0, 0, 0, 0.2);
  return (_figCache[P.id] = { body: b.build(), leg: l.build(), arm: a.build() });
}
// animated figure: body + two legs + two arms
function makeFigure(P) {
  const parts = figParts(P), grp = new THREE.Group();
  const mk = (geo, x, y, z, cast) => { const m = new THREE.Mesh(geo, matPeople); m.position.set(x, y, z); m.castShadow = SHADOWS && cast; grp.add(m); return m; };
  mk(parts.body, 0, 0, 0, true);
  const legL = mk(parts.leg, 0, HIP_Y, HIP_Z, true), legR = mk(parts.leg, 0, HIP_Y, -HIP_Z, true);
  const armL = mk(parts.arm, 0, SH_Y, SH_Z, false), armR = mk(parts.arm, 0, SH_Y, -SH_Z, false);
  scene.add(grp);
  return { grp, legL, legR, armL, armR, P, swing: P.sari ? 0.16 : (P.long ? 0.42 : 0.6) };
}
// one-piece posed figure (riders, drivers, vendors)
const _poseCache = {};
function posedFigure(P, pose, into) {
  const key = P.id + ':' + pose;
  if (!into && _poseCache[key]) return _poseCache[key];
  const b = into || new PB(), seated = pose === 'ride' || pose === 'pedal' || pose === 'sit';
  figBody(b, P, seated);
  for (const s of [1, -1]) {
    if (pose === 'ride') { figLeg(b, P, 0, HIP_Y, s * HIP_Z * 1.3, 1.25, -1.2); figArm(b, P, 0, SH_Y, s * SH_Z, 0.95, 0.45); }
    else if (pose === 'pedal') { figLeg(b, P, 0, HIP_Y, s * HIP_Z, s > 0 ? 0.95 : 0.45, s > 0 ? -1.3 : -0.5); figArm(b, P, 0, SH_Y, s * SH_Z, 1.0, 0.35); }
    else if (pose === 'dance') { figLeg(b, P, 0, HIP_Y, s * HIP_Z, s > 0 ? 0.25 : -0.1, -0.2); figArm(b, P, 0, SH_Y, s * SH_Z, s > 0 ? 2.7 : 2.2, 0.5); }
    else if (pose === 'drum') { figLeg(b, P, 0, HIP_Y, s * HIP_Z, s > 0 ? 0.2 : -0.15, -0.1); figArm(b, P, 0, SH_Y, s * SH_Z, 0.7, 0.9); }
    else if (pose === 'sit') { figLeg(b, P, 0, HIP_Y, s * HIP_Z * 1.2, 1.35, -1.3); figArm(b, P, 0, SH_Y, s * SH_Z, 0.45, s > 0 ? 1.5 : 0.7); }
    else { figLeg(b, P, 0, HIP_Y, s * HIP_Z, 0, -0.05); figArm(b, P, 0, SH_Y, s * SH_Z, s > 0 ? 0.25 : 0.05, 0.9); }
  }
  if (into) return null;
  return (_poseCache[key] = b.build());
}
// vendors stand beside their carts; constables, tea drinkers, mannequins and chatting groups stand about
for (const v of vendorSpots) {
  const m = new THREE.Mesh(posedFigure(PRESETS[[2, 9, 4, 13, 0, 12][Math.floor(Math.random() * 6) % 6]], 'stand'), matPeople);
  m.position.set(v[0], Y_ENT, v[1]); m.rotation.y = -v[2]; m.castShadow = SHADOWS;
  scene.add(m);
}
for (const sp of staticPeople) {
  const P = sp[3] === 'cop' ? P_COP : PRESETS[sp[3] % PRESETS.length];
  const m = new THREE.Mesh(posedFigure(P, sp[4]), matPeople);
  m.position.set(sp[0], Y_ENT + (sp[4] === 'sit' ? -0.42 : 0), sp[1]); m.rotation.y = -sp[2];
  m.castShadow = SHADOWS && sp[3] === 'cop';
  scene.add(m); sp.mesh = m;       // constables swap this for a live figure when hit (16b-melee.js)
}
// animated figure with knees: used for the player and for people in close-up scenes
function addKnees(f) {
  const P = f.P, lc = P.bareLegs ? skinOf(P) : (P.sari ? P.topCol : P.botCol), mk = (hipA, part) => { const b = new PB(); if (part === 0) { const L1 = 0.44; b.tube(0, 0, 0, 0, -L1, 0, 0.084, 0.066, lc, PLAIN); b.ellip(0, -L1, 0, 0.066, 0.066, 0.066, lc, PLAIN); if (P.rips) b.ellip(0.05, -L1, 0, 0.022, 0.05, 0.045, skinOf(P), PLAIN); } else { b.tube(0, 0, 0, 0, -0.42, 0, 0.064, 0.047, lc, PLAIN); b.ellip(0.06, -0.45, 0, 0.125, 0.05, 0.058, P.shoe, PLAIN); } return b.build(); };
  const thigh = mk(0, 0), shin = mk(0, 1);
  for (const leg of [f.legL, f.legR]) {
    leg.geometry = thigh;
    const sh = new THREE.Mesh(shin, matPeople); sh.position.set(0, -0.44, 0); sh.castShadow = SHADOWS; leg.add(sh); leg.shin = sh;
  }
  f.knees = true;
}
// horse for the wedding procession
function horseInto(b, col) {
  const dk = shade(col, 0.8);
  b.tube(-0.75, 1.25, 0, 0.7, 1.3, 0, 0.36, 0.34, col, PLAIN); b.ellip(-0.75, 1.25, 0, 0.36, 0.36, 0.36, col, PLAIN); b.ellip(0.7, 1.3, 0, 0.34, 0.34, 0.34, col, PLAIN);
  b.tube(0.75, 1.4, 0, 1.2, 2.0, 0, 0.26, 0.17, col, PLAIN); b.ellip(1.32, 2.05, 0, 0.3, 0.16, 0.14, col, PLAIN); b.tube(1.45, 2.0, 0, 1.66, 1.8, 0, 0.13, 0.09, dk, PLAIN);
  for (const sz of [0.09, -0.09]) b.ellip(1.18, 2.24, sz, 0.04, 0.09, 0.04, dk, PLAIN);
  for (const e of [[0.6, 0.2], [0.6, -0.2], [-0.7, 0.2], [-0.7, -0.2]]) { b.tube(e[0], 1.1, e[1], e[0] + 0.03, 0.5, e[1], 0.11, 0.07, col, PLAIN); b.tube(e[0] + 0.03, 0.5, e[1], e[0], 0.04, e[1], 0.065, 0.06, dk, PLAIN); }
  b.tube(-1.08, 1.4, 0, -1.3, 0.7, 0, 0.07, 0.03, 0x2a2622, PLAIN);
  b.ellip(-0.05, 1.5, 0, 0.62, 0.2, 0.42, 0xb3261e, PLAIN); b.ellip(-0.05, 1.42, 0, 0.72, 0.1, 0.5, 0xd9a23c, PLAIN);
}
// the whole baraat as one mesh: dhol players, brass band, dancers, the groom on his horse, family behind
let _baraatGeo = null;
function baraatGeo() {
  if (_baraatGeo) return _baraatGeo;
  const b = new PB(), put1 = (P, pose, x, z, h) => { b.tf = [x, 0, z, h || 0, 1]; posedFigure(P, pose, b); };
  put1(P_BAND, 'drum', 5.6, 0.7, 0); put1(P_BAND, 'drum', 5.6, -0.7, 0);
  for (const dm of [[5.95, 0.7], [5.95, -0.7]]) { b.tf = [dm[0], 0, dm[1], 0, 1]; b.tube(0, 1.0, -0.3, 0, 1.0, 0.3, 0.26, 0.26, 0x8a3a2a, PLAIN); b.ellip(0, 1.0, -0.31, 0.25, 0.25, 0.03, 0xe9e2d0, PLAIN); b.ellip(0, 1.0, 0.31, 0.25, 0.25, 0.03, 0xe9e2d0, PLAIN); }
  put1(P_BAND, 'drum', 4.2, 1.1, 0); put1(P_BAND, 'drum', 4.2, 0, 0); put1(P_BAND, 'drum', 4.2, -1.1, 0);
  for (const br of [[4.55, 1.1], [4.55, 0], [4.55, -1.1]]) { b.tf = [br[0], 0, br[1], 0, 1]; b.tube(0, 1.25, 0, 0.5, 1.45, 0, 0.03, 0.12, 0xd9a23c, PLAIN); }
  put1(PRESETS[3], 'dance', 2.7, 0.9, 0.3); put1(PRESETS[11], 'dance', 2.3, -0.8, -0.4); put1(PRESETS[15], 'dance', 1.5, 0.3, 0.2); put1(PRESETS[6], 'dance', 1.1, -1.1, 0.5); put1(PRESETS[1], 'dance', 0.6, 1.2, -0.3);
  b.tf = [-1.6, 0, 0, 0, 1]; horseInto(b, 0xf2efe8);
  b.tf = [-1.65, 0.72, 0, 0, 1]; posedFigure(P_GROOM, 'ride', b);
  put1(PRESETS[7], 'stand', -3.6, 0.9, 0); put1(PRESETS[8], 'stand', -3.7, -0.7, 0); put1(PRESETS[9], 'stand', -4.6, 0.1, 0); put1(PRESETS[20], 'stand', -4.9, 1.2, 0); put1(PRESETS[4], 'stand', -5.4, -1.0, 0); put1(PRESETS[10], 'stand', -5.9, 0.4, 0);
  b.tf = null;
  return (_baraatGeo = b.build());
}
// rhesus monkeys
function monkeyGeo() {
  const b = new PB(), c = 0x9a7a52, f = 0xd9a585;
  b.tube(-0.12, 0.3, 0, 0.1, 0.52, 0, 0.13, 0.11, c, PLAIN); b.ellip(-0.12, 0.3, 0, 0.14, 0.14, 0.14, c, PLAIN);
  b.ellip(0.18, 0.66, 0, 0.11, 0.12, 0.1, c, PLAIN); b.ellip(0.25, 0.64, 0, 0.06, 0.07, 0.07, f, PLAIN);
  for (const sz of [0.1, -0.1]) { b.tube(0.08, 0.48, sz, 0.2, 0.04, sz, 0.04, 0.03, c, PLAIN); b.tube(-0.14, 0.26, sz, -0.02, 0.03, sz * 1.3, 0.05, 0.035, c, PLAIN); }
  b.tube(-0.22, 0.3, 0, -0.5, 0.5, 0, 0.03, 0.02, c, PLAIN); b.tube(-0.5, 0.5, 0, -0.56, 0.75, 0, 0.02, 0.015, c, PLAIN);
  return b.build();
}
// stray dogs
function dogGeo(col) {
  const b = new PB(), dk = shade(col, 0.78);
  b.tube(-0.3, 0.42, 0, 0.28, 0.46, 0, 0.13, 0.12, col, PLAIN);
  b.ellip(-0.3, 0.42, 0, 0.13, 0.13, 0.13, col, PLAIN); b.ellip(0.28, 0.46, 0, 0.12, 0.12, 0.12, col, PLAIN);
  b.ellip(0.42, 0.58, 0, 0.12, 0.1, 0.09, col, PLAIN);
  b.tube(0.48, 0.55, 0, 0.62, 0.51, 0, 0.055, 0.035, dk, PLAIN);
  for (const s of [0.07, -0.07]) b.ellip(0.38, 0.68, s, 0.03, 0.06, 0.03, dk, PLAIN);
  for (const e of [[0.24, 0.08], [0.24, -0.08], [-0.26, 0.08], [-0.26, -0.08]]) b.tube(e[0], 0.4, e[1], e[0] + 0.02, 0.02, e[1], 0.045, 0.03, col, PLAIN);
  b.tube(-0.4, 0.48, 0, -0.56, 0.66, 0, 0.03, 0.02, dk, PLAIN);
  return b.build();
}
function makeDog() {
  const grp = new THREE.Group(), m = new THREE.Mesh(dogGeo(rpick([0xb08a5a, 0x8a6a48, 0xd9c9a8, 0x3a3028])), matPeople);
  m.castShadow = SHADOWS; grp.add(m); scene.add(grp);
  const d = () => ({ rotation: { z: 0 } });
  return { grp, legL: d(), legR: d(), armL: d(), armR: d(), swing: 0 };
}
