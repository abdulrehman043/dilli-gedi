'use strict';

// =====================================================================
// 15. MAIN — day/night, state machine, single animation loop
// =====================================================================
let tod = 8.5, night = 0, lampOn = 0, gameT = 0, frameN = 0, menuAng = 0.9, winNight = false;
const SKY_DAY = new THREE.Color(0xdfe3d8), SKY_DUSK = new THREE.Color(0xe9a070), SKY_NIGHT = new THREE.Color(0x101a32), _sky = new THREE.Color();
const WIN_DAY_A = new THREE.Color(0x3d566e), WIN_LIT = new THREE.Color(0xffd98a), WIN_DAY_B = new THREE.Color(0x33485c), WIN_NIGHT = new THREE.Color(0x10161f);
const HEAD_DAY = new THREE.Color(0xd8d8d0), HEAD_NIGHT = new THREE.Color(0xfff2b8);
const SUN_HI = new THREE.Color(0xffe6bd), SUN_LO = new THREE.Color(0xffb070), MOON = new THREE.Color(0x8fa8ff);
const HEMI_DAY = new THREE.Color(0xffffff), HEMI_NIGHT = new THREE.Color(0x6f86b8);
// pollution: a thick grey-brown winter smog that can be switched off for a clear day
let smogOn = true, smogF = 1;
const SMOG_DAY = new THREE.Color(0xb7a98f), SMOG_NIGHT = new THREE.Color(0x2c2823), _smog = new THREE.Color();
function toggleSmog() {
  smogOn = !smogOn;
  if (el.smogBtn) el.smogBtn.textContent = smogOn ? 'Smog: on' : 'Smog: off';
  if (state === STATE.PLAYING) hintFlash(smogOn ? 'Pollution on: winter smog' : 'Pollution off: a rare clear day');
}
function updateSky(dt) {
  tod = (tod + dt * (24 / 420) * (night > 0.6 ? 2.2 : 1)) % 24;
  const ang = (tod - 6) / 24 * TAU, elev = Math.sin(ang);
  const day = clamp(elev * 2.4 + 0.45, 0, 1);
  night = 1 - day;
  lampOn = clamp((night - 0.45) * 4, 0, 1);
  if (day > 0.6) _sky.copy(SKY_DUSK).lerp(SKY_DAY, (day - 0.6) / 0.4); else _sky.copy(SKY_NIGHT).lerp(SKY_DUSK, day / 0.6);
  smogF += ((smogOn ? 1 - 0.45 * rainWet : 0) - smogF) * (dt > 0 ? damp(0.9, dt) : 1);
  _smog.copy(SMOG_NIGHT).lerp(SMOG_DAY, day);
  skyMat.color.copy(_sky);
  _sky.lerp(_smog, smogF * 0.92);
  scene.background.copy(_sky); scene.fog.color.copy(_sky);
  scene.fog.near = lerp(80, 6, smogF); scene.fog.far = lerp(520, 235, smogF);
  smogDome.material.color.copy(_sky); smogDome.material.opacity = smogF * 0.93;
  // the sun: a sharp white disc on a clear day, a dull orange ball through the smog
  sunDisc.visible = elev > 0.05;
  sunDisc.position.set(Math.cos(ang) * 330, 40 + elev * 250, 130);
  sunDisc.material.color.setRGB(1, lerp(0.97, 0.62, smogF), lerp(0.86, 0.3, smogF));
  sunDisc.material.opacity = lerp(1, 0.8, smogF) * clamp(elev * 5, 0, 1);
  sunDisc.lookAt(skyDome.position.x, 0, skyDome.position.z);
  hemi.intensity = 0.55 + 0.29 * day; hemi.color.copy(HEMI_NIGHT).lerp(HEMI_DAY, day);
  // one directional light: the sun by day, a dim bluish moon by night
  sun.intensity = (0.5 * day + 0.2 * night) * (1 - 0.42 * smogF); sun.color.copy(SUN_LO).lerp(SUN_HI, clamp(elev * 2, 0, 1)).lerp(MOON, night);
  // the light (and its shadow box) follows whatever the camera is looking at
  const fx = state === STATE.PLAYING ? pl.x : 0, fz = state === STATE.PLAYING ? pl.z : 0;
  sun.target.position.set(fx, 0, fz);
  sun.position.set(fx + Math.cos(ang) * 300 * (night > 0.5 ? -1 : 1), Math.max(150, Math.abs(elev) * 420), fz + 170);
  // windows: at dusk the "lit" sets swap to their lamp-lit textures, the rest go dim
  const lit = lampOn > 0.5;
  if (lit !== winNight) {
    winNight = lit;
    matWinLit.map = lit ? TEX.winLit : TEX.winDark;
    for (let k = 0; k < SHOP_KINDS; k++) matShopLit[k].map = lit ? TEX.shopLit[k] : TEX.shopDark[k];
    matBandLit.map = lit ? TEX.bandLit : TEX.bandDark;
  }
  const dim = 1 - 0.62 * night;
  matWinDark.color.setRGB(dim, dim, dim); for (let k = 0; k < SHOP_KINDS; k++) { matShopDark[k].color.setRGB(dim * 0.9, dim * 0.9, dim * 0.9); matShopLit[k].color.setRGB(lit ? 1 : dim, lit ? 1 : dim, lit ? 1 : dim); } matBandDark.color.setRGB(dim, dim, dim);
  const lv = lit ? 1 : dim;
  matWinLit.color.setRGB(lv, lv, lv); matBandLit.color.setRGB(lv, lv, lv);
  matLampHead.color.copy(HEAD_DAY).lerp(HEAD_NIGHT, lampOn);
  matLampGlow.opacity = lampOn * 0.55;
  if (lampGlowMesh) lampGlowMesh.visible = lampOn > 0.02;
  matGlow.opacity = lampOn;
  cloudMat.opacity = 0.14 + 0.4 * day; cloudMat.color.setRGB(0.35 + 0.65 * day, 0.37 + 0.63 * day, 0.45 + 0.55 * day);
  matAmber.color.setHex((Math.floor(gameT * 1.6) % 2) ? 0xffb020 : 0x4a3410);
  const gv = lampOn > 0.02;
  for (let i = 0; i < allVehicles.length; i++) { const v = allVehicles[i]; v.glow.visible = gv && v.kind !== 'parked'; }
}

