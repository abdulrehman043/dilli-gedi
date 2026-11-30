'use strict';

// =====================================================================
// 22. LOOK — filmic tone mapping, glow halos, extra HUD
// =====================================================================
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.45;
const haloMat = new THREE.PointsMaterial({ map: TEX.dot, size: 11, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffd9a0 });
const haloCarMat = new THREE.PointsMaterial({ map: TEX.dot, size: 4.2, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xfff1cc });
const haloCars = (function () {
  const pos = [];
  for (const h of I.head) pos.push(h[0], 6.3, h[2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const lamps = new THREE.Points(g, haloMat); lamps.frustumCulled = false; lamps.visible = false; scene.add(lamps);
  const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(new Float32Array(200 * 3), 3));
  const cars = new THREE.Points(g2, haloCarMat); cars.frustumCulled = false; cars.visible = false; scene.add(cars);
  return { lamps, cars };
})();
function updateHalos() {
  const on = lampOn > 0.03 && quality === 1;
  haloCars.lamps.visible = on; haloCars.cars.visible = on;
  if (!on) return;
  haloMat.opacity = lampOn * (0.55 + 0.25 * smogF); haloCarMat.opacity = lampOn * 0.9;
  const p = haloCars.cars.geometry.attributes.position.array, cx = camera.position.x, cz = camera.position.z;
  let n = 0;
  for (let i = 0; i < allVehicles.length && n < 198; i++) {
    const v = allVehicles[i];
    if (!v.active || v.kind === 'parked' || !v.T.hlZ.length || Math.abs(v.x - cx) > 170 || Math.abs(v.z - cz) > 170) continue;
    const fx = Math.cos(v.h), fz = Math.sin(v.h), hl = v.T.len / 2 + 0.1;
    for (const z of v.T.hlZ) { p[n * 3] = v.x + fx * hl - fz * z; p[n * 3 + 1] = Y_ENT + v.T.hlY; p[n * 3 + 2] = v.z + fz * hl + fx * z; n++; }
  }
  haloCars.cars.geometry.setDrawRange(0, n);
  haloCars.cars.geometry.attributes.position.needsUpdate = true;
}
const hud2 = { fuel: $('fuelFill'), hp: $('hpFill'), stam: $('stamFill'), bars: $('bars'), radio: $('radioTag'), sig: $('sigTag') };
function updateHUD2(dt) {
  const v = pl.vehicle;
  const cls = v ? 'veh' : 'foot';
  if (hud2.bars.className !== cls) hud2.bars.className = cls;
  if (v) {
    hud2.fuel.style.width = (isMotor(v) ? v.fuel : 100).toFixed(0) + '%';
    hud2.hp.style.width = v.hp.toFixed(0) + '%';
    hud2.hp.style.background = v.hp < 30 ? '#ff5a4d' : (v.hp < 60 ? '#ffd23f' : '#5fe08f');
    hud2.fuel.style.background = v.fuel < 15 && isMotor(v) ? '#ff5a4d' : '#ff9a1f';
  } else hud2.stam.style.width = pl.stam.toFixed(0) + '%';
  radioShow = Math.max(0, radioShow - dt);
  setText(hud2.radio, v && !v.T.silent && RADIO[radioIdx] ? '♪ ' + RADIO[radioIdx].name : '');
  setText(hud2.sig, sigNear ? (sigNear === 'red' ? 'Signal: RED' : 'Signal: green') : '');
  const sc = sigNear === 'red' ? 'red' : '';
  if (hud2.sig.className !== sc) hud2.sig.className = sc;
}
// one entry point for everything new, called once per frame while playing
function updateExtras(dt) {
  updateSnatch(dt);
  updateSutta(dt);
  updateMelee(dt);
  updateGaali(dt);
  updateCharacters(dt);
  updateMomos(dt);
  updateRoadblocks(dt);
  updateServices(dt);
  updateRain(dt);
  updateSignals(dt);
  updateCityFolk(dt);
  updateMonkeys(dt);
  updateDogs(dt);
  updateCricket(dt);
  updateVehicleLights();
  updateFX(dt);
  updateHalos();
  updateBubbles(dt);
  updateHUD2(dt);
  updateMusic();
}
