'use strict';

// =====================================================================
// 23b. SHOPS: walk up to a shopfront, press E (In/out on a phone) and buy, steal or rob.
// Extends the stall system in 23-vehicle-systems.js. Chai, golgappa and juice stalls are untouched.
// Prices are rough 2025 Delhi street/market prices (CP and Janpath run a little dearer than the lanes).
// =====================================================================
pl.inv = {};      // what the player carries: item name -> count (shown in the pause menu)

// item: n = name, p = price in rupees, st = stamina it restores (food), inv = true keeps it in the bag
const SHOP_TYPES = {
  kirana: { letter: 'K', col: '#e8892b', board: '#c8691a', rob: true, lines: ['Aur kuch?', 'Le lo bhaiya!'], items: [
    { n: 'Cold drink', p: 20, st: 25 }, { n: 'Chips', p: 10, st: 12 }, { n: 'Gutka', p: 10, inv: true }, { n: 'Matchbox', p: 2, inv: true }] },
  dhaba: { letter: 'D', col: '#d9372b', board: '#a3261c', rob: false, lines: ['Garam garam khana!', 'Baitho, baitho!'], items: [
    { n: 'Veg thali', p: 150, st: 100 }, { n: 'Aloo paratha', p: 60, st: 45 }, { n: 'Lassi', p: 50, st: 30 }] },
  clothes: { letter: 'C', col: '#9b59d0', board: '#6b3a99', rob: true, lines: ['Sasta laga dunga!', 'Dekho, dekho!'], items: [
    { n: 'Cap', p: 250, inv: true }, { n: 'Sunglasses', p: 200, inv: true }] },
  mobile: { letter: 'G', col: '#2f7fd8', board: '#1f5aa0', rob: true, lines: ['Original hai, bhaiya!', 'Warranty milegi!'], items: [
    { n: 'Phone charger', p: 350, inv: true }, { n: 'Earphones', p: 200, inv: true }] },
  sweet: { letter: 'S', col: '#e85d9a', board: '#b23c73', rob: true, lines: ['Taaza mithai!', 'Garam jalebi!'], items: [
    { n: 'Jalebi', p: 50, st: 35 }, { n: 'Samosa', p: 20, st: 20 }, { n: 'Kaju barfi', p: 180, st: 60 }] },
  chemist: { letter: '+', col: '#2fae5f', board: '#1f7d43', rob: false, lines: ['Kya takleef hai?', 'Parchi hai?'], items: [
    { n: 'ORS packet', p: 22, st: 35 }, { n: 'Glucose-D', p: 55, st: 60 }, { n: 'Crocin strip', p: 30, inv: true }, { n: 'Band-aid', p: 10, inv: true }] }
};

// kind 'cp': a point on the pavement at radius r and angle a (shop is the way toward the centre of the block)
// kind 'xz': start at (x, z) on the road side and walk toward dir (+1 east, -1 west) until we are off the road
const SHOP_DEFS = [
  ['cp', 102.4, 3 * PI / 8, 'kirana', 'Sharma Paan Bhandar', 1],
  ['cp', 69.6, 7 * PI / 8, 'dhaba', 'Rajdhani Dhaba', -1],
  ['cp', 156.6, 11 * PI / 8, 'clothes', 'Fashion Corner', 1],
  ['cp', 123.4, 13 * PI / 8, 'mobile', 'Palika Mobile Zone', -1],
  ['cp', 102.4, 13 * PI / 8, 'sweet', 'Chhote Lal Mithaiwala', 1],
  ['cp', 156.6, 5 * PI / 8, 'chemist', 'Gupta Medical Hall', 1],
  ['xz', 4.2, 237.5, 'kirana', 'Rinku Cold Drinks & Paan', 1],
  ['xz', -4.2, 277.5, 'clothes', 'Tibetan Caps & Shades', -1],
  ['xz', 4.2, 312.5, 'mobile', 'Gadget Gali Mobiles', 1],
  ['xz', -4.2, 347.5, 'dhaba', 'Janpath Chaat Dhaba', -1],
  ['xz', 3.6, -250, 'sweet', 'Old Famous Jalebi Wala', 1],
  ['xz', -3.6, -300, 'chemist', 'Jan Seva Medical Store', -1]
];

