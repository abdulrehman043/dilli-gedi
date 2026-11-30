'use strict';

// =====================================================================
// 9. TRAFFIC — fixed lanes; ring roads move by angle, loops by waypoints
// =====================================================================
const lanes = [], busLanes = [];
const LOFF = 3.3;
function loopLane(x0, x1, z0, z1, cw) {
  const e = cw ? LOFF : -LOFF;      // left-hand traffic: clockwise loops run on the outside
  const L = polyLane(roundedRect(x0 - e, x1 + e, z0 - e, z1 + e, 9, cw));
  lanes.push(L);
  return L;
}
function ringTrafficLane(r, dir) { const L = ringLane(r, dir); lanes.push(L); return L; }
const traffic = [];
const _lp = { x: 0, z: 0, h: 0 };
function trafficSpotOK(x, z, self, hidden) {
  for (let i = 0; i < allVehicles.length; i++) {
    const o = allVehicles[i];
    if (o === self || !o.active || o.placed === false) continue;
    const need = (o.kind === 'traffic' ? 16 : 9) + ((o.T.len > 6 || self.T.len > 6) ? 7 : 0);
    if (Math.abs(o.x - x) < need && Math.abs(o.z - z) < need) return false;
  }
  const e = ent();
  if (hyp(e.x - x, e.z - z) < 30) return false;
  if (hidden && !outOfView(x, z)) return false;
  return true;
}
function placeTraffic(v, hidden) {
  let L = v.lane, s = 0, ok = false;
  for (let t = 0; t < 30 && !ok; t++) {
    L = (hidden && v.type !== 'bus' && v.type !== 'truck' && !v.fixedLane) ? rpick(lanes) : v.lane;
    s = Math.random() * L.len;
    L.at(s, _lp);
    ok = trafficSpotOK(_lp.x, _lp.z, v, hidden);
  }
  if (!ok && hidden) return false;
  v.lane = L; v.s = s;
  L.at(s, _lp);
  v.x = _lp.x; v.z = _lp.z; v.h = _lp.h;
  v.cruise = v.baseCruise * (L.ring ? 0.8 : 1);
  v.speed = hidden ? v.cruise * 0.6 : 0;
  v.vx = Math.cos(v.h) * v.speed; v.vz = Math.sin(v.h) * v.speed;
  v.placed = true;
  syncVeh(v);
  return true;
}
let _tid = 0;
function addTraffic(lane, type, hidden) {
  let v;
  if (type === 'viplead') v = makeVehicle('police', 0xf2f2ee, 'traffic'); else if (type === 'vipcar') v = makeVehicle('car', 0xf2f2ee, 'traffic', 'vip'); else
  if (type === 'baraat') v = makeVehicle('baraat', 0, 'traffic'); else
  if (type === 'bus') v = makeVehicle('bus', rpick([0x2f8f4f, 0xc03a2b, 0x2f8f4f]), 'traffic');
  else if (type === 'truck') v = makeVehicle('truck', rpick([0xe07a2a, 0x2f6fb5, 0xc8322b]), 'traffic', Math.random() < 0.5 ? 'b' : undefined);
  else if (type === 'bike') { const k = Math.random(); v = makeVehicle('bike', rpick([0x25272b, 0xc8322b, 0x23408e, 0x6f747a]), 'traffic', k < 0.45 ? 'rider' : (k < 0.82 ? 'rider2' : 'rider3')); }
  else if (type === 'erick') v = makeVehicle('erick', rpick([0xc8322b, 0x2f6fb5, 0x2f8f4f, 0xe0b020]), 'traffic', 'driver');
  else if (type === 'rick') v = makeVehicle('rick', rpick([0x2f8f4f, 0x1f5fa8, 0xc9461f, 0x8a1f6b]), 'traffic', 'rider');
  else if (type === 'auto') v = makeVehicle('auto', 0, 'traffic', 'driver');
  else if (type === 'scooter') v = makeVehicle('scooter', rpick(CAR_COLS), 'traffic', Math.random() < 0.4 ? 'rider2' : 'rider');
  else if (Math.random() < 0.15) v = makeVehicle('car', 0x26282c, 'traffic', 'taxi');
  else { const k = Math.random(); v = makeVehicle('car', rpick(CAR_COLS), 'traffic', k < 0.28 ? 'suv' : (k < 0.68 ? 'hatch' : undefined)); }
  v.lane = lane; v.id = _tid++; v.s = 0; v.stuckT = 0; v.hitT = 0; v.honkT = 0; v.placed = false;
  v.fixedLane = !!lane.fixed;
  v.baseCruise = (type === 'baraat' ? 1.35 : type === 'rick' ? 4.6 : type === 'erick' ? 7.5 : type === 'truck' ? 9.5 : type === 'bike' ? 15 : type === 'bus' ? 10.5 : type === 'auto' ? 11 : type === 'scooter' ? 13.5 : 15) * (0.9 + Math.random() * 0.2);
  v.cruise = v.baseCruise;
  v.jumper = (type === 'bike' || type === 'scooter' || type === 'auto') && Math.random() < 0.5;
  traffic.push(v);
  if (!placeTraffic(v, !!hidden) && hidden) placeTraffic(v, false);
  return v;
}
(function () {
  const MIX = ['car', 'bike', 'auto', 'car', 'scooter', 'car', 'erick', 'car', 'bike', 'auto', 'car'];
  let mi = 0;
  function fill(L, n, types) {
    const m = IS_TOUCH ? Math.max(1, Math.round(n * 0.55)) : n;
    for (let i = 0; i < m; i++) addTraffic(L, types ? types[i % types.length] : MIX[(mi++) % MIX.length]);
  }
  // Connaught Place rings (inner and middle are one-way clockwise; the outer circle is two-way)
  const q = (i) => RING[i].w / 4;      // two lanes per ring, each in the middle of its half of the carriageway
  fill(ringTrafficLane(RING[0].c - q(0), 1), 2); fill(ringTrafficLane(RING[0].c + q(0), 1), 2);
  fill(ringTrafficLane(RING[1].c - q(1), 1), 2); fill(ringTrafficLane(RING[1].c + q(1), 1), 2);
  fill(ringTrafficLane(RING[2].c - 6, -1), 3); fill(ringTrafficLane(RING[2].c + 6, 1), 3);
  // grid loops (all on existing roads, none through the two roundabouts)
  const pcw = loopLane(-630, 630, -630, 630, true), pccw = loopLane(-630, 630, -630, 630, false);
  busLanes.push(pcw, pccw);
  fill(pcw, 5, ['bus', 'car', 'truck', 'car', 'bus']); fill(pccw, 4, ['bus', 'truck', 'auto', 'car']);
  fill(loopLane(-490, 210, -490, 210, true), 3);
  fill(loopLane(-210, 210, -210, 210, true), 2); fill(loopLane(-210, 210, -210, 210, false), 2);
  fill(loopLane(-350, 350, -350, 210, false), 3);
  fill(loopLane(-490, -210, 210, 630, true), 2);
  fill(loopLane(-490, 210, 420, 630, true), 2); fill(loopLane(-490, 210, 420, 630, false), 2);
  fill(loopLane(350, 630, -630, -210, true), 2);
  fill(loopLane(490, 630, 210, 630, false), 2);
  fill(loopLane(210, 350, -210, 0, true), 2); fill(loopLane(210, 350, 0, 210, true), 2);
  fill(loopLane(-210, 0, 210, 420, true), 2); fill(loopLane(0, 210, 210, 420, true), 2);
  // Chandni Chowk: cycle rickshaws and scooters shuttle up and down the bazaar
  const bazaar = polyLane(roundedRect(-1.9, 1.9, -478, -196, 1.6, true));
  bazaar.fixed = true;
  fill(bazaar, 9, ['rick', 'rick', 'scooter', 'rick', 'erick', 'rick', 'bike', 'rick', 'erick']);
  // wrong-side riders hugging the kerb against the flow (it would not be Delhi without them)
  const wrongA = polyLane(roundedRect(-635.9, 635.9, -635.9, 635.9, 9, false)); wrongA.fixed = true;
  fill(wrongA, 4, ['bike', 'scooter', 'bike', 'scooter']);
  const wrongB = polyLane(roundedRect(344.1, 635.9, -635.9, -204.1, 9, false)); wrongB.fixed = true;
  fill(wrongB, 2, ['bike', 'scooter']);
})();

