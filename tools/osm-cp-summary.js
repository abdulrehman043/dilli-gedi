#!/usr/bin/env node
// Connaught Place layout from OpenStreetMap, compared with the game.  Run from the repo root:
//
//   node tools/osm-cp-summary.js [data/cp-osm.json]
//
// Input: an Overpass "out geom" dump (ways with building, highway and leisure=park), fetched with
//   [out:json];(way["building"](28.6270,77.2135,28.6385,77.2260);way["highway"](...);way["leisure"="park"](...););out geom;
//
// Everything is in metres from the centre of Central Park ("Rajiv Chowk Central Park"), using the
// GAME's axes: x = east, z = south. Angles are the game's too: atan2(z, x) in degrees, 0 = east,
// 90 = south, 180 = west, 270 = north (clockwise on the map).
//
// Prints: park radius, the three circle radii, the radial road angles, each block's start/end angle
// and depth per ring, then a real-vs-game table read from js/01-core.js (RING, PARK_R, CP_*).
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const file = process.argv[2] || path.join(ROOT, 'data/cp-osm.json');
const els = JSON.parse(fs.readFileSync(file, 'utf8')).elements.filter((e) => e.type === 'way' && e.geometry);
const D = 180 / Math.PI;
const deg = (a) => ((a * D) % 360 + 360) % 360;
const med = (a) => { const s = [...a].sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const f0 = (v) => v.toFixed(0), f1 = (v) => v.toFixed(1);

// ---- centre: area centroid of Central Park ----
const park = els.find((e) => (e.tags || {}).name === 'Rajiv Chowk Central Park');
if (!park) { console.error('Central Park polygon not found in ' + file); process.exit(1); }
const LAT0 = park.geometry.reduce((s, p) => s + p.lat, 0) / park.geometry.length;
const LON0 = park.geometry.reduce((s, p) => s + p.lon, 0) / park.geometry.length;
const KX = Math.cos(LAT0 / D) * 111320, KZ = 110574;
const proj = (p) => [(p.lon - LON0) * KX, -(p.lat - LAT0) * KZ];
let cx = 0, cz = 0, A = 0;
{ const g = park.geometry.map(proj);
  for (let i = 0; i < g.length - 1; i++) { const c = g[i][0] * g[i + 1][1] - g[i + 1][0] * g[i][1]; A += c; cx += (g[i][0] + g[i + 1][0]) * c; cz += (g[i][1] + g[i + 1][1]) * c; }
  A /= 2; cx /= 6 * A; cz /= 6 * A; }
const P = (p) => { const q = proj(p); return [q[0] - cx, q[1] - cz]; };
const pol = (q) => [Math.hypot(q[0], q[1]), Math.atan2(q[1], q[0])];
const ways = els.map((e) => ({ tags: e.tags || {}, pts: e.geometry.map(P) }));
const name = (w) => w.tags.name || '';

// ---- park radius: equal-area radius, plus vertex min / median / max ----
const parkPts = ways.find((w) => name(w) === 'Rajiv Chowk Central Park').pts;
const parkR = parkPts.map((q) => pol(q)[0]);
const parkEq = Math.sqrt(Math.abs(A) / Math.PI);

// ---- circles: median node distance (nodes resampled every 2 m so long straight bits count fairly) ----
function samples(pts, step) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
}
const circle = {};
for (const nm of ['Inner Circle', 'Middle Circle', 'Outer Circle']) {
  const r = [];
  for (const w of ways) if (w.tags.highway && name(w) === nm) for (const q of samples(w.pts, 2)) r.push(pol(q)[0]);
  circle[nm] = { r: med(r), min: Math.min(...r), max: Math.max(...r), n: r.length };
}
// Middle Circle is only partly named in OSM: also count unnamed roads that run around the ring at that radius
{ const m = circle['Middle Circle'].r, r = [];
  for (const w of ways) {
    if (!w.tags.highway || /footway|steps|path|corridor|platform|cycleway|elevator/.test(w.tags.highway)) continue;
    for (let i = 0; i < w.pts.length - 1; i++) {
      const a = pol(w.pts[i]), b = pol(w.pts[i + 1]);
      if (Math.abs(a[0] - m) < 12 && Math.abs(b[0] - m) < 12 && Math.abs(a[0] - b[0]) < 3 && Math.hypot(w.pts[i][0] - w.pts[i + 1][0], w.pts[i][1] - w.pts[i + 1][1]) > 3) r.push(a[0], b[0]);
    }
  }
  circle['Middle Circle'].all = med(r);
}
const R_IN = circle['Inner Circle'].r, R_MID = circle['Middle Circle'].r, R_OUT = circle['Outer Circle'].r;

