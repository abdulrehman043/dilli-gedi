'use strict';

// =====================================================================
// 7c. PLAYABLE CHARACTERS: pick who you play (menu cards, or "Change character" in the pause menu).
// 'default' is the original player. 'shanaya' is a rich South Delhi runaway and kleptomaniac with her own stats, voice lines
// (audio/chars/*.mp3, made by tools/gen-characters.py), itchy fingers and a follower count.
// setCharacter(id) rebuilds pl.fig, pl.sitRide and pl.sitPedal and applies the stats; the choice is saved in localStorage.
// Stats used elsewhere: pl.hpMax (16b-melee.js), pl.punch (damage multiplier, 16b), pl.stealChance (23b-shops.js),
// pl.staminaRate (sprint drain, 17-player.js). Starting money is applied by charStart(), which startGame() calls.
// Situations that trigger her lines: auto, crowd, golgappa (+ _low, _buy, _more), chai, steal, caught, carjack, hurt, idle.
// charSay() shows a bubble and plays the voice file: at most one line per situation every 6 s, never while a gaali voice
// is playing, Gaali Mild uses only the _m lines and Gaali Off shows nothing; Voices Off keeps the text only.
// =====================================================================
// BEGIN CHAR DATA (written by tools/gen-characters.py, same as audio/chars/manifest.json)
const CHAR_DATA = {"shanaya":{"auto":[{"f":"shanaya_auto_1_m.mp3","mild":true,"t":"Arre bhaiya, isme toh seatbelt hi nahi hai!"},{"f":"shanaya_auto_2_m.mp3","mild":true,"t":"Bhaiya AC chala do. Wait, there's no AC? There's no DOOR?"},{"f":"shanaya_auto_3_m.mp3","mild":true,"t":"Meter se chaloge? What even is a meter?"},{"f":"shanaya_auto_4_m.mp3","mild":true,"t":"Is this thing, like, safe? It has three wheels. THREE."},{"f":"shanaya_auto_5_m.mp3","mild":true,"t":"Bhaiya, please don't honk. My ears are, like, very sensitive."},{"f":"shanaya_auto_6_m.mp3","mild":true,"t":"So this is the Delhi experience? Cute. Terrifying, but cute."},{"f":"shanaya_auto_7_m.mp3","mild":true,"t":"Mujhe Khan Market le chalo. What do you mean you don't know Khan Market?"}],"crowd":[{"f":"shanaya_crowd_1_m.mp3","mild":true,"t":"Oh my gosh, my nails!"},{"f":"shanaya_crowd_2_m.mp3","mild":true,"t":"Excuse me? Personal space? Hello?"},{"f":"shanaya_crowd_3_m.mp3","mild":true,"t":"Ew, someone just touched me. Ew ew ew."},{"f":"shanaya_crowd_4_m.mp3","mild":true,"t":"Why is everyone so close? Is there a sale?"},{"f":"shanaya_crowd_5_m.mp3","mild":true,"t":"I cannot breathe. This is literally a sauna with people in it."},{"f":"shanaya_crowd_6_m.mp3","mild":true,"t":"Bhaiya, side please? Side? Hello? Okay, bye."}],"golgappa":[{"f":"shanaya_golgappa_1_m.mp3","mild":true,"t":"What are these water balls? Why can't I just have sushi?"},{"f":"shanaya_golgappa_2_m.mp3","mild":true,"t":"Bhaiya, is this water filtered? Is it Bisleri?"},{"f":"shanaya_golgappa_3_m.mp3","mild":true,"t":"Is that, like, a boiled potato inside? Who does that?"}],"golgappa_low":[{"f":"shanaya_golgappa_low_1_m.mp3","mild":true,"t":"I haven't eaten since, like, Tuesday. Okay, give me the water balls."},{"f":"shanaya_golgappa_low_2_m.mp3","mild":true,"t":"I'm so hungry I'm seeing golgappas everywhere. Oh wait, they're real."},{"f":"shanaya_golgappa_low_3_m.mp3","mild":true,"t":"My blood sugar is, like, a rumour. Bhaiya, quickly!"}],"golgappa_buy":[{"f":"shanaya_golgappa_buy_1_m.mp3","mild":true,"t":"Okay fine, one. Just one."},{"f":"shanaya_golgappa_buy_2_m.mp3","mild":true,"t":"Fine, I'll try it. But I'm not posting this."},{"f":"shanaya_golgappa_buy_3_m.mp3","mild":true,"t":"Okay, okay, one plate. For research."}],"golgappa_more":[{"f":"shanaya_golgappa_more_1_m.mp3","mild":true,"t":"...Bhaiya ek aur."},{"f":"shanaya_golgappa_more_2_m.mp3","mild":true,"t":"Oh my god. Bhaiya, ek aur. And, like, more water."},{"f":"shanaya_golgappa_more_3_m.mp3","mild":true,"t":"Why is it so tangy? So good. I hate this. Ek aur."}],"chai":[{"f":"shanaya_chai_1_m.mp3","mild":true,"t":"I want a matcha. I don't want chai."},{"f":"shanaya_chai_2_m.mp3","mild":true,"t":"Do you have oat milk? No? Ugh, okay, cutting."},{"f":"shanaya_chai_3_m.mp3","mild":true,"t":"Is there a chai latte? Vanilla? No? Okay, I'm leaving."},{"f":"shanaya_chai_4_m.mp3","mild":true,"t":"Bhaiya, kulhad mein? Where is the Instagram-worthy glass?"},{"f":"shanaya_chai_5_m.mp3","mild":true,"t":"Chai in a plastic cup? Do I look like I am in a documentary?"}],"steal":[{"f":"shanaya_steal_1_m.mp3","mild":true,"t":"Like, I can literally afford this. That's the point."},{"f":"shanaya_steal_2_m.mp3","mild":true,"t":"It's not stealing, it's a vibe."},{"f":"shanaya_steal_3_m.mp3","mild":true,"t":"Oops. My hand has, like, a mind of its own."},{"f":"shanaya_steal_4_m.mp3","mild":true,"t":"Don't look at me like that. It's an experience."},{"f":"shanaya_steal_5_m.mp3","mild":true,"t":"Free things just hit different. Fact."},{"f":"shanaya_steal_6_m.mp3","mild":true,"t":"Shh. It is, like, performance art."}],"caught":[{"f":"shanaya_caught_1_m.mp3","mild":true,"t":"Do you know who my father is?"},{"f":"shanaya_caught_2_m.mp3","mild":true,"t":"Uncle please, it's a misunderstanding, I'm a Gemini!"},{"f":"shanaya_caught_3_m.mp3","mild":true,"t":"Officer, I have a lawyer. And a very long Instagram."},{"f":"shanaya_caught_4_m.mp3","mild":true,"t":"Uncle, I can explain. Okay, I can't, but I can cry."},{"f":"shanaya_caught_5.mp3","mild":false,"t":"Oh my god, bhosdike, let go of me!"},{"f":"shanaya_caught_6_m.mp3","mild":true,"t":"Oh my god, uncle, let go of me!"},{"f":"shanaya_caught_7.mp3","mild":false,"t":"My father will have your job, madarchod!"},{"f":"shanaya_caught_8_m.mp3","mild":true,"t":"My father will have your job, uncle!"}],"carjack":[{"f":"shanaya_carjack_1_m.mp3","mild":true,"t":"Sorry uncle, mine now. I'll return it. Probably not."},{"f":"shanaya_carjack_2_m.mp3","mild":true,"t":"Uncle, move. I'm borrowing this. Emotionally, it's mine already."},{"f":"shanaya_carjack_3_m.mp3","mild":true,"t":"Ooh, is this a manual? Whatever. Vroom."},{"f":"shanaya_carjack_4_m.mp3","mild":true,"t":"Don't cry, uncle. Karma is, like, a thing."},{"f":"shanaya_carjack_5_m.mp3","mild":true,"t":"Thank you, bye! Five stars for the ride."}],"hurt":[{"f":"shanaya_hurt_1_m.mp3","mild":true,"t":"Don't touch my hair!"},{"f":"shanaya_hurt_2_m.mp3","mild":true,"t":"This is so not aesthetic."},{"f":"shanaya_hurt_3_m.mp3","mild":true,"t":"Ow! That's, like, assault. I'm texting my therapist."},{"f":"shanaya_hurt_4_m.mp3","mild":true,"t":"My skin! Do you know what that serum costs?"},{"f":"shanaya_hurt_5_m.mp3","mild":true,"t":"I am literally going to faint. Dramatically."},{"f":"shanaya_hurt_6.mp3","mild":false,"t":"Oh my god, bhosdike, my bag!"},{"f":"shanaya_hurt_7_m.mp3","mild":true,"t":"Oh my god, uncle, my bag!"},{"f":"shanaya_hurt_8.mp3","mild":false,"t":"Madarchod, my manicure!"},{"f":"shanaya_hurt_9_m.mp3","mild":true,"t":"Oh no, my manicure!"}],"idle":[{"f":"shanaya_idle_1_m.mp3","mild":true,"t":"Should I go back home? ...Nah."},{"f":"shanaya_idle_2_m.mp3","mild":true,"t":"Delhi is so dusty, my skin is literally crying."},{"f":"shanaya_idle_3_m.mp3","mild":true,"t":"I need a coffee. A real one. Not whatever this is."},{"f":"shanaya_idle_4_m.mp3","mild":true,"t":"Why does everything smell like chai and diesel?"},{"f":"shanaya_idle_5_m.mp3","mild":true,"t":"Papa ne card block kar diya. Wow. Rude."},{"f":"shanaya_idle_6_m.mp3","mild":true,"t":"Is that a cow? In the road? I love this city. Wait, no."},{"f":"shanaya_idle_7_m.mp3","mild":true,"t":"Someone take a picture of me. For, like, evidence."}]}};
// END CHAR DATA

