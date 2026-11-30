'use strict';

// =====================================================================
// 3. ROADS + ROAD GRAPH
// =====================================================================
const roads = [];
function addRoad(x1, z1, x2, z2, w, fp, o) {
  const r = { x1: Math.min(x1, x2), z1: Math.min(z1, z2), x2: Math.max(x1, x2), z2: Math.max(z1, z2), w, fp, vert: x1 === x2 };
  if (o) Object.assign(r, o);
  roads.push(r);
  return r;
}
for (const x of [-630, -490, -350, 350, 490, 630]) addRoad(x, -630, x, 630, 14, 3);
addRoad(-210, -490, -210, 630, 14, 3);
addRoad(210, -490, 210, 630, 14, 3);
for (const z of [-630, -490, -350, -210, 210, 630]) addRoad(-630, z, 630, z, 14, 3);
addRoad(-630, 420, 630, 420, 20, 3, { avenue: true });                 // ceremonial avenue
addRoad(-630, 0, -171, 0, 14, 3);                                      // west avenue
addRoad(171, 0, 630, 0, 16, 3);                                        // tower avenue (east)
addRoad(0, -490, 0, -171, 8, 2, { noTrees: true, narrow: true });      // old-city market street (north)
addRoad(0, 171, 0, 420, 12, 3, { noTrees: true });                     // market street (south)

function roadAt(x, z, pad, skip) {
  for (let i = 0; i < roads.length; i++) {
    const r = roads[i];
    if (r === skip) continue;
    const hw = r.w / 2 + pad;
    if (r.vert) { if (Math.abs(x - r.x1) <= hw && z >= r.z1 - hw && z <= r.z2 + hw) return r; }
    else if (Math.abs(z - r.z1) <= hw && x >= r.x1 - hw && x <= r.x2 + hw) return r;
  }
  return null;
}