// ---- radials: "Radial Road N" ways; angle where each one crosses the middle of the two block rings ----
const radials = [];
for (const w of ways) {
  const m = /^Radial Road (\d)$/.exec(name(w));
  if (!m) continue;
  let R = radials.find((x) => x.n === +m[1]);
  if (!R) radials.push(R = { n: +m[1], a: [], rmin: 1e9, rmax: 0 });
  for (const q of samples(w.pts, 2)) {
    const [r, a] = pol(q);
    R.rmin = Math.min(R.rmin, r); R.rmax = Math.max(R.rmax, r);
    if (r > R_IN + 10 && r < R_OUT - 10) R.a.push(a);
  }
}
for (const R of radials) { const sx = R.a.reduce((s, a) => s + Math.cos(a), 0), sz = R.a.reduce((s, a) => s + Math.sin(a), 0); R.ang = deg(Math.atan2(sz, sx)); }
radials.sort((p, q) => p.ang - q.ang);
// roads that leave the Outer Circle outwards (for reference)
const spokes = {};
for (const w of ways) {
  if (!/^(primary|secondary|tertiary)$/.test(w.tags.highway || '') || !name(w) || /Circle|Radial/.test(name(w))) continue;
  for (const q of w.pts) { const [r, a] = pol(q); if (r > R_OUT - 5 && r < R_OUT + 40) { (spokes[name(w)] = spokes[name(w)] || []).push(deg(a)); } }
}

// ---- blocks: buildings whose centroid lies between two circles, grouped by the sector between two radials ----
const ra = radials.map((R) => R.ang);
function sectorOf(a) { for (let i = 0; i < ra.length; i++) { const s = ra[i], e = ra[(i + 1) % ra.length], span = (e - s + 360) % 360; if ((a - s + 360) % 360 < span) return i; } return 0; }
const rings = [{ name: 'inner blocks (Inner..Middle Circle)', lo: R_IN, hi: R_MID }, { name: 'outer blocks (Middle..Outer Circle)', lo: R_MID, hi: R_OUT }];
for (const ring of rings) {
  ring.sec = ra.map((s, i) => ({ s, e: ra[(i + 1) % ra.length], a0: null, a1: null, r0: 1e9, r1: 0, n: 0, names: [] }));
  for (const w of ways) {
    if (!w.tags.building || w.pts.length < 3) continue;
    const c = w.pts.slice(0, -1).reduce((s, q) => [s[0] + q[0], s[1] + q[1]], [0, 0]).map((v) => v / (w.pts.length - 1));
    const [rc, ac] = pol(c);
    if (rc < ring.lo + 5 || rc > ring.hi - 2) continue;
    const S = ring.sec[sectorOf(deg(ac))];
    for (const q of w.pts) {
      const [r, a] = pol(q), off = (deg(a) - S.s + 360) % 360;
      if (off > 300) continue;
      S.a0 = S.a0 === null ? off : Math.min(S.a0, off); S.a1 = S.a1 === null ? off : Math.max(S.a1, off);
      S.r0 = Math.min(S.r0, r); S.r1 = Math.max(S.r1, r);
    }
    S.n++; if (w.tags.name) S.names.push(w.tags.name);
  }
  // gap from the radial's centre line to the nearest building end, in metres at mid-ring
  ring.gaps = [];
  for (const S of ring.sec) {
    if (!S.n) continue;
    const rm = (S.r0 + S.r1) / 2, span = (S.e - S.s + 360) % 360;
    S.g0 = S.a0 / D * rm; S.g1 = (span - S.a1) / D * rm;
    ring.gaps.push(S.g0, S.g1);
  }
  ring.gap = med(ring.gaps.filter((g) => g < 25));   // ignore sectors where OSM maps only part of the block
  ring.r0 = med(ring.sec.filter((S) => S.n).map((S) => S.r0));
  ring.r1 = med(ring.sec.filter((S) => S.n).map((S) => S.r1));
}