const CHARACTERS = {
  default: {
    id: 'default', name: 'Dilli Boy', area: 'Connaught Place', tagline: 'The all-rounder: walks, drives, earns.',
    preset: P_PLAYER, startMoney: 500, stats: { hpMax: 100, punch: 1, stealChance: 0.6, staminaRate: 1 },
    voice: null, followers: false, itchy: false
  },
  shanaya: {
    id: 'shanaya', name: 'Shanaya', area: 'South Delhi', tagline: 'Rich, runaway and a little light-fingered.',
    preset: P_SHANAYA, startMoney: 300, startNote: 'Papa ne card block kar diya.', stats: { hpMax: 80, punch: 0.7, stealChance: 0.85, staminaRate: 1.2 },
    voice: { data: 'shanaya', en: 'en-IN-NeerjaNeural', hi: 'hi-IN-SwaraNeural' }, followers: true, itchy: true
  }
};
let curChar = 'default';
pl.hpMax = 100; pl.punch = 1; pl.stealChance = 0.6; pl.staminaRate = 1;

function buildPlayerFigure(P) {                  // the same parts 12-people.js builds for the original player
  const old = pl.fig, g = old.grp, pos = g.position.clone(), rot = g.rotation.clone(), vis = g.visible;
  scene.remove(g); scene.remove(pl.sitRide); scene.remove(pl.sitPedal);
  pl.fig = makeFigure(P);
  addKnees(pl.fig);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.02, 10), new THREE.MeshBasicMaterial({ color: 0x2b2d31 }));
  sh.position.y = 0.03; sh.visible = !SHADOWS;
  pl.fig.grp.add(sh); pl.shadow = sh;
  pl.fig.grp.position.copy(pos); pl.fig.grp.rotation.copy(rot); pl.fig.grp.visible = vis;
  pl.sitRide = new THREE.Mesh(posedFigure(P, 'ride'), matPeople);
  pl.sitPedal = new THREE.Mesh(posedFigure(P, 'pedal'), matPeople);
  for (const m of [pl.sitRide, pl.sitPedal]) { m.visible = false; m.castShadow = SHADOWS; m.rotation.order = 'YXZ'; scene.add(m); }
  if (typeof cigG !== 'undefined') pl.fig.armL.add(cigG);       // her cigarette (23c-sutta.js) lives on the arm
}
function setCharacter(id) {
  const C = CHARACTERS[id] || CHARACTERS.default;
  if (pl.vehicle) return false;
  curChar = C.id;
  buildPlayerFigure(C.preset);
  const S = C.stats;
  pl.hpMax = S.hpMax; pl.punch = S.punch; pl.stealChance = S.stealChance; pl.staminaRate = S.staminaRate;
  pl.hp = Math.min(pl.hp, pl.hpMax);
  try { localStorage.setItem('dilli.char', C.id); } catch (e) { /* ignore */ }
  charPickerRefresh();
  return true;
}
function charStart() {                           // startGame(): the character's pocket money and full health
  const C = CHARACTERS[curChar];
  money = C.startMoney; pl.hp = pl.hpMax;
  if (C.startNote) toast(C.name, C.startNote, 'info', 3);
}