const nodes = [], edges = [];
function addNode(x, z) {
  for (const n of nodes) if (Math.abs(n.x - x) < 3 && Math.abs(n.z - z) < 3) return n;
  const n = { x, z, id: nodes.length, adj: [], blocked: false, grid: true };
  nodes.push(n);
  return n;
}
function addEdge(a, b, w, straight) {
  if (a === b || a.adj.indexOf(b.id) >= 0) return;
  a.adj.push(b.id); b.adj.push(a.id);
  edges.push({ a, b, w: w || 12, straight: !!straight, len: hyp(a.x - b.x, a.z - b.z) });
}
for (const r of roads) {
  const on = [addNode(r.x1, r.z1), addNode(r.x2, r.z2)];
  for (const q of roads) {
    if (q === r || q.vert === r.vert) continue;
    const v = r.vert ? r : q, h = r.vert ? q : r;
    if (v.x1 >= h.x1 - 1 && v.x1 <= h.x2 + 1 && h.z1 >= v.z1 - 1 && h.z1 <= v.z2 + 1) on.push(addNode(v.x1, h.z1));
  }
  const uniq = on.filter((n, i) => on.indexOf(n) === i);
  uniq.sort((a, b) => (r.vert ? a.z - b.z : a.x - b.x));
  for (let i = 0; i < uniq.length - 1; i++) addEdge(uniq[i], uniq[i + 1], r.w, true);
}
// Connaught Place: three rings joined by seven radials (CP_RADIALS). Each ring also gets nodes where the
// straight streets meet the Outer Circle, and in-between nodes so a chord never leaves the carriageway.
const ringNodes = [];
for (let ri = 0; ri < 3; ri++) {
  const R = RING[ri], maxStep = 2 * Math.acos(1 - (R.w / 2 - 2) / R.c);    // chord sagitta <= half-width - 2
  const angs = CP_RADIALS.slice();
  if (ri === 2) for (const a of [0, PI / 2, PI, 3 * PI / 2]) if (CP_RADIALS.every((b) => Math.abs(wrapAngle(a - b)) > 0.02)) angs.push(a);
  angs.sort((p, q) => p - q);
  const ring = [];
  ringNodes.push([]);
  for (let i = 0; i < angs.length; i++) {
    const a0 = angs[i], span = (i + 1 < angs.length ? angs[i + 1] : angs[0] + TAU) - a0, n = Math.ceil(span / maxStep);
    for (let j = 0; j < n; j++) {
      const a = a0 + span * j / n, nd = addNode(R.c * Math.cos(a), R.c * Math.sin(a));
      nd.grid = false;
      ring.push(nd);
      if (j === 0) { const k = CP_RADIALS.indexOf(a0); if (k >= 0) ringNodes[ri][k] = nd; }
    }
  }
  for (let i = 0; i < ring.length; i++) addEdge(ring[i], ring[(i + 1) % ring.length], R.w, false);
}
for (let ri = 0; ri < 2; ri++) for (let k = 0; k < CP_RADIALS.length; k++) addEdge(ringNodes[ri][k], ringNodes[ri + 1][k], CP_RADIAL_W, false);
for (const n of nodes) {
  if (hyp(n.x - ARCH.x, n.z - ARCH.z) < 6 || hyp(n.x - RBT.x, n.z - RBT.z) < 6) n.blocked = true;
}
// all-pairs shortest distances (Floyd–Warshall; ~150 nodes)
const NN = nodes.length;
const DIST = new Float32Array(NN * NN).fill(1e9);
for (let i = 0; i < NN; i++) DIST[i * NN + i] = 0;
for (const e of edges) { DIST[e.a.id * NN + e.b.id] = e.len; DIST[e.b.id * NN + e.a.id] = e.len; }
for (let k = 0; k < NN; k++) for (let i = 0; i < NN; i++) {
  const ik = DIST[i * NN + k];
  if (ik >= 1e9) continue;
  for (let j = 0; j < NN; j++) { const s = ik + DIST[k * NN + j]; if (s < DIST[i * NN + j]) DIST[i * NN + j] = s; }
}
function nearestNode(x, z) {
  let best = nodes[0], bd = 1e18;
  for (const n of nodes) { const d = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z); if (d < bd) { bd = d; best = n; } }
  return best;
}
// next waypoint for a chaser at (x,z) heading for node tid
function nextHop(x, z, tid) {
  let best = null, bs = 1e18;
  for (const n of nodes) {
    const d = hyp(n.x - x, n.z - z);
    if (d > 280) continue;
    if (d < 12 && n.id !== tid) continue;
    const sc = d + DIST[n.id * NN + tid];
    if (sc < bs && (d < 12 || segClear(x, z, n.x, n.z))) { bs = sc; best = n; }
  }
  return best || nearestNode(x, z);
}
// nearest point on any road centre line; out = {x,z,h}
function nearestRoadPoint(x, z, out) {
  let bd = 1e18;
  out.x = nodes[0].x; out.z = nodes[0].z; out.h = 0;
  for (const e of edges) {
    if (e.a.blocked || e.b.blocked) continue;
    const ex = e.b.x - e.a.x, ez = e.b.z - e.a.z;
    const l2 = ex * ex + ez * ez;
    if (l2 < 1e-6) continue;
    const t = clamp(((x - e.a.x) * ex + (z - e.a.z) * ez) / l2, 0.04, 0.96);
    const qx = e.a.x + ex * t, qz = e.a.z + ez * t;
    const d = (qx - x) * (qx - x) + (qz - z) * (qz - z);
    if (d < bd) { bd = d; out.x = qx; out.z = qz; out.h = Math.atan2(ez, ex); }
  }
  return out;
}
const straightEdges = edges.filter((e) => e.straight && !e.a.blocked && !e.b.blocked && e.len > 60);
// random kerb-side spot on a straight road, between minD and maxD from (x,z)
function randomRoadSpot(x, z, minD, maxD) {
  let best = null, bestErr = 1e18;
  for (let i = 0; i < 60; i++) {
    const e = rpick(straightEdges);
    const t = 0.3 + Math.random() * 0.4;
    const px = e.a.x + (e.b.x - e.a.x) * t, pz = e.a.z + (e.b.z - e.a.z) * t;
    const d = hyp(px - x, pz - z);
    const err = d < minD ? minD - d : (d > maxD ? d - maxD : 0);
    if (err < bestErr) {
      const dx = (e.b.x - e.a.x) / e.len, dz = (e.b.z - e.a.z) / e.len;
      const off = e.w / 2 + 1.3;
      best = { x: px, z: pz, kx: px - dz * off, kz: pz + dx * off };
      bestErr = err;
      if (err === 0) break;
    }
  }
  return best;
}
