'use strict';

// =====================================================================
// 23d. MOMO CARTS: the menu, the vendor's chatter and the steam. The carts themselves are built by momoThela() in 07-street-life.js.
// Prices are rough Delhi street prices for a plate of 8 with red chutney (steam about ₹50, fried ₹70, tandoori ₹80-150, kurkure dearer).
// Each plate refills stamina and gives a sprint boost (pl.boost = seconds of cheap sprinting); the pricier the momo, the more of both.
// =====================================================================
const MOMO_MENU = [
  { n: 'Steam momos', p: 50, st: 25, boost: 10 },
  { n: 'Fried momos', p: 70, st: 35, boost: 15 },
  { n: 'Tandoori momos', p: 90, st: 45, boost: 20 },
  { n: 'Kurkure momos', p: 110, st: 55, boost: 25 }
];
const MOMO_BUY_LINES = ['Ye lo bhaiya, garam garam!', 'Bhaiya chutney extra?', 'Mayonnaise khatam hai, red chutney chalegi?', 'Aath piece, bhaiya. Chutney extra?'];
const MOMO_IDLE_LINES = ['Bhaiya chutney extra?', 'Mayonnaise khatam hai', 'Garam momos, bhaiya!', 'Aao bhaiya, tandoori momos!'];

function nearMomo(s) { for (const m of momoSpots) if (hyp(m.x - s[0], m.z - s[1]) < 3) return m; return null; }
function momoMenu(s, note) {
  const cart = nearMomo(s), vendor = cart ? { x: cart.vx, z: cart.vz } : { x: s[0], z: s[1] };
  const btns = MOMO_MENU.map((it) => ({
    label: it.n + ' ₹' + it.p,
    fn: () => {
      if (money < it.p) { Snd.blip('bad'); momoMenu(s, it.n + ' costs ₹' + it.p + '. You have only ₹' + money + '.'); return; }
      money -= it.p; pl.stam = clamp(pl.stam + it.st, 0, 100); pl.boost = Math.max(pl.boost, it.boost); healPlayer(Math.ceil(it.st * 0.5)); Snd.blip('ok'); closeDialog();
      say(vendor, pick(MOMO_BUY_LINES), 3, 2.1);
      hintFlash(it.n + ': ₹' + it.p + '. Plate of 8. You feel ready to run.');
    }
  }));
  btns.push({ label: 'Leave', fn: closeDialog });
  const d = { title: 'Momos', text: (note || 'Bhaiya, ek plate momos dena. You have ₹' + money + '.') + '  Each plate gives stamina and a sprint boost.', buttons: btns };
  if (dialog) { dialog = d; renderDialog(); } else openDialog(d);
}

// steam from the steamer lid, and the vendor now and then calling out (only for carts near the player)
function updateMomos(dt) {
  const near = IS_TOUCH ? 30 : 45;
  for (let i = 0; i < momoSpots.length; i++) {
    const m = momoSpots[i];
    if (Math.abs(m.x - pl.x) > near || Math.abs(m.z - pl.z) > near) continue;
    m.steamT -= dt;
    if (m.steamT <= 0) {
      m.steamT = 0.3 + Math.random() * 0.15;
      const a = Math.random() * TAU, r = 0.18 * Math.random();
      puff(m.lidX + Math.cos(a) * r, m.lidY, m.lidZ + Math.sin(a) * r, (Math.random() - 0.5) * 0.12, 0.55 + Math.random() * 0.2, (Math.random() - 0.5) * 0.12, 2.2, 0.18, 0.7, 0.85, 0xffffff);
    }
    m.talkT -= dt;
    if (m.talkT <= 0) {
      m.talkT = 14 + Math.random() * 12;
      if (!pl.vehicle && hyp(m.vx - pl.x, m.vz - pl.z) < 9) say({ x: m.vx, z: m.vz }, pick(MOMO_IDLE_LINES), 2.6, 2.1);
    }
  }
}