// ---- picker: cards in the start menu, and a dialog from the pause menu ----
function charPickerRefresh() {
  const box = document.getElementById('charPick');
  if (!box) return;
  box.innerHTML = '';
  for (const id of Object.keys(CHARACTERS)) {
    const C = CHARACTERS[id], b = document.createElement('button');
    b.type = 'button'; b.className = 'ccard' + (id === curChar ? ' on' : '');
    const face = document.createElement('canvas'); face.width = 44; face.height = 44; face.className = 'cface';      // her painted face from the people atlas
    try { face.getContext('2d').drawImage(texPeople.image, C.preset.face * CS, 0, CS, CS, 0, 0, 44, 44); } catch (e) { /* no face image: leave it blank */ }
    b.appendChild(face);
    const txt = document.createElement('div'); txt.className = 'cbody'; b.appendChild(txt);
    for (const [cls, t] of [['cnm', C.name], ['car', C.area], ['ctg', C.tagline]]) { const s = document.createElement('span'); s.className = cls; s.textContent = t; txt.appendChild(s); }
    b.addEventListener('click', () => setCharacter(id));
    box.appendChild(b);
  }
}
function charDialog() {
  if (pl.vehicle) { openDialog({ title: 'Change character', text: 'Get out of your vehicle first.', buttons: [{ label: 'OK', fn: closeDialog }] }); return; }
  const btns = Object.keys(CHARACTERS).map((id) => ({ label: CHARACTERS[id].name + ' · ' + CHARACTERS[id].area + (id === curChar ? ' (now)' : ''), fn: () => { setCharacter(id); closeDialog(); hintFlash('Now playing ' + CHARACTERS[id].name); } }));
  btns.push({ label: 'Cancel', fn: closeDialog });
  openDialog({ title: 'Change character', text: 'Pick who you play. Your money stays as it is.', buttons: btns });
}
{ const cb = document.getElementById('charBtn'); if (cb) cb.addEventListener('click', charDialog); }

