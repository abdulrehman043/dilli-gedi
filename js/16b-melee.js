'use strict';

// =====================================================================
// 11c. PLAYER MELEE: arcade punches and kicks, cartoony and bloodless.
//   C = punch, Shift + C = kick (more damage, slower). On foot only; the touch "Punch" button sends KeyC.
//   Peds stagger, fly back, fall over, get up and run off; three points of damage knock one out for 15 s (a punch is 1, a kick 2).
//   30% fight back (5 damage every 0.8 s). Bystanders stop and stare (stareAt in 20-dialogs.js). Half of the knocked-out peds drop a green note.
//   Police: hitting anyone within 40 m of a cop is +1 star, hitting a constable is +2. At 2 stars the constables on foot fight back.
//   Health is pl.hp (HUD bar beside the money). At 0: WASTED, respawn on the nearest road, 10% of your money gone, health back.
// Peds are driven from updatePeds() (12-people.js) while they have p.mel; constables (static people from 07-street-life.js)
// become live actors only once they are hit or provoked. Per-frame update: updateMelee(), called from 26-look.js.
// =====================================================================
pl.hp = pl.hpMax; pl.dead = 0; pl.hurtT = 0;
const M_REACH = 1.6, M_KICK_REACH = 1.9, M_ARC = 0.85, M_SCAN = 20;
let atk = null, atkCd = 0, crimeCd = 0, punchN = 0, hpShown = -1, footShown = true;
const melCops = [];                         // live constable actors (hit or provoked)
const hpFillEl = $('pHpFill'), hpBoxEl = $('pHp'), wastedEl = $('wasted');

document.body.classList.add('onfoot');       // touch buttons: Run and Punch on foot, Horn and Drift in a vehicle (css/style.css)
function healPlayer(n) { pl.hp = Math.min(pl.hpMax, pl.hp + n); }