const obst = [];
function updateTraffic(dt) {
  // things traffic must brake for: the player, parked vehicles, police, crossing pedestrians
  obst.length = 0;
  const pv = pl.vehicle;
  const pe = pv || pl;
  const playerR = pv ? pv.T.rad * 0.85 : 0.5, playerLen = pv ? pv.T.rad : 0.5;
  for (let i = 0; i < driveables.length; i++) if (!driveables[i].driven) obst.push(driveables[i]);
  for (let i = 0; i < cops.length; i++) if (cops[i].active) obst.push(cops[i]);
  for (let i = 0; i < roadblocks.length; i++) if (roadblocks[i].active) obst.push(roadblocks[i]);
  for (let i = 0; i < victims.length; i++) obst.push(victims[i]);
  for (let i = 0; i < peds.length; i++) if (peds[i].cross) obst.push(peds[i]);
  for (let i = 0; i < traffic.length; i++) {
    const v = traffic[i], T = v.T, L = v.lane;
    const fx = Math.cos(v.h), fz = Math.sin(v.h);
    const look = 7 + v.speed * 1.1 + T.len * 0.5;
    let free = 1e9, byPlayer = false;
    for (let j = 0; j < traffic.length; j++) {
      if (j === i) continue;
      const o = traffic[j];
      if (o.vip && !v.vip) {       // a VIP convoy coming up behind: pull over to the kerb
        const bx = v.x - o.x, bz = v.z - o.z, oc = Math.cos(o.h), os = Math.sin(o.h), bf = bx * oc + bz * os;
        if (bf > 0 && bf < 48 && Math.abs(-bx * os + bz * oc) < 4.2 && fx * oc + fz * os > 0.5) v.pullT = 1.2;
      }
      if (v.vip && !o.vip && o.side > 1.3) continue;         // the convoy sweeps past anyone who has pulled over
      if (o.lane === L) {
        let gap = o.s - v.s;
        if (gap < 0) gap += L.len;
        if (gap > L.len * 0.5) continue;                      // it is behind us
        gap -= (T.len + o.T.len) * 0.5;
        if (gap < free) free = gap;
      } else {
        const rx = o.x - v.x, rz = o.z - v.z;
        const f = rx * fx + rz * fz;
        if (f <= 0 || f > look) continue;
        if (Math.abs(-rx * fz + rz * fx) > (T.wid + o.T.wid) * 0.5 + 0.5) continue;
        const dot = fx * Math.cos(o.h) + fz * Math.sin(o.h);
        if (dot > 0.5 || (dot > -0.5 && v.id > o.id)) {       // follow, or give way at a crossing
          const g = f - (T.len + o.T.len) * 0.5;
          if (g < free) free = g;
        }
      }
    }
    for (let j = 0; j < obst.length; j++) {
      const o = obst[j];
      const rx = o.x - v.x, rz = o.z - v.z;
      const f = rx * fx + rz * fz;
      if (f <= 0 || f > look) continue;
      const orad = o.T ? o.T.wid * 0.5 : o.r, olen = o.T ? o.T.len * 0.5 : o.r;
      if (Math.abs(-rx * fz + rz * fx) > T.wid * 0.5 + orad + 0.3) continue;
      const g = f - T.len * 0.5 - olen;
      if (g < free) free = g;
    }
    {
      const rx = pe.x - v.x, rz = pe.z - v.z;
      const f = rx * fx + rz * fz;
      if (f > 0 && f <= look && Math.abs(-rx * fz + rz * fx) <= T.wid * 0.5 + playerR + 0.3) {
        const g = f - T.len * 0.5 - playerLen;
        if (g < free) { free = g; byPlayer = true; }
      }
    }
    const rs = redStop(v, fx, fz);
    v.atRed = rs < free;
    if (v.atRed) free = rs;
    let desired = v.cruise;
    if (v.pullT > 0) { v.pullT -= dt; desired = Math.min(desired, 3); }
    v.side += ((v.pullT > 0 ? 2.2 : 0) - v.side) * damp(3, dt);
    if (free < 2.2) desired = 0; else if (free < 1e8) desired = Math.min(desired, (free - 2.2) * 1.3);
    if (v.hitT > 0) { v.hitT -= dt; desired = 0; }
    if (v.speed < desired) v.speed = Math.min(desired, v.speed + T.aiAcc * dt);
    else v.speed = Math.max(desired, v.speed - 24 * dt);
    v.s += v.speed * dt;
    if (v.s >= L.len) v.s -= L.len;
    L.at(v.s, _lp);
    v.x = _lp.x; v.z = _lp.z;
    if (v.side > 0.01) { v.x += Math.sin(_lp.h) * v.side; v.z -= Math.cos(_lp.h) * v.side; }
    v.turn = wrapAngle(_lp.h - v.h);
    v.braking = desired < v.cruise * 0.7 && T.wid > 0.6;
    v.h = lerpAngle(v.h, _lp.h, damp(9, dt));
    v.vx = Math.cos(v.h) * v.speed; v.vz = Math.sin(v.h) * v.speed;
    // stuck for 5 seconds: respawn somewhere out of view
    if (v.speed < 0.4 && !v.atRed) {
      v.stuckT += dt;
      if (v.stuckT > 5) v.stuckT = placeTraffic(v, true) ? 0 : 4;
    } else v.stuckT = 0;
    // impatient honk at the player
    if (byPlayer && v.speed < 0.5) {
      v.honkT += dt;
      if (v.honkT > 1.6) { v.honkT = -5; Snd.honk(hyp(pe.x - v.x, pe.z - v.z)); }
    } else if (v.honkT > 0) v.honkT = 0; else if (v.honkT < 0) v.honkT = Math.min(0, v.honkT + dt);
    syncVeh(v);
  }
}
