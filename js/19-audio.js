'use strict';

// =====================================================================
// 14. AUDIO — Web Audio, created only after the first click
// =====================================================================
const Snd = {
  ctx: null, master: null,
  init() {
    if (typeof gaaliUnlock === 'function') gaaliUnlock();      // street-abuse voices may only play after the Play tap (20b-gaali.js)
    if (this.ctx) { try { if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { /* ignore */ } return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const c = new AC();
      const osc = (type, f) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; return o; };
      const gain = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
      this.master = gain(0); this.master.connect(c.destination);
      this.eo1 = osc('sawtooth', 50); this.eo2 = osc('square', 25);
      this.ef = c.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 400;
      this.eg = gain(0);
      this.eo1.connect(this.ef); this.eo2.connect(this.ef); this.ef.connect(this.eg); this.eg.connect(this.master);
      this.h1 = osc('square', 415); this.h2 = osc('square', 523); this.hg = gain(0);
      this.h1.connect(this.hg); this.h2.connect(this.hg); this.hg.connect(this.master);
      this.so = osc('triangle', 700); this.sg = gain(0);
      this.so.connect(this.sg); this.sg.connect(this.master);
      const len = Math.floor(c.sampleRate * 0.5), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      this.noise = buf;
      const al = c.sampleRate * 2, ab = c.createBuffer(1, al, c.sampleRate), ad = ab.getChannelData(0);
      for (let i = 0; i < al; i++) ad[i] = Math.random() * 2 - 1;
      this.amb = c.createBufferSource(); this.amb.buffer = ab; this.amb.loop = true;
      const af = c.createBiquadFilter(); af.type = 'lowpass'; af.frequency.value = 240;
      this.ag = gain(0.05);
      this.amb.connect(af); af.connect(this.ag); this.ag.connect(this.master);
      this.amb.start(); this.hornT = 2;
      this.eo1.start(); this.eo2.start(); this.h1.start(); this.h2.start(); this.so.start();
      this.ctx = c;
      if (c.state === 'suspended') c.resume();
    } catch (e) { this.ctx = null; }
  },
  _set(param, val, tc) { if (this.ctx && isFinite(val)) { try { param.setTargetAtTime(val, this.ctx.currentTime, tc || 0.06); } catch (e) { /* ignore */ } } },
  setPaused(p) { if (p && typeof gaaliStop === 'function') gaaliStop(); if (this.ctx) this._set(this.master.gain, p ? 0 : (this.ducked ? 0.2 : 0.55), 0.05); },
  duck(on) { this.ducked = on; if (this.ctx && state === STATE.PLAYING) this._set(this.master.gain, on ? 0.2 : 0.55, 0.08); },      // street noise drops while someone speaks so the voice is heard
  update() {
    if (!this.ctx) return;
    const v = pl.vehicle;
    if (v) {
      const sp = hyp(v.vx, v.vz), f = (38 + sp * 3.2 + (v.throttle ? 10 : 0)) * v.T.pitch;
      this._set(this.eo1.frequency, f); this._set(this.eo2.frequency, f * 0.5);
      this._set(this.ef.frequency, 300 + sp * 30 + (v.throttle ? 250 : 0));
      this._set(this.eg.gain, v.T.silent ? 0 : 0.05 + (v.throttle ? 0.035 : 0));
      const hi = v.type !== 'car', hm = v.hornMul || 1;       // hornMul: a deeper horn (Monu's SUV)
      this._set(this.h1.frequency, (v.T.silent ? 1760 : (hi ? 620 : 415)) * hm, 0.01); this._set(this.h2.frequency, (v.T.silent ? 2640 : (hi ? 780 : 523)) * hm, 0.01);
      this._set(this.hg.gain, kd('KeyH') ? 0.1 : 0, 0.015);
    } else { this._set(this.eg.gain, 0); this._set(this.hg.gain, 0, 0.015); }
    this.hornT -= 0.016;
    if (this.hornT <= 0) {      // Delhi never stops honking
      this.hornT = 1.2 + Math.random() * 4.5;
      const f = rpick([392, 440, 494, 523, 587]), vol = 0.008 + Math.random() * 0.014, d = 0.14 + Math.random() * 0.3;
      this.tone(f, d, 'square', vol); if (Math.random() < 0.5) this.tone(f * 1.26, d, 'square', vol);
      if (Math.random() < 0.3) this.tone(f, d, 'square', vol, d + 0.08);
    }
    const sd = Math.min(wanted > 0 ? copNear : 1e9, vipNear);
    if (sd < 220) {
      this._set(this.so.frequency, (Math.floor(gameT * 2.2) % 2) ? 880 : 660, 0.03);
      this._set(this.sg.gain, clamp(1 - sd / 220, 0, 1) * 0.08);
    } else this._set(this.sg.gain, 0);
  },
  tone(freq, dur, type, vol, delay) {
    const c = this.ctx;
    if (!c) return;
    try {
      const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol || 0.1, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.05);
    } catch (e) { /* ignore */ }
  },
  blip(kind) {
    if (kind === 'ok') { this.tone(660, 0.14, 'triangle', 0.12); this.tone(880, 0.2, 'triangle', 0.12, 0.11); }
    else if (kind === 'win') { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.13, i * 0.11)); }
    else if (kind === 'fail') { [392, 330, 262].forEach((f, i) => this.tone(f, 0.28, 'sawtooth', 0.07, i * 0.16)); }
    else if (kind === 'cp') this.tone(988, 0.16, 'triangle', 0.12);
    else if (kind === 'start') { this.tone(523, 0.12, 'triangle', 0.11); this.tone(784, 0.2, 'triangle', 0.11, 0.1); }
    else if (kind === 'alert') { this.tone(740, 0.12, 'square', 0.06); this.tone(740, 0.12, 'square', 0.06, 0.18); }
    else if (kind === 'door') this.tone(130, 0.09, 'triangle', 0.16);
  },
  crash(vol) {
    const c = this.ctx;
    if (!c || !this.noise) return;
    try {
      const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = 900;
      g.gain.setValueAtTime(clamp(vol, 0.05, 1) * 0.5, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      s.connect(f); f.connect(g); g.connect(this.master);
      s.start(t);
      this.tone(70, 0.25, 'sine', clamp(vol, 0.05, 1) * 0.3);
    } catch (e) { /* ignore */ }
  },
  thud(vol) { this.tone(95 + Math.random() * 30, 0.09, 'triangle', 0.14 * vol); this.crash(0.12 * vol); },
  // short filtered noise burst: the body of punches, kicks and whooshes
  hit(freq, dur, vol, type) {
    const c = this.ctx;
    if (!c || !this.noise) return;
    try {
      const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noise; f.type = type || 'lowpass'; f.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.master);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
    } catch (e) { /* ignore */ }
  },
  punch(vol) { vol = vol || 1; this.hit(1700, 0.07, 0.3 * vol); this.tone(150, 0.08, 'triangle', 0.2 * vol); this.tone(310, 0.05, 'square', 0.035 * vol); },
  kick(vol) { vol = vol || 1; this.hit(950, 0.12, 0.42 * vol); this.tone(85, 0.18, 'sine', 0.34 * vol); this.tone(210, 0.07, 'triangle', 0.1 * vol); },
  swish() { this.hit(3200, 0.11, 0.07, 'highpass'); },
  bonk() { this.tone(520, 0.06, 'square', 0.035); this.tone(330, 0.1, 'square', 0.03, 0.05); },      // the cartoon "boing" on a hit
  ouch() { this.tone(300, 0.1, 'sawtooth', 0.05); this.tone(200, 0.16, 'sawtooth', 0.05, 0.08); },
  honk(dist) {
    const vol = clamp(1 - dist / 60, 0, 1) * 0.07;
    if (vol < 0.005) return;
    this.tone(440, 0.24, 'square', vol); this.tone(554, 0.24, 'square', vol);
  }
};
