#!/usr/bin/env node
// Dilli Drive health check. Run from the repo root:  node tools/check.js
//
// 1. Every js/*.js file parses as a classic browser script (not a module, no top-level return).
// 2. index.html loads every js/*.js file exactly once, in file-name order.
// 3. All files run top to bottom against a stubbed browser + THREE, in load order. This catches
//    "X is not defined" / "Cannot access X before initialization" load-order mistakes.
// It does NOT prove gameplay works: always also open the game in a browser and play.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const JS = path.join(ROOT, 'js');
let failed = 0;
const fail = (msg) => { failed++; console.log('FAIL  ' + msg); };
const pass = (msg) => console.log('ok    ' + msg);

const files = fs.readdirSync(JS).filter((f) => f.endsWith('.js')).sort();
const sources = files.map((f) => [f, fs.readFileSync(path.join(JS, f), 'utf8')]);

// 1. syntax
let syntaxOk = true;
for (const [f, code] of sources) {
  try { new vm.Script(code, { filename: 'js/' + f }); }
  catch (e) { syntaxOk = false; fail('syntax: js/' + f + ': ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')); }
}
if (syntaxOk) pass('syntax of ' + files.length + ' files');

// 2. index.html script list
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const listed = [...html.matchAll(/<script src="js\/([^"]+)"><\/script>/g)].map((m) => m[1]);
const missing = files.filter((f) => !listed.includes(f));
const extra = listed.filter((f) => !files.includes(f));
const sortedListed = [...listed].sort();
if (missing.length) fail('index.html does not load: ' + missing.join(', ') + '  (add a <script src="js/..."> line)');
if (extra.length) fail('index.html loads files that do not exist: ' + extra.join(', '));
if (listed.join() !== sortedListed.join()) fail('index.html must list js files in file-name order');
if (new Set(listed).size !== listed.length) fail('index.html loads a js file twice');
if (!missing.length && !extra.length && listed.join() === sortedListed.join()) pass('index.html loads all js files in order');

// 3. load-order run against stubs
function stub(name) {
  const fn = function () {}; fn.__p = Object.create(null);
  return new Proxy(fn, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return (hint) => (hint === 'string' ? '' : 0);
      if (k === Symbol.iterator) return function* () {};
      if (typeof k === 'symbol' || k === 'then' || k === 'toJSON') return undefined;
      if (k === 'length') return 0;
      if (!(k in t.__p)) t.__p[k] = stub(name + '.' + k);
      return t.__p[k];
    },
    set(t, k, v) { t.__p[k] = v; return true; },
    apply() { return stub(name + '()'); },
    construct() { return stub('new ' + name); },
  });
}
if (syntaxOk) {
  const ctx = {
    console: { log() {}, warn() {}, error() {}, info() {} }, Math, JSON, Date, Array, Object, Number, String, Boolean, Symbol, Map, Set, WeakMap, WeakSet,
    Float32Array, Float64Array, Uint8Array, Uint8ClampedArray, Uint16Array, Uint32Array, Int8Array, Int16Array, Int32Array, ArrayBuffer,
    Error, TypeError, RangeError, Promise, Proxy, Reflect, parseFloat, parseInt, isNaN, isFinite, encodeURIComponent,
    THREE: stub('THREE'), document: stub('document'), navigator: stub('navigator'), localStorage: stub('localStorage'),
    speechSynthesis: stub('speechSynthesis'), Audio: stub('Audio'), Image: stub('Image'), SpeechSynthesisUtterance: stub('SpeechSynthesisUtterance'),
    performance: { now: () => 0 }, requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, addEventListener() {}, removeEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1,
  };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  let ran = 0;
  for (const [f, code] of sources) {
    try { new vm.Script(code, { filename: 'js/' + f }).runInContext(ctx, { timeout: 30000 }); ran++; }
    catch (e) {
      fail('load: js/' + f + ' threw ' + (e && e.name) + ': ' + (e && e.message));
      console.log('      ' + (e.stack || '').split('\n').slice(1, 3).join('\n      '));
      console.log('      Hint: if it says "is not defined" or "before initialization", the file uses something at load time');
      console.log('      that is defined in a LATER file. Move that code into a function called later, or move the definition earlier.');
      break;
    }
  }
  if (ran === sources.length) pass('all ' + ran + ' files load in order');
}

console.log(failed ? '\n' + failed + ' problem(s). Fix them before testing in the browser.' : '\nAll checks passed. Now test in the browser.');
process.exit(failed ? 1 : 0);