// ================= print =================
console.log('Connaught Place from OpenStreetMap (' + path.relative(ROOT, file) + ')');
console.log('centre of Central Park: lat ' + (LAT0 - cz / KZ).toFixed(6) + ', lon ' + (LON0 + cx / KX).toFixed(6));
console.log('axes: x east, z south; angles 0 = east, 90 = south, 270 = north\n');
console.log('Central Park radius: ' + f1(parkEq) + ' m (equal-area), vertices ' + f0(Math.min(...parkR)) + '..' + f0(Math.max(...parkR)) + ' m, median ' + f1(med(parkR)));
for (const nm in circle) { const c = circle[nm]; console.log(nm.padEnd(14) + ' radius ' + f1(c.r) + ' m  (range ' + f0(c.min) + '..' + f0(c.max) + (c.all ? ', all roads on the ring ' + f1(c.all) : '') + ')'); }
console.log('\nRadial roads (angle at mid-rings, radius span):');
for (const R of radials) console.log('  Radial Road ' + R.n + '  ' + f1(R.ang).padStart(5) + ' deg   r ' + f0(R.rmin) + '..' + f0(R.rmax) + ' m');
const rot = ((radials.find((R) => R.n === 1).ang - 90) + (radials.find((R) => R.n === 4).ang - 270)) / 2;
console.log('  CP is turned ' + f1(rot) + ' deg clockwise from the game grid (mean of Radial 1 -> south and Radial 4 -> north)');
console.log('  Roads leaving the Outer Circle: ' + Object.entries(spokes).map(([n, a]) => n + ' ' + f0(med(a))).join(', '));
for (const ring of rings) {
  console.log('\n' + ring.name + ': median depth r ' + f0(ring.r0) + '..' + f0(ring.r1) + ' m, median gap radial-centre to block ' + f1(ring.gap) + ' m');
  for (const S of ring.sec) {
    const lab = ('sector ' + f0(S.s) + '..' + f0(S.e)).padEnd(17);
    if (!S.n) { console.log('  ' + lab + ' no OSM buildings'); continue; }
    console.log('  ' + lab + ' block ' + f1((S.s + S.a0) % 360).padStart(5) + ' -> ' + f1((S.s + S.a1) % 360).padStart(5) + ' deg   r ' + f0(S.r0) + '..' + f0(S.r1) +
      '   gaps ' + f1(S.g0) + ' / ' + f1(S.g1) + ' m   (' + S.n + ' bldg' + (S.names.length ? ': ' + [...new Set(S.names)].slice(0, 3).join(', ') : '') + ')');
  }
}

