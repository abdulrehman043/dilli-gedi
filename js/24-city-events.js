'use strict';

// =====================================================================
// 20. CITY EVENTS — radio, rain, signals, baraat, VIP convoy, monkeys, dogs, cricket, new jobs
// =====================================================================
// ---- voices and animals ----
Snd.shout = function (vol, pitch) {
  const c = this.ctx;
  if (!c) return;
  try {
    const t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), p = (150 + Math.random() * 60) * (pitch || 1), v = 0.2 * vol;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(p, t); o.frequency.linearRampToValueAtTime(p * 1.5, t + 0.12); o.frequency.linearRampToValueAtTime(p * 0.9, t + 0.3);
    o.frequency.linearRampToValueAtTime(p * 1.35, t + 0.42); o.frequency.linearRampToValueAtTime(p * 0.72, t + 0.64);
    f.type = 'bandpass'; f.Q.value = 2.4; f.frequency.setValueAtTime(850, t); f.frequency.linearRampToValueAtTime(1500, t + 0.15); f.frequency.linearRampToValueAtTime(700, t + 0.62);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.setValueAtTime(v, t + 0.24); g.gain.linearRampToValueAtTime(v * 0.25, t + 0.3);
    g.gain.linearRampToValueAtTime(v, t + 0.36); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
    o.connect(f); f.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.72);
  } catch (e) { /* ignore */ }
};
Snd.bark = function (vol) { this.tone(420, 0.07, 'sawtooth', 0.09 * vol); this.tone(300, 0.09, 'sawtooth', 0.09 * vol, 0.07); this.tone(430, 0.07, 'sawtooth', 0.08 * vol, 0.24); this.tone(300, 0.09, 'sawtooth', 0.08 * vol, 0.31); };

