'use strict';

// =====================================================================
// 16. DIALOGS, SPEECH BUBBLES, STREET ABUSE
// =====================================================================
let dialog = null;
const dlg = { box: $('dialog'), title: $('dlgTitle'), text: $('dlgText'), amt: $('dlgAmount'), val: $('dlgVal'), minus: $('dlgMinus'), plus: $('dlgPlus'), btns: $('dlgBtns') };
function renderDialog() {
  const d = dialog;
  if (!d) return;
  dlg.title.textContent = d.title; dlg.text.textContent = d.text;
  dlg.amt.style.display = d.amount ? 'flex' : 'none';
  if (d.amount) dlg.val.textContent = '₹' + d.amount.value;
  dlg.btns.innerHTML = '';
  d.buttons.forEach((b, i) => {
    const bt = document.createElement('button');
    bt.className = 'btn small';
    bt.textContent = (i + 1) + '. ' + b.label;
    bt.addEventListener('click', () => { if (dialog === d) b.fn(); });
    dlg.btns.appendChild(bt);
  });
}
function openDialog(d) {
  dialog = d;
  renderDialog();
  setState(STATE.PAUSED);
}
function closeDialog() {
  dialog = null;
  if (state === STATE.PAUSED) setState(STATE.PLAYING);
}
function dlgStep(dir) {
  if (!dialog || !dialog.amount) return;
  const a = dialog.amount;
  a.value = clamp(a.value + dir * a.step, a.min, a.max);
  dlg.val.textContent = '₹' + a.value;
}
dlg.minus.addEventListener('click', () => dlgStep(-1));
dlg.plus.addEventListener('click', () => dlgStep(1));

const bubbles = [];
(function () {
  const els = document.querySelectorAll('.bubble');
  for (let i = 0; i < els.length; i++) bubbles.push({ el: els[i], t: 0, obj: null, y: 2.1 });
})();
function say(obj, text, dur, yOff) {
  if (!bubbles.length) return;
  let b = bubbles[0];
  for (const c of bubbles) { if (c.obj === obj) { b = c; break; } if (c.t < b.t) b = c; }
  b.obj = obj; b.t = dur || 2.6; b.y = yOff || (obj.T ? (obj.T.len > 5 ? 3.9 : 2.4) : 2.15);
  b.el.textContent = text;
}
const _bv = new THREE.Vector3();
function updateBubbles(dt) {
  for (const b of bubbles) {
    if (b.t <= 0) { if (b.el.style.display !== 'none') b.el.style.display = 'none'; continue; }
    b.t -= dt;
    _bv.set(b.obj.x, b.y, b.obj.z).project(camera);
    if (b.t <= 0 || _bv.z > 1 || Math.abs(_bv.x) > 1.05 || Math.abs(_bv.y) > 1.05) { b.el.style.display = 'none'; continue; }
    b.el.style.display = 'block';
    const hw = b.el.offsetWidth / 2 + 4, bx = clamp((_bv.x * 0.5 + 0.5) * window.innerWidth, hw, window.innerWidth - hw);      // never past the screen edge
    b.el.style.transform = 'translate(-50%, -100%) translate(' + bx.toFixed(1) + 'px,' + ((-_bv.y * 0.5 + 0.5) * window.innerHeight).toFixed(1) + 'px)';
  }
}
// what people shout: the full Delhi-street versions, or the mild set when "Clean language" is on
const ABUSE = ['Behn chod!', 'Teri maa ka bhosda!', 'Abe saale, gaadi chhod!', 'Andha hai kya?', 'Baap ka road samjha hai kya?', 'Ruk, abhi police bulata hoon!', 'Abe oye, dekh ke chala!', 'Saale, pagal hai kya?'];
const MILD = ['Andha hai kya?', 'Baap ka road samjha hai kya?', 'Ruk, abhi police bulata hoon!', 'Abe oye, dekh ke chala!', 'Arre bhai, yeh kya tareeka hai?', 'Pagal hai kya?', 'Hadd hai yaar!', 'Gaadi chhod, meri hai!'];
const KIDLINES = ['Bhaiya, dheere chalao!', 'Uncle, dekh ke!'];
let cleanLang = false, abuseCd = 0;
function toggleClean() { cycleGaali(); }        // the pause-menu button now cycles Gaali: Full / Mild / Off (20b-gaali.js)
function stareAt(x, z) {
  for (const p of peds) {
    if (p.dog) continue;
    if (Math.abs(p.x - x) < 15 && Math.abs(p.z - z) < 15) { p.stareT = 3 + Math.random() * 2.5; p.sx = x; p.sz = z; p.film = Math.random() < 0.3; }
  }
}
function shoutAt(obj, force, sit) {       // sit: crash (default), honk, punch, steal, carjack or cop (see 20b-gaali.js)
  if (abuseCd > 0 && !force) return;
  abuseCd = 1.4;
  const kid = obj.fig && obj.fig.P && obj.fig.P.small;
  if (kid) { say(obj, rpick(KIDLINES), 2.8); Snd.shout(clamp(1 - hyp(obj.x - pl.x, obj.z - pl.z) / 40, 0.15, 1), 1.6); stareAt(obj.x, obj.z); return; }
  if (typeof gaaliSay === 'function' && typeof GAALI_DATA !== 'undefined') { gaaliSay(sit || 'crash', obj); stareAt(obj.x, obj.z); return; }
  say(obj, rpick(cleanLang ? MILD : ABUSE), 2.8);       // fallback: the text-only lines
  Snd.shout(clamp(1 - hyp(obj.x - pl.x, obj.z - pl.z) / 40, 0.15, 1), 1);
  stareAt(obj.x, obj.z);
}
