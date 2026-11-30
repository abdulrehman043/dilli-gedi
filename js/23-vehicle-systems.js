'use strict';

// =====================================================================
// 19. VEHICLE SYSTEMS — damage, petrol, wheels, lights, smoke, skid marks, services
// =====================================================================
let camView = 0, vipNear = 1e9;
pl.stam = 100; pl.boost = 0;
const scuffGeo = new THREE.BoxGeometry(0.55, 0.3, 0.03), scuffMat = new THREE.MeshLambertMaterial({ color: 0x2a2c30 });
const crackMat = new THREE.MeshBasicMaterial({ map: TEX.crack, transparent: true, depthWrite: false, side: THREE.DoubleSide });
function isMotor(v) { return !v.T.silent && v.type !== 'erick'; }
function powerFactor(v) {
  if (v.hp <= 0) return 0;
  if (isMotor(v) && v.fuel <= 0) return 0;
  return v.hp < 30 ? 0.62 : 1;
}
function damageVeh(v, amt) {
  if (!v || !(amt > 0) || v.type === 'baraat') return;
  const before = v.hp;
  v.hp = Math.max(0, v.hp - amt);
  if (amt > 3.5 && v.scuffs < 6 && v.type !== 'rick' && v.type !== 'scooter' && v.type !== 'bike') {      // a fresh dent
    const s = new THREE.Mesh(scuffGeo, scuffMat), side = Math.random() < 0.5 ? 1 : -1;
    s.position.set((Math.random() - 0.5) * v.T.len * 0.7, 0.55 + Math.random() * 0.3, side * (v.T.wid / 2 + 0.02));
    s.rotation.z = (Math.random() - 0.5) * 0.6; s.isScuff = true;
    v.body.add(s); v.scuffs++;
  }
  const ws = v.body.geometry.userData ? v.body.geometry.userData.ws : null;
  if (before >= 45 && v.hp < 45 && ws && !v.crack) {              // cracked windscreen
    const dx = ws[2] - ws[0], dy = ws[3] - ws[1], l = hyp(dx, dy) || 1, nx = dy / l * 0.02, ny = -dx / l * 0.02, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([ws[0] + nx, ws[1] + ny, -ws[4] * 0.92, ws[0] + nx, ws[1] + ny, ws[4] * 0.92, ws[2] + nx, ws[3] + ny, ws[4] * 0.88, ws[2] + nx, ws[3] + ny, -ws[4] * 0.88], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    v.crack = new THREE.Mesh(g, crackMat); v.body.add(v.crack);
  }
  if (v === pl.vehicle) {
    v.bob = -0.07;
    if (before > 0 && v.hp <= 0) toast('Broken down', 'The engine has died. Find a mechanic (M on the map) or take another vehicle.', 'bad', 4.5);
  }
}
function repairVeh(v) {
  v.hp = 100; v.scuffs = 0;
  for (let i = v.body.children.length - 1; i >= 0; i--) if (v.body.children[i].isScuff) v.body.remove(v.body.children[i]);
  if (v.crack) { v.body.remove(v.crack); v.crack = null; }
}
// ---- separate spinning, steering wheels for the vehicle you are driving ----
const wheelGeo = (function () {
  const g = new GB();
  g.cylZ(0, 0, 0, 1, 1, 12, 0x141517); g.cylZ(0, 0, 0, 0.6, 1.06, 8, 0xb4b9bf);
  g.box(0, 0, 0, 1.1, 0.16, 1.1, 0x6f747a); g.box(0, 0, 0, 0.16, 1.1, 1.1, 0x6f747a);
  g.cylZ(0, 0, 0, 0.18, 1.14, 6, 0x4a4d52);
  return g.build();
})();
function attachWheels(v) {
  const spec = WSPEC[v.type + ':' + (v.opt || '')];
  if (!spec || !spec.length || v.wheels) return;
  v.body.geometry = vehGeo(v.type, v.col, v.opt, true);
  v.wheels = spec.map((s) => {
    const m = new THREE.Mesh(wheelGeo, matVeh);
    m.scale.set(s[2], s[2], s[3]); m.position.set(s[0], s[2], s[1]);
    m.rotation.order = 'YXZ'; m.castShadow = SHADOWS; m.r = s[2]; m.front = s[0] > 0.3;
    v.grp.add(m);
    return m;
  });
}
function detachWheels(v) {
  if (!v.wheels) return;
  for (const m of v.wheels) v.grp.remove(m);
  v.wheels = null;
  v.body.geometry = vehGeo(v.type, v.col, v.opt, false);
}
// ---- particles: exhaust, tyre dust, engine smoke ----
const FXN = 420;
const fxP = { pos: new Float32Array(FXN * 3), col: new Float32Array(FXN * 4), size: new Float32Array(FXN), vel: new Float32Array(FXN * 3), life: new Float32Array(FXN), max: new Float32Array(FXN), grow: new Float32Array(FXN), a0: new Float32Array(FXN), next: 0 };
const fxGeo = new THREE.BufferGeometry();
fxGeo.setAttribute('position', new THREE.BufferAttribute(fxP.pos, 3));
fxGeo.setAttribute('pcol', new THREE.BufferAttribute(fxP.col, 4));
fxGeo.setAttribute('psize', new THREE.BufferAttribute(fxP.size, 1));
const fxMat = new THREE.ShaderMaterial({
  uniforms: { uScale: { value: 500 } }, transparent: true, depthWrite: false,
  vertexShader: 'attribute vec4 pcol; attribute float psize; uniform float uScale; varying vec4 vC; void main(){ vC = pcol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = psize * uScale / max(0.2, -mv.z); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'varying vec4 vC; void main(){ float d = length(gl_PointCoord - vec2(0.5)); if (d > 0.5) discard; gl_FragColor = vec4(vC.rgb, vC.a * smoothstep(0.5, 0.12, d)); }'
});
const fxMesh = new THREE.Points(fxGeo, fxMat);
fxMesh.frustumCulled = false; fxMesh.renderOrder = 5;
scene.add(fxMesh);
function emit(x, y, z, vx, vy, vz, life, size, grow, r, g, b, a) {
  const i = fxP.next; fxP.next = (i + 1) % FXN;
  fxP.pos[i * 3] = x; fxP.pos[i * 3 + 1] = y; fxP.pos[i * 3 + 2] = z;
  fxP.vel[i * 3] = vx; fxP.vel[i * 3 + 1] = vy; fxP.vel[i * 3 + 2] = vz;
  fxP.life[i] = life; fxP.max[i] = life; fxP.size[i] = size; fxP.grow[i] = grow; fxP.a0[i] = a;
  fxP.col[i * 4] = r; fxP.col[i * 4 + 1] = g; fxP.col[i * 4 + 2] = b; fxP.col[i * 4 + 3] = a;
}
function updateFX(dt) {
  fxMat.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * PI / 360));
  for (let i = 0; i < FXN; i++) {
    if (fxP.life[i] <= 0) continue;
    fxP.life[i] -= dt;
    if (fxP.life[i] <= 0) { fxP.size[i] = 0; fxP.col[i * 4 + 3] = 0; continue; }
    fxP.pos[i * 3] += fxP.vel[i * 3] * dt; fxP.pos[i * 3 + 1] += fxP.vel[i * 3 + 1] * dt; fxP.pos[i * 3 + 2] += fxP.vel[i * 3 + 2] * dt;
    fxP.size[i] += fxP.grow[i] * dt;
    fxP.col[i * 4 + 3] = fxP.a0[i] * fxP.life[i] / fxP.max[i];
  }
  fxGeo.attributes.position.needsUpdate = true; fxGeo.attributes.pcol.needsUpdate = true; fxGeo.attributes.psize.needsUpdate = true;
}
// ---- skid marks ----
const SKN = 240;
const skid = (function () {
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-PI / 2);
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x0b0b0c, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), SKN);
  _dummy.position.set(0, -5, 0); _dummy.rotation.set(0, 0, 0); _dummy.scale.set(0.001, 1, 0.001); _dummy.updateMatrix();
  for (let i = 0; i < SKN; i++) m.setMatrixAt(i, _dummy.matrix);
  m.frustumCulled = false; scene.add(m);
  return { mesh: m, next: 0, lx: 0, lz: 0 };
})();
function layMark(x, z, h, len) {
  _dummy.position.set(x, Y_MARK + 0.035, z); _dummy.rotation.set(0, -h, 0); _dummy.scale.set(len, 1, 0.24); _dummy.updateMatrix();
  skid.mesh.setMatrixAt(skid.next, _dummy.matrix); skid.next = (skid.next + 1) % SKN;
  skid.mesh.instanceMatrix.needsUpdate = true;
}
// ---- brake lights and indicators (two instanced sets for the whole city) ----
const brakeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff2414 }), 90);
const blinkMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffa000 }), 60);
brakeMesh.frustumCulled = false; blinkMesh.frustumCulled = false; brakeMesh.count = 0; blinkMesh.count = 0;
scene.add(brakeMesh); scene.add(blinkMesh);
function updateVehicleLights() {
  let nb = 0, nk = 0;
  const cx = camera.position.x, cz = camera.position.z, blinkOn = Math.floor(gameT * 2.6) % 2 === 0;
  for (let i = 0; i < allVehicles.length; i++) {
    const v = allVehicles[i];
    if (!v.active || v.type === 'baraat' || v.type === 'rick') continue;
    if (Math.abs(v.x - cx) > 150 || Math.abs(v.z - cz) > 150) continue;
    const fx = Math.cos(v.h), fz = Math.sin(v.h), hl = v.T.len / 2, y = Y_ENT + v.T.hlY + 0.08;
    if (v.braking && nb < 90) {
      _dummy.position.set(v.x - fx * (hl + 0.03), y, v.z - fz * (hl + 0.03)); _dummy.rotation.set(0, -v.h, 0); _dummy.scale.set(0.07, 0.13, v.T.wid * 0.82); _dummy.updateMatrix();
      brakeMesh.setMatrixAt(nb++, _dummy.matrix);
    }
    if (blinkOn && v.kind === 'traffic' && Math.abs(v.turn || 0) > 0.07 && nk < 59 && v.T.wid > 1) {
      const sg = v.turn > 0 ? 1 : -1, rx = -fz * sg * v.T.wid * 0.46, rz = fx * sg * v.T.wid * 0.46;
      for (const e of [hl, -hl]) {
        _dummy.position.set(v.x + fx * e + rx, y - 0.05, v.z + fz * e + rz); _dummy.rotation.set(0, -v.h, 0); _dummy.scale.set(0.12, 0.13, 0.18); _dummy.updateMatrix();
        blinkMesh.setMatrixAt(nk++, _dummy.matrix);
      }
    }
  }
  brakeMesh.count = nb; blinkMesh.count = nk;
  brakeMesh.instanceMatrix.needsUpdate = true; blinkMesh.instanceMatrix.needsUpdate = true;
}
// ---- called every frame for the vehicle being driven ----
let fxT = 0, fuelWarned = false;
function vehicleFrame(v, dt, up, dn, hb, steer, fwd, lat) {
  const T = v.T, fx = Math.cos(v.h), fz = Math.sin(v.h), sp = Math.abs(fwd), motor = isMotor(v);
  if (motor) {
    v.fuel = Math.max(0, v.fuel - dt * ((up || dn) ? 0.5 : 0.07));
    if (v.fuel <= 0 && !fuelWarned) { fuelWarned = true; toast('Out of petrol', 'Find a pump (P on the map) next time. For now, take another vehicle.', 'bad', 4); }
    if (v.fuel > 5) fuelWarned = false;
  }
  v.braking = (dn && fwd > 0.5) || hb;
  const two = v.type === 'bike' || v.type === 'scooter';
  const pt = (up && fwd >= 0 && powerFactor(v) > 0 ? 0.028 : (v.braking && sp > 2 ? -0.04 : 0)) * (two ? 0.5 : 1);
  v.pitch += (pt - v.pitch) * damp(6, dt);
  v.bob += (0 - v.bob) * damp(7, dt);
  if (v.wheels) {
    for (const w of v.wheels) {
      w.rotation.z -= fwd * dt / w.r;
      if (w.front) w.rotation.y += (-steer * 0.5 * (1 - 0.55 * clamp(sp / T.vmax, 0, 1)) - w.rotation.y) * damp(10, dt);
    }
  }
  fxT -= dt;
  if (fxT <= 0) {
    fxT = 0.07;
    const rx = v.x - fx * (T.len / 2 + 0.1), rz = v.z - fz * (T.len / 2 + 0.1);
    if (motor && v.fuel > 0 && v.hp > 0) emit(rx - fz * 0.3, 0.4, rz + fx * 0.3, -fx * 1.2 + (Math.random() - 0.5), 0.5, -fz * 1.2 + (Math.random() - 0.5), 0.7, 0.25, 0.9, 0.45, 0.45, 0.47, up ? 0.3 : 0.14);
    if (v.hp < 60) { const k = v.hp < 30 ? 0.16 : 0.62; emit(v.x + fx * T.len * 0.3, 1.0, v.z + fz * T.len * 0.3, (Math.random() - 0.5) * 0.6, 1.6, (Math.random() - 0.5) * 0.6, 1.5, 0.4, 1.3, k, k, k, v.hp < 30 ? 0.6 : 0.4); }
    if (sp > 13) emit(rx, 0.25, rz, (Math.random() - 0.5) * 1.5, 0.5, (Math.random() - 0.5) * 1.5, 0.9, 0.5, 1.6, 0.62, 0.55, 0.44, 0.16 + 0.1 * rainDust());
  }
  if (((hb && sp > 6) || Math.abs(lat) > 4.5) && T.wid > 0.6) {
    const d = hyp(v.x - skid.lx, v.z - skid.lz);
    if (d > 0.55) {
      skid.lx = v.x; skid.lz = v.z;
      const va = Math.atan2(v.vz, v.vx), bx = v.x - fx * T.len * 0.3, bz = v.z - fz * T.len * 0.3, w = T.wid * 0.4;
      layMark(bx - fz * w, bz + fx * w, va, Math.min(1.6, d + 0.25)); if (T.wid > 1) layMark(bx + fz * w, bz - fx * w, va, Math.min(1.6, d + 0.25));
      if (Math.random() < 0.4) emit(bx, 0.3, bz, 0, 0.7, 0, 0.8, 0.5, 1.4, 0.8, 0.8, 0.8, 0.22);
    }
  }
}
function rainDust() { return rainWet > 0.3 ? -1 : 1; }