// ---- in-car radio: four original looping tunes made by a tiny step sequencer ----
const _ = null;
const RADIO = [
  null,
  { name: 'Dilli Beats 98.3', bpm: 108, root: 62, scale: [0, 2, 4, 7, 9], lead: 'pluck',
    mel: [0, _, 2, _, 4, _, 2, 0, _, 4, _, 5, 4, _, 2, _, 0, _, 2, _, 4, _, 5, 7, _, 5, 4, _, 2, _, 0, _],
    bass: [0, _, _, _, 0, _, _, _, 3, _, _, _, 0, _, _, _, 0, _, _, _, 0, _, _, _, 4, _, _, _, 3, _, _, _],
    dha: [0, 6, 8, 14, 16, 22, 24, 28, 30], tin: [3, 4, 11, 12, 19, 20, 27] },
  { name: 'Purani Dilli FM', bpm: 76, root: 60, scale: [0, 1, 4, 5, 7, 8, 11], lead: 'sitar',
    mel: [0, _, _, _, 1, _, 4, _, 5, _, _, 4, _, 1, _, 0, 4, _, 5, _, 7, _, _, 8, 7, _, 5, _, 4, _, 1, _],
    bass: [0, _, _, _, _, _, _, _, 4, _, _, _, _, _, _, _, 0, _, _, _, _, _, _, _, 4, _, _, _, _, _, _, _], drone: true,
    dha: [0, 8, 16, 24], tin: [4, 6, 12, 14, 20, 22, 28, 30] },
  { name: 'Lo-fi Chai 101', bpm: 80, root: 57, scale: [0, 3, 5, 7, 10], lead: 'soft',
    mel: [_, _, 2, _, _, 3, _, _, 4, _, _, 2, _, _, 0, _, _, _, 2, _, 3, _, _, 4, _, 3, _, 2, _, _, 0, _],
    bass: [0, _, _, _, _, _, 0, _, 3, _, _, _, _, _, _, _, 2, _, _, _, _, _, 2, _, 4, _, _, _, _, _, _, _], pad: [0, 8, 16, 24],
    kick: [0, 10, 16, 26], snare: [8, 24], hat: [2, 6, 10, 14, 18, 22, 26, 30] },
  { name: 'Shaadi Band 93.5', bpm: 126, root: 65, scale: [0, 2, 4, 5, 7, 9, 11], lead: 'brass',
    mel: [0, 0, 2, 4, _, 4, 2, 0, 4, 4, 5, 7, _, 7, 5, 4, 7, _, 9, 7, 5, _, 4, 2, 4, 2, 0, _, 0, _, _, _],
    bass: [0, _, 4, _, 0, _, 4, _, 3, _, 7, _, 3, _, 7, _, 4, _, 8, _, 4, _, 8, _, 0, _, 4, _, 0, _, _, _],
    kick: [0, 4, 8, 12, 16, 20, 24, 28], snare: [4, 12, 20, 28], dha: [2, 10, 14, 18, 26, 30, 31] }
];
function seqFreq(st, deg, oct) {
  const n = st.scale.length, k = ((deg % n) + n) % n, o = Math.floor(deg / n);
  return 440 * Math.pow(2, (st.root + st.scale[k] + 12 * (o + (oct || 0)) - 69) / 12);
}
function seqNote(S, out, f, t, dur, type, vol, bend) {
  const c = S.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(bend ? f * 0.94 : f, t);
  if (bend) o.frequency.linearRampToValueAtTime(f, t + 0.05);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (type === 'square' ? 0.03 : 0.012)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function seqDrum(S, out, kind, t) {
  const c = S.ctx;
  if (kind === 'kick' || kind === 'dha') {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(kind === 'kick' ? 130 : 105, t); o.frequency.exponentialRampToValueAtTime(kind === 'kick' ? 45 : 62, t + 0.14);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.25);
  } else if (kind === 'tin') seqNote(S, out, 340, t, 0.09, 'triangle', 0.22);
  else if (S.noise) {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = S.noise; f.type = 'highpass'; f.frequency.value = kind === 'hat' ? 6000 : 1800;
    g.gain.setValueAtTime(kind === 'hat' ? 0.1 : 0.26, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'hat' ? 0.04 : 0.13));
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 0.2);
  }
}
function Seq() { this.st = null; this.step = 0; this.next = 0; this.gain = null; }
Seq.prototype.tick = function (S, st, level) {
  const c = S.ctx;
  if (!c) return;
  if (!this.gain) { this.gain = c.createGain(); this.gain.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400; this.gain.connect(lp); lp.connect(S.master); }
  S._set(this.gain.gain, st ? level : 0, 0.12);
  if (!st || level <= 0.001) { this.st = null; return; }
  if (this.st !== st) { this.st = st; this.step = 0; this.next = c.currentTime + 0.08; }
  if (this.next < c.currentTime - 0.4) this.next = c.currentTime + 0.05;
  const spb = 60 / st.bpm / 4;
  let guard = 0;
  try {
    while (this.next < c.currentTime + 0.2 && guard++ < 10) {
      const i = this.step, t = this.next, m = st.mel[i], b = st.bass[i];
      if (m !== null && m !== undefined) {
        if (st.lead === 'pluck') seqNote(S, this.gain, seqFreq(st, m, 0), t, 0.2, 'sawtooth', 0.11);
        else if (st.lead === 'sitar') { seqNote(S, this.gain, seqFreq(st, m, 0), t, 0.7, 'sawtooth', 0.09, true); seqNote(S, this.gain, seqFreq(st, m, 1), t, 0.25, 'triangle', 0.04, true); }
        else if (st.lead === 'soft') seqNote(S, this.gain, seqFreq(st, m, 1), t, 0.55, 'sine', 0.13);
        else seqNote(S, this.gain, seqFreq(st, m, 0), t, spb * 1.7, 'square', 0.07);
      }
      if (b !== null && b !== undefined) seqNote(S, this.gain, seqFreq(st, b, -2), t, st.drone ? spb * 15 : spb * 3.4, 'triangle', st.drone ? 0.1 : 0.2);
      if (st.pad && st.pad.indexOf(i) >= 0) { const d0 = [0, 3, 2, 4][st.pad.indexOf(i)]; for (const k of [0, 2, 4]) seqNote(S, this.gain, seqFreq(st, d0 + k, 0), t, spb * 7.5, 'sine', 0.05); }
      for (const dk of ['kick', 'snare', 'hat', 'dha', 'tin']) if (st[dk] && st[dk].indexOf(i) >= 0) seqDrum(S, this.gain, dk, t);
      this.step = (i + 1) % 32; this.next += spb;
    }
  } catch (e) { /* ignore */ }
};
const radioSeq = new Seq(), bandSeq = new Seq();
let radioIdx = 0, radioShow = 0, baraatDist = 1e9;
function nextRadio() {
  if (!pl.vehicle || pl.vehicle.T.silent) { hintFlash('The radio only works in a motor vehicle'); return; }
  radioIdx = (radioIdx + 1) % RADIO.length;
  radioShow = 3;
  hintFlash(RADIO[radioIdx] ? 'Radio: ' + RADIO[radioIdx].name : 'Radio off');
}
function updateMusic() {
  if (!Snd.ctx) return;
  const v = pl.vehicle, on = v && !v.T.silent && state === STATE.PLAYING;
  radioSeq.tick(Snd, on ? RADIO[radioIdx] : null, 0.5);
  bandSeq.tick(Snd, state === STATE.PLAYING && baraatDist < 75 ? RADIO[4] : null, clamp(1 - baraatDist / 75, 0, 1) * 0.6);
}

