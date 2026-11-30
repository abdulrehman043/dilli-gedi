'use strict';

// =====================================================================
// 16c. GAALI: NPCs swear at you in Delhi street Hinglish, with voices (audio/gaali/*.mp3, made by tools/gen-gaali.py).
// Situations: honk (you honk at them), crash, punch, steal, carjack, cop (police shouting once you have 2 stars).
// Settings (pause menu, saved in localStorage, default Full): Gaali Full / Mild / Off, and Voices On / Off.
//   Full = every line; Mild = only the lines with no swear word (the "_m" files); Off = nobody swears.
// Rules: one voice at a time, one line per NPC every 4 s, at most 2 bubbles on screen, volume falls with distance and
// is silent beyond 40 m. Audio only starts after the Play button (Snd.init calls gaaliUnlock), because phones block it before.
// shoutAt() in 20-dialogs.js, melee, shops and carjacks call gaaliSay(); the old ABUSE / MILD lists stay as a fallback.
// =====================================================================
// BEGIN GAALI DATA (written by tools/gen-gaali.py, same as audio/gaali/manifest.json)
const GAALI_DATA = {"honk":[{"f":"honk_1.mp3","v":"m","mild":false,"t":"Abe horn kyun bajata hai, chutiye? Dikhta nahi aage jam hai?"},{"f":"honk_2.mp3","v":"m","mild":false,"t":"Bhosdike, baar baar horn mat baja! Kaan phat gaye!"},{"f":"honk_3.mp3","v":"m","mild":false,"t":"Madarchod, ud ke jaun kya? Jagah hai kahan?"},{"f":"honk_4.mp3","v":"m","mild":false,"t":"Behn chod, horn pe haath hi rakh ke baitha hai kya?"},{"f":"honk_5.mp3","v":"f","mild":false,"t":"Oye bhosdike, horn band kar! Sabr nahi hai kya?"},{"f":"honk_6.mp3","v":"f","mild":false,"t":"Bas kar behn chod, kaan kha gaya!"},{"f":"honk_7_m.mp3","v":"m","mild":true,"t":"Arre bhai, horn mat baja, dikh raha hai jam!"},{"f":"honk_8_m.mp3","v":"m","mild":true,"t":"Oye, dheeraj rakh! Sab jaldi mein hain!"},{"f":"honk_9_m.mp3","v":"f","mild":true,"t":"Bhaiya, horn band karo, kaan mein dard ho gaya!"}],"crash":[{"f":"crash_1.mp3","v":"m","mild":false,"t":"Abe saale, andha hai kya? Dikhta nahi?"},{"f":"crash_2.mp3","v":"m","mild":false,"t":"Teri maa ki, gaadi kahan chala raha hai, bhosdike!"},{"f":"crash_3.mp3","v":"m","mild":false,"t":"Madarchod, license kharid ke laya hai kya?"},{"f":"crash_4.mp3","v":"m","mild":false,"t":"Chutiye, mera bumper tod diya! Paise tera baap dega?"},{"f":"crash_5.mp3","v":"f","mild":false,"t":"Oye gandu, aankhen hain ya button? Dekh ke chala!"},{"f":"crash_6.mp3","v":"f","mild":false,"t":"Behn chod, mar jata abhi! Pagal hai kya?"},{"f":"crash_7_m.mp3","v":"m","mild":true,"t":"Dekh ke chalao bhaiya, kisi ko lag jayega!"},{"f":"crash_8_m.mp3","v":"m","mild":true,"t":"Baap ka road samjha hai kya?"},{"f":"crash_9_m.mp3","v":"f","mild":true,"t":"Hadd hai yaar! Aankhein khol ke chalao!"}],"punch":[{"f":"punch_1.mp3","v":"m","mild":false,"t":"Abe saale, haath kyun uthaya? Teri maa ki!"},{"f":"punch_2.mp3","v":"m","mild":false,"t":"Behn chod, maar kyun raha hai? Aaj tera khel khatam!"},{"f":"punch_3.mp3","v":"m","mild":false,"t":"Madarchod, tune mujhe maara? Ruk, batata hoon!"},{"f":"punch_4.mp3","v":"m","mild":false,"t":"Gandu, pagal ho gaya hai kya, madarchod?"},{"f":"punch_5.mp3","v":"f","mild":false,"t":"Haramkhor, haath lagaya mujhe? Police ko bulaungi!"},{"f":"punch_6.mp3","v":"f","mild":false,"t":"Oye kamine, chhod mujhe! Bachao, koi bachao!"},{"f":"punch_7_m.mp3","v":"m","mild":true,"t":"Arre, kya kar raha hai? Pagal hai kya?"},{"f":"punch_8_m.mp3","v":"m","mild":true,"t":"Bhai, galti ho gayi kya? Maar kyun raha hai?"},{"f":"punch_9_m.mp3","v":"f","mild":true,"t":"Hai Ram! Koi ise roko, police ko bulao!"}],"steal":[{"f":"steal_1.mp3","v":"m","mild":false,"t":"Chor! Bhosdike, saaman rakh de, pakdo isko!"},{"f":"steal_2.mp3","v":"m","mild":false,"t":"Madarchod, meri dukaan se chori? Haath tod dunga!"},{"f":"steal_3.mp3","v":"m","mild":false,"t":"Pakdo is haramkhor ko! Chor hai chor!"},{"f":"steal_4.mp3","v":"m","mild":false,"t":"Teri maa ki, chori karta hai? Ruk, police bulata hoon!"},{"f":"steal_5.mp3","v":"f","mild":false,"t":"Chor, kamina! Mera gallaa! Koi pakdo isko!"},{"f":"steal_6.mp3","v":"f","mild":false,"t":"Oye chutiye, saaman wapas kar warna chappal padegi!"},{"f":"steal_7_m.mp3","v":"m","mild":true,"t":"Arre bhaiya, ye kya kar rahe ho? Saaman wapas rakho!"},{"f":"steal_8_m.mp3","v":"m","mild":true,"t":"Chor chor! Police ko bulao, jaldi!"},{"f":"steal_9_m.mp3","v":"f","mild":true,"t":"Haye, meri dukaan lut gayi! Pakdo isko!"}],"carjack":[{"f":"carjack_1.mp3","v":"m","mild":false,"t":"Abe bhosdike, gaadi chhod! Meri gaadi hai!"},{"f":"carjack_2.mp3","v":"m","mild":false,"t":"Madarchod, neeche utar! Abhi batata hoon tujhe!"},{"f":"carjack_3.mp3","v":"m","mild":false,"t":"Teri maa ki, gaadi chor! Pakdo isko!"},{"f":"carjack_4.mp3","v":"m","mild":false,"t":"Saale gandu, meri gaadi lekar kahan bhaag raha hai?"},{"f":"carjack_5.mp3","v":"f","mild":false,"t":"Oye haramkhor, meri gaadi chhod! Police! Police!"},{"f":"carjack_6.mp3","v":"f","mild":false,"t":"Behn chod, kisne diya tujhe haq? Utar neeche!"},{"f":"carjack_7_m.mp3","v":"m","mild":true,"t":"Arre arre, ye kya kar rahe ho? Gaadi chhodo!"},{"f":"carjack_8_m.mp3","v":"m","mild":true,"t":"Bhai, gaadi meri hai, utar jao neeche!"},{"f":"carjack_9_m.mp3","v":"f","mild":true,"t":"Bachao! Koi meri gaadi bachao!"}],"cop":[{"f":"cop_1.mp3","v":"m","mild":false,"t":"Ruk ja bhosdike! Bhaag kahan raha hai?"},{"f":"cop_2.mp3","v":"m","mild":false,"t":"Madarchod, aaj tu gaya! Pakdo isko!"},{"f":"cop_3.mp3","v":"m","mild":false,"t":"Behn chod, gaadi side mein laga, warna dande padenge!"},{"f":"cop_4.mp3","v":"m","mild":false,"t":"Haramkhor, ruk! Bahut bhaaga tu, ab thana chal!"},{"f":"cop_5.mp3","v":"m","mild":false,"t":"Oye gandu, police pe haath uthata hai? Andar karunga!"},{"f":"cop_6.mp3","v":"f","mild":false,"t":"Ruk jao! Bhaagne ki koshish mat karna, kamine!"},{"f":"cop_7_m.mp3","v":"m","mild":true,"t":"Ruk jao! Police! Ruk jao!"},{"f":"cop_8_m.mp3","v":"m","mild":true,"t":"Gaadi side mein lagao! Kaagaz dikhao!"},{"f":"cop_9_m.mp3","v":"f","mild":true,"t":"Bhaago mat, saamne aao, warna chalaan hoga!"}]};
// END GAALI DATA

