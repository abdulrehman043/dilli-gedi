'use strict';

// =====================================================================
// 4b. TEXTURES — every surface texture is painted in code on a small canvas
// =====================================================================
let _ts = 9001;
function trnd() { _ts = (_ts * 16807) % 2147483647; return (_ts - 1) / 2147483646; }
function makeTex(w, h, draw, rep) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  if (g) { try { draw(g, w, h); } catch (e) { /* leave the canvas blank */ } }
  const t = new THREE.CanvasTexture(cv);
  if (rep) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); }
  t.anisotropy = 4;
  return t;
}
function texSpeck(g, w, h, n, lo, hi, a) {
  for (let i = 0; i < n; i++) {
    const v = Math.floor(lo + trnd() * (hi - lo));
    g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + a + ')';
    g.fillRect(trnd() * w, trnd() * h, 1 + trnd() * 1.6, 1 + trnd() * 1.6);
  }
}
function texBlot(g, w, h, n, rgb, a, rmin, rmax) {     // soft stains that wrap round the edges so the tile repeats cleanly
  for (let i = 0; i < n; i++) {
    const x = trnd() * w, y = trnd() * h, r = rmin + trnd() * (rmax - rmin);
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const cx = x + ox * w, cy = y + oy * h;
      if (cx + r < 0 || cx - r > w || cy + r < 0 || cy - r > h) continue;
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      gr.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  }
}
// does this device have a Devanagari font? (if not, Hindi would draw as identical empty boxes)
const HINDI_OK = (function () {
  try {
    const c = document.createElement('canvas'); c.width = 28; c.height = 28;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g || !g.getImageData) return false;
    const sig = (ch) => {
      g.clearRect(0, 0, 28, 28); g.fillStyle = '#000'; g.font = '20px sans-serif'; g.textBaseline = 'top'; g.fillText(ch, 2, 2);
      const d = g.getImageData(0, 0, 28, 28).data;
      let s = 0, n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 60) { n++; s = (s * 31 + i) % 1000003; }
      return n + ':' + s;
    };
    const a = sig('\u0915'), b = sig('\u092E'), e = sig('\u0926');
    return a !== b && b !== e && a.charAt(0) !== '0';
  } catch (err) { return false; }
})();
const UIFONT = 'Arial, "Noto Sans", "Noto Sans Devanagari", "Nirmala UI", Helvetica, sans-serif';