// ---- the player's own attack ----
function meleeKey() {
  if (pl.vehicle || pl.dead > 0 || snatch || atk || atkCd > 0 || state !== STATE.PLAYING) return;
  const kick = kd('ShiftLeft') || kd('ShiftRight');
  atk = { t: 0, dur: kick ? 0.62 : 0.34, hitAt: kick ? 0.28 : 0.12, kick, did: false, arm: (punchN++ & 1) ? pl.fig.armL : pl.fig.armR };
  atkCd = kick ? 0.8 : 0.38;
  Snd.swish();
  charEvent('punchstart');                   // Faizu shouts a threat before the first hit of a fight
}
function angDiff(a, b) { return wrapAngle(a - b); }
function strikeTarget(kick) {
  const reach = kick ? M_KICK_REACH : M_REACH;
  let best = null, bs = 1e9;
  const consider = (o, x, z) => {
    const dx = x - pl.x, dz = z - pl.z;
    if (Math.abs(dx) > reach || Math.abs(dz) > reach) return;
    const d = hyp(dx, dz);
    if (d > reach) return;
    const ang = Math.abs(angDiff(Math.atan2(dz, dx), pl.h));
    if (d > 0.5 && ang > M_ARC) return;                 // must be in front of you
    const s = d + ang * 0.4;
    if (s < bs) { bs = s; best = o; }
  };
  for (let i = 0; i < peds.length; i++) {
    const p = peds[i];
    if (p.dog || Math.abs(p.x - pl.x) > M_SCAN || Math.abs(p.z - pl.z) > M_SCAN) continue;
    if (p.mel && p.mel.ko && p.mel.st === 'down') continue;     // already out cold
    consider(p, p.x, p.z);
  }
  for (const c of constables) {
    if (Math.abs(c[0] - pl.x) > M_SCAN || Math.abs(c[1] - pl.z) > M_SCAN) continue;
    const a = c.act;
    if (a && a.mel && a.mel.ko && a.mel.st === 'down') continue;
    consider(a || c, a ? a.x : c[0], a ? a.z : c[1]);
  }
  return best;
}
function copActorOf(c) {
  if (c.act) return c.act;
  const f = makeFigure(P_COP);
  f.grp.visible = false;
  return (c.act = { x: c[0], z: c[1], h: c[2], hx: c[0], hz: c[1], hh: c[2], cop: true, r: 0.4, fig: f, src: c, mel: null, ph: 0 });
}
function activateCop(a) {
  if (a.src.mesh) a.src.mesh.visible = false;      // swap the static statue for the live figure
  a.fig.grp.visible = true;
  if (melCops.indexOf(a) < 0) melCops.push(a);
}
function copWitness(x, z) {
  for (let i = 0; i < cops.length; i++) { const c = cops[i]; if (c.active && hyp(c.x - x, c.z - z) < 40) return true; }
  for (const s of constables) if (hyp(s[0] - x, s[1] - z) < 40) return true;
  return false;
}
function strike(kick) {
  let t = strikeTarget(kick);
  if (!t) return;
  if (Array.isArray(t)) { t = copActorOf(t); }
  meleeHit(t, kick);
}
function meleeHit(a, kick) {
  const power = (kick ? 2 : 1) * (pl.punch || 1) * (pl.rage > 0 ? 2 : 1) * (pl.blade && !kick ? 1.3 : 1), dx = a.x - pl.x, dz = a.z - pl.z, d = hyp(dx, dz) || 1;
  let m = a.mel;
  if (!m) {
    m = a.mel = { st: 'hit', t: 0, dmg: 0, vx: 0, vz: 0, fight: !a.cop && Math.random() < 0.3, atkT: 0.5, swing: 0, downT: 1, ko: false, dropped: false, sayCd: 0, stareCd: 0 };
    if (a.cop) activateCop(a);
    else if (a.runT > 0) { a.speed = a.baseSpeed || a.speed; a.runT = 0; }
  }
  m.dmg += power; m.st = 'hit'; m.t = 0;
  const sp = kick ? 8 : 5.2;
  m.vx = dx / d * sp; m.vz = dz / d * sp;
  a.h = Math.atan2(-dz, -dx);                                   // turns to face whoever hit them
  a.stareT = 0;
  if (m.dmg >= 3) {
    if (!m.ko) {
      m.ko = true;
      if (!a.cop && !m.dropped && Math.random() < 0.5) { m.dropped = true; dropCash(a.x + dx / d * 0.8, a.z + dz / d * 0.8, 10 * (1 + Math.floor(Math.random() * 5))); }
    }
    m.downT = 15;
  } else m.downT = 1.0;
  if (kick) Snd.kick(1); else Snd.punch(1);
  Snd.bonk();
  shake = Math.min(1, shake + (kick ? 0.12 : 0.06));
  if (m.sayCd <= 0) { m.sayCd = 2.4; gaaliSay(a.cop ? 'cop' : 'punch', a); }
  stareAt(a.x, a.z);
  charEvent('punch');
  // the law
  if (crimeCd <= 0) {
    if (a.cop) { crimeCd = 2.5; addWanted(2); }
    else if (copWitness(a.x, a.z)) { crimeCd = 2.5; addWanted(1); }
  }
}

// ---- Faizu's blade: a small silver blade in the punching hand while the punch lasts (cartoony, no blood) ----
const bladeM = [];
for (let i = 0; i < 2; i++) {
  const b = new THREE.Group();
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.008), new THREE.MeshBasicMaterial({ color: 0xdfe6ee }));
  bl.position.y = -0.1;
  const hd = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: 0x1a1a1c }));
  b.add(bl, hd); b.position.set(0.05, -0.54, 0); b.visible = false; bladeM.push(b);
}
pl.fig.armL.add(bladeM[0]); pl.fig.armR.add(bladeM[1]);