if (IS_TOUCH) document.body.classList.add('touch');
const STATE = { MENU: 0, PLAYING: 1, PAUSED: 2 };
let state = STATE.MENU;
function setState(s) {
  state = s;
  el.menu.style.display = s === STATE.MENU ? 'flex' : 'none';
  el.pause.style.display = (s === STATE.PAUSED && !dialog) ? 'flex' : 'none';
  dlg.box.style.display = (s === STATE.PAUSED && dialog) ? 'flex' : 'none';
  el.hud.style.display = s === STATE.MENU ? 'none' : 'block';
  el.touch.style.display = (IS_TOUCH && s === STATE.PLAYING) ? 'block' : 'none';
  if (s === STATE.PAUSED) el.cancelBtn.style.display = M ? '' : 'none';
  clearKeys();
  Snd.setPaused(s !== STATE.PLAYING);
}
function startGame() {
  if (state !== STATE.MENU) return;
  Snd.init();
  charStart();      // the chosen character's pocket money and health (12b-characters.js)
  camSnap = true;
  setState(STATE.PLAYING);
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); window.focus(); } catch (e) { /* ignore */ }
  toast('Welcome to Dilli', IS_TOUCH ? 'Walk up to a parked vehicle and tap In/out. Glowing markers start jobs.' : 'Walk up to a parked vehicle and press E. Glowing markers start jobs.', 'info', 6);
}
function togglePause() {
  if (dialog) return;
  if (state === STATE.PLAYING) setState(STATE.PAUSED);
  else if (state === STATE.PAUSED) { Snd.init(); setState(STATE.PLAYING); }
}
el.playBtn.addEventListener('click', startGame);
el.resumeBtn.addEventListener('click', togglePause);
el.cancelBtn.addEventListener('click', () => { if (state === STATE.PAUSED) { setState(STATE.PLAYING); cancelMission(); } });
if (el.smogBtn) el.smogBtn.addEventListener('click', toggleSmog);
{ const cb = $('cleanBtn'); if (cb) cb.addEventListener('click', toggleClean); }
el.respawnBtn.addEventListener('click', () => { if (state === STATE.PAUSED) { setState(STATE.PLAYING); respawn(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === STATE.PLAYING) setState(STATE.PAUSED); });

// on-screen touch buttons drive the same key map as the keyboard
(function () {
  const btns = document.querySelectorAll('.tbtn');
  for (let i = 0; i < btns.length; i++) {
    const b = btns[i], k = b.getAttribute('data-k');
    if (!k) continue;
    const down = (ev) => {
      ev.preventDefault();
      if (!keys[k]) { keys[k] = true; onAction(k); }
      b.classList.add('down');
      try { if (b.setPointerCapture && ev.pointerId !== undefined) b.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    };
    const up = (ev) => { ev.preventDefault(); keys[k] = false; b.classList.remove('down'); };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
    b.addEventListener('contextmenu', (ev) => ev.preventDefault());
  }
})();

window.addEventListener('resize', () => {
  const w = window.innerWidth, h = Math.max(1, window.innerHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  sizeMinimap();
});

function updateGame(dt) {
  gameT += dt;
  updateSky(dt);
  updatePlayer(dt);
  updateTraffic(dt);
  updateCops(dt);
  updateWanted(dt);
  updatePeds(dt);
  updateTrain(dt);
  updateKites(dt);
  updateMissions(dt);
  updateFight(dt);
  updateExtras(dt);
  updateCamera(dt);
  updateHUD(dt);
  if ((frameN++ & 1) === 0) drawMinimap();
  Snd.update();
}
function updateMenu(dt) {
  gameT += dt;
  updateSky(dt * 0.5);
  updateTraffic(dt);
  updatePeds(dt);
  updateTrain(dt);
  updateKites(dt);
  menuAng += dt * 0.05;
  camera.position.set(Math.cos(menuAng) * 250, 95, Math.sin(menuAng) * 250);
  camera.lookAt(0, 8, 0);
}
// graphics quality: G switches the real shadows and sharp rendering off for slower machines
let quality = SHADOWS ? 1 : 0, slowT = 0, autoLowered = false;
function setQuality(q) {
  quality = q;
  sun.castShadow = SHADOWS && q === 1;
  renderer.setPixelRatio(q === 1 ? Math.min(window.devicePixelRatio || 1, IS_TOUCH ? 1.5 : 1.75) : 1);
  renderer.setSize(window.innerWidth, window.innerHeight);
  pl.shadow.visible = !pl.vehicle && !sun.castShadow;
}
function toggleQuality() { setQuality(quality ? 0 : 1); autoLowered = true; hintFlash(quality ? 'Graphics: high' : 'Graphics: low (faster)'); }
let lastT = 0;
function frame(t) {
  requestAnimationFrame(frame);
  let dt = (t - lastT) / 1000;
  lastT = t;
  if (!(dt > 0)) dt = 0.016;
  // if the machine cannot keep up, drop to low graphics once, on its own
  if (state === STATE.PLAYING && quality === 1 && !autoLowered) {
    slowT = dt > 0.042 && dt < 0.5 ? slowT + dt : Math.max(0, slowT - dt * 2);
    if (slowT > 4) { autoLowered = true; setQuality(0); hintFlash('Graphics lowered for speed. Press G to switch back.'); }
  }
  if (dt > 0.05) dt = 0.05;
  if (state === STATE.PLAYING) updateGame(dt);
  else if (state === STATE.MENU) updateMenu(dt);
  skyDome.position.set(camera.position.x, 0, camera.position.z);
  renderer.render(scene, camera);
}

// initial pose + first frame
pl.fig.grp.position.set(pl.x, Y_ENT, pl.z);
pl.fig.grp.rotation.y = -pl.h;
sizeMinimap();
updateSky(0);
setState(STATE.MENU);

// small hook used by automated tests
window.__dilli = {
  pl, driveables, traffic, cops, peds, keys, starters, nodes, boxes, sectors, circles, VT,
  resolveStatic, stepCircle, pointBlocked, enterExit, respawn, onAction, tryStart, addWanted, startGame, randomRoadSpot,
  get state() { return state; }, get mission() { return M; }, get money() { return money; },
  get wanted() { return wanted; }, set wanted(v) { wanted = v; },
  get clearT() { return clearT; }, set clearT(v) { clearT = v; },
  get tod() { return tod; }, set tod(v) { tod = v; }, toggleSmog, fight, get smog() { return smogOn; },
  cityFolk, monkeys, cricket, roadblocks, victims, services, rain, startRain, CAMJ, PSTN, constables, metroDialog, damageVeh, addTraffic, get dialog() { return dialog; }, get snatch() { return snatch; },
  get money2() { return money; }, set money2(v) { money = v; }, get camView() { return camView; }, get radio() { return radioIdx; }, get bustGrace() { return bustGrace; }, busted, set clean(v) { cleanLang = v; },
  get info() { return renderer.info; }, renderer, camera, scene
};
requestAnimationFrame(frame);