// ---- rain: an occasional shower that wets the roads and washes some smog out ----
const rain = { on: false, t: 140 + Math.random() * 120, n: IS_TOUCH ? 220 : 520, off: null, lines: null };
(function () {
  rain.off = new Float32Array(rain.n * 3);
  for (let i = 0; i < rain.n; i++) { rain.off[i * 3] = (Math.random() - 0.5) * 44; rain.off[i * 3 + 1] = Math.random() * 22; rain.off[i * 3 + 2] = (Math.random() - 0.5) * 44; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rain.n * 6), 3));
  rain.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc9d6e2, transparent: true, opacity: 0.42, depthWrite: false }));
  rain.lines.frustumCulled = false; rain.lines.visible = false;
  scene.add(rain.lines);
})();
function startRain(secs) { rain.on = true; rain.t = secs || (55 + Math.random() * 40); toast('Baarish!', 'A shower passes over. Roads will be slick and the air a little cleaner.', 'info', 3.5); }
function updateRain(dt) {
  rain.t -= dt;
  if (rain.t <= 0) { if (rain.on) { rain.on = false; rain.t = 260 + Math.random() * 240; } else startRain(); }
  rainWet = clamp(rainWet + (rain.on ? dt / 6 : -dt / 75), 0, 1);
  rain.lines.visible = rain.on;
  if (rain.on) {
    const p = rain.lines.geometry.attributes.position.array, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    for (let i = 0; i < rain.n; i++) {
      let y = rain.off[i * 3 + 1] - 34 * dt;
      if (y < -3) y += 22;
      rain.off[i * 3 + 1] = y;
      const x = cx + rain.off[i * 3], z = cz + rain.off[i * 3 + 2];
      p[i * 6] = x; p[i * 6 + 1] = cy - 4 + y; p[i * 6 + 2] = z; p[i * 6 + 3] = x + 0.18; p[i * 6 + 4] = cy - 4 + y + 0.95; p[i * 6 + 5] = z;
    }
    rain.lines.geometry.attributes.position.needsUpdate = true;
  }
  const sp = 0.34 * rainWet, dk = 1 - 0.3 * rainWet;
  matGround.specular.setRGB(sp, sp, sp * 1.05); matGround.color.setRGB(dk, dk, dk);
  matPave.specular.setRGB(sp * 0.6, sp * 0.6, sp * 0.6); matPave.color.setRGB(dk, dk, dk);
  if (Snd.ctx && Snd.ag) Snd._set(Snd.ag.gain, 0.05 + (rain.on ? 0.13 : 0), 0.4);
}

