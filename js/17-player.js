'use strict';

// =====================================================================
// 12. PLAYER — input, walking, driving, enter/exit, respawn
// =====================================================================
const keys = Object.create(null);
function kd(c) { return keys[c] === true; }
function clearKeys() { for (const k in keys) keys[k] = false; }
window.addEventListener('keydown', (ev) => {
  const c = ev.code;
  const onButton = ev.target && ev.target.tagName === 'BUTTON';
  if ((c === 'ArrowUp' || c === 'ArrowDown' || c === 'ArrowLeft' || c === 'ArrowRight' || c === 'Space') && !onButton) ev.preventDefault();
  if (ev.repeat) return;
  keys[c] = true;
  onAction(c);
});
window.addEventListener('keyup', (ev) => { keys[ev.code] = false; });
window.addEventListener('blur', clearKeys);
function onAction(c) {
  if (state === STATE.MENU) { if (c === 'Enter') startGame(); return; }
  if (dialog) { const k = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8'].indexOf(c); if (k >= 0 && dialog.buttons[k]) dialog.buttons[k].fn(); else if (c === 'ArrowLeft') dlgStep(-1); else if (c === 'ArrowRight') dlgStep(1); return; }
  if (c === 'KeyP' || c === 'Escape') { togglePause(); return; }
  if (c === 'KeyM') { toggleMap(); return; }
  if (c === 'KeyF') { toggleSmog(); return; }
  if (c === 'KeyG') { toggleQuality(); return; }
  if (c === 'KeyV') { camView = (camView + 1) % 4; if (camView === 3 && pl.vehicle) camView = 0; hintFlash(['Camera: chase', 'Camera: far', 'Camera: bonnet', 'Camera: selfie (see your face)'][camView]); return; }
  if (c === 'KeyQ') { nextRadio(); return; }
  if (state !== STATE.PLAYING) return;
  if (pl.dead > 0) return;
  if (c === 'KeyH') { gaaliHorn(); charEvent('honk'); return; }
  if (c === 'KeyC') { meleeKey(); return; }
  if (c === 'KeyE') enterExit();
  else if (c === 'KeyR') respawn();
  else if (c === 'KeyX') cancelMission();
}

function onCrash(o, impact, sp0) {
  Snd.crash(clamp(impact / 22, 0.25, 1));
  shake = Math.min(1, shake + impact / 25);
  if (o.kind === 'traffic') o.hitT = 1.6;
  if (o.kind === 'traffic') shoutAt(o);
  charEvent('crash');
  if (pl.vehicle) damageVeh(pl.vehicle, impact * 0.7);
  if ((o.kind === 'traffic' || o.kind === 'cop') && sp0 > 4 && crashCd <= 0) { crashCd = 2.5; addWanted(); }
}

function updateOnFoot(dt) {
  const up = kd('KeyW') || kd('ArrowUp'), dn = kd('KeyS') || kd('ArrowDown');
  const lf = kd('KeyA') || kd('ArrowLeft'), rt = kd('KeyD') || kd('ArrowRight');
  const sprint = (kd('ShiftLeft') || kd('ShiftRight')) && pl.stam > 1;
  pl.boost = Math.max(0, pl.boost - dt);
  pl.stam = clamp(pl.stam + (sprint && up && !dn ? -(pl.boost > 0 ? 3 : 15) * (pl.staminaRate || 1) : 7) * dt, 0, 100);
  pl.h = wrapAngle(pl.h + ((rt ? 1 : 0) - (lf ? 1 : 0)) * 2.7 * dt);
  let target = 0;
  if (up && !dn) target = sprint ? 10 : 5.2; else if (dn && !up) target = -2.8;
  if (pl.runBoost > 0) target *= 1.35;           // Faizu: "bhaag Faizu" (12b-characters.js)
  pl.speed += clamp(target - pl.speed, -40 * dt, 30 * dt);
  pl.vx = Math.cos(pl.h) * pl.speed; pl.vz = Math.sin(pl.h) * pl.speed;
  stepCircle(pl, pl.vx * dt, pl.vz * dt, PR, false);
  const bx = pl.x, bz = pl.z;
  if (pushFromVehicles(pl, PR, null)) { resolveStatic(pl, PR, false); if (unresolved) { pl.x = bx; pl.z = bz; } }
  // pose
  const f = pl.fig, a = Math.abs(pl.speed);
  pl.phase += a * dt * 1.9;
  const amp = clamp(a / 5, 0, 1) * (a > 7 ? 0.95 : 0.65), sw = Math.sin(pl.phase) * amp;
  f.legL.rotation.z = sw; f.legR.rotation.z = -sw;
  if (f.knees) { const kb = amp * (a > 7 ? 1.5 : 1.1); f.legL.shin.rotation.z = -Math.max(0, -Math.sin(pl.phase - 0.9)) * kb; f.legR.shin.rotation.z = -Math.max(0, Math.sin(pl.phase - 0.9)) * kb; }
  const run = a > 7 ? 1 : 0;
  f.armL.rotation.z = -sw * (0.8 + run * 0.4); f.armR.rotation.z = sw * (0.8 + run * 0.4);
  f.grp.rotation.order = 'YXZ';
  f.grp.rotation.set(0, -pl.h, -run * 0.12 * clamp(a / 10, 0, 1));          // lean into a sprint
  f.grp.position.set(pl.x, Y_ENT + Math.abs(Math.cos(pl.phase)) * 0.035 * clamp(a / 5, 0, 1), pl.z);
}

function updateDriving(v, dt) {
  const T = v.T;
  const up = kd('KeyW') || kd('ArrowUp'), dn = kd('KeyS') || kd('ArrowDown');
  const lf = kd('KeyA') || kd('ArrowLeft'), rt = kd('KeyD') || kd('ArrowRight'), hb = kd('Space');
  const steer = (rt ? 1 : 0) - (lf ? 1 : 0), pf = powerFactor(v);
  let fx = Math.cos(v.h), fz = Math.sin(v.h);
  const f0 = v.vx * fx + v.vz * fz, a0 = Math.abs(f0), sp0 = hyp(v.vx, v.vz);
  // speed-sensitive steering: little at a crawl, less again near top speed
  let yaw = steer * T.yaw * clamp(a0 / 5, 0, 1) * (1 - 0.55 * clamp(a0 / T.vmax, 0, 1)) * (f0 >= 0 ? 1 : -1);
  if (hb && a0 > 4) yaw *= 1.35;
  v.h = wrapAngle(v.h + yaw * dt);
  fx = Math.cos(v.h); fz = Math.sin(v.h);
  let fwd = v.vx * fx + v.vz * fz, lat = -v.vx * fz + v.vz * fx;
  if (up && !dn) {
    if (fwd < -0.5) fwd += T.brake * dt;
    else fwd += T.accel * pf * Math.max(0, 1 - Math.max(0, fwd) / T.vmax) * dt;
  } else if (dn && !up) {
    if (fwd > 0.5) fwd -= T.brake * dt;
    else fwd -= T.accel * 0.6 * pf * Math.max(0, 1 + fwd / T.rev) * dt;
  } else {
    const dec = (Math.abs(fwd) * T.drag + 1.5) * dt;
    fwd = Math.abs(fwd) <= dec ? 0 : fwd - Math.sign(fwd) * dec;
  }
  if (hb) {   // handbrake: scrub speed and let the tail slide
    const dec = T.brake * 0.5 * dt;
    fwd = Math.abs(fwd) <= dec ? 0 : fwd - Math.sign(fwd) * dec;
  }
  lat *= Math.exp(-(hb ? T.drift : T.grip) * dt);
  v.vx = fx * fwd - fz * lat; v.vz = fz * fwd + fx * lat;
  // move in small steps so nothing can tunnel through a wall
  const sp = hyp(v.vx, v.vz), n = Math.max(1, Math.ceil(sp * dt / 0.7)), sdt = dt / n;
  let wall = 0;
  for (let i = 0; i < n; i++) {
    const res = stepCircle(v, v.vx * sdt, v.vz * sdt, T.rad, true);
    if (res) {
      const vn = v.vx * hitN.x + v.vz * hitN.z;
      if (vn < 0) { v.vx -= vn * hitN.x * 1.25; v.vz -= vn * hitN.z * 1.25; if (-vn > wall) wall = -vn; }
      if (res === 2) { v.vx *= 0.5; v.vz *= 0.5; }      // wedged: the move was cancelled
    }
  }
  const ox = v.x, oz = v.z;
  const o = pushFromVehicles(v, T.rad, v);
  if (o) {
    const rvn = (v.vx - (o.vx || 0)) * vhit.x + (v.vz - (o.vz || 0)) * vhit.z;
    if (rvn < 0) {
      v.vx -= rvn * vhit.x * 1.3; v.vz -= rvn * vhit.z * 1.3;
      if (-rvn > 5) onCrash(o, -rvn, sp0);
    }
    resolveStatic(v, T.rad, true);
    if (unresolved) { v.x = ox; v.z = oz; }
  }
  if (wall > 8) { Snd.crash(clamp(wall / 26, 0.2, 0.9)); shake = Math.min(1, shake + wall / 40); damageVeh(v, (wall - 7) * 1.1); }
  const vmaxAbs = T.vmax * 1.15, s2 = hyp(v.vx, v.vz);
  if (s2 > vmaxAbs) { v.vx *= vmaxAbs / s2; v.vz *= vmaxAbs / s2; }
  v.speed = v.vx * fx + v.vz * fz;
  const turn = yaw * a0;
  const rollT = (v.type === 'scooter' || v.type === 'bike') ? clamp(turn * 0.012, -0.5, 0.5) : clamp(-turn * (v.type === 'auto' ? 0.004 : 0.0025), -0.14, 0.14);
  v.roll += (rollT - v.roll) * damp(8, dt);
  v.throttle = (up || dn) && pf > 0 ? 1 : 0;
  vehicleFrame(v, dt, up, dn, hb, steer, fwd, lat);
  syncVeh(v);
  // the rider stays visible on a scooter or a cycle rickshaw
  if (pl.sit) {
    const off = v.type === 'rick' ? 0.18 : (v.type === 'bike' ? (v.triple ? -0.08 : -0.22) : -0.48), up = v.type === 'rick' ? 0.1 : 0;
    pl.sit.rotation.set(v.roll, -v.h, 0);
    pl.sit.position.set(v.x + fx * off, Y_ENT + up, v.z + fz * off);
  }
  pl.x = v.x; pl.z = v.z; pl.h = v.h;
}

function nearestDriveable() {
  let best = null, bd = 2.7;
  for (const v of driveables) {
    const d = hyp(v.x - pl.x, v.z - pl.z) - v.T.rad;
    if (d < bd) { bd = d; best = v; }
  }
  return best;
}
function spotFree(t) {
  const x0 = t.x, z0 = t.z;
  if (resolveStatic(t, PR, false) || pushFromVehicles(t, PR, null)) { t.x = x0; t.z = z0; return false; }
  return true;
}
function enterExit() {
  if (pl.vehicle) {
    const v = pl.vehicle;
    if (hyp(v.vx, v.vz) > 5) { hintFlash('Slow down before getting out'); return; }
    const fx = Math.cos(v.h), fz = Math.sin(v.h), rx = -fz, rz = fx, d = v.T.rad + PR + 0.35;
    const cand = [[rx, rz], [-rx, -rz], [-fx, -fz], [fx, fz], [rx - fx, rz - fz], [-rx - fx, -rz - fz], [rx + fx, rz + fz], [-rx + fx, -rz + fz]];
    const t = { x: v.x, z: v.z };
    let done = false;
    for (let rad = d; rad <= d + 3.1 && !done; rad += 1.5) {
      for (const c of cand) {
        const l = hyp(c[0], c[1]);
        t.x = v.x + c[0] / l * rad; t.z = v.z + c[1] / l * rad;
        if (spotFree(t)) { done = true; break; }
      }
    }
    if (!done) {   // boxed in: take the first side and push out of whatever is there
      t.x = v.x + rx * d; t.z = v.z + rz * d;
      for (let i = 0; i < 4; i++) { pushFromVehicles(t, PR, null); resolveStatic(t, PR, false); }
    }
    detachWheels(v);
    v.driven = false; v.kind = 'parked'; v.vx = 0; v.vz = 0; v.speed = 0; v.roll = 0; v.throttle = 0;
    syncVeh(v);
    pl.vehicle = null;
    pl.x = t.x; pl.z = t.z; pl.h = v.h; pl.speed = 0; pl.vx = 0; pl.vz = 0;
    pl.fig.grp.visible = true;
    pl.shadow.visible = !sun.castShadow;
    if (pl.sit) { pl.sit.visible = false; pl.sit = null; }
    Snd.blip('door');
  } else {
    const v = nearShop(1.5) ? null : nearestDriveable();      // standing at a shop spot: the shop wins over a parked vehicle
    if (!v) { const o = nearestOccupied(); if (o) startSnatch(o); else if (!useShop()) useStall(); return; }
    pl.vehicle = v;
    attachWheels(v);
    v.driven = true; v.kind = 'player';
    pl.speed = 0; pl.vx = 0; pl.vz = 0;
    pl.fig.grp.visible = false;
    pl.sit = (v.type === 'scooter' || v.type === 'bike') ? pl.sitRide : (v.type === 'rick' ? pl.sitPedal : null);
    if (pl.sit) pl.sit.visible = true;
    Snd.blip('door');
  }
}
const _rp = { x: 0, z: 0, h: 0 };
function respawn() {
  const e = ent();
  nearestRoadPoint(e.x, e.z, _rp);
  const v = pl.vehicle;
  if (v) {
    v.x = _rp.x; v.z = _rp.z; v.h = _rp.h; v.vx = 0; v.vz = 0; v.speed = 0; v.roll = 0;
    for (let i = 0; i < 3; i++) { pushFromVehicles(v, v.T.rad, v); resolveStatic(v, v.T.rad, true); }
    syncVeh(v);
    pl.x = v.x; pl.z = v.z; pl.h = v.h;
  } else {
    pl.x = _rp.x; pl.z = _rp.z; pl.h = _rp.h; pl.speed = 0;
    for (let i = 0; i < 3; i++) { pushFromVehicles(pl, PR, null); resolveStatic(pl, PR, false); }
  }
  camSnap = true;
  hintFlash('Respawned on the nearest road');
}
function updatePlayer(dt) {
  if (snatch || pl.dead > 0) return;      // busy pulling a driver out, or WASTED (16b-melee.js)
  // safety net: never let a bad number survive a frame
  const e = ent();
  if (!isFinite(e.x) || !isFinite(e.z) || !isFinite(e.h) || (pl.vehicle && (!isFinite(e.vx) || !isFinite(e.vz)))) {
    e.x = SPAWN.x; e.z = SPAWN.z; e.h = SPAWN.h; e.vx = 0; e.vz = 0; e.speed = 0;
    respawn();
  }
  if (pl.vehicle) updateDriving(pl.vehicle, dt); else updateOnFoot(dt);
  // the fare-stand auto returns home when abandoned far away and out of sight
  if (!fareAuto.driven && !M) {
    const dh = hyp(fareAuto.x - fareAuto.home.x, fareAuto.z - fareAuto.home.z);
    if (dh > 60 && hyp(fareAuto.x - pl.x, fareAuto.z - pl.z) > 200 && hyp(fareAuto.home.x - pl.x, fareAuto.home.z - pl.z) > 120) {
      fareAuto.x = fareAuto.home.x; fareAuto.z = fareAuto.home.z; fareAuto.h = fareAuto.home.h;
      syncVeh(fareAuto);
    }
  }
}
