'use strict';

// =====================================================================
// 13. CAMERA + HUD + MINIMAP
// =====================================================================
const el = {
  menu: $('menu'), pause: $('pause'), hud: $('hud'), touch: $('touch'),
  money: $('money'), stars: $('stars'), clock: $('clock'), place: $('place'), aqi: $('aqi'), smogBtn: $('smogBtn'),
  objBox: $('objBox'), objText: $('objText'), objSub: $('objSub'), wantedLine: $('wantedLine'), timer: $('timer'),
  speed: $('speedVal'), vehName: $('vehName'), hint: $('hint'),
  toast: $('toast'), toastTitle: $('toastTitle'), toastSub: $('toastSub'),
  mini: $('minimap'), mapWrap: $('mapWrap'),
  playBtn: $('playBtn'), resumeBtn: $('resumeBtn'), cancelBtn: $('cancelBtn'), respawnBtn: $('respawnBtn')
};
let camYaw = SPAWN.h, camDist = 6, camSnap = true, shake = 0, objIdleT = 0;   // objIdleT: performance.now() when free roam began
const _cf = new THREE.Vector3();
function outOfView(x, z) {
  const dx = x - camera.position.x, dz = z - camera.position.z, d = hyp(dx, dz);
  if (d > 330) return true;
  if (d < 55) return false;
  camera.getWorldDirection(_cf);
  const fl = hyp(_cf.x, _cf.z) || 1;
  return (dx * _cf.x + dz * _cf.z) / (d * fl) < -0.15;
}
// The camera sits on a ray from the player's head; the ray is cut short at the first
// building it meets, so the camera can never end up inside one.
function updateCamera(dt) {
  const v = pl.vehicle, e = v || pl;
  const sp = v ? hyp(v.vx, v.vz) : 0;
  const small = v && (v.type === 'scooter' || v.type === 'rick' || v.type === 'bike');
  let D = v ? (small ? 6 : 8.2) + sp * 0.07 : 4.9, Hrel = v ? (small ? 2.2 : 2.6) : 1.5;
  const ly = Y_ENT + (v ? 1.3 : 1.6);
  if (v && v.T.len > 5) { D += 5; Hrel += 1.6; }
  if (camView === 1) { D *= 1.75; Hrel *= 2.3; }
  else if (camView === 2) {
    if (v) {      // bonnet camera: sit just above the front of the vehicle and look down the road
      const fx = Math.cos(v.h), fz = Math.sin(v.h), big = v.T.len > 5, eye = big ? 2.9 : (small ? 1.55 : (v.opt === 'suv' || v.opt === 'vip' ? 1.9 : 1.62));
      const fwdOff = big ? v.T.len * 0.52 : (small ? 0.35 : 0.45);
      camYaw = v.h; camSnap = false;
      camera.position.set(v.x + fx * fwdOff, Y_ENT + eye + (shake > 0 ? (Math.random() - 0.5) * shake * 0.3 : 0), v.z + fz * fwdOff);
      shake = Math.max(0, shake - dt * 2.5);
      camera.lookAt(v.x + fx * 30, Y_ENT + eye - 1.2, v.z + fz * 30);
      return;
    }
    D = 2.6; Hrel = 0.7;
  } else if (camView === 3 && !v) { D = 1.75; Hrel = 0.1; }       // selfie view (V): the camera is in front, so you can see your face
  const yawTo = (camView === 3 && !v) ? e.h + PI : e.h;
  camYaw = camSnap ? yawTo : lerpAngle(camYaw, yawTo, damp(v ? 3.5 : 4.5, dt));
  const full = Math.sqrt(D * D + Hrel * Hrel);
  const dx = -Math.cos(camYaw) * D / full, dy = Hrel / full, dz = -Math.sin(camYaw) * D / full;
  let clear = full;
  for (let d = 0.4; d <= full; d += 0.4) {
    if (pointBlocked(e.x + dx * d, e.z + dz * d, 0.42, ly + dy * d)) { clear = Math.max(0.35, d - 0.4); break; }
  }
  if (camSnap || clear < camDist) camDist = clear; else camDist += (clear - camDist) * damp(3, dt);
  camSnap = false;
  let cy = ly + dy * camDist;
  if (shake > 0) { shake = Math.max(0, shake - dt * 2.5); cy += (Math.random() - 0.5) * shake * 0.5; }
  camera.position.set(e.x + dx * camDist, cy, e.z + dz * camDist);
  camera.lookAt(e.x + Math.cos(camYaw) * 2, ly + 0.3, e.z + Math.sin(camYaw) * 2);
  if (!v) pl.fig.grp.visible = camDist > 1.3;
}

