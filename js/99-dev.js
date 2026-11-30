'use strict';

// Dev-only screenshot hook used by tools/shot.sh. Does nothing unless the URL has ?shot=1.
//   ?shot=1            start the game straight away (skip the menu)
//   &x=..&z=..&h=..    put the player at this spot, facing h (radians)
//   &tod=13.5          time of day in hours
//   &cam=0|1|2|3       camera: chase, far, bonnet, selfie (front view of the player)
//   &melee=punch|kick|wasted  stage a fight (needs peds near the player, e.g. x=2&z=240)
//   &ride=1            get on the nearest parked vehicle
//   &pause=1           open the pause menu
//   &char=shanaya      play as that character
//   &front=1|2         camera in front of the player (to see the face) or at its side
//   &top=420          plan view straight down from that height (north up)
//   &smog=0            pollution off
//   &hud=0             hide HUD, touch buttons and messages
//   &touch=1           phone layout (read in js/01-core.js)
// Keep this file last in index.html.
(function devShot() {
  let q;
  try { q = new URLSearchParams(window.location.search); } catch (e) { return; }
  if (!q.has('shot')) return;
  const num = (k) => (q.has(k) && q.get(k) !== '' && isFinite(+q.get(k)) ? +q.get(k) : null);
  const x = num('x'), z = num('z'), h = num('h'), t = num('tod'), cam = num('cam');
  if (t !== null) tod = t;
  if (cam !== null) camView = cam;
  if (q.get('char') && CHARACTERS[q.get('char')]) setCharacter(q.get('char'));      // dev: &char=shanaya
  startGame();
  if (q.get('front')) { const side = q.get('front') === '2', uc = updateCamera; updateCamera = function (dt) { uc(dt); const e = pl.vehicle || pl, ex = side ? -Math.sin(e.h) * 3.6 + Math.cos(e.h) * 0.4 : Math.cos(e.h) * 2.4, ez = side ? Math.cos(e.h) * 3.6 + Math.sin(e.h) * 0.4 : Math.sin(e.h) * 2.4; camera.position.set(e.x + ex, Y_ENT + 1.5, e.z + ez); camera.lookAt(e.x, Y_ENT + 1.2, e.z); }; }      // dev: &front=1 looks at the player from the front, &front=2 from the side
  if (num('top')) { const H = num('top'), uc = updateCamera; updateCamera = function (dt) { uc(dt); camera.position.set(pl.x, H, pl.z + 0.01); camera.lookAt(pl.x, 0, pl.z); camera.far = Math.max(camera.far, H + 50); camera.updateProjectionMatrix(); scene.fog.near = 1e5; scene.fog.far = 2e5; }; }      // dev: &top=420 looks straight down from that height (map-style plan view; north is up)
  if (q.get('smog') === '0' && smogOn) toggleSmog();
  if (x !== null && z !== null) {
    pl.x = x; pl.z = z;
    if (h !== null) { pl.h = h; camYaw = h; }
    for (let i = 0; i < 3; i++) resolveStatic(pl, PR, false);
    camSnap = true;
  }
  if (q.get('sutta') === '1') {      // dev: keep a cigarette lit, and run the smoke ahead 5 s because the headless screenshot only renders a few frames
    smokeSutta({ n: 'Gold Flake', p: 18, st: 15, sut: 1 }, 600);
    pl.fig.grp.position.set(pl.x, Y_ENT, pl.z); pl.fig.grp.rotation.set(0, -pl.h, 0);
    for (let i = 0; i < 100; i++) { gameT += 0.05; updateSutta(0.05); }
  }
  if (q.get('momo') === '1') { pl.fig.grp.position.set(pl.x, Y_ENT, pl.z); pl.fig.grp.rotation.set(0, -pl.h, 0); for (let i = 0; i < 80; i++) { gameT += 0.05; updateMomos(0.05); updateSmoke(0.05); } }     // dev: run the steam ahead for the headless screenshot
  if (q.get('melee')) {      // dev: stage a fight for the screenshot (melee=punch|kick|wasted): a lying ped, a knocked-out one with a note, you mid-swing
    updatePeds(0.01); camera.position.set(pl.x, 5, pl.z);
    const mode = q.get('melee'), cand = peds.filter((p) => !p.dog).sort((a, b) => hyp(a.x - pl.x, a.z - pl.z) - hyp(b.x - pl.x, b.z - pl.z));
    const p1 = cand[0], p2 = cand[1];
    p1.speed = 0; p2.speed = 0;
    pl.x = p1.x - 1.3; pl.z = p1.z; pl.h = 0; camSnap = true; pl.hp = 62;
    pl.fig.grp.position.set(pl.x, Y_ENT, pl.z); pl.fig.grp.rotation.set(0, 0, 0);
    if (mode !== 'wasted') {
      meleeHit(p2, true); meleeHit(p2, true); p2.x = p1.x + 0.2; p2.z = p1.z + 2.2; p2.mel.t = 1; p2.mel.st = 'down'; p2.mel.downT = 999;
      dropCash(p2.x + 0.6, p2.z + 0.7, 30);
      meleeHit(p1, mode === 'kick'); p1.mel.t = 0.1; p1.mel.st = 'down'; p1.mel.downT = 999; p1.mel.fight = false;
      atk = { t: 500, dur: 1000, hitAt: 9999, kick: mode === 'kick', did: true, arm: pl.fig.armR };
      for (let i = 0; i < 12; i++) { gameT += 0.05; updatePeds(0.05); updateMelee(0.05); }
    } else { pl.hp = 0; hurtPlayer(1); }
  }
  if (q.get('ride') === '1') enterExit();       // dev: get on the nearest parked vehicle (Faizu's bike gets its two pillions a frame later)
  if (q.get('pause') === '1') togglePause();      // dev: open the pause menu for a screenshot
  toastT = 0.01;
  if (q.get('hud') === '0') {
    const st = document.createElement('style');
    st.textContent = '#hud, #touch, #bubbles, #toast { display: none !important; }';
    document.head.appendChild(st);
  }
})();
