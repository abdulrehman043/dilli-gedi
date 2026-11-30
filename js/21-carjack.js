'use strict';

// =====================================================================
// 17. SNATCHING OCCUPIED VEHICLES
// =====================================================================
const constables = staticPeople.filter((s) => s[3] === 'cop');
function distToVeh(v, x, z) {
  const n = vehCircles(v);
  let best = 1e9;
  for (let k = 0; k < n; k++) { const d = hyp(x - _vc[k * 2], z - _vc[k * 2 + 1]) - v.T.rad; if (d < best) best = d; }
  return best;
}
function nearestOccupied() {
  let best = null, bd = 2.9;
  for (const v of traffic) { if (v.type === 'baraat') continue; const d = distToVeh(v, pl.x, pl.z); if (d < bd) { bd = d; best = v; } }
  for (const c of cops) { if (!c.active) continue; const d = distToVeh(c, pl.x, pl.z); if (d < bd) { bd = d; best = c; } }
  return best;
}
function removeVehicle(v) {
  scene.remove(v.grp);
  let i = allVehicles.indexOf(v); if (i >= 0) allVehicles.splice(i, 1);
  i = driveables.indexOf(v); if (i >= 0) driveables.splice(i, 1);
  i = traffic.indexOf(v); if (i >= 0) traffic.splice(i, 1);
  v.active = false;
}
let snatch = null;
const victims = [], respawnQ = [];
function spawnVictim(v, P, mode) {
  const f = makeFigure(P), rx = -Math.sin(v.h), rz = Math.cos(v.h), side = v.T.wid / 2 + 0.55;
  const o = { fig: f, x: v.x + rx * side, z: v.z + rz * side, h: v.h + PI / 2, st: 'pulled', t: 0.85, mode, veh: v, hitT: 0, ph: 0, life: 26, called: false, punch: 0 };
  victims.push(o);
  return o;
}
function startSnatch(v) {
  if (snatch) return;
  const heavy = v.type === 'bus' || v.type === 'truck';
  v.hitT = 3;
  if (v.kind === 'cop') v.v = 0;
  if (heavy) {
    v.resist = (v.resist || 0) + 1;
    if (v.resist < 3) {       // bus and truck drivers shove back; it takes a few tries
      say(v, rpick(cleanLang ? ['Haath mat laga!', 'Chal hatt!', 'Neeche utar!'] : ['Haath mat laga, saale!', 'Chal hatt!', 'Neeche utar, abhi batata hoon!']), 2.2);
      Snd.thud(0.8); Snd.shout(0.9, 0.8);
      const dx = pl.x - v.x, dz = pl.z - v.z, d = hyp(dx, dz) || 1;
      stepCircle(pl, dx / d * 1.3, dz / d * 1.3, PR, false);
      pl.stam = Math.max(0, pl.stam - 20);
      hintFlash('The driver shoves you off. Try again (' + (3 - v.resist) + ' more).');
      return;
    }
  }
  snatch = { v, t: 0.8, heavy };
  pl.speed = 0;
  // the driver comes out of the door
  for (let i = v.body.children.length - 1; i >= 0; i--) if (v.body.children[i].isRider) v.body.remove(v.body.children[i]);
  const P = v.kind === 'cop' ? P_COP : rpick([PRESETS[0], PRESETS[1], PRESETS[4], PRESETS[13], PRESETS[5], PRESETS[14], PRESETS[21]]);
  const r = Math.random();
  const mode = (heavy || v.kind === 'cop') ? 'fight' : (r < 0.36 ? 'flee' : (r < 0.7 ? 'chase' : 'call'));
  snatch.victim = spawnVictim(v, P, mode);
  Snd.blip('door');
}
function finishSnatch() {
  const v = snatch.v, wasCop = v.kind === 'cop', vip = !!v.vip;
  snatch = null;
  if (wasCop) { const i = cops.indexOf(v); if (i >= 0) cops[i] = newCop(v.type === 'bike'); }
  else {
    const i = traffic.indexOf(v);
    if (i >= 0) traffic.splice(i, 1);
    if (v.lane && !v.vip) respawnQ.push({ t: 12, lane: v.lane, type: v.type });
  }
  v.lane = null; v.stolen = true; v.kind = 'player'; v.driven = true; v.vx = 0; v.vz = 0; v.speed = 0; v.side = 0; v.hitT = 0;
  if (driveables.indexOf(v) < 0) driveables.push(v);
  pl.vehicle = v;
  pl.fig.grp.visible = false;
  pl.sit = (v.type === 'scooter' || v.type === 'bike') ? pl.sitRide : (v.type === 'rick' ? pl.sitPedal : null);
  if (pl.sit) pl.sit.visible = true;
  attachWheels(v);
  // who saw it?
  let seen = false;
  for (const c of constables) if (hyp(c[0] - v.x, c[1] - v.z) < 32) { seen = true; break; }
  for (const c of cops) if (c.active && hyp(c.x - v.x, c.z - v.z) < 45) seen = true;
  if (wasCop || vip) { if (wanted < 3) { wanted = 2; addWanted(1); } else addWanted(1); toast(vip ? 'You took a VIP car' : 'You took a police vehicle', 'Every cop in Delhi wants a word.', 'bad', 3.4); }
  else if (seen) { addWanted(1); toast('A constable saw that', 'Wanted level up.', 'bad', 2.6); }
}
function updateSnatch(dt) {
  abuseCd = Math.max(0, abuseCd - dt);
  if (snatch) {
    const v = snatch.v;
    snatch.t -= dt;
    // reach in, both hands
    const f = pl.fig;
    pl.h = lerpAngle(pl.h, Math.atan2(v.z - pl.z, v.x - pl.x), damp(14, dt));
    f.grp.rotation.set(0, -pl.h, 0); f.grp.position.set(pl.x, Y_ENT, pl.z);
    f.armL.rotation.z = 1.35; f.armR.rotation.z = 1.35; f.legL.rotation.z = 0.25; f.legR.rotation.z = -0.25;
    if (snatch.t <= 0) finishSnatch();
  }
  for (let i = respawnQ.length - 1; i >= 0; i--) {
    const q = respawnQ[i];
    q.t -= dt;
    if (q.t <= 0) { respawnQ.splice(i, 1); if (traffic.length < 80) addTraffic(q.lane, q.type, true); }
  }
  // stolen vehicles left far behind are cleared away
  if ((frameN & 127) === 3) {
    for (let i = driveables.length - 1; i >= 0; i--) {
      const v = driveables[i];
      if (v.stolen && !v.driven && !v.keep && hyp(v.x - pl.x, v.z - pl.z) > 260) removeVehicle(v);
    }
  }
  const tgt = pl.vehicle || pl;
  for (let i = victims.length - 1; i >= 0; i--) {
    const o = victims[i], f = o.fig;
    o.life -= dt; o.t -= dt; o.punch = Math.max(0, o.punch - dt);
    let sp = 0, face = o.h, lean = 0, armR = null;
    if (o.st === 'pulled') {
      sp = 1.9; lean = Math.sin(o.t * 15) * 0.3;
      if (o.t <= 0) { o.st = o.mode; o.t = o.mode === 'call' ? 2.6 : (o.mode === 'flee' ? 7 : 12); shoutAt(o, true); }
    } else if (o.st === 'flee') {
      face = Math.atan2(o.z - tgt.z, o.x - tgt.x); sp = 6.4;
      if (o.t <= 0) o.life = 0;
    } else if (o.st === 'chase' || o.st === 'fight') {
      const d = distToVeh(o.veh, o.x, o.z);
      face = Math.atan2(o.veh.z - o.z, o.veh.x - o.x);
      if (d > 0.75) sp = o.st === 'fight' ? 8.3 : 7.3;
      else {
        o.hitT -= dt;
        if (o.hitT <= 0) {
          o.hitT = 0.6; o.punch = 0.3;
          Snd.thud(clamp(1 - hyp(o.x - tgt.x, o.z - tgt.z) / 30, 0.2, 1));
          damageVeh(o.veh, o.st === 'fight' ? 5 : 3);
          if (Math.random() < 0.3) shoutAt(o, true);
        }
      }
      if (o.punch > 0) armR = 1.6;
      if (o.t <= 0 || d > 48) { o.st = 'flee'; o.t = 4; }
    } else if (o.st === 'call') {
      face = Math.atan2(tgt.z - o.z, tgt.x - o.x); armR = 2.5;
      if (o.t <= 0) {
        if (!o.called) { o.called = true; o.t = 3; say(o, 'Hello, police? Meri gaadi le gaya!', 2.8); addWanted(1); toast('Police called', 'The driver has phoned the police.', 'bad', 2.6); }
        else { o.st = 'flee'; o.t = 5; }
      }
    }
    if (sp > 0) { stepCircle(o, Math.cos(face) * sp * dt, Math.sin(face) * sp * dt, 0.4, false); const bx = o.x, bz = o.z; if (pushFromVehicles(o, 0.4, null)) { resolveStatic(o, 0.4, false); if (unresolved) { o.x = bx; o.z = bz; } } }
    o.h = lerpAngle(o.h, face, damp(10, dt));
    o.ph += sp * dt * 2.3;
    const sw = sp > 0 ? Math.sin(o.ph) * 0.8 : 0;
    f.legL.rotation.z = sw; f.legR.rotation.z = -sw;
    f.armL.rotation.z = -sw; f.armR.rotation.z = armR === null ? sw : armR;
    f.grp.rotation.order = 'YXZ';
    f.grp.rotation.set(0, -o.h, lean);
    f.grp.position.set(o.x, Y_ENT, o.z);
    if (o.life <= 0 || hyp(o.x - tgt.x, o.z - tgt.z) > 120) { scene.remove(f.grp); victims.splice(i, 1); }
  }
}