// ---- HUD ----
let toastT = 0, hintT = 0, hintMsg = '', starKey = '';
const starEls = el.stars ? el.stars.children : [];
function toast(title, sub, cls, dur) {
  el.toastTitle.textContent = title;
  el.toastSub.textContent = sub || '';
  el.toast.className = 'show ' + (cls || 'info');
  toastT = dur || 3.8;
}
function hintFlash(msg) { hintMsg = msg; hintT = 2.2; }
const _txt = new Map();
function setText(node, s) { if (_txt.get(node) !== s) { _txt.set(node, s); node.textContent = s; } }
function fmtTime(t) { t = Math.max(0, t); const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }
function placeAt(x, z) {
  const r = hyp(x, z);
  if (r < cpEdge(0, -1)) return 'Central Park, Connaught Place';
  if (r < cpEdge(0, 1) + 4) return 'Inner Circle, Connaught Place';
  if (r < cpEdge(1, 1) + 2) return 'Middle Circle, Connaught Place';
  if (r < 190) return 'Outer Circle, Connaught Place';
  if (hyp(x - ARCH.x, z - ARCH.z) < 70) return 'India Gate';
  if (hyp(x - RBT.x, z - RBT.z) < 40) return 'Mandi House';
  if (Math.abs(x) < 45 && z < -185 && z > -495) return 'Chandni Chowk';
  if (Math.abs(x) < 340 && z <= -495) return 'Red Fort (Lal Qila)';
  if (Math.abs(x) < 45 && z > 185 && z < 372) return 'Janpath';
  if (z > 368 && z < 472 && x < 292) return 'Kartavya Path';
  if (x > -340 && x < -220 && z > 220 && z < 370) return 'Jantar Mantar';
  if (x > 185 && Math.abs(z) < 50) return 'Barakhamba Road';
  if (z < -200) return x < -200 ? 'Karol Bagh' : (x > 200 ? 'Daryaganj' : 'Old Delhi');
  if (z > 200) return x < -200 ? 'Chanakyapuri' : (x > 200 ? 'Pragati Maidan' : 'Lodhi Colony');
  return x < 0 ? 'Gole Market' : 'Mandi House';
}
function updateHUD(dt) {
  setText(el.money, '₹' + money);
  const key = wanted + ((wanted > 0 && Math.floor(gameT * 3) % 2) ? 'b' : 'a');
  if (key !== starKey) {
    starKey = key;
    for (let i = 0; i < starEls.length; i++) starEls[i].className = i < wanted ? (key.charAt(1) === 'b' ? 'on dim' : 'on') : '';
  }
  const hh = Math.floor(tod), mm = Math.floor((tod - hh) * 6) * 10;
  setText(el.clock, (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm);
  const e = ent(), v = pl.vehicle;
  setText(el.place, placeAt(e.x, e.z));
  const aq = Math.round(64 + 362 * smogF);
  setText(el.aqi, 'AQI ' + aq + ' \u00B7 ' + (aq <= 50 ? 'Good' : aq <= 100 ? 'Satisfactory' : aq <= 200 ? 'Moderate' : aq <= 300 ? 'Poor' : aq <= 400 ? 'Very poor' : 'Severe'));
  const ac = aq <= 100 ? 'ok' : (aq <= 300 ? 'mid' : 'bad');
  if (el.aqi.className !== ac) el.aqi.className = ac;
  let main = 'Free roam', sub = 'Enter a glowing marker to start a job.', timer = '';
  if (M) {
    const d = Math.round(hyp(e.x - M.target.x, e.z - M.target.z));
    timer = fmtTime(M.t);
    if (M.type === 'fare') { main = M.stage === 0 ? 'Fare: pick up the passenger' : 'Fare: drop the passenger off'; sub = d + ' m away. Slow down inside the beam.'; }
    else if (M.type === 'parcel') { main = 'Parcel: deliver to the beam'; sub = d + ' m away. Pays ₹' + M.pay + '.'; }
    else if (M.type === 'race') { main = 'Race: checkpoint ' + (M.idx + 1) + ' of ' + M.cps.length; sub = d + ' m to the next beam, clockwise.'; }
    else { main = M.hudMain || 'Job'; sub = d + ' m away. ' + (M.hudSub || ''); if (M.noTimer) timer = ''; }
  }
  setText(el.objText, main); setText(el.objSub, sub); setText(el.timer, timer);
  if (IS_TOUCH) {                                  // free roam: hide the objective panel after 5 s
    const now = performance.now();                 // real time, so slow frame rates don't stretch the 5 s
    if (M || wanted > 0 || !objIdleT) objIdleT = now;   // keep it for missions and police warnings
    const oc = 'panel' + (now - objIdleT > 5000 ? ' idle' : '');
    if (el.objBox.className !== oc) el.objBox.className = oc;
  }
  const tcls = M && M.t < 10 ? 'low' : '';
  if (el.timer.className !== tcls) el.timer.className = tcls;
  let wl = '';
  if (wanted > 0) wl = copNear < 45 ? 'Police are close. Get away from them.' : 'Losing the police: ' + Math.max(0, Math.ceil(20 - clearT)) + ' s';
  setText(el.wantedLine, wl);
  setText(el.speed, String(Math.round(entSpeed() * 3)));
  setText(el.vehName, v ? v.T.name : 'On foot');
  let hint = '';
  const EK = IS_TOUCH ? 'In/out' : 'E';
  if (hintT > 0) { hintT -= dt; hint = hintMsg; }
  else if (v) { if (entSpeed() < 1.5) hint = EK + ': get out'; }
  else {
    const nv = nearShop(1.5) ? null : nearestDriveable();
    if (nv) hint = EK + ': drive the ' + nv.T.name.toLowerCase();
    else if (!snatch) { const ov = nearestOccupied(); if (ov) hint = EK + ': throw the driver out of the ' + ov.T.name.toLowerCase(); else { const sh = nearShop(); const st = sh ? null : nearStall(); if (sh) hint = EK + ': ' + sh.name; else if (st) hint = EK + ': ' + (st[2] === 'Chai' ? 'chai stall (chai ₹' + st[3] + ', sutta)' : st[2] === 'Momos' ? 'momos from ₹' + st[3] : st[2].toLowerCase() + ' ₹' + st[3]); } }
  }
  setText(el.hint, hint);
  const hc = hint ? 'show' : '';
  if (el.hint.className !== hc) el.hint.className = hc;
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) el.toast.className = ''; }
}