let gaaliMode = 'full', voicesOn = true;
try {
  const g = localStorage.getItem('dilli.gaali'), v = localStorage.getItem('dilli.voices');
  if (g === 'off' || g === 'mild' || g === 'full') gaaliMode = g;
  if (v === '0') voicesOn = false;
} catch (e) { /* private mode or file:// without storage: keep the defaults */ }
cleanLang = gaaliMode !== 'full';              // the older text-only code still reads this

const gaaliEl = new Audio();
gaaliEl.preload = 'auto';
const GAALI_SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
let gaaliLastErr = '', gaaliReady = false, gaaliPlaying = false, gaaliSafe = 0, gaaliHornT = 0, gaaliCopT = 0, gaaliCheckT = 0;

function gaaliUnlock() {                        // called from Snd.init() inside the Play click: lets later programmatic plays through on phones
  if (gaaliReady) return;
  gaaliReady = true;
  try { gaaliEl.src = GAALI_SILENT; gaaliEl.volume = 0; const p = gaaliEl.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ }
}
function gaaliEnd() { gaaliPlaying = false; Snd.duck(false); }
function gaaliStop() { try { gaaliEl.pause(); } catch (e) { /* ignore */ } gaaliEnd(); }
function gaaliPlay(file, vol) {
  if (!voicesOn || !gaaliReady || !Snd.ctx || state !== STATE.PLAYING) return false;
  if (gaaliPlaying && performance.now() < gaaliSafe) return false;          // one voice at a time
  try {
    gaaliEl.onended = gaaliEnd;
    gaaliEl.onerror = gaaliEnd;
    gaaliEl.src = file.indexOf('/') >= 0 ? file : 'audio/gaali/' + file;      // a bare name is a gaali file; other voices pass a full path
    gaaliEl.volume = clamp(vol, 0, 1);
    gaaliPlaying = true; gaaliSafe = performance.now() + 7000; Snd.duck(true);
    const p = gaaliEl.play();
    if (p && p.catch) p.catch((e) => { gaaliEnd(); gaaliLastErr = e && e.name; });
    return true;
  } catch (e) { gaaliPlaying = false; return false; }
}
function gaaliVoice(obj) {                       // women speak with the female voice; drivers are mostly men
  if (obj.gv) return obj.gv;
  const P = obj.fig && obj.fig.P;
  const female = P ? !!(P.sari || P.hair === 'long' || P.hair === 'bun') : Math.random() < 0.18;
  return (obj.gv = female ? 'f' : 'm');
}
function gaaliBubbles() { let n = 0; for (const b of bubbles) if (b.t > 0) n++; return n; }

