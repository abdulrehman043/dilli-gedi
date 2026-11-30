'use strict';

// =====================================================================
// 11b. STREET SCUFFLES — an argument that turns into a shoving match, with a crowd
// =====================================================================
const fight = { st: 0, t: 20, T: 0, x: 0, z: 0, h: 0, sep: 0.62, a: makeFigure(PRESETS[3]), b: makeFigure(PRESETS[13]), on: [], lastHit: 0 };
fight.a.grp.visible = false; fight.b.grp.visible = false;
for (const i of [0, 6, 2, 11, 8, 5]) {
  const m = new THREE.Mesh(posedFigure(PRESETS[i], 'stand'), matPeople);
  m.visible = false; scene.add(m); fight.on.push(m);
}
const _fp = { x: 0, z: 0, h: 0 };
function startFight() {
  const e = ent(), fx = Math.cos(e.h), fz = Math.sin(e.h);
  for (let tr = 0; tr < 10; tr++) {
    const d = 15 + Math.random() * 22, side = (Math.random() - 0.5) * 16;
    nearestRoadPoint(e.x + fx * d - fz * side, e.z + fz * d + fx * side, _fp);
    const off = 8.0 * (Math.random() < 0.5 ? -1 : 1);
    const p = { x: _fp.x - Math.sin(_fp.h) * off, z: _fp.z + Math.cos(_fp.h) * off };
    resolveStatic(p, 1.4, false);
    const dd = hyp(p.x - e.x, p.z - e.z);
    if (pointBlocked(p.x, p.z, 0.9) || dd < 9 || dd > 55 || roadAt(p.x, p.z, -1.5)) continue;
    fight.x = p.x; fight.z = p.z; fight.h = Math.random() * TAU; fight.T = 0;
    let k = 0;
    for (const m of fight.on) {
      const a = fight.h + PI / 2 + (k - 2.5) * 0.62 + (Math.random() - 0.5) * 0.2, r = 2.5 + Math.random() * 0.9;
      const ox = p.x + Math.cos(a) * r, oz = p.z + Math.sin(a) * r;
      m.visible = !pointBlocked(ox, oz, 0.45);
      m.position.set(ox, Y_ENT, oz); m.rotation.y = -(a + PI);
      k++;
    }
    fight.a.grp.visible = true; fight.b.grp.visible = true;
    return true;
  }
  return false;
}
function poseFighter(f, x, z, h, lean, armF, armB, step) {
  f.grp.rotation.order = 'YXZ';
  f.grp.rotation.set(0, -h, -lean);
  f.grp.position.set(x, Y_ENT, z);
  f.armR.rotation.z = armF; f.armL.rotation.z = armB;
  f.legL.rotation.z = step; f.legR.rotation.z = -step;
}
function updateFight(dt) {
  const F = fight, e = ent();
  if (F.st === 0) {
    F.t -= dt;
    if (F.t <= 0) { if (startFight()) { F.st = 1; F.t = 5; hintFlash('An argument is breaking out nearby'); } else F.t = 6; }
    return;
  }
  F.T += dt; F.t -= dt;
  const cx = Math.cos(F.h), cz = Math.sin(F.h), dist = hyp(e.x - F.x, e.z - F.z);
  // anyone driving at them, or wandering far away, ends it
  if (F.st < 3 && ((pl.vehicle && dist < 5.5 && entSpeed() > 3) || dist > 90)) { F.st = 3; F.t = 3; }
  if (F.st === 1) {            // shouting and finger-pointing
    const g = Math.sin(F.T * 8);
    poseFighter(F.a, F.x - cx * 0.75, F.z - cz * 0.75, F.h, 0.08, 1.1 + g * 0.35, 0.2, Math.sin(F.T * 5) * 0.12);
    poseFighter(F.b, F.x + cx * 0.75, F.z + cz * 0.75, F.h + PI, 0.08, 0.3, 1.0 - g * 0.35, -Math.sin(F.T * 5) * 0.12);
    if (F.t <= 0) { F.st = 2; F.t = 13; }
  } else if (F.st === 2) {     // shoving and wild swings
    const ph = F.T * 4.2, sw = Math.sin(ph), aHits = sw > 0.55, bHits = sw < -0.55;
    const sway = Math.sin(F.T * 1.3) * 0.5, sep = 0.56 + (aHits || bHits ? -0.06 : 0.05);
    const mx = F.x + cx * sway, mz = F.z + cz * sway;
    poseFighter(F.a, mx - cx * (sep + (bHits ? 0.16 : 0)), mz - cz * (sep + (bHits ? 0.16 : 0)), F.h, aHits ? 0.22 : (bHits ? -0.16 : 0.1), aHits ? 1.55 : 0.7, aHits ? 0.3 : 0.9, Math.sin(F.T * 7) * 0.3);
    poseFighter(F.b, mx + cx * (sep + (aHits ? 0.16 : 0)), mz + cz * (sep + (aHits ? 0.16 : 0)), F.h + PI, bHits ? 0.22 : (aHits ? -0.16 : 0.1), bHits ? 1.55 : 0.7, bHits ? 0.3 : 0.9, -Math.sin(F.T * 7) * 0.3);
    const beat = Math.floor(ph / PI);
    if (beat !== F.lastHit) { F.lastHit = beat; if (dist < 40) Snd.thud(clamp(1 - dist / 40, 0, 1)); }
    if (F.t <= 0) { F.st = 3; F.t = 3.5; }
  } else {                     // pulled apart: both stalk off in opposite directions
    const g = 3.5 - Math.max(0, F.t), d = 0.8 + g * 1.6, st = Math.sin(F.T * 9) * 0.5;
    poseFighter(F.a, F.x - cx * d, F.z - cz * d, F.h + PI, 0.05, -st, st, st);
    poseFighter(F.b, F.x + cx * d, F.z + cz * d, F.h, 0.05, st, -st, -st);
    if (F.t <= 0) {
      F.st = 0; F.t = 30 + Math.random() * 40;
      F.a.grp.visible = false; F.b.grp.visible = false;
      for (const m of F.on) m.visible = false;
    }
  }
}