// ---- signals with red-light cameras ----
function sigGreen(ew) { const t = gameT % 22; return ew ? (t >= 11 && t < 20) : (t < 9); }
function redStop(v, fx, fz) {
  if (v.jumper || v.vip) return 1e9;
  for (let i = 0; i < CAMJ.length; i++) {
    const dx = CAMJ[i][0] - v.x, dz = CAMJ[i][1] - v.z, d2 = dx * dx + dz * dz;
    if (d2 > 676 || d2 < 80) continue;
    const f = dx * fx + dz * fz;
    if (f * f < d2 * 0.85 || f < 0) continue;
    if (sigGreen(Math.abs(fx) > Math.abs(fz))) continue;
    return f - 10.5 - v.T.len * 0.5;
  }
  return 1e9;
}
const camState = CAMJ.map(() => ({ inside: false, cd: 0 }));
let sigNear = null;
function updateSignals(dt) {
  matSigNS.color.setHex(sigGreen(false) ? 0x2fe06a : 0xff3020);
  matSigEW.color.setHex(sigGreen(true) ? 0x2fe06a : 0xff3020);
  const v = pl.vehicle;
  sigNear = null;
  for (let i = 0; i < CAMJ.length; i++) {
    const c = CAMJ[i], st = camState[i];
    st.cd = Math.max(0, st.cd - dt);
    if (!v) { st.inside = false; continue; }
    const dx = c[0] - v.x, dz = c[1] - v.z, d = hyp(dx, dz), sp = hyp(v.vx, v.vz);
    const ew = Math.abs(v.vx) > Math.abs(v.vz);
    if (d < 48 && sp > 1 && (dx * v.vx + dz * v.vz) > 0) sigNear = sigGreen(ew) ? 'green' : 'red';
    const inside = Math.abs(dx) < 6.5 && Math.abs(dz) < 6.5;
    if (inside && !st.inside && sp > 4 && st.cd <= 0 && !sigGreen(ew)) {
      st.cd = 6;
      const fine = Math.min(money, 250);
      money -= fine;
      const fl = $('flash'); if (fl) { fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); }
      toast('E-challan', fine > 0 ? 'Camera caught you jumping a red light. ₹' + fine + ' deducted.' : 'Camera caught you jumping a red light. Nothing left to deduct.', 'bad', 3.4);
      Snd.tone(1900, 0.06, 'square', 0.08);
    }
    st.inside = inside;
  }
}

