'use strict';

// =====================================================================
// 23b. SHOPS: stand at a shop counter, press E (In/out on a phone) and buy, steal or rob.
// Extends the stall system in 23-vehicle-systems.js. Chai, golgappa and juice stalls are untouched.
// Prices are rough 2025 Delhi street/market prices (CP and Janpath run a little dearer than the lanes).
// =====================================================================
pl.inv = {};      // what the player carries: item name -> count (shown in the pause menu)

// Data is in 05b-shop-defs.js, builders in 05c-shop-build.js, spots and interiors in 07b-shop-interiors.js.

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
  if (it.st) {
    let st = it.st;
    if (it.drink && drinkHalf()) {                                   // Faizu: Fanta is a full refill + 15 s boost, other drinks give half
      if (it.n === 'Fanta') { pl.stam = 100; pl.boost = Math.max(pl.boost, 15); st = 0; } else st = Math.round(st / 2);
    }
    pl.stam = clamp(pl.stam + st, 0, 100); if (it.st >= 45) pl.boost = Math.max(pl.boost, 15);
  }
  if (it.st && !it.sut) healPlayer(Math.ceil(it.st * 0.5));
  if (it.sut) smokeSutta(it);
  if (it.inv) { pl.inv[it.n] = (pl.inv[it.n] || 0) + 1; refreshInv(); }
}

function shopMenu(s, note) {
  const btns = s.T.items.map((it) => ({ label: 'Buy ' + it.n + ' ₹' + it.p, fn: () => shopBuy(s, it) }));
  btns.push({ label: 'Steal', fn: () => shopSteal(s) });
  if (s.T.rob) btns.push({ label: 'Rob the till', fn: () => shopRob(s) });
  btns.push({ label: 'Leave', fn: closeDialog });
  const d = { title: s.name, text: (note || 'You have ₹' + money + '.') + '  Steal: ' + Math.round((pl.stealChance || 0.6) * 100) + '% free item, else police.' + (s.T.rob ? ' Rob the till: ₹200-800, 2 stars.' : ''), buttons: btns };
  if (dialog) { dialog = d; renderDialog(); } else openDialog(d);
}
function shopBuy(s, it) {
  if (money < it.p) { Snd.blip('bad'); shopMenu(s, it.n + ' costs ₹' + it.p + '. You have only ₹' + money + '.'); return; }
  money -= it.p; giveItem(it); Snd.blip('ok');
  if (it.n === 'Fanta' && fantaBought()) return;                     // Faizu drinks it, says his Fanta line
  if (it.sut) { closeDialog(); suttaBought(it, s.keeper); return; }       // back to the street so you see yourself light up
  shopMenu(s, 'Bought ' + it.n + '. You have ₹' + money + ' left.');
}
function shopSteal(s) {
  const it = pick(s.T.items);
  closeDialog();
  s.refuseT = gameT + 60;
  if (Math.random() < (pl.stealChance || 0.6)) { giveItem(it); hintFlash('Chupke se utha liya!'); Snd.blip('ok'); charEvent('steal'); }
  else { gaaliSay('steal', s.keeper); addWanted(1); charEvent('stealfail'); }
}
function shopRob(s) {
  if (gameT < s.tillT) { shopMenu(s, 'The till is empty. Come back in a few minutes.'); return; }
  closeDialog();
  const cash = 200 + Math.floor(Math.random() * 601);
  money += cash; s.tillT = gameT + 180; s.refuseT = gameT + 60;
  gaaliSay('steal', s.keeper);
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
