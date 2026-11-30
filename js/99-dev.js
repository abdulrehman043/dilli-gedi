'use strict';

// Dev-only screenshot hook used by tools/shot.sh. Does nothing unless the URL has ?shot=1.
//   ?shot=1            start the game straight away (skip the menu)
//   &x=..&z=..&h=..    put the player at this spot, facing h (radians)
//   &tod=13.5          time of day in hours
//   &cam=0|1|2         camera: chase, far, bonnet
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
  startGame();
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
  toastT = 0.01;
  if (q.get('hud') === '0') {
    const st = document.createElement('style');
    st.textContent = '#hud, #touch, #bubbles, #toast { display: none !important; }';
    document.head.appendChild(st);
  }
})();