// ---- the baraat (always wandering the square around Connaught Place) and the VIP convoy ----
const cityFolk = { baraat: null, lead: null, vips: [] };
(function () {
  const bl = loopLane(-210, 210, -210, 210, false);
  bl.fixed = true;
  cityFolk.baraat = addTraffic(bl, 'baraat');
  cityFolk.baraat.fixedLane = true;
  const vl = polyLane(roundedRect(-626.7, 626.7, -626.7, 626.7, 9, false));
  vl.fixed = true;
  const mk = (type, opt) => {
    const v = addTraffic(vl, type === 'lead' ? 'viplead' : 'vipcar');
    v.vip = true; v.fixedLane = true; v.baseCruise = 19; v.cruise = 19; v.jumper = true;
    return v;
  };
  cityFolk.lead = mk('lead');
  cityFolk.vips.push(cityFolk.lead, mk('car'), mk('car'));
  const s0 = Math.random() * vl.len;
  cityFolk.vips.forEach((v, i) => { v.s = (s0 - i * 9 + vl.len) % vl.len; vl.at(v.s, _lp); v.x = _lp.x; v.z = _lp.z; v.h = _lp.h; syncVeh(v); });
  const lead = cityFolk.lead;
  lead.lr = new THREE.Mesh(_copLG, matCopR); lead.lr.position.set(-0.28, 1.73, 0.36); lead.grp.add(lead.lr);
  lead.lb = new THREE.Mesh(_copLG, matCopB); lead.lb.position.set(-0.28, 1.73, -0.36); lead.grp.add(lead.lb);
})();
let vipBlockT = 0;
function updateCityFolk(dt) {
  const e = ent(), b = cityFolk.baraat, lead = cityFolk.lead;
  if (b && b.active && traffic.indexOf(b) >= 0) { baraatDist = hyp(b.x - e.x, b.z - e.z); b.body.position.y = Math.abs(Math.sin(gameT * 4.2)) * 0.06; } else baraatDist = 1e9;
  vipNear = 1e9;
  if (lead && traffic.indexOf(lead) >= 0) {
    vipNear = hyp(lead.x - e.x, lead.z - e.z);
    const fl = Math.floor(gameT * 5) % 2 === 0;
    lead.lr.visible = fl; lead.lb.visible = !fl;
    // sitting in front of the convoy gets you into trouble
    const fx = Math.cos(lead.h), fz = Math.sin(lead.h), rx = e.x - lead.x, rz = e.z - lead.z, f = rx * fx + rz * fz;
    if (lead.speed < 2 && f > 0 && f < 13 && Math.abs(-rx * fz + rz * fx) < 2.6) {
      vipBlockT += dt;
      if (vipBlockT > 1 && vipBlockT - dt <= 1) say(lead, 'Side ho jao! VIP movement hai!', 2.6);
      if (vipBlockT > 3.5) { vipBlockT = -14; addWanted(1); toast('Blocking a VIP convoy', 'That will cost you a star.', 'bad', 3); }
    } else if (vipBlockT > 0) vipBlockT = Math.max(0, vipBlockT - dt); else vipBlockT = Math.min(0, vipBlockT + dt);
  }
}

// ---- monkeys at Jantar Mantar ----
const monkeys = [];
(function () {
  const g = monkeyGeo();
  for (const h of [[-300, 280], [-262, 262], [-290, 318], [-240, 300]]) {
    const m = new THREE.Mesh(g, matPeople); m.castShadow = SHADOWS; scene.add(m);
    monkeys.push({ mesh: m, x: h[0], z: h[1], tx: h[0], tz: h[1], t: Math.random() * 3, h: 0, ph: Math.random() * 6, run: false });
  }
})();
function monkeySpot(mk, far) {
  for (let i = 0; i < 12; i++) {
    const x = -330 + Math.random() * 100, z = 228 + Math.random() * 134;
    if (pointBlocked(x, z, 0.8)) continue;
    if (far && hyp(x - mk.x, z - mk.z) < 26) continue;
    mk.tx = x; mk.tz = z; return;
  }
}
function updateMonkeys(dt) {
  const e = ent();
  if (Math.abs(e.x + 280) > 200 || Math.abs(e.z - 295) > 220) return;
  for (const mk of monkeys) {
    mk.t -= dt;
    const dx = mk.tx - mk.x, dz = mk.tz - mk.z, d = hyp(dx, dz), sp = mk.run ? 7.5 : 2.6;
    if (d > 0.3) {
      mk.h = lerpAngle(mk.h, Math.atan2(dz, dx), damp(10, dt));
      const p = { x: mk.x + dx / d * sp * dt, z: mk.z + dz / d * sp * dt };
      resolveStatic(p, 0.3, false);
      mk.x = p.x; mk.z = p.z; mk.ph += dt * (mk.run ? 16 : 9);
    } else { mk.run = false; if (mk.t <= 0 && !mk.hasParcel) { mk.t = 2 + Math.random() * 4; monkeySpot(mk, false); } }
    if (mk.t < -8) { mk.t = 1; monkeySpot(mk, false); }
    mk.mesh.position.set(mk.x, Y_ENT + (d > 0.3 ? Math.abs(Math.sin(mk.ph)) * 0.25 : 0), mk.z);
    mk.mesh.rotation.y = -mk.h;
  }
}
// called by the parcel job: returns true while a monkey has the parcel
function monkeyBusiness(e) {
  if (M.monkey) {
    const mk = M.monkey;
    M.target = mk;
    setTarget(mk.x, mk.z, 2.4);
    M.mkT = (M.mkT || 0) + 0.016;
    if (!pl.vehicle && M.mkT > 2 && hyp(e.x - mk.x, e.z - mk.z) < 2.4) {
      mk.hasParcel = false; M.monkey = null; M.target = M.saved;
      setTarget(M.saved.x, M.saved.z, 6);
      toast('Parcel recovered', 'The monkey dropped it. Back to the delivery.', 'ok', 3); Snd.blip('ok');
      monkeySpot(mk, true); mk.run = true;
    }
    return true;
  }
  if (!M.monkeyDone && entSpeed() < 7) {
    for (const mk of monkeys) {
      if (hyp(e.x - mk.x, e.z - mk.z) < 5) {
        M.monkey = mk; M.saved = M.target; M.monkeyDone = true; M.mkT = 0; mk.hasParcel = true; mk.run = true; mk.t = 30;
        monkeySpot(mk, true);
        toast('A monkey grabbed your parcel!', 'Chase it down on foot to get it back.', 'bad', 3.6); Snd.blip('alert');
        return true;
      }
    }
  }
  return false;
}

