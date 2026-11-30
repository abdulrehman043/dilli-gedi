'use strict';

// =====================================================================
// 11. MISSIONS — each one a small state machine held in M (null = free roam)
// =====================================================================
const starters = [
  { type: 'fare',   x: 0,    z: 199, col: 0x35d07f, css: '#35d07f', label: 'F', name: 'Auto fares' },
  { type: 'parcel', x: -196, z: 0,   col: 0xff9a1f, css: '#ff9a1f', label: 'P', name: 'Parcel delivery' },
  { type: 'race',   x: 171,  z: 0,   col: 0xe04fd0, css: '#e04fd0', label: 'R', name: 'Outer circle race' }
];
const markerGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true);
markerGeo.translate(0, 0.5, 0);
for (const s of starters) {
  const mat = new THREE.MeshBasicMaterial({ color: s.col, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false });
  s.mesh = new THREE.Mesh(markerGeo, mat);
  s.mesh.scale.set(3.4, 3.2, 3.4);
  s.mesh.position.set(s.x, Y_ENT, s.z);
  scene.add(s.mesh);
  s.gem = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshBasicMaterial({ color: s.col }));
  s.gem.position.set(s.x, 5.4, s.z);
  s.gem.rotation.set(PI / 4, 0, PI / 4);
  scene.add(s.gem);
  s.armed = true;
}
const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
const beam = new THREE.Mesh(markerGeo, beamMat);
const beam2 = new THREE.Mesh(markerGeo, new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
beam.visible = false; beam2.visible = false;
scene.add(beam); scene.add(beam2);
const passenger = makeFigure(PRESETS[6]);
passenger.grp.visible = false;

let M = null, missionCd = 0, passengerT = 0;
function setTarget(x, z, r) { beam.visible = true; beam.position.set(x, Y_ENT, z); beam.scale.set(r, 46, r); }
function clearTargets() { beam.visible = false; beam2.visible = false; }
function placePassenger(x, z, h) {
  const t = { x, z };
  resolveStatic(t, 0.4, false);
  pushFromVehicles(t, 0.4, null);
  passenger.grp.position.set(t.x, Y_ENT, t.z);
  passenger.grp.rotation.y = -(h || 0);
  passenger.grp.visible = true;
}
function endMission(success, title, sub, pay, quiet) {
  if (!M) return;
  const type = M.type, old = M;
  M = null;
  if (old.monkey) old.monkey.hasParcel = false;
  jobCleanup(old);
  missionCd = 2.5;
  clearTargets();
  if (!(success && type === 'fare')) { passenger.grp.visible = false; passengerT = 0; }
  if (pay) money += pay;
  if (!quiet) { toast(title, sub, success ? 'ok' : 'bad', 4.2); Snd.blip(success ? 'win' : 'fail'); }
}
function cancelMission() { if (M) endMission(false, 'Job cancelled', 'Back to free roam.', 0, false); }
function showCheckpoint() {
  if (!M || M.type !== 'race') return;
  const c = M.cps[M.idx];
  setTarget(c.x, c.z, 12);
  const n = M.cps[M.idx + 1];
  if (n) { beam2.visible = true; beam2.position.set(n.x, Y_ENT, n.z); beam2.scale.set(12, 30, 12); } else beam2.visible = false;
}
function tryStart(s) {
  const v = pl.vehicle, e = ent();
  if (s.type === 'tow' || s.type === 'wedding' || s.type === 'food') { startExtraJob(s); return; }
  if (s.type === 'fare') {
    if (!v || v.type !== 'auto') { toast('Auto stand', 'Drive an auto-rickshaw into this marker to take fares.', 'info'); return; }
    const spot = randomRoadSpot(e.x, e.z, 150, 380);
    if (!spot) return;
    const d = hyp(spot.x - e.x, spot.z - e.z);
    M = { type: 'fare', stage: 0, veh: v, target: spot, t: d / 9 + 25, pay: 0 };
    setTarget(spot.x, spot.z, 7);
    placePassenger(spot.kx, spot.kz, 0);
    toast('Fare accepted', 'Pick up the passenger at the yellow beam.', 'info');
  } else if (s.type === 'parcel') {
    const spot = randomRoadSpot(e.x, e.z, 480, 950);
    if (!spot) return;
    const d = hyp(spot.x - e.x, spot.z - e.z);
    M = { type: 'parcel', target: spot, t: d / 8.5 + 35, pay: Math.round((150 + d * 0.3) / 10) * 10 };
    setTarget(spot.x, spot.z, 6);
    toast('Parcel collected', 'Deliver it across town before the timer ends.', 'info');
  } else {
    if (!v) { toast('Outer circle race', 'Bring any vehicle into this marker to race.', 'info'); return; }
    const a0 = Math.atan2(s.z, s.x), cps = [];
    for (let k = 1; k <= 8; k++) { const a = a0 + k * TAU / 8; cps.push({ x: 171 * Math.cos(a), z: 171 * Math.sin(a) }); }
    M = { type: 'race', veh: v, cps, idx: 0, t: 75, pay: 300, target: cps[0] };
    showCheckpoint();
    toast('Outer circle race', 'Clockwise through 8 checkpoints. Go!', 'info');
  }
  Snd.blip('start');
}
function updateMissions(dt) {
  const e = ent();
  if (passengerT > 0) { passengerT -= dt; if (passengerT <= 0) passenger.grp.visible = false; }
  for (const s of starters) {
    s.mesh.visible = !M; s.gem.visible = !M;
    if (!M) { s.gem.rotation.y += dt * 1.5; s.mesh.material.opacity = 0.32 + 0.12 * Math.sin(gameT * 3); }
  }
  if (!M) {
    missionCd = Math.max(0, missionCd - dt);
    for (const s of starters) {
      const inside = hyp(e.x - s.x, e.z - s.z) < 3.6;
      if (!inside) { s.armed = true; continue; }
      if (!s.armed || missionCd > 0) continue;
      s.armed = false;
      tryStart(s);
      if (M) break;
    }
    return;
  }
  beamMat.opacity = 0.3 + 0.12 * Math.sin(gameT * 5);
  M.t -= dt;
  const v = pl.vehicle;
  if (M.type === 'tow' || M.type === 'wedding' || M.type === 'food') { updateExtraJob(dt, v, e); return; }
  if (M.type === 'fare') {
    if (v !== M.veh) { endMission(false, 'Fare failed', 'You left the auto-rickshaw.', 0); return; }
    if (M.t <= 0) { endMission(false, 'Fare failed', M.stage === 0 ? 'The passenger gave up waiting.' : 'Too slow. The passenger got out without paying.', 0); return; }
    if (hyp(v.x - M.target.x, v.z - M.target.z) < 7 && hyp(v.vx, v.vz) < 6) {
      if (M.stage === 0) {
        const spot = randomRoadSpot(v.x, v.z, 220, 520);
        if (!spot) { endMission(false, 'Fare failed', 'No destination found.', 0); return; }
        const d = hyp(spot.x - v.x, spot.z - v.z);
        haggleFare(spot, d);       // the passenger names a price first
      } else {
        placePassenger(v.x - Math.sin(v.h) * (v.T.rad + 1.2), v.z + Math.cos(v.h) * (v.T.rad + 1.2), v.h);
        passengerT = 5;
        const pay = M.pay;
        endMission(true, 'Fare complete', 'You earned ₹' + pay + '.', pay);
      }
    }
  } else if (M.type === 'parcel') {
    if (M.t <= 0) { endMission(false, 'Delivery failed', 'The parcel arrived too late.', 0); return; }
    if (monkeyBusiness(e)) return;
    if (hyp(e.x - M.target.x, e.z - M.target.z) < 6) { const pay = M.pay; endMission(true, 'Parcel delivered', 'You earned ₹' + pay + '.', pay); }
  } else if (M.type === 'race') {
    if (v !== M.veh) { endMission(false, 'Race abandoned', 'You left your vehicle.', 0); return; }
    if (M.t <= 0) { endMission(false, 'Race lost', 'The clock ran out.', 0); return; }
    const c = M.cps[M.idx];
    if (hyp(v.x - c.x, v.z - c.z) < 13) {
      M.idx++;
      if (M.idx >= M.cps.length) {
        const left = Math.max(0, M.t), pay = M.pay + Math.round(left) * 6;
        endMission(true, 'Race won', left.toFixed(1) + ' seconds to spare. You earned ₹' + pay + '.', pay);
      } else { M.target = M.cps[M.idx]; showCheckpoint(); Snd.blip('cp'); }
    }
  }
}