// ---- green notes dropped by knocked-out peds ----
const cashM = [];
for (let i = 0; i < 10; i++) {
  const n = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.012, 0.14), new THREE.MeshBasicMaterial({ color: 0x3fae4a }));
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.144), new THREE.MeshBasicMaterial({ color: 0xcfe9c3 }));
  n.add(band); n.visible = false; scene.add(n); cashM.push({ m: n, t: 0, v: 0 });
}
function dropCash(x, z, v) {
  let c = cashM[0];
  for (const k of cashM) { if (k.t <= 0) { c = k; break; } if (k.t < c.t) c = k; }
  c.t = 45; c.v = v; c.m.position.set(x, Y_ENT + 0.05, z); c.m.rotation.y = Math.random() * TAU; c.m.visible = true;
}
function updateCash(dt) {
  const e = ent();
  for (const c of cashM) {
    if (c.t <= 0) continue;
    c.t -= dt;
    if (c.t <= 0) { c.m.visible = false; continue; }
    c.m.position.y = Y_ENT + 0.09 + Math.sin(gameT * 4 + c.v) * 0.03; c.m.rotation.y += dt * 1.2;
    if (hyp(c.m.position.x - e.x, c.m.position.z - e.z) < 1.15) { c.t = 0; c.m.visible = false; money += c.v; Snd.blip('cp'); hintFlash('Picked up ₹' + c.v); }
  }
}

