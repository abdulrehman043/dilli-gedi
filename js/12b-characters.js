'use strict';

// =====================================================================
// 7c. PLAYABLE CHARACTERS: pick who you play (menu cards, or "Change character" in the pause menu).
// 'default' is the original player. 'shanaya' is a rich South Delhi runaway and kleptomaniac with her own stats, voice lines
// (audio/chars/*.mp3, made by tools/gen-characters.py), itchy fingers and a follower count.
// setCharacter(id) rebuilds pl.fig, pl.sitRide and pl.sitPedal and applies the stats; the choice is saved in localStorage.
// Stats used elsewhere: pl.hpMax (16b-melee.js), pl.punch (damage multiplier, 16b), pl.stealChance (23b-shops.js),
// pl.staminaRate (sprint drain, 17-player.js). Starting money is applied by charStart(), which startGame() calls.
// Situations that trigger her lines: auto, crowd, golgappa (+ _low, _buy, _more), chai, steal, caught, carjack, hurt, idle.
// 'monu' (Monu Bhati from Noida) has stats, a Gussa bar (fills when NPCs swear at him or bump him; full = double punches for 10 s, a fight line,
// and peds within 6 m back away), his own situations (fight, hit, honk, crash, cop, steal, hurt, idle) and spawns beside his black SUV (monuSUV, 11-vehicles.js).
// 'faizu' (Faizu Blade from Seelampur): thin, fast, all talk. His punch shows a small blade for 0.3 s (1.3x damage), he always shouts a threat
// before a fight, below 40% health he backs off with 3 s of extra speed, Fanta (shops) refills him fully, he rides triple on any bike
// (setPillions, 11-vehicles.js) which can cost a star, and he answers NPCs who swear at him (talkback).
// `alias` renames the event kinds sent by the rest of the game to a character's own situation names (null = no line).
// charSay() shows a bubble and plays the voice file: at most one line per situation every 6 s, never while a gaali voice
// is playing, Gaali Mild uses only the _m lines and Gaali Off shows nothing; Voices Off keeps the text only.
// =====================================================================
// BEGIN CHAR DATA (written by tools/gen-characters.py, same as audio/chars/manifest.json)
const CHAR_DATA = {"shanaya":{"auto":[{"f":"shanaya_auto_1_m.mp3","mild":true,"t":"Arre bhaiya, isme toh seatbelt hi nahi hai!"},{"f":"shanaya_auto_2_m.mp3","mild":true,"t":"Bhaiya AC chala do. Wait, there's no AC? There's no DOOR?"},{"f":"shanaya_auto_3_m.mp3","mild":true,"t":"Meter se chaloge? What even is a meter?"},{"f":"shanaya_auto_4_m.mp3","mild":true,"t":"Is this thing, like, safe? It has three wheels. THREE."},{"f":"shanaya_auto_5_m.mp3","mild":true,"t":"Bhaiya, please don't honk. My ears are, like, very sensitive."},{"f":"shanaya_auto_6_m.mp3","mild":true,"t":"So this is the Delhi experience? Cute. Terrifying, but cute."},{"f":"shanaya_auto_7_m.mp3","mild":true,"t":"Mujhe Khan Market le chalo. What do you mean you don't know Khan Market?"}],"crowd":[{"f":"shanaya_crowd_1_m.mp3","mild":true,"t":"Oh my gosh, my nails!"},{"f":"shanaya_crowd_2_m.mp3","mild":true,"t":"Excuse me? Personal space? Hello?"},{"f":"shanaya_crowd_3_m.mp3","mild":true,"t":"Ew, someone just touched me. Ew ew ew."},{"f":"shanaya_crowd_4_m.mp3","mild":true,"t":"Why is everyone so close? Is there a sale?"},{"f":"shanaya_crowd_5_m.mp3","mild":true,"t":"I cannot breathe. This is literally a sauna with people in it."},{"f":"shanaya_crowd_6_m.mp3","mild":true,"t":"Bhaiya, side please? Side? Hello? Okay, bye."}],"golgappa":[{"f":"shanaya_golgappa_1_m.mp3","mild":true,"t":"What are these water balls? Why can't I just have sushi?"},{"f":"shanaya_golgappa_2_m.mp3","mild":true,"t":"Bhaiya, is this water filtered? Is it Bisleri?"},{"f":"shanaya_golgappa_3_m.mp3","mild":true,"t":"Is that, like, a boiled potato inside? Who does that?"}],"golgappa_low":[{"f":"shanaya_golgappa_low_1_m.mp3","mild":true,"t":"I haven't eaten since, like, Tuesday. Okay, give me the water balls."},{"f":"shanaya_golgappa_low_2_m.mp3","mild":true,"t":"I'm so hungry I'm seeing golgappas everywhere. Oh wait, they're real."},{"f":"shanaya_golgappa_low_3_m.mp3","mild":true,"t":"My blood sugar is, like, a rumour. Bhaiya, quickly!"}],"golgappa_buy":[{"f":"shanaya_golgappa_buy_1_m.mp3","mild":true,"t":"Okay fine, one. Just one."},{"f":"shanaya_golgappa_buy_2_m.mp3","mild":true,"t":"Fine, I'll try it. But I'm not posting this."},{"f":"shanaya_golgappa_buy_3_m.mp3","mild":true,"t":"Okay, okay, one plate. For research."}],"golgappa_more":[{"f":"shanaya_golgappa_more_1_m.mp3","mild":true,"t":"...Bhaiya ek aur."},{"f":"shanaya_golgappa_more_2_m.mp3","mild":true,"t":"Oh my god. Bhaiya, ek aur. And, like, more water."},{"f":"shanaya_golgappa_more_3_m.mp3","mild":true,"t":"Why is it so tangy? So good. I hate this. Ek aur."}],"chai":[{"f":"shanaya_chai_1_m.mp3","mild":true,"t":"I want a matcha. I don't want chai."},{"f":"shanaya_chai_2_m.mp3","mild":true,"t":"Do you have oat milk? No? Ugh, okay, cutting."},{"f":"shanaya_chai_3_m.mp3","mild":true,"t":"Is there a chai latte? Vanilla? No? Okay, I'm leaving."},{"f":"shanaya_chai_4_m.mp3","mild":true,"t":"Bhaiya, kulhad mein? Where is the Instagram-worthy glass?"},{"f":"shanaya_chai_5_m.mp3","mild":true,"t":"Chai in a plastic cup? Do I look like I am in a documentary?"}],"steal":[{"f":"shanaya_steal_1_m.mp3","mild":true,"t":"Like, I can literally afford this. That's the point."},{"f":"shanaya_steal_2_m.mp3","mild":true,"t":"It's not stealing, it's a vibe."},{"f":"shanaya_steal_3_m.mp3","mild":true,"t":"Oops. My hand has, like, a mind of its own."},{"f":"shanaya_steal_4_m.mp3","mild":true,"t":"Don't look at me like that. It's an experience."},{"f":"shanaya_steal_5_m.mp3","mild":true,"t":"Free things just hit different. Fact."},{"f":"shanaya_steal_6_m.mp3","mild":true,"t":"Shh. It is, like, performance art."}],"caught":[{"f":"shanaya_caught_1_m.mp3","mild":true,"t":"Do you know who my father is?"},{"f":"shanaya_caught_2_m.mp3","mild":true,"t":"Uncle please, it's a misunderstanding, I'm a Gemini!"},{"f":"shanaya_caught_3_m.mp3","mild":true,"t":"Officer, I have a lawyer. And a very long Instagram."},{"f":"shanaya_caught_4_m.mp3","mild":true,"t":"Uncle, I can explain. Okay, I can't, but I can cry."},{"f":"shanaya_caught_5.mp3","mild":false,"t":"Oh my god, bhosdike, let go of me!"},{"f":"shanaya_caught_6_m.mp3","mild":true,"t":"Oh my god, uncle, let go of me!"},{"f":"shanaya_caught_7.mp3","mild":false,"t":"My father will have your job, madarchod!"},{"f":"shanaya_caught_8_m.mp3","mild":true,"t":"My father will have your job, uncle!"}],"carjack":[{"f":"shanaya_carjack_1_m.mp3","mild":true,"t":"Sorry uncle, mine now. I'll return it. Probably not."},{"f":"shanaya_carjack_2_m.mp3","mild":true,"t":"Uncle, move. I'm borrowing this. Emotionally, it's mine already."},{"f":"shanaya_carjack_3_m.mp3","mild":true,"t":"Ooh, is this a manual? Whatever. Vroom."},{"f":"shanaya_carjack_4_m.mp3","mild":true,"t":"Don't cry, uncle. Karma is, like, a thing."},{"f":"shanaya_carjack_5_m.mp3","mild":true,"t":"Thank you, bye! Five stars for the ride."}],"hurt":[{"f":"shanaya_hurt_1_m.mp3","mild":true,"t":"Don't touch my hair!"},{"f":"shanaya_hurt_2_m.mp3","mild":true,"t":"This is so not aesthetic."},{"f":"shanaya_hurt_3_m.mp3","mild":true,"t":"Ow! That's, like, assault. I'm texting my therapist."},{"f":"shanaya_hurt_4_m.mp3","mild":true,"t":"My skin! Do you know what that serum costs?"},{"f":"shanaya_hurt_5_m.mp3","mild":true,"t":"I am literally going to faint. Dramatically."},{"f":"shanaya_hurt_6.mp3","mild":false,"t":"Oh my god, bhosdike, my bag!"},{"f":"shanaya_hurt_7_m.mp3","mild":true,"t":"Oh my god, uncle, my bag!"},{"f":"shanaya_hurt_8.mp3","mild":false,"t":"Madarchod, my manicure!"},{"f":"shanaya_hurt_9_m.mp3","mild":true,"t":"Oh no, my manicure!"}],"idle":[{"f":"shanaya_idle_1_m.mp3","mild":true,"t":"Should I go back home? ...Nah."},{"f":"shanaya_idle_2_m.mp3","mild":true,"t":"Delhi is so dusty, my skin is literally crying."},{"f":"shanaya_idle_3_m.mp3","mild":true,"t":"I need a coffee. A real one. Not whatever this is."},{"f":"shanaya_idle_4_m.mp3","mild":true,"t":"Why does everything smell like chai and diesel?"},{"f":"shanaya_idle_5_m.mp3","mild":true,"t":"Papa ne card block kar diya. Wow. Rude."},{"f":"shanaya_idle_6_m.mp3","mild":true,"t":"Is that a cow? In the road? I love this city. Wait, no."},{"f":"shanaya_idle_7_m.mp3","mild":true,"t":"Someone take a picture of me. For, like, evidence."}]},"monu":{"fight":[{"f":"monu_fight_1.mp3","mild":false,"t":"Bahut bol raha hai beti chod ke, maarun ke?"},{"f":"monu_fight_2_m.mp3","mild":true,"t":"Tanne pata bhi hai main kaun hu? Noida ka Monu!"},{"f":"monu_fight_3_m.mp3","mild":true,"t":"Ek rapta maarunga, seedha Greater Noida pahunchega."},{"f":"monu_fight_4.mp3","mild":false,"t":"Oye beti chod ke, aankh neeche rakh, warna phod dunga!"},{"f":"monu_fight_5.mp3","mild":false,"t":"Abe madarchod, ek baar aur ghoor ke dekh!"},{"f":"monu_fight_6_m.mp3","mild":true,"t":"Oye! Tu ruk ja, aaj tanne sabak sikhaunga!"},{"f":"monu_fight_7.mp3","mild":false,"t":"Teri aukaat kya se, bhosdike? Aaja saamne!"}],"hit":[{"f":"monu_hit_1.mp3","mild":false,"t":"Le beti chod ke!"},{"f":"monu_hit_2_m.mp3","mild":true,"t":"Aur bol, aur bol ab!"},{"f":"monu_hit_3.mp3","mild":false,"t":"Ye le madarchod, ab bol!"},{"f":"monu_hit_4_m.mp3","mild":true,"t":"Lag gai? Aur chahiye?"},{"f":"monu_hit_5.mp3","mild":false,"t":"Kaha tha na bhosdike, mat chhed mujhe!"}],"honk":[{"f":"monu_honk_1.mp3","mild":false,"t":"Hat ja beti chod ke, Monu ki gaadi aa ri se!"},{"f":"monu_honk_2_m.mp3","mild":true,"t":"Saamne se hat, warna chadha dunga."},{"f":"monu_honk_3.mp3","mild":false,"t":"Abe hat ja madarchod, brake na lagte mere!"},{"f":"monu_honk_4_m.mp3","mild":true,"t":"Oye! Side de, Scorpio aa ri se!"},{"f":"monu_honk_5.mp3","mild":false,"t":"Bhosdike, horn na sunta kya? Hat ja!"}],"crash":[{"f":"monu_crash_1_m.mp3","mild":true,"t":"Gaadi pe Noida likha na dikhta tanne?"},{"f":"monu_crash_2.mp3","mild":false,"t":"Beti chod ke, meri Scorpio pe kharonch aa gayi!"},{"f":"monu_crash_3.mp3","mild":false,"t":"Madarchod, dekh ke na chala sake kya?"},{"f":"monu_crash_4_m.mp3","mild":true,"t":"Oye! Gaadi ka bumper tera baap dega kya?"},{"f":"monu_crash_5_m.mp3","mild":true,"t":"Abe, andhe ho rahe ho kya? Dekh ke chala!"}],"cop":[{"f":"monu_cop_1_m.mp3","mild":true,"t":"Thaane mein mere chacha baithe hain, phone kar le."},{"f":"monu_cop_2_m.mp3","mild":true,"t":"Challan? Bhai tu jaane na mainne?"},{"f":"monu_cop_3.mp3","mild":false,"t":"Beti chod ke, tu naya aaya se kya thaane mein?"},{"f":"monu_cop_4.mp3","mild":false,"t":"Abe bhosdike, chacha ko phone laga, abhi batata hoon!"},{"f":"monu_cop_5_m.mp3","mild":true,"t":"Hawaldar sahab, Monu se panga mat lena."}],"steal":[{"f":"monu_steal_1_m.mp3","mild":true,"t":"Ke dekh raha se? Paise baad mein de dunga."},{"f":"monu_steal_2.mp3","mild":false,"t":"Beti chod ke, chor na hu main, udhaar se ye!"},{"f":"monu_steal_3_m.mp3","mild":true,"t":"Oye! Haath chhod, paise main kal de dunga na!"},{"f":"monu_steal_4.mp3","mild":false,"t":"Abe madarchod, chilla mat, paise de dunga!"}],"hurt":[{"f":"monu_hurt_1.mp3","mild":false,"t":"Aaj chhod diya, kal poora gaon leke aaunga beti chod ke."},{"f":"monu_hurt_2_m.mp3","mild":true,"t":"Aaj chhod diya, kal poora gaon leke aaunga."},{"f":"monu_hurt_3.mp3","mild":false,"t":"Bhosdike, peeche se maara? Mard hai toh saamne aa!"},{"f":"monu_hurt_4_m.mp3","mild":true,"t":"Ruk ja, mere chacha ko phone karta hu abhi!"},{"f":"monu_hurt_5.mp3","mild":false,"t":"Madarchod, meri chain ko haath mat lagana!"}],"idle":[{"f":"monu_idle_1_m.mp3","mild":true,"t":"Aaj kisi ne aankh na dikhai, bore ho ra hu."},{"f":"monu_idle_2_m.mp3","mild":true,"t":"Bhai ek kadak chai, aur sutta bhi."},{"f":"monu_idle_3.mp3","mild":false,"t":"Beti chod ke, Delhi mein traffic hi bahut se!"},{"f":"monu_idle_4_m.mp3","mild":true,"t":"Scorpio ko aaj chamkana se, shaam ko gaon jaana se."},{"f":"monu_idle_5.mp3","mild":false,"t":"Abe oye, koi lad lo mere se, bore ho gaya bhosdike!"}]},"faizu":{"fight":[{"f":"faizu_fight_1_m.mp3","mild":true,"t":"Blade maar dunga, samjha?"},{"f":"faizu_fight_2_m.mp3","mild":true,"t":"Cheere padenge tere, bhaaai!"},{"f":"faizu_fight_3_m.mp3","mild":true,"t":"Seelampur aa jaiyo, wahin bataunga."},{"f":"faizu_fight_4_m.mp3","mild":true,"t":"Bhai ko jaanta nahi tu? Faizu naam hai, yaad rakhiyo."},{"f":"faizu_fight_5.mp3","mild":false,"t":"Blade maar dunga bhosdike, samjha?"},{"f":"faizu_fight_6.mp3","mild":false,"t":"Cheere padenge tere, teri maa ki, bhaaai!"},{"f":"faizu_fight_7.mp3","mild":false,"t":"Seelampur aa jaiyo behn chod, wahin bataunga!"},{"f":"faizu_fight_8.mp3","mild":false,"t":"Bhai ko jaanta nahi tu bhosdike? Faizu naam hai, yaad rakhiyo!"},{"f":"faizu_fight_9_m.mp3","mild":true,"t":"Oye! Tera aaj band baja dunga, bhai!"},{"f":"faizu_fight_10.mp3","mild":false,"t":"Abe teri maa ki, aaja saamne, bhaaai!"}],"hit":[{"f":"faizu_hit_1_m.mp3","mild":true,"t":"Le! Aur bol ab!"},{"f":"faizu_hit_2_m.mp3","mild":true,"t":"Bola tha na, cheere padenge!"},{"f":"faizu_hit_3.mp3","mild":false,"t":"Le bhosdike, aur bol ab!"},{"f":"faizu_hit_4.mp3","mild":false,"t":"Teri maa ki, bola tha na, cheere padenge!"},{"f":"faizu_hit_5_m.mp3","mild":true,"t":"Ek aur le bhaaai, ek aur!"}],"backoff":[{"f":"faizu_backoff_1_m.mp3","mild":true,"t":"Theek hai theek hai bhai, kal milta hu!"},{"f":"faizu_backoff_2_m.mp3","mild":true,"t":"Abhi mood nahi hai, jaane de."},{"f":"faizu_backoff_3_m.mp3","mild":true,"t":"Bhaag Faizu bhaag!"},{"f":"faizu_backoff_4_m.mp3","mild":true,"t":"Chal na bhai, aaj chhod de, kal dekhunga."},{"f":"faizu_backoff_5.mp3","mild":false,"t":"Teri maa ki, bhaag Faizu bhaag!"}],"fanta":[{"f":"faizu_fanta_1_m.mp3","mild":true,"t":"Feeeenta piyunga, paise tu dega."},{"f":"faizu_fanta_2_m.mp3","mild":true,"t":"Fanta ke bina toh blade bhi nahi chalta."},{"f":"faizu_fanta_3_m.mp3","mild":true,"t":"Aaah, Fanta, bhaaai, jaan hai!"},{"f":"faizu_fanta_4_m.mp3","mild":true,"t":"Ek aur Fanta, bhai, thanda thanda!"},{"f":"faizu_fanta_5.mp3","mild":false,"t":"Teri maa ki, kitni thandi Fanta hai, bhaaai!"}],"honk":[{"f":"faizu_honk_1_m.mp3","mild":true,"t":"Side de bhaaai, Faizu aa raha hai!"},{"f":"faizu_honk_2_m.mp3","mild":true,"t":"Hat ja, blade wali bike hai!"},{"f":"faizu_honk_3.mp3","mild":false,"t":"Hat ja bhosdike, side de!"},{"f":"faizu_honk_4.mp3","mild":false,"t":"Abe behn chod, hat na, bike aa rahi hai!"},{"f":"faizu_honk_5_m.mp3","mild":true,"t":"Oye! Raasta de, bhaaai, jaldi hai!"}],"crash":[{"f":"faizu_crash_1_m.mp3","mild":true,"t":"Bike pe scratch aaya toh cheere padenge!"},{"f":"faizu_crash_2.mp3","mild":false,"t":"Bhosdike, bike dekh ke chala na!"},{"f":"faizu_crash_3.mp3","mild":false,"t":"Teri maa ki, meri bike ko thok diya!"},{"f":"faizu_crash_4_m.mp3","mild":true,"t":"Abe oye, dekh ke chal bhaaai!"},{"f":"faizu_crash_5_m.mp3","mild":true,"t":"Ye kya kar diya, bhai, mudguard gaya!"}],"cop":[{"f":"faizu_cop_1_m.mp3","mild":true,"t":"Sir main toh Fanta lene aaya tha!"},{"f":"faizu_cop_2_m.mp3","mild":true,"t":"Sir bhai ka bhai hu, chhod do na."},{"f":"faizu_cop_3_m.mp3","mild":true,"t":"Sir sir sir, main toh kuch na kiya!"},{"f":"faizu_cop_4.mp3","mild":false,"t":"Aiyo bhosdike, police aa gayi, bhaag!"},{"f":"faizu_cop_5_m.mp3","mild":true,"t":"Aiyo police! Faizu bhaag!"}],"steal":[{"f":"faizu_steal_1_m.mp3","mild":true,"t":"Bhai ne liya, bhai ka hi tha."},{"f":"faizu_steal_2_m.mp3","mild":true,"t":"Chhoti si cheez hai bhai, hisaab baad mein."},{"f":"faizu_steal_3_m.mp3","mild":true,"t":"Kisi ne dekha toh blade se baat hogi."},{"f":"faizu_steal_4.mp3","mild":false,"t":"Bhosdike, bhai ka maal hai, haath mat laga."}],"hurt":[{"f":"faizu_hurt_1_m.mp3","mild":true,"t":"Blade ghar pe reh gaya tha, warna..."},{"f":"faizu_hurt_2_m.mp3","mild":true,"t":"Aaj mood kharab hai, kal dekhunga."},{"f":"faizu_hurt_3.mp3","mild":false,"t":"Teri maa ki, peeche se maara bhosdike!"},{"f":"faizu_hurt_4.mp3","mild":false,"t":"Behn chod, mera tee phat gaya, naya tha!"},{"f":"faizu_hurt_5_m.mp3","mild":true,"t":"Aiyo, meri kamar, bhaaai!"}],"idle":[{"f":"faizu_idle_1_m.mp3","mild":true,"t":"Koi aankh dikha ke toh dekhe."},{"f":"faizu_idle_2_m.mp3","mild":true,"t":"Ek Fanta mil jaati yaar."},{"f":"faizu_idle_3_m.mp3","mild":true,"t":"Bhaaai, aaj bike pe teen log baithenge, maza aayega."},{"f":"faizu_idle_4.mp3","mild":false,"t":"Bhosdike, aaj koi pange wala nahi dikha, bore!"},{"f":"faizu_idle_5_m.mp3","mild":true,"t":"Seelampur mein toh sab darte hain, yahan kisi ko Faizu ka pata hi nahi."}],"triple":[{"f":"faizu_triple_1_m.mp3","mild":true,"t":"Teen sawari? Ruk!"},{"f":"faizu_triple_2_m.mp3","mild":true,"t":"Oye! Teen sawari, bike side mein laga!"}]}};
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
    voice: { data: 'shanaya', en: 'en-IN-NeerjaNeural', hi: 'hi-IN-SwaraNeural' }, followers: true, itchy: true,
    alias: { stealfail: 'caught' }
  },
  monu: {
    id: 'monu', name: 'Monu Bhati', area: 'Noida', tagline: 'Loud, big and short-tempered. Black Scorpio, chacha in the thana.',
    preset: P_MONU, startMoney: 1500, startNote: 'Gaadi pe Noida likha se.', stats: { hpMax: 140, punch: 1.6, stealChance: 0.4, staminaRate: 0.9 },
    voice: { data: 'monu', hi: 'hi-IN-MadhurNeural' }, followers: false, itchy: false, gussa: true, spawnAtSUV: true, fastTalk: true, talkback: { p: 0.5, delay: 1.5 },
    alias: { steal: null, caught: 'cop', stealfail: 'steal' }
  },
  faizu: {
    id: 'faizu', name: 'Faizu Blade', area: 'Seelampur, East Delhi', tagline: 'Skinny, 19, all talk. Threatens first, runs first.',
    preset: P_FAIZU, startMoney: 200, startNote: 'Fanta ke paise toh hain na?', stats: { hpMax: 90, punch: 1.1, stealChance: 0.7, staminaRate: 0.8 },
    voice: { data: 'faizu', hi: 'hi-IN-MadhurNeural' }, followers: false, itchy: false,
    blade: true, threat: true, backoff: true, fanta: true, triple: true, spawnAtBike: true, fastTalk: true,
    talkback: { p: 0.6, delay: 1, backoffP: 0.3, backoffDelay: 2 },
    alias: { stealfail: 'cop', caught: 'cop' }
  }
};
let curChar = 'default';
pl.hpMax = 100; pl.punch = 1; pl.stealChance = 0.6; pl.staminaRate = 1;