// ---- minimap (circular; M enlarges it to the whole city) ----
let mapBig = false, mapSize = 176;
const mctx = el.mini && el.mini.getContext ? el.mini.getContext('2d') : null;
function sizeMinimap() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const css = mapBig ? Math.max(200, Math.floor(Math.min(window.innerWidth, window.innerHeight) * 0.82)) : (IS_TOUCH ? 116 : 176);
  el.mini.style.width = css + 'px'; el.mini.style.height = css + 'px';
  el.mini.width = Math.round(css * dpr); el.mini.height = Math.round(css * dpr);
  mapSize = el.mini.width;
  el.mapWrap.className = mapBig ? 'big' : '';
}
function toggleMap() { mapBig = !mapBig; sizeMinimap(); drawMinimap(); }
function drawMinimap() {
  const g = mctx;
  if (!g) return;
  const S = mapSize, e = ent(), viewR = 210;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, S, S);
  g.save();
  const sc = mapBig ? S / (MAP * 2) : S / (viewR * 2);
  const cx = mapBig ? 0 : e.x, cz = mapBig ? 0 : e.z;
  if (!mapBig) { g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, TAU); g.clip(); }
  g.fillStyle = '#1a1f25'; g.fillRect(0, 0, S, S);
  g.translate(S / 2, S / 2); g.scale(sc, sc); g.translate(-cx, -cz);
  g.drawImage(mapCanvas, -MAP, -MAP, MAP * 2, MAP * 2);
  const u = (S / (mapBig ? 560 : 176)) / sc;      // one design pixel in world units
  const lim = viewR - 13 * u;
  const pin = (x, z) => {                         // keep far-away markers on the rim of the small map
    if (mapBig) return [x, z];
    const dx = x - cx, dz = z - cz, d = hyp(dx, dz);
    return d > lim ? [cx + dx / d * lim, cz + dz / d * lim] : [x, z];
  };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (mapBig) {
    g.font = 'bold ' + (12 * u) + 'px Trebuchet MS, Segoe UI, sans-serif';
    g.lineWidth = 3 * u; g.strokeStyle = 'rgba(16,19,23,0.85)'; g.fillStyle = '#f6eeda';
    for (const l of mapLabels) { g.strokeText(l[0], l[1], l[2] - 16 * u); g.fillText(l[0], l[1], l[2] - 16 * u); }
  }
  g.fillStyle = '#f2f2ee';
  for (const dv of driveables) { if (!dv.driven) g.fillRect(dv.x - 2.2 * u, dv.z - 2.2 * u, 4.4 * u, 4.4 * u); }
  if (!M) {
    g.font = 'bold ' + (9 * u) + 'px Trebuchet MS, Segoe UI, sans-serif';
    for (const s of starters) {
      const p = pin(s.x, s.z);
      g.fillStyle = s.css; g.beginPath(); g.arc(p[0], p[1], 7 * u, 0, TAU); g.fill();
      g.fillStyle = '#15181c'; g.fillText(s.label, p[0], p[1] + 0.5 * u);
    }
  } else {
    const pulse = 1 + 0.25 * Math.sin(gameT * 6);
    if (M.type === 'race' && M.cps[M.idx + 1]) {
      const q = pin(M.cps[M.idx + 1].x, M.cps[M.idx + 1].z);
      g.strokeStyle = 'rgba(255,225,74,0.5)'; g.lineWidth = 2 * u; g.beginPath(); g.arc(q[0], q[1], 5 * u, 0, TAU); g.stroke();
    }
    const p = pin(M.target.x, M.target.z);
    g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(p[0], p[1], 5 * u, 0, TAU); g.fill();
    g.strokeStyle = '#ffe14a'; g.lineWidth = 2 * u; g.beginPath(); g.arc(p[0], p[1], 9 * u * pulse, 0, TAU); g.stroke();
  }
  // services: petrol (P), mechanic (M), metro (M, blue), police station (T)
  g.font = 'bold ' + (7 * u) + 'px Trebuchet MS, Segoe UI, sans-serif';
  for (const sv of services) {
    if (!mapBig && hyp(sv.x - cx, sv.z - cz) > viewR) continue;
    g.fillStyle = sv.col; g.fillRect(sv.x - 4.5 * u, sv.z - 4.5 * u, 9 * u, 9 * u);
    g.fillStyle = '#15181c'; g.fillText(sv.letter, sv.x, sv.z + 0.5 * u);
  }
  g.font = 'bold ' + (5.5 * u) + 'px Trebuchet MS, Segoe UI, sans-serif';       // shops: small coloured dot with a letter
  for (const sp of shopSpots) {
    if (!mapBig && hyp(sp.x - cx, sp.z - cz) > viewR) continue;
    g.fillStyle = sp.T.col; g.beginPath(); g.arc(sp.x, sp.z, 3.6 * u, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.fillText(sp.T.letter, sp.x, sp.z + 0.4 * u);
  }
  for (const m of momoSpots) {                                                  // momo carts: red dot with a white m
    if (!mapBig && hyp(m.x - cx, m.z - cz) > viewR) continue;
    g.fillStyle = '#e8412c'; g.beginPath(); g.arc(m.x, m.z, 3.8 * u, 0, TAU); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 0.8 * u; g.stroke();
    g.fillStyle = '#fff'; g.fillText('m', m.x, m.z + 0.4 * u);
  }
  const fl = Math.floor(gameT * 5) % 2 === 0;
  for (const c of cops) {
    if (!c.active || c.mode !== 1) continue;
    const p = pin(c.x, c.z);
    g.fillStyle = fl ? '#ff3b30' : '#3b82ff'; g.beginPath(); g.arc(p[0], p[1], 4.5 * u, 0, TAU); g.fill();
  }
  g.translate(e.x, e.z); g.rotate(e.h);
  g.fillStyle = '#ffd23f'; g.strokeStyle = '#15181c'; g.lineWidth = 1.5 * u;
  g.beginPath(); g.moveTo(8 * u, 0); g.lineTo(-5.5 * u, 5 * u); g.lineTo(-2.5 * u, 0); g.lineTo(-5.5 * u, -5 * u); g.closePath();
  g.fill(); g.stroke();
  g.restore();
  if (!mapBig) {
    g.strokeStyle = '#ffd23f'; g.lineWidth = Math.max(2, S / 60);
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 - g.lineWidth, 0, TAU); g.stroke();
    g.fillStyle = '#ffd23f'; g.font = 'bold ' + Math.round(S / 11) + 'px Trebuchet MS, Segoe UI, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('N', S / 2, S / 11);
  }
}
