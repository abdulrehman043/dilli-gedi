'use strict';

/* =====================================================================
   DILLI DRIVE: file map (see README.md for the full guide)
   Classic scripts loaded in file-name order by index.html, sharing one
   global scope. Top-level code may only use things from earlier files;
   code inside functions that run later may use anything.

     01-core            utils, renderer, scene, lights, world constants
     02-collision       circles vs boxes / ring sectors / circles, spatial hash
     03-roads           road list, road graph (nodes, edges, all-pairs distances)
     04-geometry        merged-geometry builder (gB) + instancing lists
     05-textures        canvas-painted textures (makeTex, drawShop)
     06-world           Connaught Place, market street, avenue + arch, parks, old city
     07-street-life     kerbs, stalls (golgappa, chai), barricades, Delhi details
     08-services        police station, petrol pumps, mechanics, dhaba, metro
     09-minimap         static map pre-rendered once
     10-people-models   low-poly humans (makeFigure, PRESETS)
     11-vehicles        vehicle geometry + handling definitions (VT)
     12-people          player + pedestrians, lanes
     13-traffic         traffic AI
     14-police          money, wanted level, police chase AI
     15-missions        fares, parcels, race
     16-scuffles        street fights between NPCs
     17-player          input (keydown), walking, driving, enter/exit, respawn
     18-hud             camera, HUD, toast/hintFlash, minimap drawing
     19-audio           Web Audio (Snd)
     20-dialogs         dialogs, speech bubbles (say), street abuse lines
     21-carjack         throwing drivers out of vehicles
     22-five-star       police bikes, roadblocks, bribes/challan
     23-vehicle-systems damage, petrol, lights, services, stalls (useStall)
     24-city-events     radio, rain, signals, baraat, VIP convoy, monkeys, dogs
     25-jobs            tow, wedding car, food delivery, fare haggling
     26-look            tone mapping, glow, extra HUD
     27-main            day/night, state machine, animation loop (keep last)
   ===================================================================== */

const $ = (id) => document.getElementById(id);
function fatal(msg) {
  const box = $('loadErr');
  if (box) { box.textContent = msg; box.style.display = 'block'; }
  const b = $('playBtn');
  if (b) b.disabled = true;
}
if (typeof THREE === 'undefined') {
  fatal('The 3D engine (three.js) did not load. Check your connection and reload the page.');
  throw new Error('three.js missing');
}

// ---------- utils ----------
const PI = Math.PI, TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = (a, b) => Math.sqrt(a * a + b * b);
function wrapAngle(a) { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; }
function lerpAngle(a, b, t) { return a + wrapAngle(b - a) * t; }
function damp(rate, dt) { return 1 - Math.exp(-rate * dt); }
// deterministic RNG for the world layout (mulberry32)
let _seed = 73219;
function rnd() {
  _seed = (_seed + 0x6D2B79F5) | 0;
  let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rr(a, b) { return a + (b - a) * rnd(); }
function pick(arr) { return arr[Math.min(arr.length - 1, Math.floor(rnd() * arr.length))]; }
function rpick(arr) { return arr[Math.min(arr.length - 1, Math.floor(Math.random() * arr.length))]; }
function shade(hex, f) {
  const r = Math.min(255, Math.round(((hex >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((hex >> 8) & 255) * f));
  const b = Math.min(255, Math.round((hex & 255) * f));
  return (r << 16) | (g << 8) | b;
}

// ---------- renderer / scene ----------
const IS_TOUCH = !!((window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
  (('ontouchstart' in window) && Math.min(window.innerWidth, window.innerHeight) < 820) ||
  (window.location && /[?&]touch=1\b/.test(window.location.search)));   // ?touch=1 forces phone mode (tools/shot.sh)

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: !IS_TOUCH, powerPreference: 'high-performance' });
} catch (e) {
  fatal('WebGL is not available in this browser, so the game cannot start.');
  throw new Error('WebGL not available');   // stops this file; the page shows the message above
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_TOUCH ? 1.5 : 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.domElement.id = 'game';
document.body.insertBefore(renderer.domElement, document.body.firstChild);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb5cfe0);
scene.fog = new THREE.Fog(0xb5cfe0, 80, 520);     // Delhi haze
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / Math.max(1, window.innerHeight), 0.3, 640);
camera.position.set(0, 120, 260);
camera.lookAt(0, 0, 0);
const hemi = new THREE.HemisphereLight(0xffffff, 0xd6cec2, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 0.9);
sun.position.set(-200, 300, 150);
scene.add(sun);
scene.add(sun.target);
// real shadows on desktop; phones keep the cheap blob shadows only
const SHADOWS = !IS_TOUCH;
if (SHADOWS) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -120; sc.right = 120; sc.top = 120; sc.bottom = -120; sc.near = 20; sc.far = 900;
  sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.5;
}

let rainWet = 0;      // 0 dry .. 1 soaked (set by the weather)
// ---------- world constants ----------
const MAP = 700, EDGE = 690;
const Y_LAWN = 0.03, Y_PATH = 0.06, Y_ROAD = 0.12, Y_MARK = 0.165, Y_PLAZA = 0.2, Y_ENT = 0.12;
const RING = [{ c: 58, w: 16 }, { c: 113, w: 14 }, { c: 171, w: 22 }];
const PARK_R = 46;
const ARCH = { x: 350, z: 420 };      // stone arch plaza
const RBT = { x: 490, z: 0 };         // roundabout at the end of the tower avenue
