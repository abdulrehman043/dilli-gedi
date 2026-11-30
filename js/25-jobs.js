'use strict';

// =====================================================================
// 21. NEW JOBS — tow pickups, the wedding car, night food deliveries, and fare haggling
// =====================================================================
const FIXPT = services.find((s) => s.type === 'fix');
(function () {
  const defs = [
    { type: 'tow', x: FIXPT.x + 9, z: FIXPT.z + (FIXPT.z < -230 ? 8 : -8), col: 0xffd23f, css: '#ffd23f', label: 'T', name: 'Tow pickups' },
    { type: 'wedding', x: BANQUET.x, z: BANQUET.z, col: 0xff6fb1, css: '#ff6fb1', label: 'W', name: 'Wedding car' },
    { type: 'food', x: DHABA.x, z: DHABA.z, col: 0x5bc0de, css: '#5bc0de', label: 'D', name: 'Night food delivery' }
  ];
  for (const s of defs) {
    s.mesh = new THREE.Mesh(markerGeo, new THREE.MeshBasicMaterial({ color: s.col, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }));
    s.mesh.scale.set(3.4, 3.2, 3.4); s.mesh.position.set(s.x, Y_ENT, s.z); scene.add(s.mesh);
    s.gem = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshBasicMaterial({ color: s.col }));
    s.gem.position.set(s.x, 5.4, s.z); s.gem.rotation.set(PI / 4, 0, PI / 4); scene.add(s.gem);
    s.armed = true;
    starters.push(s);
  }
})();
const towRope = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: 0x1c1c1c }));
towRope.frustumCulled = false; towRope.visible = false; scene.add(towRope);
function isNight() { return tod >= 19 || tod < 5.5; }
function startExtraJob(s) {
  const v = pl.vehicle, e = ent();
  if (s.type === 'tow') {
    if (!v) { toast('Tow pickups', 'Bring any vehicle here and the mechanic will send you to a breakdown.', 'info'); return; }
    const spot = randomRoadSpot(e.x, e.z, 200, 460);
    if (!spot) return;
    const kl = hyp(spot.kx - spot.x, spot.kz - spot.z) || 1, ux = (spot.kx - spot.x) / kl, uz = (spot.kz - spot.z) / kl;
    const w = makeVehicle('car', rpick(CAR_COLS), 'parked', rpick([undefined, 'hatch', 'suv']));
    w.x = spot.x + ux * (kl - 0.9); w.z = spot.z + uz * (kl - 0.9); w.h = Math.atan2(ux, -uz); w.keep = true; w.hp = 8;
    syncVeh(w);
    const d = hyp(w.x - e.x, w.z - e.z);
    M = { type: 'tow', stage: 0, veh: v, wreck: w, target: { x: w.x, z: w.z }, t: d / 8 + 50, pay: Math.round((200 + d * 0.4) / 10) * 10, hudMain: 'Tow: reach the broken-down car', hudSub: 'Stop beside it to hook it up.' };
    setTarget(w.x, w.z, 7.5);
    toast('Tow job', 'A car has died on the road. Go and hook it up.', 'info');
  } else if (s.type === 'wedding') {
    const car = makeVehicle('car', 0xf2f2ee, 'parked', 'wed');
    car.x = BANQUET.carX; car.z = BANQUET.carZ; car.h = PI; car.keep = true; car.fuel = 100; car.home = null;
    syncVeh(car); driveables.push(car);
    M = { type: 'wedding', stage: 0, car, target: { x: car.x, z: car.z }, t: 70, pay: 700, hudMain: 'Wedding: get into the decorated car', hudSub: 'It is parked on the avenue.' };
    setTarget(car.x, car.z, 4);
    toast('Wedding car', 'Drive the dulha to the venue. Every dent comes out of your pay.', 'info');
  } else {
    if (!v || (v.type !== 'bike' && v.type !== 'scooter')) { toast('Dhaba deliveries', 'Come on a motorbike or scooter to carry hot food.', 'info'); return; }
    if (!isNight()) { toast('Dhaba deliveries', 'Night shift only. Come back after 7 pm.', 'info'); return; }
    const drops = []; let px = e.x, pz = e.z, total = 0;
    for (let i = 0; i < 3; i++) { const sp = randomRoadSpot(px, pz, 150, 330); if (!sp) return; total += hyp(sp.x - px, sp.z - pz); drops.push(sp); px = sp.x; pz = sp.z; }
    M = { type: 'food', veh: v, drops, idx: 0, target: drops[0], t: total / 9 + 55, pay: 0, hudMain: 'Food: delivery 1 of 3', hudSub: 'Keep it hot.' };
    setTarget(drops[0].x, drops[0].z, 6);
    toast('Night delivery', 'Three hot orders, one clock. Go.', 'info');
  }
  if (M) Snd.blip('start');
}
function jobCleanup(old) {
  towRope.visible = false;
  if (old.type === 'tow' && old.wreck) removeVehicle(old.wreck);
  if (old.type === 'wedding' && old.car) { old.car.keep = false; old.car.stolen = true; if (!old.car.driven && old.stage === 0) removeVehicle(old.car); }
}
function updateExtraJob(dt, v, e) {
  if (M.type === 'tow') {
    if (v !== M.veh) { endMission(false, 'Tow abandoned', 'You left your vehicle.', 0); return; }
    if (M.t <= 0) { endMission(false, 'Tow failed', 'The owner gave up and called someone else.', 0); return; }
    const w = M.wreck;
    if (M.stage === 0) {
      if (hyp(v.x - w.x, v.z - w.z) < 7.5 && hyp(v.vx, v.vz) < 4) {
        M.stage = 1; w.active = false; M.target = { x: FIXPT.x, z: FIXPT.z }; M.hudMain = 'Tow: drag it to the mechanic'; M.hudSub = 'Gently does it.';
        setTarget(FIXPT.x, FIXPT.z, 6.5); towRope.visible = true;
        toast('Hooked up', 'Rope tied, jugaad style. Tow it to the mechanic.', 'info', 3); Snd.blip('cp');
      }
    } else {
      const fx = Math.cos(v.h), fz = Math.sin(v.h), hx = v.x - fx * (v.T.len / 2 + 0.2), hz = v.z - fz * (v.T.len / 2 + 0.2);
      let dx = w.x - hx, dz = w.z - hz; const d = hyp(dx, dz), L = 3.6;
      if (d > 0.01) { w.x = hx + dx / d * L; w.z = hz + dz / d * L; w.h = lerpAngle(w.h, Math.atan2(-dz, -dx), damp(8, dt)); }
      syncVeh(w);
      const p = towRope.geometry.attributes.position.array;
      p[0] = hx; p[1] = 0.6; p[2] = hz; p[3] = w.x + Math.cos(w.h) * 2; p[4] = 0.6; p[5] = w.z + Math.sin(w.h) * 2;
      towRope.geometry.attributes.position.needsUpdate = true;
      if ((frameN & 7) === 0) emit(w.x + Math.cos(w.h) * 1.6, 1.0, w.z + Math.sin(w.h) * 1.6, 0, 1.5, 0, 1.4, 0.4, 1.2, 0.2, 0.2, 0.2, 0.5);
      if (hyp(v.x - FIXPT.x, v.z - FIXPT.z) < 8 && hyp(v.vx, v.vz) < 4) { const pay = M.pay; endMission(true, 'Tow delivered', 'The mechanic pays you ₹' + pay + '.', pay); }
    }
  } else if (M.type === 'wedding') {
    const car = M.car;
    if (M.t <= 0) { endMission(false, 'Wedding job lost', M.stage === 0 ? 'They found another driver.' : 'The baraat left without the dulha.', 0); return; }
    if (M.stage === 0) {
      if (v === car) {
        const spot = randomRoadSpot(car.x, car.z, 380, 800);
        if (!spot) { endMission(false, 'Wedding job lost', 'No venue found.', 0); return; }
        const d = hyp(spot.x - car.x, spot.z - car.z);
        M.stage = 1; M.target = spot; M.t = d / 8 + 45; M.hp0 = car.hp; M.hudMain = 'Wedding: drive to the venue'; M.hudSub = 'Dents cost you money.';
        setTarget(spot.x, spot.z, 7);
        toast('Dulha on board', 'Drive smoothly. The family is watching the paintwork.', 'info', 3); Snd.blip('cp');
      }
    } else {
      if (v !== car) { endMission(false, 'Wedding job lost', 'You left the wedding car.', 0); return; }
      if (car.hp <= 0) { endMission(false, 'Wedding job lost', 'The car is wrecked. The dulha takes an auto.', 0); return; }
      M.hudSub = 'Damage so far: ₹' + Math.round((M.hp0 - car.hp) * 14) + ' off your pay.';
      if (hyp(car.x - M.target.x, car.z - M.target.z) < 7 && hyp(car.vx, car.vz) < 5) {
        const cut = Math.round((M.hp0 - car.hp) * 14), pay = Math.max(120, 700 - cut);
        endMission(true, 'Dulha delivered', cut > 0 ? 'Pay ₹700, less ₹' + Math.min(cut, 580) + ' for dents: ₹' + pay + '.' : 'Not a scratch. Full ₹' + pay + ' and a box of mithai.', pay);
      }
    }
  } else if (M.type === 'food') {
    if (v !== M.veh) { endMission(false, 'Delivery failed', 'You left your bike.', M.pay); return; }
    if (M.t <= 0) { endMission(M.pay > 0, M.pay > 0 ? 'Shift over' : 'Delivery failed', M.pay > 0 ? 'Time ran out. You keep ₹' + M.pay + '.' : 'The food went cold.', M.pay); return; }
    if (hyp(v.x - M.target.x, v.z - M.target.z) < 6 && hyp(v.vx, v.vz) < 6) {
      M.pay += 130; M.idx++;
      if (M.idx >= M.drops.length) { const pay = M.pay + 100; endMission(true, 'All delivered', 'Three hot orders and a ₹100 tip: ₹' + pay + '.', pay); }
      else { M.target = M.drops[M.idx]; M.hudMain = 'Food: delivery ' + (M.idx + 1) + ' of 3'; setTarget(M.target.x, M.target.z, 6); Snd.blip('cp'); hintFlash('Delivered. ₹130 so far, next order.'); }
    }
  }
}
// auto passengers argue about the fare before they get in
function haggleFare(spot, d) {
  const base = Math.round((60 + d * 0.35) / 10) * 10, low = Math.round(base * 0.8 / 10) * 10, high = Math.round(base * 1.35 / 10) * 10;
  const go = (pay, line) => {
    M.stage = 1; M.target = spot; M.t = d / 9 + 22; M.pay = pay;
    passenger.grp.visible = false; setTarget(spot.x, spot.z, 7);
    closeDialog();
    toast('Passenger on board', line + ' Fare ₹' + pay + '.', 'info', 3); Snd.blip('cp');
  };
  const walk = () => { closeDialog(); endMission(false, 'Fare lost', 'Passenger: "Rehne do, doosra auto le lunga."', 0); };
  M.t = Math.max(M.t, 30);
  openDialog({
    title: 'Fare?', text: 'Passenger: "Bhaiya, ' + placeAt(spot.x, spot.z) + ' chaloge? ₹' + low + ' dunga."',
    buttons: [
      { label: 'Theek hai, ₹' + low, fn: () => go(low, 'Agreed without a fuss.') },
      { label: 'Ask for ₹' + high, fn: () => {
        const r = Math.random();
        if (r < 0.45) go(high, 'They grumbled, then got in.');
        else if (r < 0.8) { dialog = { title: 'Fare?', text: 'Passenger: "₹' + high + '? Loot machi hai kya! ₹' + base + ' final."', buttons: [{ label: 'Chalo, ₹' + base, fn: () => go(base, 'Settled in the middle.') }, { label: 'Refuse', fn: walk }] }; renderDialog(); }
        else walk();
      } },
      { label: 'Meter se: ₹' + base, fn: () => { if (Math.random() < 0.75) go(base, 'By the meter.'); else { dialog = { title: 'Fare?', text: 'Passenger: "Meter? Meter toh sabka kharab hota hai. ₹' + low + ' lo ya jaane do."', buttons: [{ label: 'Fine, ₹' + low, fn: () => go(low, 'You gave in.') }, { label: 'Refuse', fn: walk }] }; renderDialog(); } } }
    ]
  });
}