// ---- lines ----
const charLast = {};
function charSay(sit) {
  const C = CHARACTERS[curChar], D = C.voice && CHAR_DATA[C.voice.data];
  if (!D || !D[sit] || gaaliMode === 'off') return false;                       // Gaali Off: nothing
  if (gameT < (charLast[sit] || 0)) return false;                                // one line per situation every 6 s
  if (typeof gaaliPlaying !== 'undefined' && gaaliPlaying) return false;         // never over a gaali voice
  if (pl.dead > 0 && sit !== 'hurt') return false;
  let pool = D[sit].filter((l) => gaaliMode === 'full' || l.mild);                // Mild: only the lines with no swear word
  if (pool.length > 1 && charLast[sit + '_f']) pool = pool.filter((l) => l.f !== charLast[sit + '_f']);
  if (!pool.length) return false;
  const l = rpick(pool);
  charLast[sit] = gameT + 6; charLast[sit + '_f'] = l.f;
  say(pl, l.t, clamp(1.8 + l.t.length * 0.045, 2.4, 4.4));
  gaaliPlay(l.own || ('audio/chars/' + l.f), 1);                                 // own recording (audio/chars/own) if there is one
  return true;
}

// ---- followers (Shanaya) ----
let followers = 12400, followT = 0;
try { const f = parseInt(localStorage.getItem('dilli.followers'), 10); if (f > 0) followers = f; } catch (e) { /* ignore */ }
const followersEl = document.getElementById('followers');
function fmtFollowers(n) { return n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n); }
function followersGain() {                       // stealing, punching or carjacking in front of a crowd (3+ people within 15 m)
  if (gameT < followT) return;
  let n = 0;
  for (const p of peds) if (!p.dog && Math.abs(p.x - pl.x) < 15 && Math.abs(p.z - pl.z) < 15 && hyp(p.x - pl.x, p.z - pl.z) < 15) n++;
  if (n < 3) return;
  followT = gameT + 3;
  const g = 50 + 10 * Math.floor(Math.random() * 26);
  followers += g;
  try { localStorage.setItem('dilli.followers', String(followers)); } catch (e) { /* ignore */ }
  hintFlash('+' + g + ' followers');
}