// ---- peds and constables that have been hit ----
function poseActor(a, tilt, armL, armR, leg) {
  const f = a.fig, g = f.grp;
  g.rotation.order = 'YXZ'; g.rotation.set(0, -a.h, tilt);
  g.position.set(a.x, Y_ENT + 0.17 * Math.sin(clamp(tilt, 0, PI / 2)), a.z);
  g.visible = true;
  f.armL.rotation.z = armL; f.armR.rotation.z = armR; f.legL.rotation.z = leg; f.legR.rotation.z = -leg;
}
function hurtPlayer(d) {
  if (pl.dead > 0) return;
  pl.hp -= d; pl.hurtT = 6;
  Snd.punch(0.8); Snd.ouch(); shake = Math.min(1, shake + 0.18); charEvent('hurt');
  if (pl.hp <= 0) { pl.hp = 0; startWasted(); }
}
function endMel(a, run) {                         // a ped rejoins its lane (running away along it if run)
  const lane = a.lane;
  lane.at(a.s, _pp);
  a.ox = a.x - _pp.x; a.oz = a.z - _pp.z;
  const o = hyp(a.ox, a.oz);
  if (o > 6.5) { a.ox *= 6.5 / o; a.oz *= 6.5 / o; }
  a.mel = null;
  if (run) {
    const tx = Math.cos(_pp.h), tz = Math.sin(_pp.h), away = (a.x - pl.x) * tx + (a.z - pl.z) * tz;
    a.baseSpeed = Math.abs(a.speed) || 1.4;
    a.speed = (away >= 0 ? 1 : -1) * 4.8; a.runT = 5;       // runs along its lane, whichever way is away from you
  }
}
function stepActor(a, dt) {
  const m = a.mel, f = a.fig, dP = hyp(pl.x - a.x, pl.z - a.z), toP = Math.atan2(pl.z - a.z, pl.x - a.x);
  m.t += dt; m.sayCd -= dt; m.stareCd -= dt;
  if (m.vx || m.vz) {
    a.x += m.vx * dt; a.z += m.vz * dt; resolveStatic(a, 0.35, false);
    const k = Math.exp(-5 * dt); m.vx *= k; m.vz *= k;
    if (hyp(m.vx, m.vz) < 0.1) { m.vx = 0; m.vz = 0; }
  }
  if (m.stareCd <= 0 && m.st !== 'return' && m.st !== 'home') { m.stareCd = 2.5; stareAt(a.x, a.z); }
  if (m.st === 'hit') {
    poseActor(a, 0.6 * Math.min(1, m.t / 0.25), 2.3, 2.3, 0);
    if (m.t >= 0.28) { m.st = 'down'; m.t = 0; }
  } else if (m.st === 'down') {
    poseActor(a, 0.6 + (PI / 2 - 0.6) * Math.min(1, m.t / 0.22), m.t < 0.3 ? 1.9 : 0.3, m.t < 0.3 ? 1.6 : 0.5, 0);      // arms flung up as they go over, then flop
    if (m.t >= m.downT) { m.st = 'getup'; m.t = 0; }
  } else if (m.st === 'getup') {
    const k = Math.min(1, m.t / 0.5);
    poseActor(a, (PI / 2) * (1 - k), 0.9 * (1 - k), 0.9 * (1 - k), 0);
    if (m.t >= 0.5) {
      m.t = 0;
      if (a.cop) m.st = wanted >= 2 ? 'fight' : 'home';
      else if (m.fight && !m.ko) { m.st = 'fight'; m.atkT = 0.5; }
      else { endMel(a, true); return; }
    }
  } else if (m.st === 'fight') {
    if (pl.vehicle || pl.dead > 0 || dP > 12 || (a.cop && wanted < 2)) { m.st = a.cop ? 'home' : 'return'; m.t = 0; return; }
    a.h = lerpAngle(a.h, toP, damp(12, dt));
    m.swing -= dt;
    let leg = 0, armA = 0.35, armB = -0.35;
    if (dP > 1.05) {
      const spd = a.cop ? 4.6 : 3.8;
      a.x += Math.cos(toP) * spd * dt; a.z += Math.sin(toP) * spd * dt; resolveStatic(a, 0.35, false);
      a.ph += dt * spd * 3.4; leg = Math.sin(a.ph) * f.swing; armA = -leg * 0.7; armB = leg * 0.7;
    } else {
      m.atkT -= dt;
      if (m.atkT <= 0) { m.atkT = a.cop ? 0.9 : 0.8; m.swing = 0.26; hurtPlayer(a.cop ? 8 : 5); }
    }
    poseActor(a, m.swing > 0 ? -0.2 : -0.06, m.swing > 0 ? 1.75 : armA, armB, leg);
  } else if (m.st === 'return') {                // a fighter gives up and walks back to its lane
    a.lane.at(a.s, _pp);
    const dx = _pp.x - a.x, dz = _pp.z - a.z, d = hyp(dx, dz);
    if (d < 1.2 || m.t > 9) { endMel(a, false); return; }
    a.h = lerpAngle(a.h, Math.atan2(dz, dx), damp(10, dt));
    a.x += dx / d * 3.2 * dt; a.z += dz / d * 3.2 * dt; resolveStatic(a, 0.35, false);
    a.ph += dt * 10; const sw = Math.sin(a.ph) * f.swing;
    poseActor(a, 0, -sw * 0.75, sw * 0.75, sw);
  } else if (m.st === 'home') {                  // a constable goes back to his post
    const dx = a.hx - a.x, dz = a.hz - a.z, d = hyp(dx, dz);
    if (d < 0.4 || m.t > 12) { a.mel = null; a.fig.grp.visible = false; a.x = a.hx; a.z = a.hz; if (a.src.mesh) a.src.mesh.visible = true; return; }
    a.h = lerpAngle(a.h, Math.atan2(dz, dx), damp(10, dt));
    a.x += dx / d * 3.2 * dt; a.z += dz / d * 3.2 * dt; resolveStatic(a, 0.35, false);
    a.ph += dt * 10; const sw = Math.sin(a.ph) * f.swing;
    poseActor(a, 0, -sw * 0.75, sw * 0.75, sw);
  }
}
// called for every ped from updatePeds(): true = the ped was fully handled here this frame
function meleeStepPed(p, dt) {
  if (p.mel) { stepActor(p, dt); return true; }
  p.runT -= dt;
  if (p.runT <= 0) { p.speed = p.baseSpeed || Math.abs(p.speed); p.runT = 0; }
  return false;
}

// ---- WASTED ----
function startWasted() {
  pl.dead = 3.4; pl.speed = 0; atk = null; charEvent('hurt');
  if (wastedEl) wastedEl.classList.add('on');
  Snd.blip('fail');
}
function finishWasted() {
  const lost = Math.floor(money * 0.1);
  money -= lost; pl.hp = pl.hpMax; pl.dead = 0; pl.hurtT = 0;
  if (wastedEl) wastedEl.classList.remove('on');
  respawn();
  hintFlash('You woke up on the nearest road' + (lost ? ' and ₹' + lost + ' is missing.' : '.'));
}

