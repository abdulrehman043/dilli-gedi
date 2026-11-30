'use strict';

// =====================================================================
// 23c. SUTTA: loose cigarettes at chai stalls and paan shops.
// On a Delhi street you do not buy a pack: you ask the tapri wallah for "ek Gold Flake" and he sells you one stick
// (plus a light from the rope-lighter hanging at his counter). Prices are rough loose-stick prices after the Feb 2026
// excise rise (packs of 10: Navy Cut about ₹95, Gold Flake about ₹135, Classic about ₹240; a single costs a little more per stick).
// Effect: small stamina refill + 6 s of "calm" (police clear timer 1.5x faster, see updateWanted in 14-police.js).
// Visuals: a white cigarette with a glowing tip in the player's hand, grey smoke sprites that rise, grow and fade,
// and seated chai-stall customers (smokerSpots, 07-street-life.js) who puff now and then.
// Chai stalls open a small menu (chaiMenu); paan shops have the cigarettes as shop items (05b-shop-defs.js).
// =====================================================================
const SUTTA_BRANDS = [
  { n: 'Gold Flake', p: 18, lines: ['Ye lo bhaiya, ek Gold Flake. Atharah rupaye.', 'Gold Flake? Ye lo, loose hai, maachis bhi lo.'] },
  { n: 'Wills Navy Cut', p: 15, lines: ['Navy Cut? Ye lo bhaiya, pandrah rupaye ki ek.', 'Ek Navy Cut, bas? Ye lo.'] },
  { n: 'Classic Milds', p: 25, lines: ['Classic Milds, ek? Pacchis rupaye, bhaiya.', 'Classic loose mein mehengi hai, bhaiya. Pacchis.'] }
];
const SUTTA_COMBO = { n: 'Chai + sutta', p: 28, lines: ['Garam chai aur ek Gold Flake, ye lo!', 'Chai ke saath sutta, bhaiya? Ye lo.'] };
const SUTTA_STAM = 15, SUTTA_CALM = 6, SUTTA_BURN = 8;       // stamina refill, seconds of calm, seconds the stick burns
let sutT = 0, sutDrag = 0, sutExhale = 0, sutWisp = 0, sutArm = 0;

// ---- smoke: a pool of soft grey sprites (64x64 canvas texture), each rising, growing and fading ----
const smokeTex = makeTex(64, 64, (g, w, h) => {
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(235,235,235,0.95)'); gr.addColorStop(0.45, 'rgba(200,200,200,0.55)'); gr.addColorStop(1, 'rgba(180,180,180,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) {                         // a few lobes so a puff is not a perfect disc
    const a = i * 0.9, x = 32 + Math.cos(a) * 13, y = 32 + Math.sin(a * 1.7) * 13, g2 = g.createRadialGradient(x, y, 0, x, y, 13);
    g2.addColorStop(0, 'rgba(225,225,225,0.4)'); g2.addColorStop(1, 'rgba(225,225,225,0)');
    g.fillStyle = g2; g.fillRect(0, 0, w, h);
  }
});
const glowTex = makeTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,200,120,1)'); gr.addColorStop(0.35, 'rgba(255,120,30,0.7)'); gr.addColorStop(1, 'rgba(255,80,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
const SMK_N = IS_TOUCH ? 40 : 90, smk = [];
for (let i = 0; i < SMK_N; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0x9a9a9a, transparent: true, opacity: 0, depthWrite: false }));
  sp.visible = false; sp.renderOrder = 6; scene.add(sp);
  smk.push({ sp, life: 0, max: 1, vx: 0, vy: 0, vz: 0, s0: 0.1, grow: 0.3, a0: 0.5, spin: 0 });
}
let smkNext = 0;
function puff(x, y, z, vx, vy, vz, life, s0, grow, a0, tint) {      // tint: sprite colour, default grey smoke (momo steam passes white)
  const q = smk[smkNext]; smkNext = (smkNext + 1) % SMK_N;
  q.sp.position.set(x, y, z); q.vx = vx; q.vy = vy; q.vz = vz; q.life = q.max = life; q.s0 = s0; q.grow = grow; q.a0 = a0;
  q.spin = (Math.random() - 0.5) * 0.8; q.sp.material.rotation = Math.random() * TAU; q.sp.visible = true; q.sp.material.color.setHex(tint || 0x9a9a9a);
  q.sp.scale.set(s0, s0, 1); q.sp.material.opacity = a0;
}
function updateSmoke(dt) {
  for (let i = 0; i < SMK_N; i++) {
    const q = smk[i];
    if (q.life <= 0) continue;
    q.life -= dt;
    if (q.life <= 0) { q.sp.visible = false; continue; }
    const k = q.life / q.max, sz = q.s0 + q.grow * (q.max - q.life);
    q.vx *= 1 - 0.6 * dt; q.vz *= 1 - 0.6 * dt;
    q.sp.position.x += (q.vx + 0.05) * dt; q.sp.position.y += q.vy * dt; q.sp.position.z += q.vz * dt;      // a faint drift with the breeze
    q.sp.scale.set(sz, sz, 1);
    q.sp.material.rotation += q.spin * dt;
    q.sp.material.opacity = q.a0 * Math.min(1, (1 - k) * 8) * Math.sqrt(k);                                        // fade in fast, fade out slowly
  }
}