function drawWindow(g, w, h, lit) {
  g.fillStyle = '#d8d3c6'; g.fillRect(0, 0, w, h);
  const gr = g.createLinearGradient(0, 0, 0, h);
  if (lit) { gr.addColorStop(0, '#fff0b8'); gr.addColorStop(1, '#f0b55a'); } else { gr.addColorStop(0, '#162230'); gr.addColorStop(1, '#3b546a'); }
  g.fillStyle = gr; g.fillRect(5, 5, w - 10, h - 10);
  if (lit) {
    g.fillStyle = 'rgba(176,84,52,0.6)';
    g.beginPath(); g.moveTo(5, 5); g.lineTo(w * 0.42, 5); g.lineTo(5, h * 0.8); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(w - 5, 5); g.lineTo(w * 0.58, 5); g.lineTo(w - 5, h * 0.8); g.closePath(); g.fill();
  } else {
    g.fillStyle = 'rgba(255,255,255,0.14)';
    g.beginPath(); g.moveTo(6, h * 0.55); g.lineTo(w * 0.7, 6); g.lineTo(w - 6, 6); g.lineTo(6, h * 0.82); g.closePath(); g.fill();
  }
  g.fillStyle = lit ? '#7a6548' : '#d8d3c6';
  g.fillRect(w / 2 - 2, 5, 4, h - 10); g.fillRect(5, h * 0.34 - 2, w - 10, 4);
  g.strokeStyle = lit ? 'rgba(70,45,20,0.55)' : 'rgba(205,205,200,0.3)'; g.lineWidth = 1;     // window grille
  for (let y = h * 0.34 + 8; y < h - 7; y += 8) { g.beginPath(); g.moveTo(5, y); g.lineTo(w - 5, y); g.stroke(); }
  g.fillStyle = '#bdb7a8'; g.fillRect(0, h - 4, w, 4);
}
// six kinds of shop interior, as seen from the street
const SHOP_KINDS = 6;
function drawShop(g, w, h, lit, kind) {
  const cols = ['#d9534f', '#f0ad4e', '#5bc0de', '#5cb85c', '#e8e8e8', '#c060a0', '#f2c94c', '#7b68c8', '#ff7f50'];
  const pc = () => cols[Math.floor(trnd() * cols.length)];
  const A = lit ? 1 : 0.5, wood = lit ? '#8a6a3c' : '#3a2f24';
  g.fillStyle = lit ? (kind === 3 || kind === 4 ? '#eef3f6' : '#f3d58f') : '#1b1f26'; g.fillRect(0, 0, w, h);
  if (kind === 0) {            // kirana: shelves of packets, hanging sachet strips, sacks
    for (let r = 0; r < 3; r++) { const y = 20 + r * 22; g.globalAlpha = 1; g.fillStyle = wood; g.fillRect(6, y + 16, w - 12, 3); g.globalAlpha = A; for (let x = 8; x < w - 14; x += 8) { const hh = 6 + trnd() * 9; g.fillStyle = pc(); g.fillRect(x, y + 16 - hh, 6, hh); } }
    for (let x = 10; x < w; x += 12) { const c = pc(); for (let k = 0; k < 4; k++) { g.fillStyle = c; g.fillRect(x, 2 + k * 6, 5, 5); } }
    g.globalAlpha = 1;
    for (const x of [16, 44, 96]) { g.fillStyle = lit ? '#cbb893' : '#4a4234'; g.beginPath(); g.ellipse(x, h - 34, 13, 10, 0, 0, TAU); g.fill(); }
  } else if (kind === 1) {     // cloth: bolts of fabric and folded piles
    g.globalAlpha = A;
    for (let x = 6; x < w - 8; x += 9) { g.fillStyle = pc(); g.fillRect(x, 8, 7, 46 + trnd() * 10); }
    for (let r = 0; r < 4; r++) for (let x = 8; x < w - 20; x += 22) { g.fillStyle = pc(); g.fillRect(x, 66 + r * 7, 20, 6); }
    g.globalAlpha = 1; g.fillStyle = lit ? '#c98a9a' : '#3a2a30';
    g.beginPath(); g.ellipse(102, 50, 9, 22, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(102, 22, 6, 0, TAU); g.fill();
  } else if (kind === 2) {     // sweet shop: glass counter with trays
    g.globalAlpha = A;
    for (let r = 0; r < 2; r++) { g.fillStyle = wood; g.fillRect(6, 30 + r * 22, w - 12, 3); for (let x = 10; x < w - 16; x += 14) { g.fillStyle = pc(); g.fillRect(x, 16 + r * 22, 11, 14); } }
    g.globalAlpha = 1; g.fillStyle = lit ? 'rgba(210,235,245,0.75)' : 'rgba(60,80,95,0.8)'; g.fillRect(4, h - 58, w - 8, 30);
    const sw = ['#f2a516', '#f7e3a1', '#e8743b', '#fff6e0', '#8a4b22', '#f2c94c'];
    for (let r = 0; r < 2; r++) for (let x = 10; x < w - 10; x += 7) { g.fillStyle = sw[(Math.floor(x / 21) + r) % sw.length]; g.globalAlpha = lit ? 1 : 0.55; g.beginPath(); g.arc(x, h - 50 + r * 13, 3, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  } else if (kind === 3) {     // mobile and electronics: backlit wall of boxes
    for (let r = 0; r < 4; r++) for (let x = 8; x < w - 12; x += 15) { g.globalAlpha = A; g.fillStyle = (r + Math.floor(x / 15)) % 3 ? '#20262e' : pc(); g.fillRect(x, 10 + r * 19, 10, 15); g.fillStyle = lit ? '#9fd8ff' : '#2a3a4a'; g.fillRect(x + 1.5, 12 + r * 19, 7, 10); }
    g.globalAlpha = 1;
  } else if (kind === 4) {     // chemist: tidy white shelves and a green cross
    for (let r = 0; r < 4; r++) { g.fillStyle = lit ? '#b9c4cc' : '#2e353c'; g.fillRect(6, 24 + r * 17, w - 12, 2); g.globalAlpha = A; for (let x = 8; x < w - 12; x += 6) { g.fillStyle = trnd() < 0.6 ? '#f4f4f4' : pc(); const hh = 5 + trnd() * 7; g.fillRect(x, 24 + r * 17 - hh, 4.5, hh); } g.globalAlpha = 1; }
    g.fillStyle = lit ? '#1faa55' : '#125c30'; g.fillRect(w - 26, 4, 6, 16); g.fillRect(w - 31, 9, 16, 6);
  } else {                     // fruit and juice: pyramids of fruit in baskets
    const fr = ['#f08a24', '#c8322b', '#6aa84f', '#f2c94c', '#8e44ad'];
    for (let b2 = 0; b2 < 4; b2++) { const bx = 16 + b2 * 30, c = fr[b2 % fr.length]; g.globalAlpha = A; for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) { g.fillStyle = c; g.beginPath(); g.arc(bx + (k - r / 2) * 7, 34 + r * 7, 3.6, 0, TAU); g.fill(); } g.globalAlpha = 1; g.fillStyle = wood; g.fillRect(bx - 13, 62, 26, 8); }
    for (let x = 10; x < w - 6; x += 9) { g.fillStyle = '#f2c94c'; g.globalAlpha = A; g.fillRect(x, 2, 4, 12); } g.globalAlpha = 1;
  }
  g.fillStyle = lit ? '#5a3d2b' : '#0e1013';                     // shopkeeper
  g.beginPath(); g.arc(w * 0.7, h - 44, 7, 0, TAU); g.fill(); g.fillRect(w * 0.7 - 10, h - 38, 20, 12);
  g.fillStyle = lit ? '#7a5632' : '#33271b'; g.fillRect(0, h - 27, w, 27);
  g.fillStyle = lit ? '#a87c48' : '#4a3a28'; g.fillRect(0, h - 27, w, 4);
  g.fillStyle = '#cfc8b8'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
}
function drawBand(g, w, h, lit) {
  for (let x = 0; x < w; x += 16) {
    const on = lit && trnd() < 0.62;
    const gr = g.createLinearGradient(0, 0, 0, h);
    if (on) { gr.addColorStop(0, '#fff0c0'); gr.addColorStop(1, '#f2c070'); } else { gr.addColorStop(0, '#16222f'); gr.addColorStop(1, lit ? '#22303f' : '#40607c'); }
    g.fillStyle = gr; g.fillRect(x, 0, 16, h);
  }
  if (!lit) { g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(0, 2, w, h * 0.3); }
  g.fillStyle = '#0f1820';
  for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1.5, h);
  g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2);
}
const HOARD_ADS = [
  ['#c21d1d', '#ffffff', 'MEGA MONSOON SALE', 'UP TO 50% OFF', '#ffd23f'],
  ['#0f4d8a', '#ffe36e', 'TOPPER COACHING', 'ADMISSIONS OPEN', '#ffffff'],
  ['#1f6b3a', '#ffffff', 'NAYA GHAR HOMES', '2 & 3 BHK FLATS', '#f2c94c'],
  ['#f2c94c', '#3a1a00', 'SHAADI BAND', 'BOOKINGS OPEN', '#c21d1d'],
  ['#15181c', '#5fe08f', 'MOBILE REPAIR', 'SAME DAY SERVICE', '#ffffff'],
  ['#8a1f6b', '#ffffff', 'GARAM CHAI \u20B910', 'KULHAD SPECIAL', '#ffd9a0']
];
const TEX = {
  asphalt: makeTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, h);
    texSpeck(g, w, h, 7000, 140, 255, 0.5);
    texBlot(g, w, h, 14, '30,30,30', 0.1, 18, 50);
    texBlot(g, w, h, 6, '255,255,255', 0.1, 20, 46);
    g.strokeStyle = 'rgba(20,20,20,0.22)'; g.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      let x = trnd() * w, y = trnd() * h;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (trnd() - 0.5) * 34; y += (trnd() - 0.5) * 34; g.lineTo(x, y); }
      g.stroke();
    }
  }, 1 / 9),
  paver: makeTex(256, 256, (g, w, h) => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const t = trnd();
      g.fillStyle = t < 0.12 ? '#e3bfa8' : (((i + j) % 2) ? '#efe9dc' : '#dbd2c0');
      g.fillRect(i * 32, j * 32, 32, 32);
    }
    g.strokeStyle = '#a69e90'; g.lineWidth = 1.5;
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); }
    texSpeck(g, w, h, 2500, 150, 255, 0.3);
    texBlot(g, w, h, 8, '40,35,30', 0.09, 18, 44);
  }, 1 / 4),
  plaster: makeTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f1f0ec'; g.fillRect(0, 0, w, h);
    texBlot(g, w, h, 26, '60,52,42', 0.07, 30, 80);
    texBlot(g, w, h, 12, '255,255,255', 0.09, 30, 70);
    for (let i = 0; i < 46; i++) {       // rain streaks
      const x = trnd() * w, y = trnd() * h, len = 30 + trnd() * 110;
      g.strokeStyle = 'rgba(50,44,38,0.07)'; g.lineWidth = 1 + trnd() * 2.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (trnd() - 0.5) * 3, y + len); g.stroke();
    }
    texSpeck(g, w, h, 3000, 180, 255, 0.22);
  }, 1 / 14),
  leaf: makeTex(128, 128, (g, w, h) => {
    g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, w, h);
    texBlot(g, w, h, 70, '0,0,0', 0.28, 5, 15);
    texBlot(g, w, h, 50, '255,255,255', 0.3, 4, 12);
    texSpeck(g, w, h, 1500, 60, 255, 0.35);
  }, 2),
  winDark: makeTex(64, 96, (g, w, h) => drawWindow(g, w, h, false)),
  winLit: makeTex(64, 96, (g, w, h) => drawWindow(g, w, h, true)),
  shopDark: [0, 1, 2, 3, 4, 5].map((k) => makeTex(128, 128, (g, w, h) => drawShop(g, w, h, false, k))),
  shopLit: [0, 1, 2, 3, 4, 5].map((k) => makeTex(128, 128, (g, w, h) => drawShop(g, w, h, true, k))),
  brick: makeTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c9c2b6'; g.fillRect(0, 0, w, h);                        // mortar
    for (let r = 0; r < 16; r++) for (let c = -1; c < 8; c++) {
      const v = 205 + Math.floor(trnd() * 50);
      g.fillStyle = 'rgb(' + v + ',' + (v - 6) + ',' + (v - 10) + ')';
      g.fillRect(c * 32 + (r % 2 ? 16 : 0) + 1, r * 16 + 1, 30, 14);
    }
    texBlot(g, w, h, 14, '40,30,25', 0.12, 20, 60);
    texSpeck(g, w, h, 2500, 120, 255, 0.2);
  }, 1 / 5),
  concrete: makeTex(256, 256, (g, w, h) => {
    g.fillStyle = '#eeeeec'; g.fillRect(0, 0, w, h);
    texBlot(g, w, h, 18, '50,50,50', 0.08, 30, 80);
    g.strokeStyle = 'rgba(40,40,40,0.28)'; g.lineWidth = 2;
    for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); }
    for (let i = 0; i < 30; i++) { const x = trnd() * w, y = trnd() * h; g.strokeStyle = 'rgba(40,36,32,0.08)'; g.lineWidth = 1 + trnd() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (trnd() - 0.5) * 4, y + 40 + trnd() * 120); g.stroke(); }
    texSpeck(g, w, h, 3500, 150, 255, 0.25);
  }, 1 / 12),
  // decals with transparency: road damage, litter, wall posters, paan stains
  decal: [
    makeTex(128, 128, (g, w, h) => {      // pothole with a puddle
      g.fillStyle = 'rgba(22,20,18,0.88)'; g.beginPath();
      for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, r = 40 + trnd() * 18; if (i === 0) g.moveTo(64 + r * Math.cos(a), 64 + r * Math.sin(a)); else g.lineTo(64 + r * Math.cos(a), 64 + r * Math.sin(a)); }
      g.closePath(); g.fill();
      const gr = g.createRadialGradient(60, 60, 4, 64, 64, 34); gr.addColorStop(0, 'rgba(150,165,175,0.75)'); gr.addColorStop(1, 'rgba(70,80,88,0.5)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(64, 66, 30, 24, 0.3, 0, TAU); g.fill();
    }),
    makeTex(128, 128, (g, w, h) => {      // litter
      const lc = ['#f4f4f4', '#3c8dbc', '#e05a9a', '#f2c94c', '#d9d9d9', '#7ac27a', '#f4f4f4', '#c9461f'];
      for (let i = 0; i < 34; i++) { g.save(); g.translate(10 + trnd() * 108, 10 + trnd() * 108); g.rotate(trnd() * 3); g.fillStyle = lc[Math.floor(trnd() * lc.length)]; g.fillRect(-3, -2, 4 + trnd() * 7, 3 + trnd() * 5); g.restore(); }
      texBlot(g, w, h, 5, '40,35,25', 0.3, 10, 26);
    }),
    makeTex(64, 64, (g, w, h) => {        // manhole cover
      g.fillStyle = '#3a3d42'; g.beginPath(); g.arc(32, 32, 30, 0, TAU); g.fill();
      g.strokeStyle = '#1c1e22'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 27, 0, TAU); g.stroke();
      g.lineWidth = 2; for (let i = 12; i < 56; i += 8) { g.beginPath(); g.moveTo(i, 10); g.lineTo(i, 54); g.stroke(); g.beginPath(); g.moveTo(10, i); g.lineTo(54, i); g.stroke(); }
    }),
    makeTex(128, 128, (g, w, h) => {      // tar patch
      g.fillStyle = 'rgba(18,18,20,0.6)'; g.beginPath(); g.moveTo(10, 16); g.lineTo(112, 8); g.lineTo(120, 104); g.lineTo(70, 120); g.lineTo(14, 110); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.stroke();
    })
  ],
  posters: makeTex(256, 128, (g, w, h) => {
    const ps = [['TO-LET', '2 ROOM SET', '#fffbe6', '#b3261e'], ['TUITION', 'CLASS 6 TO 12', '#e8f4ff', '#0f2f66'], ['PG ROOMS', 'BOYS / GIRLS', '#fff0f5', '#8a1f6b'], ['DRIVER WANTED', 'CALL TODAY', '#f4ffe8', '#1f6b3a'], ['SPOKEN ENGLISH', '90 DAYS COURSE', '#fff6d6', '#3a1a00']];
    let x = 4;
    ps.forEach((P, i) => {
      const pw = 44 + (i % 2) * 8, py = 6 + (i * 13) % 22, ph = 70 + (i % 3) * 12;
      g.save(); g.translate(x + pw / 2, py + ph / 2); g.rotate((i % 2 ? 1 : -1) * 0.04);
      g.fillStyle = P[2]; g.fillRect(-pw / 2, -ph / 2, pw, ph);
      g.fillStyle = P[3]; g.fillRect(-pw / 2, -ph / 2, pw, 16);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = 'bold 8px ' + UIFONT; g.fillText(P[0], 0, -ph / 2 + 8, pw - 4);
      g.fillStyle = P[3]; g.font = 'bold 7px ' + UIFONT; g.fillText(P[1], 0, -4, pw - 4);
      g.fillStyle = '#333'; g.font = '6px ' + UIFONT; g.fillText('98XXX XXXXX', 0, 12, pw - 4);
      g.restore(); x += pw + 5;
    });
  }),
  stain: makeTex(64, 64, (g, w, h) => {   // paan-red splatter at the foot of a wall
    for (let i = 0; i < 16; i++) { const x = 8 + trnd() * 48, y = 26 + trnd() * 36, r = 4 + trnd() * 10; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(120,30,18,0.75)'); gr.addColorStop(1, 'rgba(120,30,18,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.strokeStyle = 'rgba(110,28,16,0.5)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { const x = 10 + trnd() * 44; g.beginPath(); g.moveTo(x, 30 + trnd() * 10); g.lineTo(x + 1, 64); g.stroke(); }
    texBlot(g, w, h, 4, '30,25,20', 0.25, 10, 22);
  }),
  dot: makeTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }),
  crack: makeTex(128, 64, (g, w, h) => {
    g.strokeStyle = 'rgba(235,240,245,0.85)'; g.lineWidth = 1.2;
    for (let i = 0; i < 11; i++) { let x = 44, y = 30; g.beginPath(); g.moveTo(x, y); const a = i / 11 * TAU; for (let k = 0; k < 5; k++) { x += Math.cos(a + (trnd() - 0.5) * 0.9) * (8 + trnd() * 12); y += Math.sin(a + (trnd() - 0.5) * 0.9) * (6 + trnd() * 8); g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(200,190,170,0.22)'; g.fillRect(0, 0, w, h);
  }),
  barricade: makeTex(256, 128, (g, w, h) => {
    g.fillStyle = '#f2c81e'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#15181c'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
    for (let x = -20; x < w; x += 28) { g.beginPath(); g.moveTo(x, h - 10); g.lineTo(x + 14, h - 10); g.lineTo(x + 24, h); g.lineTo(x + 10, h); g.closePath(); g.fillStyle = '#f2c81e'; g.fill(); }
    g.fillStyle = '#15181c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (HINDI_OK) { g.font = 'bold 34px ' + UIFONT; g.fillText('\u0926\u093F\u0932\u094D\u0932\u0940 \u092A\u0941\u0932\u093F\u0938', w / 2, 40); g.font = 'bold 30px ' + UIFONT; g.fillText('DELHI POLICE', w / 2, 86); }
    else { g.font = 'bold 40px ' + UIFONT; g.fillText('DELHI POLICE', w / 2, 62); }
  }),
  horn: makeTex(256, 128, (g, w, h) => {  // the painted tailboard of a goods truck
    g.fillStyle = '#e8b21a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b3261e'; g.fillRect(0, 0, w, 16); g.fillRect(0, h - 22, w, 22);
    g.fillStyle = '#1f6b3a'; g.fillRect(8, 22, 60, 78); g.fillRect(w - 68, 22, 60, 78);
    g.fillStyle = '#f4f0e0'; g.beginPath(); g.arc(38, 61, 20, 0, TAU); g.fill(); g.beginPath(); g.arc(w - 38, 61, 20, 0, TAU); g.fill();
    g.fillStyle = '#b3261e'; g.beginPath(); g.arc(38, 61, 9, 0, TAU); g.fill(); g.beginPath(); g.arc(w - 38, 61, 9, 0, TAU); g.fill();
    g.fillStyle = '#15181c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 26px ' + UIFONT;
    g.fillText('HORN', w / 2, 40); g.font = 'bold 20px ' + UIFONT; g.fillText('OK', w / 2, 62); g.font = 'bold 22px ' + UIFONT; g.fillText('PLEASE', w / 2, 84);
    g.fillStyle = '#f4f0e0'; g.font = 'bold 13px ' + UIFONT; g.fillText('USE DIPPER AT NIGHT', w / 2, h - 11);
  }),
  shutter: makeTex(64, 64, (g, w, h) => {
    g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) { g.fillStyle = '#a4a4a4'; g.fillRect(0, y, w, 1.5); g.fillStyle = '#ffffff'; g.fillRect(0, y + 1.5, w, 1.5); }
    g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
    g.fillStyle = '#4a4a4a'; g.fillRect(w / 2 - 4, h - 9, 8, 6);
    texBlot(g, w, h, 9, '120,60,25', 0.3, 6, 20);
    for (let i = 0; i < 6; i++) { const x = trnd() * w; g.fillStyle = 'rgba(110,55,22,0.3)'; g.fillRect(x, h * 0.55 + trnd() * 10, 1.5 + trnd() * 2, h * 0.45); }
  }),
  bandDark: makeTex(256, 32, (g, w, h) => drawBand(g, w, h, false)),
  bandLit: makeTex(256, 32, (g, w, h) => drawBand(g, w, h, true)),
  hoard: HOARD_ADS.map((ad) => makeTex(256, 128, (g, w, h) => {
    g.fillStyle = ad[0]; g.fillRect(0, 0, w, h);
    g.fillStyle = ad[4]; g.globalAlpha = 0.9; g.beginPath(); g.arc(w - 34, 30, 46, 0, TAU); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = ad[1]; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = ad[1]; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 30; g.font = 'bold ' + fs + 'px ' + UIFONT;
    const mw = g.measureText(ad[2]).width; if (mw > 226) { fs = Math.max(12, Math.floor(fs * 226 / mw)); g.font = 'bold ' + fs + 'px ' + UIFONT; }
    g.fillText(ad[2], w / 2, 52);
    g.font = 'bold 19px ' + UIFONT; g.fillText(ad[3], w / 2, 92);
  }))
};