// ---- per frame (after updatePlayer, so the pose set there can be overridden) ----
function updateMelee(dt) {
  atkCd = Math.max(0, atkCd - dt); crimeCd = Math.max(0, crimeCd - dt); pl.hurtT = Math.max(0, pl.hurtT - dt);
  const f = pl.fig, foot = !pl.vehicle;
  if (foot !== footShown) { footShown = foot; document.body.classList.toggle('onfoot', foot); }
  if (pl.dead > 0) {
    pl.dead -= dt;
    const k = Math.min(1, (3.4 - pl.dead) / 0.35);
    f.grp.rotation.order = 'YXZ'; f.grp.rotation.set(0, -pl.h, (PI / 2) * k);
    f.grp.position.set(pl.x, Y_ENT + 0.17 * k, pl.z);
    f.armL.rotation.z = 1.5; f.armR.rotation.z = 1.4; f.legL.rotation.z = 0; f.legR.rotation.z = 0;
    if (pl.dead <= 0) finishWasted();
  } else {
    if (pl.hurtT <= 0 && pl.hp < pl.hpMax) pl.hp = Math.min(pl.hpMax, pl.hp + 1.1 * dt);     // slowly comes back
    if (atk && pl.vehicle) atk = null;
    if (atk) {
      atk.t += dt;
      const s = atk.t / atk.dur;
      if (!atk.did && atk.t >= atk.hitAt) { atk.did = true; strike(atk.kick); }
      if (atk.kick) {
        const up = s < 0.45 ? s / 0.45 : Math.max(0, 1 - (s - 0.45) / 0.55);
        f.legR.rotation.z = 1.45 * up;
        if (f.legR.shin) f.legR.shin.rotation.z = -0.35 * (1 - up);
        f.legL.rotation.z = -0.15 * up;
        f.grp.rotation.z = 0.2 * up;
        f.armL.rotation.z = -0.9 * up; f.armR.rotation.z = 0.7 * up;
        f.grp.position.x += Math.cos(pl.h) * 0.22 * up; f.grp.position.z += Math.sin(pl.h) * 0.22 * up;
      } else {
        const sw = s < 0.35 ? -0.5 + 2.3 * (s / 0.35) : (s < 0.6 ? 1.8 : 1.8 * (1 - (s - 0.6) / 0.4));
        atk.arm.rotation.z = sw;
        f.grp.rotation.z = -0.16 * Math.sin(clamp(s / 0.5, 0, 1) * PI);
        const lunge = Math.sin(clamp(s / 0.6, 0, 1) * PI) * 0.18;
        f.grp.position.x += Math.cos(pl.h) * lunge; f.grp.position.z += Math.sin(pl.h) * lunge;
      }
      if (atk.t >= atk.dur) atk = null;
    }
  }
  const showBlade = !!(pl.blade && atk && !atk.kick && pl.dead <= 0);
  bladeM[0].visible = showBlade && atk.arm === f.armL; bladeM[1].visible = showBlade && atk.arm === f.armR;
  for (let i = melCops.length - 1; i >= 0; i--) { const a = melCops[i]; if (a.mel) stepActor(a, dt); else melCops.splice(i, 1); }
  if (wanted >= 2 && !pl.vehicle && pl.dead <= 0) {            // constables on foot go for you once you have two stars
    for (const c of constables) {
      if (Math.abs(c[0] - pl.x) > 14 || Math.abs(c[1] - pl.z) > 14 || hyp(c[0] - pl.x, c[1] - pl.z) > 14) continue;
      const a = copActorOf(c);
      if (a.mel) continue;
      a.mel = { st: 'fight', t: 0, dmg: 0, vx: 0, vz: 0, fight: true, atkT: 0.6, swing: 0, downT: 1, ko: false, dropped: true, sayCd: 0, stareCd: 0 };
      activateCop(a); gaaliSay('cop', a);
    }
  }
  updateCash(dt);
  const hp = Math.round(pl.hp);
  if (hp !== hpShown) {
    hpShown = hp;
    if (hpFillEl) hpFillEl.style.width = Math.round(100 * hp / pl.hpMax) + '%';
    if (hpBoxEl) hpBoxEl.className = hp <= 0.3 * pl.hpMax ? 'low' : '';
  }
}