// ---- stray dogs chase two-wheelers ----
let barkT = 0;
function updateDogs(dt) {
  const v = pl.vehicle, two = v && (v.type === 'bike' || v.type === 'scooter' || v.type === 'rick'), sp = v ? hyp(v.vx, v.vz) : 0;
  barkT -= dt;
  for (const p of peds) {
    if (!p.dog) continue;
    if (two && sp > 3 && hyp(p.x - v.x, p.z - v.z) < 14 && !(p.chaseT > 0) && !(p.restT > 0)) p.chaseT = 5.5;
    p.restT = Math.max(0, (p.restT || 0) - dt);
    if (!(p.chaseT > 0)) continue;
    p.chaseT -= dt;
    if (!v || p.chaseT <= 0) { p.chaseT = 0; p.restT = 8; continue; }
    const bx = p.x - p.ox, bz = p.z - p.oz;                 // where the lane says the dog should be
    const tx = v.x - Math.cos(v.h) * 1.6 - bx, tz = v.z - Math.sin(v.h) * 1.6 - bz;
    const dx = tx - p.ox, dz = tz - p.oz, d = hyp(dx, dz), step = Math.min(d, 10.5 * dt);
    if (d > 0.01) { p.ox += dx / d * step; p.oz += dz / d * step; p.ch = Math.atan2(dz, dx); }
    if (barkT <= 0) { barkT = 0.55 + Math.random() * 0.4; Snd.bark(clamp(1 - hyp(p.x - v.x, p.z - v.z) / 25, 0.2, 1)); }
  }
}