// one line from `sit` (honk, crash, punch, steal, carjack, cop) for this person or vehicle; false if it was skipped
function gaaliSay(sit, obj) {
  if (gaaliMode === 'off' || !obj || !GAALI_DATA[sit]) return false;
  if (obj.gT && gameT < obj.gT) return false;                                // one line per NPC every 4 s
  if (obj.fig && obj.fig.P && obj.fig.P.small) return false;                 // children get the polite lines in shoutAt()
  const d = hyp(obj.x - pl.x, obj.z - pl.z);
  if (d >= 40 || gaaliBubbles() >= 2) return false;
  const gv = gaaliVoice(obj);
  let pool = GAALI_DATA[sit].filter((l) => (gaaliMode === 'full' || l.mild) && l.v === gv);
  if (!pool.length) pool = GAALI_DATA[sit].filter((l) => gaaliMode === 'full' || l.mild);
  if (pool.length > 1 && obj.gLast) pool = pool.filter((l) => l.f !== obj.gLast);
  const l = rpick(pool);
  obj.gT = gameT + 4; obj.gLast = l.f;
  say(obj, l.t, clamp(1.6 + l.t.length * 0.045, 2.4, 4));
  const vol = clamp(1 - d / 40, 0.06, 1);
  if (!gaaliPlay(l.f, vol)) Snd.shout(vol * 0.8, gv === 'f' ? 1.4 : 1);       // voices off or busy: the old synthesized shout
  stareAt(obj.x, obj.z);
  charEvent('gaali', obj);                          // 12b-characters.js: Monu's Gussa fills when someone swears at him
  return true;
}