// ---- services: petrol pumps, mechanics, metro stops ----
const svcMarks = [];
for (const s of services) {
  if (s.type === 'police') continue;
  const m = new THREE.Mesh(markerGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(s.col), transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  m.scale.set(s.r, s.type === 'metro' ? 2.6 : 1.4, s.r); m.position.set(s.x, Y_ENT, s.z);
  scene.add(m); s.mesh = m; s.armed = true; svcMarks.push(m);
}
let fuelDue = 0, fixT = 0;
function updateServices(dt) {
  const v = pl.vehicle, e = v || pl;
  for (const s of services) {
    if (s.type === 'police') continue;
    const d = hyp(e.x - s.x, e.z - s.z);
    if (s.type === 'fuel') {
      if (v && d < s.r && hyp(v.vx, v.vz) < 2 && isMotor(v) && v.fuel < 99.5) {
        const amt = Math.min(100 - v.fuel, 26 * dt), cost = amt * 1.5;
        if (money >= 1) {
          v.fuel += amt; fuelDue += cost;
          if (fuelDue >= 1) { const r = Math.floor(fuelDue); money = Math.max(0, money - r); fuelDue -= r; }
          hintMsg = 'Filling up: ' + Math.round(v.fuel) + '%'; hintT = 0.3;
          if ((frameN & 15) === 0) Snd.tone(180 + v.fuel * 2, 0.05, 'sine', 0.04);
        } else hintFlash('No money for petrol');
      }
    } else if (s.type === 'fix') {
      if (v && d < s.r && hyp(v.vx, v.vz) < 1.5 && v.hp < 97 && fixT >= 0) {
        fixT += dt;
        hintMsg = 'Mechanic is looking at it...'; hintT = 0.3;
        if (fixT > 1.3) {
          const cost = 30 + Math.round((100 - v.hp) * 1.4);
          if (money >= cost) { money -= cost; repairVeh(v); toast('Jugaad ho gaya!', 'Tape, wire and a hammer: fixed for ₹' + cost + '.', 'ok', 3.4); Snd.blip('ok'); fixT = 0; }
          else { hintFlash('The mechanic wants ₹' + cost + '. You are short.'); fixT = -4; }
        }
      } else if (fixT < 0) fixT = Math.min(0, fixT + dt); else if (!(v && d < s.r)) { /* other mechanics leave the timer alone */ }
    } else if (s.type === 'metro') {
      const inside = !v && d < s.r;
      if (!inside) { s.armed = true; continue; }
      if (!s.armed) continue;
      s.armed = false;
      metroDialog(s.stop);
    }
  }
}
function metroDialog(from) {
  const btns = [];
  for (const m of METRO_STOPS) {
    if (m === from) continue;
    btns.push({ label: m.name + ' (₹20)', fn: () => {
      if (money < 20) { dialog.text = 'A token costs ₹20. You do not have it.'; dlg.text.textContent = dialog.text; return; }
      money -= 20; closeDialog();
      pl.x = m.x + 2.6; pl.z = m.z; pl.speed = 0; tod = (tod + 0.25) % 24; camSnap = true;
      for (const s of services) if (s.stop === m) s.armed = false;
      const fd = $('fade'); if (fd) { fd.classList.remove('go'); void fd.offsetWidth; fd.classList.add('go'); }
      toast(m.name, 'Mind the gap. You rode the metro for ₹20.', 'info', 3); Snd.blip('start');
    } });
  }
  btns.push({ label: 'Stay here', fn: closeDialog });
  openDialog({ title: from.name + ' metro', text: 'Where to?', buttons: btns });
}
// ---- street food: chai, golgappa and juice top up your sprint ----
function nearStall() {
  let best = null, bd = 2.9;
  for (const s of stallSpots) { const d = hyp(s[0] - pl.x, s[1] - pl.z); if (d < bd) { bd = d; best = s; } }
  return best;
}
function useStall() {
  const s = nearStall();
  if (!s) return;
  if (s[2] === 'Momos') { momoMenu(s); return; }     // momo cart menu (23d-momos.js)
  if (s[2] === 'Chai') { chaiMenu(s); return; }      // chai or loose sutta (23c-sutta.js)
  if (money < s[3]) { hintFlash(s[2] + ' costs ₹' + s[3] + '. You are short.'); return; }
  money -= s[3]; healPlayer(15);
  if (s[2] === 'Juice' && drinkHalf()) { pl.stam = clamp(pl.stam + 50, 0, 100); pl.boost = Math.max(pl.boost, 12); }      // Faizu gets half from drinks
  else { pl.stam = 100; pl.boost = 25; }
  hintFlash(s[2] + ': ₹' + s[3] + '. You feel ready to run.');
  charEvent('stallBought', s[2]);
  Snd.blip('ok');
}