// ---- gully cricket ----
const cricket = { kids: [], ball: null, t: 0, st: 0, bx: 0, by: 0, bz: 0, fx: 0, fz: 0, hitCar: false, ft: 0 };
(function () {
  const defs = [[P_KID, 0, 7.5, -PI / 2], [P_KID2, 0.2, -6.2, PI / 2 + 0.5], [P_KID2, 4.5, -1, 2.4], [P_KID, -4.8, 2.5, 0.4]];
  for (const d of defs) {
    const f = makeFigure(d[0]);
    f.grp.scale.set(0.72, 0.72, 0.72);
    cricket.kids.push({ fig: f, x: GULLY.x + d[1], z: GULLY.z + d[2], h: d[3], hx: GULLY.x + d[1], hz: GULLY.z + d[2] });
  }
  const bat = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.75, 0.05), new THREE.MeshLambertMaterial({ color: 0xcfa86a }));
  bat.position.set(0.04, -0.85, 0); cricket.kids[1].fig.armR.add(bat);
  cricket.ball = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), new THREE.MeshLambertMaterial({ color: 0xb3261e }));
  scene.add(cricket.ball);
})();
function updateCricket(dt) {
  const C = cricket, e = ent(), far = hyp(e.x - GULLY.x, e.z - GULLY.z) > 110;
  for (const k of C.kids) k.fig.grp.visible = !far;
  C.ball.visible = !far;
  if (far) return;
  C.t += dt;
  const bowler = C.kids[0], bat = C.kids[1], field = C.kids[2];
  let swing = 0.3;
  if (C.st === 0) {              // run-up
    bowler.z = bowler.hz - Math.min(1, C.t / 1.2) * 3.2;
    C.bx = bowler.x; C.by = 1.1; C.bz = bowler.z;
    if (C.t >= 1.2) { C.st = 1; C.t = 0; }
  } else if (C.st === 1) {       // ball in the air to the bat
    const k = Math.min(1, C.t / 0.55);
    C.bx = lerp(bowler.x, bat.x, k); C.bz = lerp(bowler.z, bat.z + 0.6, k); C.by = 1.1 - k * 0.5 + Math.sin(k * PI) * 0.4;
    if (k >= 1) {
      C.st = 2; C.t = 0; Snd.tone(900, 0.04, 'square', 0.05 * clamp(1 - hyp(e.x - bat.x, e.z - bat.z) / 40, 0, 1));
      const v = pl.vehicle;
      C.hitCar = !!(v && hyp(v.x - bat.x, v.z - bat.z) < 22);
      if (C.hitCar) { C.fx = v.x; C.fz = v.z; } else { const a = Math.random() * TAU, r = 5 + Math.random() * 6; C.fx = GULLY.x + Math.cos(a) * Math.min(r, 6); C.fz = GULLY.z + Math.sin(a) * r; }
      C.sx = C.bx; C.sz = C.bz;
    }
  } else if (C.st === 2) {       // the hit
    const k = Math.min(1, C.t / 0.8);
    swing = 2.2 - k * 1.6;
    if (C.hitCar && pl.vehicle) { C.fx = pl.vehicle.x; C.fz = pl.vehicle.z; }
    C.bx = lerp(C.sx, C.fx, k); C.bz = lerp(C.sz, C.fz, k); C.by = 0.6 + Math.sin(k * PI) * 2.2 + (C.hitCar ? k * 0.5 : -k * 0.5);
    if (k >= 1) {
      C.st = 3; C.t = 0;
      if (C.hitCar && pl.vehicle) { Snd.thud(1); damageVeh(pl.vehicle, 2); say(bat, 'Sorry bhaiya! Ball de do!', 3, 1.7); shake = Math.min(1, shake + 0.2); }
    }
  } else {                       // fetch it and reset
    C.by = 0.1;
    const dx = C.bx - field.x, dz = C.bz - field.z, d = hyp(dx, dz);
    if (d > 0.6 && C.t < 2.4) { field.x += dx / d * 4 * dt; field.z += dz / d * 4 * dt; field.h = Math.atan2(dz, dx); field.ph = (field.ph || 0) + dt * 9; }
    if (C.t > 2.8) { C.st = 0; C.t = 0; bowler.z = bowler.hz; field.x = field.hx; field.z = field.hz; }
  }
  C.ball.position.set(C.bx, C.by + Y_ENT, C.bz);
  for (const k of C.kids) {
    const f = k.fig, mv = k === field && C.st === 3 ? Math.sin(k.ph || 0) * 0.7 : (k === bowler && C.st === 0 ? Math.sin(C.t * 14) * 0.7 : 0);
    f.grp.position.set(k.x, Y_ENT, k.z); f.grp.rotation.y = -k.h;
    f.legL.rotation.z = mv; f.legR.rotation.z = -mv; f.armL.rotation.z = -mv;
    f.armR.rotation.z = k === bat ? swing : (k === bowler && C.st === 0 ? 2.6 * Math.min(1, C.t / 1.2) : mv);
  }
}