function buildPlayerFigure(P) {                  // the same parts 12-people.js builds for the original player
  const old = pl.fig, g = old.grp, pos = g.position.clone(), rot = g.rotation.clone(), vis = g.visible;
  scene.remove(g); scene.remove(pl.sitRide); scene.remove(pl.sitPedal);
  pl.fig = makeFigure(P);
  if (P.scale) { if (Array.isArray(P.scale)) pl.fig.grp.scale.set(P.scale[0], P.scale[1], P.scale[2]); else pl.fig.grp.scale.setScalar(P.scale); }      // a big or a skinny build
  addKnees(pl.fig);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.02, 10), new THREE.MeshBasicMaterial({ color: 0x2b2d31 }));
  sh.position.y = 0.03; sh.visible = !SHADOWS;
  pl.fig.grp.add(sh); pl.shadow = sh;
  pl.fig.grp.position.copy(pos); pl.fig.grp.rotation.copy(rot); pl.fig.grp.visible = vis;
  pl.sitRide = new THREE.Mesh(posedFigure(P, 'ride'), matPeople);
  pl.sitPedal = new THREE.Mesh(posedFigure(P, 'pedal'), matPeople);
  for (const m of [pl.sitRide, pl.sitPedal]) { m.visible = false; m.castShadow = SHADOWS; m.rotation.order = 'YXZ'; if (P.scale) { if (Array.isArray(P.scale)) m.scale.set(P.scale[0], P.scale[1], P.scale[2]); else m.scale.setScalar(P.scale); } scene.add(m); }
  if (typeof cigG !== 'undefined') pl.fig.armL.add(cigG);       // her cigarette (23c-sutta.js) lives on the arm
  if (typeof bladeM !== 'undefined') { pl.fig.armL.add(bladeM[0]); pl.fig.armR.add(bladeM[1]); }      // Faizu's blade (16b-melee.js)
}
function setCharacter(id) {
  const C = CHARACTERS[id] || CHARACTERS.default;
  if (pl.vehicle) return false;
  curChar = C.id;
  buildPlayerFigure(C.preset);
  const S = C.stats;
  pl.hpMax = S.hpMax; pl.punch = S.punch; pl.stealChance = S.stealChance; pl.staminaRate = S.staminaRate; pl.blade = !!C.blade; pl.runBoost = 0; backedOff = false;
  pl.hp = Math.min(pl.hp, pl.hpMax);
  gussa = 0; rageT = 0; pl.rage = 0;
  try { localStorage.setItem('dilli.char', C.id); } catch (e) { /* ignore */ }
  charPickerRefresh();
  return true;
}
function charStart() {                           // startGame(): the character's pocket money and full health
  const C = CHARACTERS[curChar];
  money = C.startMoney; pl.hp = pl.hpMax; gussa = 0; rageT = 0; pl.rage = 0;
  if (C.spawnAtSUV && typeof monuSUV !== 'undefined') {            // start beside his black SUV, facing it
    pl.x = monuSUV.x + 2.7; pl.z = monuSUV.z + 0.3; pl.h = PI; pl.speed = 0;
    for (let i = 0; i < 3; i++) resolveStatic(pl, PR, false);
  }
  if (C.spawnAtBike && typeof faizuBike !== 'undefined') {         // start beside his black bike on the market street
    pl.x = faizuBike.x + 2.2; pl.z = faizuBike.z + 0.2; pl.h = PI; pl.speed = 0;      // on the road beside it, facing it
    for (let i = 0; i < 3; i++) resolveStatic(pl, PR, false);
  }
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
function charSay(kind, force) {
  const C = CHARACTERS[curChar], D = C.voice && CHAR_DATA[C.voice.data];
  const sit = (C.alias && kind in C.alias) ? C.alias[kind] : kind;                // the character's own name for this situation (null: no line)
  if (!sit) return false;
  if (!D || !D[sit] || gaaliMode === 'off') return false;                       // Gaali Off: nothing
  if (!force && gameT < (charLast[sit] || 0)) return false;                      // one line per situation every 6 s
  if (typeof gaaliPlaying !== 'undefined' && gaaliPlaying) {                      // never over a gaali voice (but a forced line may cut off his own earlier one)
    if (!(force && gaaliEl.src.indexOf('/audio/chars/') >= 0)) return false;
    gaaliStop();
  }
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
  if (kind === 'gaali' && C.talkback) {                       // an NPC swore at him: sometimes he answers, and sometimes then backs off
    const T = C.talkback;
    if (Math.random() < T.p) { replyT = T.delay; replyBack = Math.random() < (T.backoffP || 0); backoffDelay = T.backoffDelay || 2; }
  }
  if (C.gussa) {
    if (kind === 'gaali') { gussaAdd(25); return; }
    if (kind === 'hurt') gussaAdd(15);
    if (kind === 'punch') { charSay(gameT - lastPunchT > 10 ? 'fight' : 'hit'); lastPunchT = gameT; return; }   // he punches first, or lands another
  }
  if (C.threat) {                                             // Faizu: a threat before the first hit of a fight, then 'hit' lines
    if (kind === 'punchstart') { if (gameT - lastFightT > 10) charSay('fight', true); lastFightT = gameT; return; }
    if (kind === 'punch') { charSay('hit'); return; }
  }
  if (C.backoff && kind === 'hurt') {                         // below 40% health: a backing-off line and 3 s of extra speed ("bhaag Faizu")
    if (pl.hp < 0.4 * pl.hpMax && !backedOff) { backedOff = true; pl.runBoost = 3; charSay('backoff', true); return; }
    if (pl.hp > 0.6 * pl.hpMax) backedOff = false;
  }
  if (kind === 'steal' || kind === 'stealfail' || kind === 'carjack' || kind === 'hurt' || kind === 'caught' || kind === 'crash' || kind === 'honk') charSay(kind);
}

// ---- Gussa (Monu): fills when NPCs swear at him or bump him; full = 10 s of double punches, a fight line, peds back away ----
let replyBack = false, backoffDelay = 2, backoffT = 0, lastFightT = -99, backedOff = false, tripleT = 0, tripleCopT = 0;
let gussa = 0, rageT = 0, replyT = 0, replyWait = 0, lastPunchT = -99, bumpT = 0, awayT = 0, gussaShown = -1;
const gussaBox = document.getElementById('gussa'), gussaFillEl = document.getElementById('gussaFill');
function gussaAdd(n) {
  if (rageT > 0) return;
  gussa = Math.min(100, gussa + n);
  if (gussa >= 100) { rageT = 10; charSay('fight', true); hintFlash('GUSSA! Double punches for 10 seconds'); Snd.blip('alert'); }
}
function pedsBackAway() {                        // the same flee as a knocked-out ped (16b-melee.js endMel): run along the lane, away from him
  for (const p of peds) {
    if (p.dog || p.mel || p.runT > 0 || Math.abs(p.x - pl.x) > 6 || Math.abs(p.z - pl.z) > 6 || hyp(p.x - pl.x, p.z - pl.z) > 6) continue;
    p.lane.at(p.s, _pp);
    const away = (p.x - pl.x) * Math.cos(_pp.h) + (p.z - pl.z) * Math.sin(_pp.h);
    p.baseSpeed = Math.abs(p.speed) || 1.4; p.speed = (away >= 0 ? 1 : -1) * 3.4; p.runT = 2.5;
  }
}

// ---- triple riding: a cop within 30 m has a 1 in 3 chance of spotting it, shouting at him and adding a star ----
function tripleCops(v) {
  if (gameT < tripleCopT) return;
  let cop = null;
  for (const c of cops) if (c.active && hyp(c.x - v.x, c.z - v.z) < 30) { cop = c; break; }
  if (!cop) for (const s of constables) if (hyp(s[0] - v.x, s[1] - v.z) < 30) { cop = s.act || { x: s[0], z: s[1] }; break; }
  if (!cop) return;
  tripleCopT = gameT + 12;
  if (Math.random() >= 1 / 3) return;
  addWanted(1);
  const L = CHAR_DATA.faizu && CHAR_DATA.faizu.triple;
  if (L) {
    const l = rpick(L);
    say(cop, l.t, 2.8, cop.T ? undefined : 2.1);
    gaaliPlay('audio/chars/' + l.f, clamp(1 - hyp(cop.x - pl.x, cop.z - pl.z) / 40, 0.2, 1));
  }
}

// ---- drinks: Fanta refills Faizu fully (+15 s boost); other drinks only give him half ----
function drinkHalf() { return !!CHARACTERS[curChar].fanta; }
function fantaBought() {                         // 23b-shops.js: closes the shop menu so you see him drink and hear the line
  if (!CHARACTERS[curChar].fanta) return false;
  closeDialog(); charSay('fanta', true);
  return true;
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
  if (C.talkback) {                                              // answers a swearing NPC (waits until that voice has ended), and maybe backs off two seconds later
    if (replyT > 0) {
      replyT -= dt; replyWait += dt;
      if (replyT <= 0) {
        if (typeof gaaliPlaying !== 'undefined' && gaaliPlaying && replyWait < 8) replyT = 0.3;
        else { charSay('fight', true); replyWait = 0; if (replyBack) backoffT = backoffDelay; }
      }
    } else replyWait = 0;
    if (backoffT > 0) { backoffT -= dt; if (backoffT <= 0) charSay('backoff', true); }
  }
  if (pl.runBoost > 0) pl.runBoost -= dt;
  if (C.gussa) {
    if (rageT > 0) {
      rageT -= dt; pl.rage = rageT;
      gussa = Math.max(0, 100 * rageT / 10);                                   // the bar drains over the 10 s
      awayT -= dt; if (awayT <= 0) { awayT = 0.5; pedsBackAway(); }
      if (rageT <= 0) { rageT = 0; pl.rage = 0; gussa = 0; }
    } else if (gussa > 0) gussa = Math.max(0, gussa - 3 * dt);                  // cools down slowly
    bumpT -= dt;
    if (bumpT <= 0 && !pl.vehicle && Math.abs(pl.speed) > 1) {                // an NPC bumps into him
      bumpT = 0.3;
      for (const p of peds) if (!p.dog && !p.mel && Math.abs(p.x - pl.x) < 0.9 && Math.abs(p.z - pl.z) < 0.9 && hyp(p.x - pl.x, p.z - pl.z) < 0.85) { gussaAdd(8); bumpT = 1.2; break; }
    }
    const gp = Math.round(gussa);
    if (gp !== gussaShown) { gussaShown = gp; if (gussaFillEl) gussaFillEl.style.width = gp + '%'; if (gussaBox) gussaBox.className = rageT > 0 ? 'full' : ''; }
  }
  if (gussaBox) { const d = C.gussa && state === STATE.PLAYING ? '' : 'none'; if (gussaBox.style.display !== d) gussaBox.style.display = d; }
  if (!on) return;
  if (moreT > 0) { moreT -= dt; if (moreT <= 0) charSay('golgappa_more'); }
  const v = pl.vehicle;
  if (v !== lastVeh) {
    const was = lastVeh; lastVeh = v;
    if (v && v.type === 'auto') charSay('auto');                                              // got into an auto-rickshaw
    if (C.triple) { if (was && was.triple) setPillions(was, false); if (v && v.type === 'bike') { setPillions(v, true); tripleT = 1; } }     // two friends climb on behind him
  }
  if (C.triple && v && v.triple) { tripleT -= dt; if (tripleT <= 0) { tripleT = 3; tripleCops(v); } }
  if (v && C.fastTalk && (frameN & 63) === 7 && hyp(v.vx, v.vz) > 27 && Math.random() < 0.5) charSay('honk');      // driving fast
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
