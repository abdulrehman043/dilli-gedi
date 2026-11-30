'use strict';

// =====================================================================
// 10. POLICE + WANTED LEVEL
// =====================================================================
let money = 500;
let wanted = 0, crashCd = 0, clearT = 0, bustT = 0, copNear = 1e9;
let calmT = 0;          // seconds of sutta "calm" left: the police clear timer runs 1.5x faster (see 23c-sutta.js)
const cops = [];
const matCopR = new THREE.MeshBasicMaterial({ color: 0xff2a2a }), matCopB = new THREE.MeshBasicMaterial({ color: 0x2a6bff });
const _copLG = new THREE.BoxGeometry(0.3, 0.16, 0.42), _copLGs = new THREE.BoxGeometry(0.16, 0.12, 0.2);
function newCop(bike) {
  const c = makeVehicle(bike ? 'bike' : 'police', 0xf2f2ee, 'cop');
  c.active = false; c.grp.visible = false;
  c.mode = 0; c.v = 0; c.wx = 0; c.wz = 0; c.thinkT = 0; c.revT = 0; c.progT = 0; c.lx = 0; c.lz = 0; c.stuckN = 0; c.spawnT = 0;
  if (bike) {
    const f = new THREE.Mesh(posedFigure(P_COP, 'ride'), matPeople); f.position.set(-0.22, 0, 0); f.castShadow = SHADOWS; f.isRider = true; c.body.add(f);
    c.lr = new THREE.Mesh(_copLGs, matCopR); c.lr.position.set(0.5, 1.12, 0.14); c.grp.add(c.lr);
    c.lb = new THREE.Mesh(_copLGs, matCopB); c.lb.position.set(0.5, 1.12, -0.14); c.grp.add(c.lb);
  } else {
    c.lr = new THREE.Mesh(_copLG, matCopR); c.lr.position.set(-0.28, 1.73, 0.36); c.grp.add(c.lr);
    c.lb = new THREE.Mesh(_copLG, matCopB); c.lb.position.set(-0.28, 1.73, -0.36); c.grp.add(c.lb);
  }
  return c;
}
for (let i = 0; i < 5; i++) cops.push(newCop(i >= 3));     // three cars, then two bikes at four and five stars
function vehicleNear(x, z, d, self) {
  for (let i = 0; i < allVehicles.length; i++) {
    const o = allVehicles[i];
    if (o === self || !o.active) continue;
    if (Math.abs(o.x - x) < d && Math.abs(o.z - z) < d) return true;
  }
  return false;
}
function spawnCop(c, respawn) {
  // first arrival: any road node 110-260 away that is out of sight.
  // respawn of a lost or stuck car: further away and never ahead of a fleeing player.
  const e = ent(), cand = [], minD = respawn ? 160 : 110, maxD = respawn ? 290 : 260;
  const evx = e.vx || 0, evz = e.vz || 0, fleeing = respawn && hyp(evx, evz) > 5;
  let fallback = null, fbScore = 1e18;
  for (const n of nodes) {
    if (n.blocked) continue;
    const dx = n.x - e.x, dz = n.z - e.z, d = hyp(dx, dz);
    if (d < 90 || d > 420 || vehicleNear(n.x, n.z, 9, c)) continue;
    const ahead = fleeing && (dx * evx + dz * evz) > 0;
    const sc = Math.abs(d - 220) + (ahead ? 500 : 0);
    if (sc < fbScore) { fbScore = sc; fallback = n; }
    if (!ahead && d >= minD && d <= maxD && (d >= 180 || outOfView(n.x, n.z))) cand.push(n);
  }
  const n = cand.length ? rpick(cand) : fallback;
  if (!n) return false;
  c.x = n.x; c.z = n.z; c.h = Math.atan2(e.z - n.z, e.x - n.x);
  c.v = 6; c.vx = 0; c.vz = 0; c.roll = 0;
  c.active = true; c.mode = 1; c.grp.visible = true;
  c.thinkT = 0; c.revT = 0; c.progT = 0; c.lx = c.x; c.lz = c.z; c.stuckN = 0; c.wx = e.x; c.wz = e.z;
  resolveStatic(c, c.T.rad, true);
  syncVeh(c);
  return true;
}
function addWanted(n) {
  const before = wanted;
  wanted = Math.min(5, wanted + (n || 1));
  if (wanted > before) toast('Wanted level ' + wanted, wanted >= 4 ? 'Police bikes and roadblocks are out for you.' : 'Police are coming. Stay clear of them for 20 seconds.', 'bad', 3.2);
  clearT = 0;
  Snd.blip('alert');
}
function updateCops(dt) {
  const e = ent(), ps = entSpeed(), pv = pl.vehicle;
  copNear = 1e9;
  const flash = Math.floor(gameT * 5) % 2 === 0;
  for (let i = 0; i < cops.length; i++) {
    const c = cops[i], want = i < wanted, T = c.T;
    if (!c.active) {
      if (!want) continue;
      c.spawnT -= dt;
      if (c.spawnT > 0) continue;
      if (!spawnCop(c, false)) { c.spawnT = 1; continue; }
    }
    const d = hyp(e.x - c.x, e.z - c.z);
    c.mode = want ? 1 : 0;
    let vt = 0, st = 0;
    if (c.mode === 0) {
      // chase is over: stop, then leave the scene once nobody is looking
      if (d > 230 || (d > 70 && outOfView(c.x, c.z))) { c.active = false; c.grp.visible = false; c.v = 0; c.vx = 0; c.vz = 0; continue; }
    } else {
      if (d < copNear) copNear = d;
      c.thinkT -= dt;
      if (c.thinkT <= 0) {
        c.thinkT = 0.35;
        if (d < 28 || segClear(c.x, c.z, e.x, e.z)) { c.wx = e.x + (e.vx || 0) * 0.35; c.wz = e.z + (e.vz || 0) * 0.35; }
        else { const n = nextHop(c.x, c.z, nearestNode(e.x, e.z).id); c.wx = n.x; c.wz = n.z; }
      }
      const maxV = Math.max(14, (pv ? pv.T.vmax : 13) * Math.min(1.0, 0.8 + 0.035 * wanted + (c.type === 'bike' ? 0.07 : 0)));   // always a little slower than the player's ride
      const diff = wrapAngle(Math.atan2(c.wz - c.z, c.wx - c.x) - c.h), ad = Math.abs(diff);
      vt = maxV * (ad > 1.0 ? 0.4 : (ad > 0.5 ? 0.7 : 1));
      if (d < 9) vt = Math.min(vt, ps + 3);
      if (d < 4.5) vt = 0;
      st = clamp(diff * 2.5, -1, 1);
      if (c.revT > 0) { c.revT -= dt; vt = -9; st = -st; }
      c.progT += dt;
      if (c.progT > 1.6) {
        c.progT = 0;
        const moved = hyp(c.x - c.lx, c.z - c.lz);
        c.lx = c.x; c.lz = c.z;
        if (moved < 2.5 && d > 10) { c.revT = 1.1; c.stuckN++; } else if (c.stuckN > 0) c.stuckN--;
      }
      if (c.stuckN >= 3 || d > 430) { c.stuckN = 0; if (spawnCop(c, true)) continue; }
    }
    c.v += clamp(vt - c.v, -34 * dt, 15 * dt);
    c.h = wrapAngle(c.h + st * 2.3 * clamp(Math.abs(c.v) / 7, 0, 1) * dt * (c.v >= 0 ? 1 : -1));
    c.vx = Math.cos(c.h) * c.v; c.vz = Math.sin(c.h) * c.v;
    const n = Math.max(1, Math.ceil(Math.abs(c.v) * dt / 0.7)), sdt = dt / n;
    for (let k = 0; k < n; k++) {
      if (stepCircle(c, c.vx * sdt, c.vz * sdt, T.rad, true)) c.v *= 0.94;
    }
    const ox = c.x, oz = c.z;
    if (pushFromVehicles(c, T.rad, c)) { c.v *= 0.9; resolveStatic(c, T.rad, true); if (unresolved) { c.x = ox; c.z = oz; } }
    if (!pv) {   // never drive over the player on foot
      const dx = c.x - pl.x, dz = c.z - pl.z, R = T.rad + PR, d2 = dx * dx + dz * dz;
      if (d2 < R * R && d2 > 1e-8) { const dd = Math.sqrt(d2); c.x = pl.x + dx / dd * R; c.z = pl.z + dz / dd * R; c.v *= 0.5; resolveStatic(c, T.rad, true); }
    }
    c.lr.visible = c.mode === 1 ? flash : true;
    c.lb.visible = c.mode === 1 ? !flash : true;
    syncVeh(c);
  }
}
function updateWanted(dt) {
  crashCd = Math.max(0, crashCd - dt);
  if (wanted <= 0) { clearT = 0; bustT = 0; return; }
  if (copNear < 45) clearT = 0; else clearT += dt * (calmT > 0 ? 1.5 : 1);
  if (clearT >= 20) {
    wanted--;
    clearT = 12;
    if (wanted > 0) toast('Wanted level down', 'Keep clear a little longer.', 'ok', 2.6);
    else toast('You lost the police', 'Back to free roam.', 'ok', 3);
    Snd.blip('ok');
    return;
  }
  bustGrace = Math.max(0, bustGrace - dt);
  if (copNear < 6.5 && entSpeed() < 2 && bustGrace <= 0 && !snatch) { bustT += dt; if (bustT > 2.5) busted(); }
  else bustT = Math.max(0, bustT - dt * 2);
}
