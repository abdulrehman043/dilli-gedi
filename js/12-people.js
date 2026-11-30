'use strict';

// =====================================================================
// 8. PEOPLE — player and pedestrians;  LANES shared by people and traffic
// =====================================================================
function ringLane(r, dir, cx, cz) {
  cx = cx || 0; cz = cz || 0;
  return {
    len: TAU * r, ring: true,
    at(s, o) { const a = dir * s / r; o.x = cx + r * Math.cos(a); o.z = cz + r * Math.sin(a); o.h = a + dir * PI / 2; }
  };
}
function polyLane(pts) {
  const n = pts.length, cum = [0];
  let len = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; len += hyp(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]); cum.push(len); }
  return {
    len, ring: false,
    at(s, o) {
      s = ((s % len) + len) % len;
      let lo = 0, hi = n - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid - 1; }
      const j = (lo + 1) % n, seg = cum[lo + 1] - cum[lo], t = seg > 1e-6 ? (s - cum[lo]) / seg : 0;
      const ax = pts[lo][0], az = pts[lo][1], bx = pts[j][0], bz = pts[j][1];
      o.x = ax + (bx - ax) * t; o.z = az + (bz - az) * t; o.h = Math.atan2(bz - az, bx - ax);
    }
  };
}
function rectPts(x0, x1, z0, z1, cw) { const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; if (!cw) c.reverse(); return c; }
function roundedRect(x0, x1, z0, z1, R, cw) {
  const c = rectPts(x0, x1, z0, z1, cw), pts = [];
  for (let i = 0; i < 4; i++) {
    const P = c[i], A = c[(i + 3) % 4], B = c[(i + 1) % 4];
    const la = Math.max(1e-6, hyp(P[0] - A[0], P[1] - A[1])), lb = Math.max(1e-6, hyp(B[0] - P[0], B[1] - P[1]));
    const p0 = [P[0] - (P[0] - A[0]) / la * R, P[1] - (P[1] - A[1]) / la * R];
    const p2 = [P[0] + (B[0] - P[0]) / lb * R, P[1] + (B[1] - P[1]) / lb * R];
    for (let k = 0; k <= 4; k++) {
      const t = k / 4, u = 1 - t;
      pts.push([u * u * p0[0] + 2 * u * t * P[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * P[1] + t * t * p2[1]]);
    }
  }
  return pts;
}

// ---- player ----
const SPAWN = { x: 7.5, z: 196, h: -PI / 2 };
const PR = 0.5;
const pl = {
  x: SPAWN.x, z: SPAWN.z, h: SPAWN.h, speed: 0, vx: 0, vz: 0, phase: 0, vehicle: null,
  fig: makeFigure(P_PLAYER), sit: null
};
(function () {
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.02, 10), new THREE.MeshBasicMaterial({ color: 0x2b2d31 }));
  sh.position.y = 0.03;
  addKnees(pl.fig);        // the player gets bending knees for a smoother walk and run
  sh.visible = !SHADOWS;
  pl.fig.grp.add(sh);
  pl.shadow = sh;
  pl.sitRide = new THREE.Mesh(posedFigure(P_PLAYER, 'ride'), matPeople);
  pl.sitPedal = new THREE.Mesh(posedFigure(P_PLAYER, 'pedal'), matPeople);
  for (const m of [pl.sitRide, pl.sitPedal]) { m.visible = false; m.castShadow = SHADOWS; m.rotation.order = 'YXZ'; scene.add(m); }
})();
function ent() { return pl.vehicle || pl; }
function entSpeed() { const v = pl.vehicle; return v ? hyp(v.vx, v.vz) : Math.abs(pl.speed); }