// events from the rest of the game: steal, punch, carjack, hurt, caught, stallBought (with the stall name)
let moreT = 0;
function charEvent(kind, arg) {
  const C = CHARACTERS[curChar];
  if (!C.voice && !C.followers) return;
  if (kind === 'stallBought') { if (arg === 'Golgappa') { charSay('golgappa_buy'); moreT = 3.4; } return; }
  if (C.followers && (kind === 'steal' || kind === 'punch' || kind === 'carjack')) followersGain();
  if (kind === 'steal' || kind === 'carjack' || kind === 'hurt' || kind === 'caught') charSay(kind);
}

// ---- itchy fingers: she pockets things by herself ----
const STALL_ITEM = { Golgappa: 'Golgappa plate', Chai: 'Kulhad', Juice: 'Juice glass', Momos: 'Momo plate' };
let itchyT = 0, itchyAcc = 0, crowdT = 0, idleT = 60 + Math.random() * 30, lastStall = null, lastVeh = null;
function itchyFingers() {
  let target = null, keeper = null, item = null;
  const s = nearShop(2);
  if (s) { target = s; keeper = s.keeper; item = pick(s.T.items).n; }
  else for (const st of stallSpots) if (hyp(st[0] - pl.x, st[1] - pl.z) < 2) { target = st; keeper = { x: st[0], z: st[1] }; item = STALL_ITEM[st[2]] || st[2]; break; }
  if (!target) return;
  itchyT = gameT + 45;
  pl.inv[item] = (pl.inv[item] || 0) + 1; refreshInv();
  hintFlash('Oops… it just fell in my bag');
  charEvent('steal');
  if (Math.random() < 0.4) {                      // the shopkeeper noticed
    if (target.refuseT !== undefined) target.refuseT = gameT + 60;
    gaaliSay('steal', keeper); addWanted(1); charEvent('caught');
  }
}

// ---- per frame ----
function updateCharacters(dt) {
  const C = CHARACTERS[curChar], on = !!(C.voice || C.followers);
  if (followersEl) {
    const show = C.followers && state === STATE.PLAYING;
    if (show) setText(followersEl, '📱 Followers ' + fmtFollowers(followers));
    const d = show ? '' : 'none';
    if (followersEl.style.display !== d) followersEl.style.display = d;
  }
  if (!on) return;
  if (moreT > 0) { moreT -= dt; if (moreT <= 0) charSay('golgappa_more'); }
  const v = pl.vehicle;
  if (v !== lastVeh) { lastVeh = v; if (v && v.type === 'auto') charSay('auto'); }        // got into an auto-rickshaw
  if (v || pl.dead > 0) return;
  // walking past a stall: golgappa (worse when stamina is below 30%) or chai
  const st = nearStall();
  if (st !== lastStall) {
    lastStall = st;
    if (st && st[2] === 'Golgappa') charSay(pl.stam < 30 ? 'golgappa_low' : 'golgappa');
    else if (st && st[2] === 'Chai') charSay('chai');
  }
  crowdT -= dt;
  if (crowdT <= 0) {                               // five or more people within 4 m
    crowdT = 1;
    let n = 0;
    for (const p of peds) if (!p.dog && Math.abs(p.x - pl.x) < 4 && Math.abs(p.z - pl.z) < 4 && hyp(p.x - pl.x, p.z - pl.z) < 4) n++;
    if (n >= 5) charSay('crowd');
    if (wanted >= 1 && copNear < 30) charSay('caught');
  }
  if (Math.abs(pl.speed) > 1.5) { idleT -= dt; if (idleT <= 0) { idleT = 60 + Math.random() * 30; charSay('idle'); } }
  if (C.itchy && gameT >= itchyT && pl.hurtT <= 0) {
    itchyAcc += dt;
    while (itchyAcc >= 1) { itchyAcc -= 1; if (Math.random() < 1 / 30) itchyFingers(); }
  }
}

// ---- start-up: restore the saved character (the game starts as 'default' if nothing is saved) ----
{
  let saved = 'default';
  try { const s = localStorage.getItem('dilli.char'); if (s && CHARACTERS[s]) saved = s; } catch (e) { /* ignore */ }
  if (saved !== 'default') setCharacter(saved);
  charPickerRefresh();
}
