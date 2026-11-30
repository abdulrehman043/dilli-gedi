'use strict';

// =====================================================================
// 2. COLLISION — every mover is a circle on the ground plane
// =====================================================================
const boxes = [], circles = [], sectors = [];
const CELL = 40, GN = Math.ceil(MAP * 2 / CELL);
const gBoxes = [], gCircs = [];
for (let i = 0; i < GN * GN; i++) { gBoxes.push([]); gCircs.push([]); }
function ci(v) { const i = Math.floor((v + MAP) / CELL); return i < 0 ? 0 : (i >= GN ? GN - 1 : i); }
const QPAD = 2.6;   // colliders are registered with this padding so a query only needs one cell

function addBox(minX, maxX, minZ, maxZ, h) {
  const b = { minX, maxX, minZ, maxZ, h: h === undefined ? 10 : h };
  boxes.push(b);
  for (let ix = ci(minX - QPAD); ix <= ci(maxX + QPAD); ix++)
    for (let iz = ci(minZ - QPAD); iz <= ci(maxZ + QPAD); iz++) gBoxes[iz * GN + ix].push(b);
  return b;
}
function addCircle(x, z, r, h, o) {
  const c = { x, z, r, h: h === undefined ? 5 : h, vehOnly: !!(o && o.vehOnly), solid: !!(o && o.solid) };
  circles.push(c);
  for (let ix = ci(x - r - QPAD); ix <= ci(x + r + QPAD); ix++)
    for (let iz = ci(z - r - QPAD); iz <= ci(z + r + QPAD); iz++) gCircs[iz * GN + ix].push(c);
  return c;
}
// ring sector: radius range + angle range around (cx, cz); tested in polar coordinates
function addSector(cx, cz, r0, r1, a0, a1, h) {
  const s = { cx, cz, r0, r1, mid: (a0 + a1) / 2, half: (a1 - a0) / 2, h: h === undefined ? 10 : h };
  sectors.push(s);
  return s;
}

const dynCircles = [];      // obstacles that come and go (police roadblocks)
const hitN = { x: 0, z: 0 };   // accumulated push-out normal of the last resolveStatic call

function pushBox(p, r, b) {
  const qx = clamp(p.x, b.minX, b.maxX), qz = clamp(p.z, b.minZ, b.maxZ);
  const dx = p.x - qx, dz = p.z - qz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return false;
  if (d2 > 1e-10) {
    const d = Math.sqrt(d2), nx = dx / d, nz = dz / d;
    p.x = qx + nx * (r + 0.001); p.z = qz + nz * (r + 0.001);
    hitN.x += nx; hitN.z += nz;
  } else {
    // centre is inside the box: leave through the nearest face
    const l = p.x - b.minX, ri = b.maxX - p.x, t = p.z - b.minZ, bo = b.maxZ - p.z;
    const m = Math.min(l, ri, t, bo);
    if (m === l) { p.x = b.minX - r - 0.001; hitN.x -= 1; }
    else if (m === ri) { p.x = b.maxX + r + 0.001; hitN.x += 1; }
    else if (m === t) { p.z = b.minZ - r - 0.001; hitN.z -= 1; }
    else { p.z = b.maxZ + r + 0.001; hitN.z += 1; }
  }
  return true;
}

function pushSector(p, r, s) {
  const lx = p.x - s.cx, lz = p.z - s.cz;
  const rho = Math.sqrt(lx * lx + lz * lz);
  if (rho < s.r0 - r || rho > s.r1 + r || rho < 1e-6) return false;
  const d = wrapAngle(Math.atan2(lz, lx) - s.mid);
  const ad = Math.abs(d);
  const ux = lx / rho, uz = lz / rho;
  if (ad <= s.half) {
    if (rho >= s.r0 && rho <= s.r1) {
      // inside the sector: leave through the nearest face
      const dIn = rho - s.r0, dOut = s.r1 - rho;
      const dSide = rho * Math.sin(Math.min(s.half - ad, PI / 2));
      if (dOut <= dIn && dOut <= dSide) {
        const nr = s.r1 + r + 0.001; p.x = s.cx + ux * nr; p.z = s.cz + uz * nr; hitN.x += ux; hitN.z += uz;
      } else if (dIn <= dSide) {
        const nr = Math.max(0, s.r0 - r - 0.001); p.x = s.cx + ux * nr; p.z = s.cz + uz * nr; hitN.x -= ux; hitN.z -= uz;
      } else {
        const sg = d >= 0 ? 1 : -1, ea = s.mid + sg * s.half;
        const nx = -Math.sin(ea) * sg, nz = Math.cos(ea) * sg;
        const dist = lx * nx + lz * nz;                 // negative while inside
        const push = r + 0.001 - dist;
        p.x += nx * push; p.z += nz * push; hitN.x += nx; hitN.z += nz;
      }
      return true;
    }
    if (rho < s.r0) {
      if (s.r0 - rho >= r) return false;
      const nr = Math.max(0, s.r0 - r - 0.001); p.x = s.cx + ux * nr; p.z = s.cz + uz * nr; hitN.x -= ux; hitN.z -= uz;
      return true;
    }
    if (rho - s.r1 >= r) return false;
    const nr = s.r1 + r + 0.001; p.x = s.cx + ux * nr; p.z = s.cz + uz * nr; hitN.x += ux; hitN.z += uz;
    return true;
  }
  // outside the angle range: closest feature is one of the straight side edges
  const sg = d >= 0 ? 1 : -1, ea = s.mid + sg * s.half;
  const ex = Math.cos(ea), ez = Math.sin(ea);
  const t = clamp(lx * ex + lz * ez, s.r0, s.r1);
  const qx = ex * t, qz = ez * t;
  const dx = lx - qx, dz = lz - qz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return false;
  let nx, nz;
  if (d2 > 1e-10) { const dd = Math.sqrt(d2); nx = dx / dd; nz = dz / dd; }
  else { nx = -Math.sin(ea) * sg; nz = Math.cos(ea) * sg; }
  p.x = s.cx + qx + nx * (r + 0.001); p.z = s.cz + qz + nz * (r + 0.001);
  hitN.x += nx; hitN.z += nz;
  return true;
}