// ---- the player's cigarette: a white stick held in the hand (child of the arm), a filter, and a glowing orange tip ----
const cigG = new THREE.Group(), _sv = new THREE.Vector3();
const cigBody = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.014, 0.014), new THREE.MeshBasicMaterial({ color: 0xf6f3ea }));
const cigFilt = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.0145, 0.0145), new THREE.MeshBasicMaterial({ color: 0xd9a05b }));
const cigTip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.0155, 0.0155), new THREE.MeshBasicMaterial({ color: 0xff6a14 }));
const cigGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffa050, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
cigFilt.position.x = -0.065; cigBody.position.x = 0; cigTip.position.x = 0.056; cigGlow.position.x = 0.06; cigGlow.scale.set(0.08, 0.08, 1);
cigG.add(cigBody, cigFilt, cigTip, cigGlow);
cigG.position.set(0.06, -0.55, 0); cigG.rotation.set(0, 0, 0.35); cigG.scale.setScalar(1.5); cigG.visible = false;
pl.fig.armL.add(cigG);

function smokeSutta(it, dur) {            // light up: called from giveItem (shops), the chai menu and the dev hook
  pl.stam = clamp(pl.stam + (it && it.st ? it.st : SUTTA_STAM), 0, 100);
  calmT = SUTTA_CALM; sutT = dur || SUTTA_BURN; sutDrag = 0; sutExhale = 0.6; sutWisp = 0;
}
// the vendor's line and the price, after paying
function suttaBought(it, vendor) {
  const b = SUTTA_BRANDS.find((x) => x.n === it.n) || SUTTA_COMBO;
  if (vendor) say(vendor, pick(b.lines), 3, vendor.T ? undefined : 2.0);
  hintFlash(it.n + ': ₹' + it.p + (wanted > 0 ? '. Calm: police lose you 1.5x faster.' : '. Thoda sukoon.'));
}

// ---- chai stall menu: chai as before, or a loose sutta, or both ----
function chaiMenu(s, note) {
  const vendor = { x: s[0], z: s[1] };
  const chai = () => {
    if (money < s[3]) { Snd.blip('bad'); chaiMenu(s, 'Chai costs ₹' + s[3] + '. You have only ₹' + money + '.'); return; }
    money -= s[3]; healPlayer(10); Snd.blip('ok'); closeDialog();
    if (drinkHalf()) { pl.stam = clamp(pl.stam + 50, 0, 100); pl.boost = Math.max(pl.boost, 12); } else { pl.stam = 100; pl.boost = 25; }      // Faizu gets half from drinks
    say(vendor, 'Garam chai, bhaiya!', 2.4, 2.0); hintFlash('Chai: ₹' + s[3] + '. You feel ready to run.');
  };
  const sut = (b, combo) => () => {
    if (money < b.p) { Snd.blip('bad'); chaiMenu(s, b.n + ' costs ₹' + b.p + '. You have only ₹' + money + '.'); return; }
    money -= b.p; Snd.blip('ok'); closeDialog();
    if (combo) { if (drinkHalf()) pl.stam = clamp(pl.stam + 50, 0, 100); else { pl.stam = 100; pl.boost = 25; } healPlayer(10); }
    smokeSutta({ st: SUTTA_STAM }); suttaBought(b, vendor);
  };
  const btns = [{ label: 'Chai ₹' + s[3], fn: chai }];
  for (const b of SUTTA_BRANDS) btns.push({ label: b.n + ' (ek) ₹' + b.p, fn: sut(b, false) });
  btns.push({ label: SUTTA_COMBO.n + ' ₹' + SUTTA_COMBO.p, fn: sut(SUTTA_COMBO, true) });
  btns.push({ label: 'Leave', fn: closeDialog });
  const d = { title: 'Chai tapri', text: (note || 'Bhaiya, ek Gold Flake dena. You have ₹' + money + '.') + '  Loose sutta: small stamina refill and 6 s of calm.', buttons: btns };
  if (dialog) { dialog = d; renderDialog(); } else openDialog(d);
}