// ---- pedestrians ----
const peds = [];
function makePed(lane, cross) {
  const f = makeFigure(rpick(PRESETS));
  const sc = (f.P.small || 1) * (0.94 + Math.random() * 0.1);
  f.grp.scale.set(sc, sc, sc);
  peds.push({ fig: f, lane, s: Math.random() * lane.len, speed: 1.2 + Math.random() * 0.8, phase: Math.random() * 6, ox: 0, oz: 0, x: 0, z: 0, h: 0, cross: !!cross, r: 0.4, isPlayer: false, len: 0.4 });
}
(function () {
  const K = IS_TOUCH ? 0.5 : 1;
  function pair(mk, n, cross) {
    const a = mk(true), b = mk(false), m = Math.max(1, Math.round(n * K));
    for (let i = 0; i < m; i++) makePed(i % 2 ? a : b, cross);
  }
  for (const d of [[cpEdge(0, -1) - 1.6, 2], [cpEdge(0, 1) + 3, 3], [cpEdge(1, -1) - 2.5, 2], [cpEdge(1, 1) + 2.5, 2], [cpEdge(2, -1) - 2.5, 3], [184, 2]]) pair((cw) => ringLane(d[0], cw ? 1 : -1), d[1], false);
  pair((cw) => polyLane(rectPts(-5, 5, -481, -193, cw)), 14, true);          // old-city bazaar
  pair((cw) => polyLane(rectPts(-7.5, 7.5, 190, 405, cw)), 10, true);         // market street
  pair((cw) => ringLane(30, cw ? 1 : -1, ARCH.x, ARCH.z), 4, false);         // arch plaza
  pair((cw) => polyLane(rectPts(-200, 200, 374, 405.5, cw)), 4, true);       // avenue lawn
  pair((cw) => polyLane(rectPts(-300, 300, -538, -506, cw)), 4, false);      // fort forecourt
  // people who cross wherever they like, traffic or no traffic
  const jay = [[-120, -210, 0], [120, 210, 0], [280, -210, 0], [-280, 210, 0], [-350, -100, 1], [350, 100, 1], [-490, 120, 1], [490, -300, 1], [-70, 420, 0], [150, 420, 0]];
  jay.forEach((j, i) => {
    if (IS_TOUCH && i % 2) return;
    const L = polyLane(j[2] ? rectPts(j[0] - 9.2, j[0] + 9.2, j[1] - 0.8, j[1] + 0.8, i % 2 === 0) : rectPts(j[0] - 0.8, j[0] + 0.8, j[1] - 9.2, j[1] + 9.2, i % 2 === 0));
    makePed(L, true);
  });
  // stray dogs trotting about
  const dogLanes = [polyLane(rectPts(-300, 300, -540, -507, true)), polyLane(rectPts(-200, 200, 376, 404, false)), ringLane(184.6, 1), polyLane(rectPts(-341.5, -218.5, -201.5, -8.5, true)), ringLane(33, -1, ARCH.x, ARCH.z)];
  dogLanes.forEach((L, i) => {
    const f = makeDog();
    peds.push({ dog: true, fig: f, lane: L, s: Math.random() * L.len, speed: 1.5 + Math.random() * 0.9, phase: 0, ox: 0, oz: 0, x: 0, z: 0, h: 0, cross: false, r: 0.4, isPlayer: false, len: 0.4 });
  });
  const blocks = [[-350, -210, -210, 0], [-350, -210, 0, 210], [210, 350, -210, 0], [210, 350, 0, 210],
    [-350, -210, -350, -210], [210, 350, -350, -210], [-490, -350, -210, 0], [-490, -350, 0, 210]];
  blocks.forEach((b, i) => { if (IS_TOUCH && i % 2) return; makePed(polyLane(rectPts(b[0] + 8.5, b[1] - 8.5, b[2] + 8.5, b[3] - 8.5, i % 2 === 0)), false); });
})();
const _pp = { x: 0, z: 0, h: 0 };
function updatePeds(dt) {
  const e = ent();
  for (let i = 0; i < peds.length; i++) {
    const p = peds[i];
    if ((p.mel || p.runT > 0) && meleeStepPed(p, dt)) continue;     // hit by the player (16b-melee.js)
    const staring = p.stareT > 0;
    if (staring) p.stareT -= dt; else p.s += p.speed * dt;
    if (p.s >= p.lane.len) p.s -= p.lane.len; else if (p.s < 0) p.s += p.lane.len;
    p.lane.at(p.s, _pp);
    const bx = _pp.x, bz = _pp.z;
    const near = Math.abs(bx - e.x) < 150 && Math.abs(bz - e.z) < 150;
    let tx = 0, tz = 0;
    if (near) {
      // step away from moving vehicles
      const px = bx + p.ox, pz = bz + p.oz;
      for (let j = 0; j < allVehicles.length; j++) {
        const v = allVehicles[j];
        if (!v.active) continue;
        const sp2 = v.vx * v.vx + v.vz * v.vz;
        if (sp2 < 1) continue;
        const dx = px - v.x, dz = pz - v.z, need = v.T.rad + (v.T.colOff ? 3.5 : 0) + 3.2;
        const d2 = dx * dx + dz * dz;
        if (d2 > need * need) continue;
        const sp = Math.sqrt(sp2), ux = v.vx / sp, uz = v.vz / sp;
        const side = (-uz * dx + ux * dz) >= 0 ? 1 : -1;
        const k = clamp((need - Math.sqrt(d2)) / 3.2, 0, 1) * 3.2;
        tx += -uz * side * k; tz += ux * side * k;
        if (v === pl.vehicle && k > 1.5 && sp2 > 60 && !p.dog) shoutAt(p);       // nearly run over
      }
    }
    const f = damp((tx !== 0 || tz !== 0) ? 9 : 2.5, dt);
    if (p.dog) {         // dogs run back to their beat at a trot; while chasing, updateDogs steers them
      if (!(p.chaseT > 0)) { const o0 = hyp(p.ox, p.oz); if (o0 > 0.01) { const stp = Math.min(o0, 5.5 * dt); p.ox -= p.ox / o0 * stp; p.oz -= p.oz / o0 * stp; } }
    } else { p.ox += (tx - p.ox) * f; p.oz += (tz - p.oz) * f; }
    const ol = hyp(p.ox, p.oz), cap = p.dog ? 48 : 7;
    if (ol > cap) { p.ox *= cap / ol; p.oz *= cap / ol; }
    p.x = bx + p.ox; p.z = bz + p.oz;
    if (near) {
      const hv = pushFromVehicles(p, 0.4, null);       // pedestrians can never be hit
      if (hv || ol > 0.02) { resolveStatic(p, 0.35, false); p.ox = p.x - bx; p.oz = p.z - bz; }
    }
    p.h = lerpAngle(p.h, staring ? Math.atan2(p.sz - p.z, p.sx - p.x) : ((p.chaseT > 0 && p.ch !== undefined) ? p.ch : _pp.h + (p.speed < 0 ? PI : 0)), damp(8, dt));
    const g = p.fig.grp;
    g.visible = Math.abs(p.x - camera.position.x) < 240 && Math.abs(p.z - camera.position.z) < 240;
    if (g.visible) {
      p.phase += p.speed * dt * 3.4;
      const sw = staring ? 0 : Math.sin(p.phase) * p.fig.swing;
      p.fig.legL.rotation.z = sw; p.fig.legR.rotation.z = -sw;
      p.fig.armL.rotation.z = -sw * 0.75; p.fig.armR.rotation.z = staring && p.film ? 1.75 : sw * 0.75;     // a few hold up a phone and film
      g.position.set(p.x, Y_ENT + Math.abs(Math.cos(p.phase)) * 0.025, p.z);
      g.rotation.y = -p.h;
    }
  }
}