// Push a circle out of everything static. Buildings are resolved last so they always win.
// If the passes cannot settle (the circle is being forced into a gap narrower than itself),
// `unresolved` is set and the caller puts the mover back where it was.
let unresolved = false;
function resolveStatic(p, r, isVeh) {
  let any = false, it = 0;
  hitN.x = 0; hitN.z = 0;
  for (; it < 6; it++) {
    let moved = false;
    const cs = gCircs[ci(p.z) * GN + ci(p.x)];
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i];
      if (c.vehOnly && !isVeh) continue;
      const dx = p.x - c.x, dz = p.z - c.z, R = r + c.r, d2 = dx * dx + dz * dz;
      if (d2 < R * R) {
        let nx = 1, nz = 0;
        if (d2 > 1e-10) { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; }
        p.x = c.x + nx * (R + 0.001); p.z = c.z + nz * (R + 0.001);
        hitN.x += nx; hitN.z += nz; moved = true;
      }
    }
    for (let i = 0; i < dynCircles.length; i++) {
      const c = dynCircles[i], dx = p.x - c.x, dz = p.z - c.z, R = r + c.r, d2 = dx * dx + dz * dz;
      if (d2 < R * R) {
        let nx = 1, nz = 0;
        if (d2 > 1e-10) { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; }
        p.x = c.x + nx * (R + 0.001); p.z = c.z + nz * (R + 0.001);
        hitN.x += nx; hitN.z += nz; moved = true;
      }
    }
    const lim = EDGE - r;
    if (p.x > lim) { p.x = lim; hitN.x -= 1; moved = true; } else if (p.x < -lim) { p.x = -lim; hitN.x += 1; moved = true; }
    if (p.z > lim) { p.z = lim; hitN.z -= 1; moved = true; } else if (p.z < -lim) { p.z = -lim; hitN.z += 1; moved = true; }
    const bs = gBoxes[ci(p.z) * GN + ci(p.x)];
    for (let i = 0; i < bs.length; i++) if (pushBox(p, r, bs[i])) moved = true;
    for (let i = 0; i < sectors.length; i++) if (pushSector(p, r, sectors[i])) moved = true;
    if (!moved) break;
    any = true;
  }
  unresolved = it >= 6;      // still colliding after six passes: two obstacles are fighting over the circle
  if (any) {
    const l = hyp(hitN.x, hitN.z);
    if (l > 1e-6) { hitN.x /= l; hitN.z /= l; } else { hitN.x = 0; hitN.z = 0; }
  }
  return any;
}
// Move a circle by (dx, dz) and resolve; a move that cannot be resolved cleanly is cancelled.
function stepCircle(p, dx, dz, r, isVeh) {
  const px = p.x, pz = p.z;
  p.x += dx; p.z += dz;
  const hit = resolveStatic(p, r, isVeh);
  if (unresolved) { p.x = px; p.z = pz; return 2; }
  return hit ? 1 : 0;
}

// Is a point inside (or within m of) a building? y is optional (camera height test).
function pointBlocked(x, z, m, y) {
  if (Math.abs(x) > EDGE - m || Math.abs(z) > EDGE - m) return true;
  const cell = ci(z) * GN + ci(x);
  const bs = gBoxes[cell];
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i];
    if (b.low && y === undefined) continue;
    if (x > b.minX - m && x < b.maxX + m && z > b.minZ - m && z < b.maxZ + m && (y === undefined || y < b.h + 0.4)) return true;
  }
  for (let i = 0; i < sectors.length; i++) {
    const s = sectors[i];
    const lx = x - s.cx, lz = z - s.cz, rho = Math.sqrt(lx * lx + lz * lz);
    if (rho > s.r0 - m && rho < s.r1 + m && (y === undefined || y < s.h + 0.4)) {
      const d = Math.abs(wrapAngle(Math.atan2(lz, lx) - s.mid));
      if (d < s.half + m / Math.max(rho, 1)) return true;
    }
  }
  const cs = gCircs[cell];
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (!c.solid) continue;
    if (y !== undefined && y >= c.h + 0.4) continue;
    const dx = x - c.x, dz = z - c.z, R = c.r + m;
    if (dx * dx + dz * dz < R * R) return true;
  }
  return false;
}
function segClear(x1, z1, x2, z2) {
  const L = hyp(x2 - x1, z2 - z1);
  const n = Math.max(1, Math.ceil(L / 3));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (pointBlocked(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, 1.2)) return false;
  }
  return true;
}
