'use strict';

// =====================================================================
// 6. MINIMAP — static layer pre-rendered once
// =====================================================================
const MAPPX = 1024, MS = MAPPX / (MAP * 2);
const mapCanvas = document.createElement('canvas');
mapCanvas.width = MAPPX; mapCanvas.height = MAPPX;
(function () {
  const g = mapCanvas.getContext('2d');
  if (!g) return;
  g.setTransform(MS, 0, 0, MS, MAP * MS, MAP * MS);
  g.fillStyle = '#262c33'; g.fillRect(-MAP, -MAP, MAP * 2, MAP * 2);
  const disc = (x, z, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, z, r, 0, TAU); g.fill(); };
  for (const l of mapLawns) {
    if (l[0] === 'r') { g.fillStyle = '#2f6b3f'; g.fillRect(l[1], l[2], l[3], l[4]); }
    else if (l[0] === 'c') disc(l[1], l[2], l[3], '#2f6b3f');
  }
  const cols = ['#3b434e', '#d9d4c7', '#c04a30', '#4f86b0', '#3c7bd6', '#c9a15a', '#e2c08f'];
  for (const r of mapRects) { if (r[4] === 2 || r[4] === 6) continue; g.fillStyle = cols[r[4]] || cols[0]; g.fillRect(r[0], r[1], r[2], r[3]); }
  g.strokeStyle = '#9aa1ab'; g.lineCap = 'butt';
  for (const r of roads) { g.lineWidth = Math.max(r.w, 9); g.beginPath(); g.moveTo(r.x1, r.z1); g.lineTo(r.x2, r.z2); g.stroke(); }
  for (const R of RING) { g.lineWidth = R.w; g.beginPath(); g.arc(0, 0, R.c, 0, TAU); g.stroke(); }
  g.lineWidth = 10;
  for (let k = 0; k < 8; k++) {
    const a = k * PI / 4;
    g.beginPath(); g.moveTo(58 * Math.cos(a), 58 * Math.sin(a)); g.lineTo(171 * Math.cos(a), 171 * Math.sin(a)); g.stroke();
  }
  g.lineWidth = 20; g.beginPath(); g.arc(ARCH.x, ARCH.z, 50, 0, TAU); g.stroke();
  disc(ARCH.x, ARCH.z, 40, '#a98a70');
  g.lineWidth = 17; g.beginPath(); g.arc(RBT.x, RBT.z, 18.5, 0, TAU); g.stroke();
  disc(RBT.x, RBT.z, 10, '#2f6b3f');
  g.strokeStyle = '#e4dfd2';
  for (const a of mapArcs) { g.lineWidth = a[1]; g.beginPath(); g.arc(0, 0, a[0], a[2], a[3]); g.stroke(); }
  for (const r of mapRects) { if (r[4] !== 2 && r[4] !== 6) continue; g.fillStyle = cols[r[4]]; g.fillRect(r[0], r[1], r[2], r[3]); }
  for (const l of mapLawns) { if (l[0] === 'd' || l[0] === 't') disc(l[1], l[2], l[3], '#c04a30'); }
  disc(0, 0, 6, '#4aa3d8');
  g.fillStyle = '#3c7bd6';
  for (const m of metroPts) g.fillRect(m[0] - 5, m[1] - 5, 10, 10);
  g.strokeStyle = '#3c7bd6'; g.lineWidth = 4; g.setLineDash([14, 8]); g.beginPath(); g.moveTo(-EDGE, METRO.z); g.lineTo(EDGE, METRO.z); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#737b87'; g.lineWidth = 5; g.strokeRect(-EDGE, -EDGE, EDGE * 2, EDGE * 2);
})();