const shopSpots = [];
function shopFree(x, z) { return !roadAt(x, z, 0.6) && !pointBlocked(x, z, 0.7); }
(function buildShops() {
  const leg = new THREE.BoxGeometry(0.06, 0.55, 0.06), legMat = new THREE.MeshBasicMaterial({ color: 0x2b2d31 });
  for (const d of SHOP_DEFS) {
    let x, z, dx, dz;
    if (d[0] === 'cp') {
      const ca = Math.cos(d[2]), sa = Math.sin(d[2]), out = d[5];       // out = +1: shop is toward the centre
      dx = -ca * out; dz = -sa * out;
      let r = d[1];
      for (let i = 0; i < 8 && !shopFree(r * ca, r * sa); i++) r += out * 0.5;
      x = r * ca; z = r * sa;
    } else {
      dx = d[5]; dz = 0; x = d[1]; z = d[2];
      for (let i = 0; i < 16 && !shopFree(x, z); i++) x += dx * 0.5;
    }
    const T = SHOP_TYPES[d[3]];
    const s = { x, z, type: d[3], name: d[4], T, dx, dz, keeper: { x: x + dx * 2.3, z: z + dz * 2.3 }, refuseT: 0, tillT: 0 };
    shopSpots.push(s);
    // a little signboard beside the spot, facing the street, so you can see where the shop is
    const tex = makeTex(256, 80, (g, w, h) => {
      g.fillStyle = T.board; g.fillRect(0, 0, w, h);
      g.fillStyle = T.col; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8);
      g.fillStyle = '#fffbe8'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = 34; g.font = 'bold ' + fs + 'px Trebuchet MS, Segoe UI, sans-serif';
      while (g.measureText(s.name).width > w - 20 && fs > 14) { fs -= 2; g.font = 'bold ' + fs + 'px Trebuchet MS, Segoe UI, sans-serif'; }
      g.fillText(s.name, w / 2, h / 2 + 1);
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.3, 0.06), new THREE.MeshBasicMaterial({ map: tex }));
    const tx = -dz, tz = dx;                                              // along the shopfront
    board.position.set(x + dx * 1.1 + tx * 1.3, 1.0, z + dz * 1.1 + tz * 1.3);
    board.rotation.y = Math.atan2(-dx, -dz);
    scene.add(board);
    const post = new THREE.Mesh(leg, legMat);
    post.position.set(board.position.x, 0.5, board.position.z);
    scene.add(post);
  }
})();

function nearShop(maxD) {
  let best = null, bd = maxD || 2.6;
  for (const s of shopSpots) { const d = hyp(s.x - pl.x, s.z - pl.z); if (d < bd) { bd = d; best = s; } }
  return best;
}

function invText() {
  const k = Object.keys(pl.inv);
  return k.length ? 'Bag: ' + k.map((n) => n + (pl.inv[n] > 1 ? ' x' + pl.inv[n] : '')).join(', ') : 'Bag: empty';
}
function refreshInv() { const e = document.getElementById('invList'); if (e) e.textContent = invText(); }
refreshInv();
function giveItem(it) {
  if (it.st) { pl.stam = clamp(pl.stam + it.st, 0, 100); if (it.st >= 45) pl.boost = Math.max(pl.boost, 15); }
  if (it.inv) { pl.inv[it.n] = (pl.inv[it.n] || 0) + 1; refreshInv(); }
}

function shopMenu(s, note) {
  const btns = s.T.items.map((it) => ({ label: 'Buy ' + it.n + ' ₹' + it.p, fn: () => shopBuy(s, it) }));
  btns.push({ label: 'Steal', fn: () => shopSteal(s) });
  if (s.T.rob) btns.push({ label: 'Rob the till', fn: () => shopRob(s) });
  btns.push({ label: 'Leave', fn: closeDialog });
  const d = { title: s.name, text: note || 'You have ₹' + money + '.', buttons: btns };
  if (dialog) { dialog = d; renderDialog(); } else openDialog(d);
}
function shopBuy(s, it) {
  if (money < it.p) { Snd.blip('bad'); shopMenu(s, it.n + ' costs ₹' + it.p + '. You have only ₹' + money + '.'); return; }
  money -= it.p; giveItem(it); Snd.blip('ok');
  shopMenu(s, 'Bought ' + it.n + '. You have ₹' + money + ' left.');
}
function shopSteal(s) {
  const it = pick(s.T.items);
  closeDialog();
  s.refuseT = gameT + 60;
  if (Math.random() < 0.6) { giveItem(it); hintFlash('Chupke se utha liya!'); Snd.blip('ok'); }
  else { say(s.keeper, 'Chor! Pakdo isko!', 3.2); addWanted(1); }
}
function shopRob(s) {
  if (gameT < s.tillT) { shopMenu(s, 'The till is empty. Come back in a few minutes.'); return; }
  closeDialog();
  const cash = 200 + Math.floor(Math.random() * 601);
  money += cash; s.tillT = gameT + 180; s.refuseT = gameT + 60;
  say(s.keeper, 'Mera gallaa! Police ko bulao!', 3.2);
  toast('You took ₹' + cash, 'Run before the police come.', 'bad', 2.6);
  addWanted(2);
}
// E near a shop: returns true when the press was used up (so no stall is used)
function useShop() {
  const s = nearShop();
  if (!s) return false;
  if (gameT < s.refuseT) { say(s.keeper, 'Nikal yahan se!', 2.4); Snd.blip('bad'); return true; }
  say(s.keeper, pick(s.T.lines), 2.2);
  shopMenu(s);
  return true;
}