// the player pressed the horn (17-player.js): someone near and ahead answers back
function gaaliHorn() {
  if (gaaliMode === 'off' || !pl.vehicle || gameT < gaaliHornT) return;
  gaaliHornT = gameT + 2.5 + Math.random() * 3;
  if (Math.random() > 0.7) return;
  const v = pl.vehicle, fx = Math.cos(v.h), fz = Math.sin(v.h);
  let best = null, bd = 1e9;
  const consider = (o, maxD) => {
    const dx = o.x - v.x, dz = o.z - v.z, d = hyp(dx, dz);
    if (d > maxD || d < 1 || (dx * fx + dz * fz) / d < 0.5) return;           // roughly ahead of the bonnet
    if (d < bd) { bd = d; best = o; }
  };
  for (const t of traffic) if (t !== v && t.active !== false) consider(t, 28);
  for (const p of peds) if (!p.dog && !p.mel) consider(p, 18);
  if (best) gaaliSay('honk', best);
}

// per frame: police shout at you when you have two stars or more
function updateGaali(dt) {
  if (gaaliMode === 'off') return;
  gaaliCheckT -= dt;
  if (gaaliCheckT > 0) return;
  gaaliCheckT = 0.8;
  if (wanted < 2 || gameT < gaaliCopT) return;
  let best = null, bd = 30;
  for (const c of cops) { if (!c.active) continue; const d = hyp(c.x - pl.x, c.z - pl.z); if (d < bd) { bd = d; best = c; } }
  for (const a of melCops) { if (!a.mel) continue; const d = hyp(a.x - pl.x, a.z - pl.z); if (d < bd) { bd = d; best = a; } }
  if (best && Math.random() < 0.6 && gaaliSay('cop', best)) gaaliCopT = gameT + 3;
}

// ---- settings buttons (pause menu) ----
const gaaliBtn = $('cleanBtn'), voiceBtn = $('voiceBtn');
function gaaliLabels() {
  if (gaaliBtn) gaaliBtn.textContent = 'Gaali: ' + (gaaliMode === 'full' ? 'Full' : gaaliMode === 'mild' ? 'Mild' : 'Off');
  if (voiceBtn) voiceBtn.textContent = 'Voices: ' + (voicesOn ? 'On' : 'Off');
}
function cycleGaali() {                          // Full -> Mild -> Off -> Full
  gaaliMode = gaaliMode === 'full' ? 'mild' : (gaaliMode === 'mild' ? 'off' : 'full');
  cleanLang = gaaliMode !== 'full';
  try { localStorage.setItem('dilli.gaali', gaaliMode); } catch (e) { /* ignore */ }
  gaaliLabels();
}
function toggleVoices() {
  voicesOn = !voicesOn;
  if (!voicesOn) gaaliStop();
  try { localStorage.setItem('dilli.voices', voicesOn ? '1' : '0'); } catch (e) { /* ignore */ }
  gaaliLabels();
}
if (voiceBtn) voiceBtn.addEventListener('click', toggleVoices);
gaaliLabels();