// ---- the game's values (js/01-core.js) ----
const core = fs.readFileSync(path.join(ROOT, 'js/01-core.js'), 'utf8');
// run the CP block of world constants (RING .. clearOfRadials) with the few helpers it needs
let G;
if (core.includes('const CP_SCALE')) {
  const src = core.slice(core.indexOf('const MAP ='), core.indexOf('function clearOfRadials'));
  G = Function('PI', 'TAU', 'wrapAngle', '"use strict";' + src.replace(/^const (ARCH|RBT) .*$/mg, '') + '; return { RING, PARK_R, CP_SCALE, CP_RADIALS, CP_BLOCKS };')(
    Math.PI, 2 * Math.PI, (x) => { x = (x + Math.PI) % (2 * Math.PI); if (x < 0) x += 2 * Math.PI; return x - Math.PI; });
} else {      // before this tool's change: 8 radials at 45 deg, blocks from the cpBlocks(r0, r1, gap) calls in 06-world.js
  const world = fs.readFileSync(path.join(ROOT, 'js/06-world.js'), 'utf8');
  G = { RING: Function('return ' + /const RING = ([^;]+);/.exec(core)[1])(), PARK_R: +/const PARK_R = ([\d.]+);/.exec(core)[1], CP_SCALE: null,
    CP_RADIALS: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => k * Math.PI / 4),
    CP_BLOCKS: [...world.matchAll(/cpBlocks\(([\d.]+), ([\d.]+), ([\d.]+)\);/g)].map((m) => ({ r0: +m[1], r1: +m[2], gap: +m[3] })) };
}
const env = G, gPark = G.PARK_R, gRad = G.CP_RADIALS.map(deg), gBlk = G.CP_BLOCKS;
const s = env.CP_SCALE || env.RING[2].c / R_OUT;
const VD = 2.6;   // verandah depth in cpBlocks(): a block's footprint is r0 - VD .. r1 + VD
console.log('\n================ real vs game ================');
console.log('scale: ' + s.toFixed(4) + ' game units per metre' + (env.CP_SCALE ? ' (CP_SCALE)' : ' (Outer Circle radius / real; the game has no CP_SCALE yet)'));
const rows = [['', 'real m', 'real x scale', 'game', 'game / scaled']];
const row = (l, real, game) => rows.push([l, f1(real), f1(real * s), typeof game === 'number' ? f1(game) : game, typeof game === 'number' ? (game / (real * s)).toFixed(2) : '']);
row('Central Park radius', parkEq, gPark);
row('Inner Circle radius', R_IN, env.RING[0].c);
row('Middle Circle radius', R_MID, env.RING[1].c);
row('Outer Circle radius', R_OUT, env.RING[2].c);
row('inner blocks, front', rings[0].r0, gBlk[0].r0 - VD);
row('inner blocks, back', rings[0].r1, gBlk[0].r1 + VD);
row('outer blocks, front', rings[1].r0, gBlk[1].r0 - VD);
row('outer blocks, back', rings[1].r1, gBlk[1].r1 + VD);
for (let i = 0; i < 2; i++) {
  const rm = (gBlk[i].r0 + gBlk[i].r1) / 2;
  rows.push([(i ? 'outer' : 'inner') + ' block gap (radial centre to block end)', f1(rings[i].gap), f1(rings[i].gap * s), f1(gBlk[i].gap * rm), (gBlk[i].gap * rm / (rings[i].gap * s)).toFixed(2)]);
}
rows.push(['ring order (park < inner < middle < outer)', [parkEq, R_IN, R_MID, R_OUT].map((v) => (v / R_OUT).toFixed(2)).join(' / '), '', [gPark, ...env.RING.map((r) => r.c)].map((v) => (v / env.RING[2].c).toFixed(2)).join(' / '), '']);
const wid = rows[0].map((_, c) => Math.max(...rows.map((r) => String(r[c]).length)));
for (const r of rows) console.log(r.map((v, c) => (c ? String(v).padStart(wid[c]) : String(v).padEnd(wid[c]))).join('  '));
console.log('\nradial angles, deg (real turned by ' + f1(-rot) + ' to the game grid):');
console.log('  real    ' + radials.map((R) => f1(R.ang).padStart(6)).join(''));
console.log('  turned  ' + radials.map((R) => f1((R.ang - rot + 360) % 360).padStart(6)).join(''));
console.log('  game    ' + gRad.map((a) => f1(a).padStart(6)).join('') + '   (' + gRad.length + ' radials, real has ' + radials.length + ')');