// ---- per frame: the player's cigarette, the arm, and the smoke ----
function updateSutta(dt) {
  calmT = Math.max(0, calmT - dt);
  if (sutT > 0) sutT -= dt;
  const f = pl.fig, on = sutT > 0 && !pl.vehicle;
  cigG.visible = on;
  if (on) {
    const burn = clamp(sutT / SUTTA_BURN, 0, 1);                 // the stick gets shorter as it burns (a long dev stick stays full)
    const len = 0.45 + 0.55 * burn;
    cigBody.scale.x = len; cigBody.position.x = -0.05 * (1 - len); cigTip.position.x = 0.05 * len + 0.006 - 0.05 * (1 - len); cigGlow.position.x = cigTip.position.x + 0.004;
    // raise the arm to the face while standing still or strolling; let it swing again when running
    sutArm += (((Math.abs(pl.speed) < 3) ? 1 : 0) - sutArm) * Math.min(1, dt * 7);
    f.armL.rotation.z = f.armL.rotation.z * (1 - sutArm) + 2.05 * sutArm;
    sutDrag -= dt;
    if (sutDrag < 0) sutDrag = 2.4 + Math.random() * 1.4;
    const dragging = sutDrag > 2.2 ? 1 : 0;                      // a quick pull makes the tip flare
    cigGlow.scale.setScalar(0.075 + 0.018 * Math.sin(gameT * 9) + dragging * 0.05);
    f.grp.updateMatrixWorld(true);
    cigTip.getWorldPosition(_sv);
    sutWisp -= dt;
    if (sutWisp <= 0) { sutWisp = 0.14; puff(_sv.x, _sv.y + 0.02, _sv.z, (Math.random() - 0.5) * 0.06, 0.38 + Math.random() * 0.12, (Math.random() - 0.5) * 0.06, 2.6, 0.07, 0.3, 0.7); }
    sutExhale -= dt;
    if (sutExhale <= 0) {                                         // blow a bigger cloud out of the mouth
      sutExhale = 2.6 + Math.random() * 1.2;
      f.grp.localToWorld(_sv.set(0.15, 1.6, 0));
      const hx = Math.cos(pl.h), hz = Math.sin(pl.h);
      puff(_sv.x, _sv.y, _sv.z, hx * 0.5, 0.22, hz * 0.5, 3.0, 0.14, 0.5, 0.8);
    }
  } else sutArm += (0 - sutArm) * Math.min(1, dt * 7);
  // seated customers at the chai stalls: a thin curl from the cigarette and now and then a puff of smoke
  for (let i = 0; i < smokerSpots.length; i++) {
    const m = smokerSpots[i];
    if (Math.abs(m[0] - pl.x) > 45 || Math.abs(m[2] - pl.z) > 45) continue;
    m[4] = (m[4] || Math.random() * 2) - dt;
    if (m[4] <= 0) {
      m[4] = 0.5 + Math.random() * 0.3;
      m[5] = (m[5] || 0) + 1;
      if (m[5] % 6 === 0) puff(m[0] - Math.cos(m[3]) * 0.1, m[1] + 0.04, m[2] - Math.sin(m[3]) * 0.1, Math.cos(m[3]) * 0.3, 0.2, Math.sin(m[3]) * 0.3, 3.0, 0.14, 0.45, 0.75);
      else puff(m[0], m[1] + 0.02, m[2], (Math.random() - 0.5) * 0.04, 0.32 + Math.random() * 0.1, (Math.random() - 0.5) * 0.04, 2.4, 0.06, 0.26, 0.6);
    }
  }
  updateSmoke(dt);
}
