#!/usr/bin/env python3
"""Generate the playable characters' voice lines (audio/chars/<id>_<situation>_<n>.mp3), audio/chars/manifest.json and the
copy of the list in js/12b-characters.js (CHAR_DATA).   Modelled on tools/gen-gaali.py.

Needs edge-tts:  python3 -m venv venv && venv/bin/pip install edge-tts   then   venv/bin/python tools/gen-characters.py [situation | character | character:situation ...]
Voices: 'e' = en-IN-NeerjaNeural (English-heavy lines: the posh Indian-English accent), 'h' = hi-IN-SwaraNeural (Hindi-heavy lines, Devanagari text),
'm' = hi-IN-MadhurNeural (Monu: deeper, louder and faster; Devanagari text, pitch -6 to -14 Hz, rate +20 to +35%).
File names: <id>_<situation>_<n>.mp3, with _m before .mp3 for lines with no swear word (Gaali: Mild uses only these).
If audio/chars/own/<id>_<situation>_<n>[_m].m4a exists (your own recording) the manifest points the game at that file instead.
"""
import asyncio, json, math, os, re, struct, subprocess, sys, tempfile, wave
import edge_tts
try:
    import lameenc          # pip install lameenc: used to re-encode after raising the volume (edge-tts voices come out quiet)
except ImportError:
    lameenc = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'audio', 'chars')
OWN = os.path.join(OUT, 'own')
VOICE = {'e': 'en-IN-NeerjaNeural', 'h': 'hi-IN-SwaraNeural', 'm': 'hi-IN-MadhurNeural'}
VOL = {'e': '+15%', 'h': '+15%', 'm': '+20%'}
LOUD = {'e': 0.19, 'h': 0.19, 'm': 0.22}      # target RMS after the loudness fix

# character -> situation -> [(voice, mild, shown text, spoken text, rate %, pitch Hz)]
LINES = {
 'shanaya': {
  # getting into an auto-rickshaw
  'auto': [
    ('h', 1, 'Arre bhaiya, isme toh seatbelt hi nahi hai!', 'अरे भैया, इसमें तो सीटबेल्ट ही नहीं है!', 10, 4),
    ('e', 1, "Bhaiya AC chala do. Wait, there's no AC? There's no DOOR?", "Bhaiya, AC chala do. Wait, there's no AC? There's no DOOR?", 20, 4),
    ('e', 1, 'Meter se chaloge? What even is a meter?', 'Meter se chaloge? What even is a meter?', 10, 3),
    ('e', 1, 'Is this thing, like, safe? It has three wheels. THREE.', 'Is this thing, like, safe? It has three wheels. THREE.', 12, 5),
    ('e', 1, "Bhaiya, please don't honk. My ears are, like, very sensitive.", "Bhaiya, please don't honk. My ears are, like, very sensitive.", 6, 3),
    ('e', 1, 'So this is the Delhi experience? Cute. Terrifying, but cute.', 'So this is the Delhi experience? Cute. Terrifying, but cute.', 14, 4),
    ('e', 1, "Mujhe Khan Market le chalo. What do you mean you don't know Khan Market?", "Mujhe Khan Market le chalo. What do you mean you don't know Khan Market?", 11, 5),
  ],
  # five or more people within 4 m
  'crowd': [
    ('e', 1, 'Oh my gosh, my nails!', 'Oh my gosh, my nails!', 12, 5),
    ('e', 1, 'Excuse me? Personal space? Hello?', 'Excuse me? Personal space? Hello?', 10, 4),
    ('e', 1, 'Ew, someone just touched me. Ew ew ew.', 'Ew, someone just touched me. Ew ew ew.', 13, 6),
    ('e', 1, 'Why is everyone so close? Is there a sale?', 'Why is everyone so close? Is there a sale?', 9, 3),
    ('e', 1, 'I cannot breathe. This is literally a sauna with people in it.', 'I cannot breathe. This is literally a sauna with people in it.', 11, 4),
    ('e', 1, 'Bhaiya, side please? Side? Hello? Okay, bye.', 'Bhaiya, side please? Side? Hello? Okay, bye.', 22, 3),
  ],
  # walking up to a golgappa stall
  'golgappa': [
    ('e', 1, "What are these water balls? Why can't I just have sushi?", "What are these water balls? Why can't I just have sushi?", 8, 4),
    ('e', 1, 'Bhaiya, is this water filtered? Is it Bisleri?', 'Bhaiya, is this water filtered? Is it Bisleri?', 9, 3),
    ('e', 1, 'Is that, like, a boiled potato inside? Who does that?', 'Is that, like, a boiled potato inside? Who does that?', 10, 5),
  ],
  # the same, but stamina is below 30%
  'golgappa_low': [
    ('e', 1, "I haven't eaten since, like, Tuesday. Okay, give me the water balls.", "I haven't eaten since, like, Tuesday. Okay, give me the water balls.", 14, 5),
    ('e', 1, "I'm so hungry I'm seeing golgappas everywhere. Oh wait, they're real.", "I'm so hungry I'm seeing golgappas everywhere. Oh wait, they're real.", 14, 6),
    ('e', 1, 'My blood sugar is, like, a rumour. Bhaiya, quickly!', 'My blood sugar is, like, a rumour. Bhaiya, quickly!', 15, 5),
  ],
  # just bought
  'golgappa_buy': [
    ('e', 1, 'Okay fine, one. Just one.', 'Okay fine, one. Just one.', 9, 4),
    ('e', 1, "Fine, I'll try it. But I'm not posting this.", "Fine, I'll try it. But I'm not posting this.", 10, 4),
    ('e', 1, 'Okay, okay, one plate. For research.', 'Okay, okay, one plate. For research.', 10, 5),
  ],
  # a few seconds after that
  'golgappa_more': [
    ('h', 1, '...Bhaiya ek aur.', 'भैया... एक और।', 8, 3),
    ('e', 1, 'Oh my god. Bhaiya, ek aur. And, like, more water.', 'Oh my god. Bhaiya, ek aur. And, like, more water.', 15, 5),
    ('e', 1, 'Why is it so tangy? So good. I hate this. Ek aur.', 'Why is it so tangy? So good. I hate this. Ek aur.', 14, 5),
  ],
  # at a chai stall
  'chai': [
    ('e', 1, "I want a matcha. I don't want chai.", "I want a matcha. I don't want chai.", 8, 4),
    ('e', 1, 'Do you have oat milk? No? Ugh, okay, cutting.', 'Do you have oat milk? No? Ugh, okay, cutting.', 10, 4),
    ('e', 1, "Is there a chai latte? Vanilla? No? Okay, I'm leaving.", "Is there a chai latte? Vanilla? No? Okay, I'm leaving.", 15, 5),
    ('e', 1, 'Bhaiya, kulhad mein? Where is the Instagram-worthy glass?', 'Bhaiya, kulhad mein? Where is the Instagram-worthy glass?', 9, 4),
    ('e', 1, 'Chai in a plastic cup? Do I look like I am in a documentary?', 'Chai in a plastic cup? Do I look like I am in a documentary?', 10, 5),
  ],
  # a steal that worked
  'steal': [
    ('e', 1, "Like, I can literally afford this. That's the point.", "Like, I can literally afford this. That's the point.", 9, 4),
    ('e', 1, "It's not stealing, it's a vibe.", "It's not stealing, it's a vibe.", 8, 5),
    ('e', 1, 'Oops. My hand has, like, a mind of its own.', 'Oops. My hand has, like, a mind of its own.', 10, 5),
    ('e', 1, "Don't look at me like that. It's an experience.", "Don't look at me like that. It's an experience.", 9, 4),
    ('e', 1, 'Free things just hit different. Fact.', 'Free things just hit different. Fact.', 10, 5),
    ('e', 1, 'Shh. It is, like, performance art.', 'Shh. It is, like, performance art.', 9, 4),
  ],
  # police or a shopkeeper after her (strong lines first, each followed by its mild twin)
  'caught': [
    ('e', 1, 'Do you know who my father is?', 'Do you know who my father is?', 8, 4),
    ('e', 1, "Uncle please, it's a misunderstanding, I'm a Gemini!", "Uncle please, it's a misunderstanding, I'm a Gemini!", 12, 6),
    ('e', 1, 'Officer, I have a lawyer. And a very long Instagram.', 'Officer, I have a lawyer. And a very long Instagram.', 10, 5),
    ('e', 1, "Uncle, I can explain. Okay, I can't, but I can cry.", "Uncle, I can explain. Okay, I can't, but I can cry.", 11, 5),
    ('e', 0, 'Oh my god, bhosdike, let go of me!', 'Oh my god, bhosdike, let go of me!', 15, 6),
    ('e', 1, 'Oh my god, uncle, let go of me!', 'Oh my god, uncle, let go of me!', 14, 6),
    ('e', 0, 'My father will have your job, madarchod!', 'My father will have your job, madarchod!', 14, 5),
    ('e', 1, 'My father will have your job, uncle!', 'My father will have your job, uncle!', 13, 5),
  ],
  # carjacking
  'carjack': [
    ('e', 1, "Sorry uncle, mine now. I'll return it. Probably not.", "Sorry uncle, mine now. I'll return it. Probably not.", 10, 5),
    ('e', 1, "Uncle, move. I'm borrowing this. Emotionally, it's mine already.", "Uncle, move. I'm borrowing this. Emotionally, it's mine already.", 11, 5),
    ('e', 1, 'Ooh, is this a manual? Whatever. Vroom.', 'Ooh, is this a manual? Whatever. Vroom.', 10, 6),
    ('e', 1, "Don't cry, uncle. Karma is, like, a thing.", "Don't cry, uncle. Karma is, like, a thing.", 9, 4),
    ('e', 1, 'Thank you, bye! Five stars for the ride.', 'Thank you, bye! Five stars for the ride.', 12, 6),
  ],
  # hit, or wasted
  'hurt': [
    ('e', 1, "Don't touch my hair!", "Don't touch my hair!", 12, 6),
    ('e', 1, 'This is so not aesthetic.', 'This is so not aesthetic.', 10, 4),
    ('e', 1, "Ow! That's, like, assault. I'm texting my therapist.", "Ow! That's, like, assault. I'm texting my therapist.", 12, 5),
    ('e', 1, 'My skin! Do you know what that serum costs?', 'My skin! Do you know what that serum costs?', 11, 5),
    ('e', 1, 'I am literally going to faint. Dramatically.', 'I am literally going to faint. Dramatically.', 9, 4),
    ('e', 0, 'Oh my god, bhosdike, my bag!', 'Oh my god, bhosdike, my bag!', 15, 6),
    ('e', 1, 'Oh my god, uncle, my bag!', 'Oh my god, uncle, my bag!', 14, 6),
    ('e', 0, 'Madarchod, my manicure!', 'Madarchod, my manicure!', 14, 6),
    ('e', 1, 'Oh no, my manicure!', 'Oh no, my manicure!', 13, 6),
  ],
  # every minute or so while she walks
  'idle': [
    ('e', 1, 'Should I go back home? ...Nah.', 'Should I go back home? ... Nah.', 8, 4),
    ('e', 1, 'Delhi is so dusty, my skin is literally crying.', 'Delhi is so dusty, my skin is literally crying.', 9, 4),
    ('e', 1, 'I need a coffee. A real one. Not whatever this is.', 'I need a coffee. A real one. Not whatever this is.', 9, 4),
    ('e', 1, 'Why does everything smell like chai and diesel?', 'Why does everything smell like chai and diesel?', 9, 5),
    ('e', 1, 'Papa ne card block kar diya. Wow. Rude.', 'Papa ne card block kar diya. Wow. Rude.', 10, 5),
    ('e', 1, 'Is that a cow? In the road? I love this city. Wait, no.', 'Is that a cow? In the road? I love this city. Wait, no.', 15, 5),
    ('e', 1, 'Someone take a picture of me. For, like, evidence.', 'Someone take a picture of me. For, like, evidence.', 9, 5),
  ],
 },
 'monu': {
  # he punches first, Gussa fills, or he answers an NPC who swore at him
  'fight': [
    ('m', 0, 'Bahut bol raha hai beti chod ke, maarun ke?', 'बहुत बोल रहा है बेटी चोद के, मारूँ के?', 28, -10),
    ('m', 1, 'Tanne pata bhi hai main kaun hu? Noida ka Monu!', 'तन्ने पता भी है मैं कौन हूँ? नोएडा का मोनू!', 30, -12),
    ('m', 1, 'Ek rapta maarunga, seedha Greater Noida pahunchega.', 'एक रपटा मारूँगा, सीधा ग्रेटर नोएडा पहुँचेगा।', 26, -8),
    ('m', 0, 'Oye beti chod ke, aankh neeche rakh, warna phod dunga!', 'ओए बेटी चोद के, आँख नीचे रख, वरना फोड़ दूँगा!', 32, -12),
    ('m', 0, 'Abe madarchod, ek baar aur ghoor ke dekh!', 'अबे मादरचोद, एक बार और घूर के देख!', 30, -10),
    ('m', 1, 'Oye! Tu ruk ja, aaj tanne sabak sikhaunga!', 'ओए! तू रुक जा, आज तन्ने सबक सिखाऊँगा!', 30, -11),
    ('m', 0, 'Teri aukaat kya se, bhosdike? Aaja saamne!', 'तेरी औकात क्या से, भोसड़ीके? आजा सामने!', 28, -9),
  ],
  # landing punches
  'hit': [
    ('m', 0, 'Le beti chod ke!', 'ले बेटी चोद के!', 32, -12),
    ('m', 1, 'Aur bol, aur bol ab!', 'और बोल, और बोल अब!', 30, -10),
    ('m', 0, 'Ye le madarchod, ab bol!', 'ये ले मादरचोद, अब बोल!', 32, -12),
    ('m', 1, 'Lag gai? Aur chahiye?', 'लग गई? और चाहिए?', 28, -8),
    ('m', 0, 'Kaha tha na bhosdike, mat chhed mujhe!', 'कहा था ना भोसड़ीके, मत छेड़ मुझे!', 30, -11),
  ],
  # honking, or driving fast
  'honk': [
    ('m', 0, 'Hat ja beti chod ke, Monu ki gaadi aa ri se!', 'हट जा बेटी चोद के, मोनू की गाड़ी आ री से!', 30, -12),
    ('m', 1, 'Saamne se hat, warna chadha dunga.', 'सामने से हट, वरना चढ़ा दूँगा।', 28, -10),
    ('m', 0, 'Abe hat ja madarchod, brake na lagte mere!', 'अबे हट जा मादरचोद, ब्रेक न लगते मेरे!', 32, -12),
    ('m', 1, 'Oye! Side de, Scorpio aa ri se!', 'ओए! साइड दे, स्कॉर्पियो आ री से!', 30, -10),
    ('m', 0, 'Bhosdike, horn na sunta kya? Hat ja!', 'भोसड़ीके, हॉर्न न सुनता क्या? हट जा!', 30, -11),
  ],
  # a crash
  'crash': [
    ('m', 1, 'Gaadi pe Noida likha na dikhta tanne?', 'गाड़ी पे नोएडा लिखा ना दिखता तन्ने?', 28, -10),
    ('m', 0, 'Beti chod ke, meri Scorpio pe kharonch aa gayi!', 'बेटी चोद के, मेरी स्कॉर्पियो पे खरोंच आ गई!', 30, -12),
    ('m', 0, 'Madarchod, dekh ke na chala sake kya?', 'मादरचोद, देख के ना चला सके क्या?', 28, -10),
    ('m', 1, 'Oye! Gaadi ka bumper tera baap dega kya?', 'ओए! गाड़ी का बम्पर तेरा बाप देगा क्या?', 30, -11),
    ('m', 1, 'Abe, andhe ho rahe ho kya? Dekh ke chala!', 'अबे, अंधे हो रहे हो क्या? देख के चला!', 28, -9),
  ],
  # police after him (wanted 1 or more)
  'cop': [
    ('m', 1, 'Thaane mein mere chacha baithe hain, phone kar le.', 'थाने में मेरे चाचा बैठे हैं, फोन कर ले।', 26, -8),
    ('m', 1, 'Challan? Bhai tu jaane na mainne?', 'चालान? भाई तू जाने ना मैन्ने?', 28, -9),
    ('m', 0, 'Beti chod ke, tu naya aaya se kya thaane mein?', 'बेटी चोद के, तू नया आया से क्या थाने में?', 30, -12),
    ('m', 0, 'Abe bhosdike, chacha ko phone laga, abhi batata hoon!', 'अबे भोसड़ीके, चाचा को फोन लगा, अभी बताता हूँ!', 30, -11),
    ('m', 1, 'Hawaldar sahab, Monu se panga mat lena.', 'हवलदार साहब, मोनू से पंगा मत लेना।', 26, -9),
  ],
  # a steal that failed
  'steal': [
    ('m', 1, 'Ke dekh raha se? Paise baad mein de dunga.', 'के देख रहा से? पैसे बाद में दे दूँगा।', 28, -10),
    ('m', 0, 'Beti chod ke, chor na hu main, udhaar se ye!', 'बेटी चोद के, चोर ना हूँ मैं, उधार से ये!', 30, -12),
    ('m', 1, 'Oye! Haath chhod, paise main kal de dunga na!', 'ओए! हाथ छोड़, पैसे मैं कल दे दूँगा ना!', 28, -9),
    ('m', 0, 'Abe madarchod, chilla mat, paise de dunga!', 'अबे मादरचोद, चिल्ला मत, पैसे दे दूँगा!', 30, -11),
  ],
  # hurt, or wasted
  'hurt': [
    ('m', 0, 'Aaj chhod diya, kal poora gaon leke aaunga beti chod ke.', 'आज छोड़ दिया, कल पूरा गाँव लेके आऊँगा बेटी चोद के।', 28, -12),
    ('m', 1, 'Aaj chhod diya, kal poora gaon leke aaunga.', 'आज छोड़ दिया, कल पूरा गाँव लेके आऊँगा।', 26, -9),
    ('m', 0, 'Bhosdike, peeche se maara? Mard hai toh saamne aa!', 'भोसड़ीके, पीछे से मारा? मर्द है तो सामने आ!', 30, -11),
    ('m', 1, 'Ruk ja, mere chacha ko phone karta hu abhi!', 'रुक जा, मेरे चाचा को फोन करता हूँ अभी!', 28, -10),
    ('m', 0, 'Madarchod, meri chain ko haath mat lagana!', 'मादरचोद, मेरी चेन को हाथ मत लगाना!', 30, -12),
  ],
  # every minute or so while he walks
  'idle': [
    ('m', 1, 'Aaj kisi ne aankh na dikhai, bore ho ra hu.', 'आज किसी ने आँख ना दिखाई, बोर हो रा हूँ।', 22, -7),
    ('m', 1, 'Bhai ek kadak chai, aur sutta bhi.', 'भाई एक कड़क चाय, और सुट्टा भी।', 22, -7),
    ('m', 0, 'Beti chod ke, Delhi mein traffic hi bahut se!', 'बेटी चोद के, दिल्ली में ट्रैफिक ही बहुत से!', 26, -10),
    ('m', 1, 'Scorpio ko aaj chamkana se, shaam ko gaon jaana se.', 'स्कॉर्पियो को आज चमकाना से, शाम को गाँव जाना से।', 24, -8),
    ('m', 0, 'Abe oye, koi lad lo mere se, bore ho gaya bhosdike!', 'अबे ओए, कोई लड़ लो मेरे से, बोर हो गया भोसड़ीके!', 28, -11),
  ],
 },
 'faizu': {
  # a threat before the first hit (also his answer to an NPC who swore at him)
  'fight': [
    ('m', 1, 'Blade maar dunga, samjha?', 'ब्लेड मार दूँगा, समझा?', 34, 10),
    ('m', 1, 'Cheere padenge tere, bhaaai!', 'चीरे पड़ेंगे तेरे, भाआआई!', 34, 11),
    ('m', 1, 'Seelampur aa jaiyo, wahin bataunga.', 'सीलमपुर आ जइयो, वहीं बताऊँगा।', 32, 9),
    ('m', 1, 'Bhai ko jaanta nahi tu? Faizu naam hai, yaad rakhiyo.', 'भाई को जानता नहीं तू? फ़ैज़ू नाम है, याद रखियो।', 34, 10),
    ('m', 0, 'Blade maar dunga bhosdike, samjha?', 'ब्लेड मार दूँगा भोसड़ीके, समझा?', 36, 12),
    ('m', 0, 'Cheere padenge tere, teri maa ki, bhaaai!', 'चीरे पड़ेंगे तेरे, तेरी माँ की, भाआआई!', 36, 12),
    ('m', 0, 'Seelampur aa jaiyo behn chod, wahin bataunga!', 'सीलमपुर आ जइयो बहन चोद, वहीं बताऊँगा!', 34, 11),
    ('m', 0, 'Bhai ko jaanta nahi tu bhosdike? Faizu naam hai, yaad rakhiyo!', 'भाई को जानता नहीं तू भोसड़ीके? फ़ैज़ू नाम है, याद रखियो!', 36, 12),
    ('m', 1, 'Oye! Tera aaj band baja dunga, bhai!', 'ओए! तेरा आज बैंड बजा दूँगा, भाई!', 35, 10),
    ('m', 0, 'Abe teri maa ki, aaja saamne, bhaaai!', 'अबे तेरी माँ की, आजा सामने, भाआआई!', 36, 12),
  ],
  # landing punches
  'hit': [
    ('m', 1, 'Le! Aur bol ab!', 'ले! और बोल अब!', 36, 12),
    ('m', 1, 'Bola tha na, cheere padenge!', 'बोला था ना, चीरे पड़ेंगे!', 35, 11),
    ('m', 0, 'Le bhosdike, aur bol ab!', 'ले भोसड़ीके, और बोल अब!', 38, 12),
    ('m', 0, 'Teri maa ki, bola tha na, cheere padenge!', 'तेरी माँ की, बोला था ना, चीरे पड़ेंगे!', 36, 12),
    ('m', 1, 'Ek aur le bhaaai, ek aur!', 'एक और ले भाआआई, एक और!', 36, 11),
  ],
  # hp below 40%: he backs off (and runs)
  'backoff': [
    ('m', 1, 'Theek hai theek hai bhai, kal milta hu!', 'ठीक है ठीक है भाई, कल मिलता हूँ!', 36, 12),
    ('m', 1, 'Abhi mood nahi hai, jaane de.', 'अभी मूड नहीं है, जाने दे।', 32, 10),
    ('m', 1, 'Bhaag Faizu bhaag!', 'भाग फ़ैज़ू भाग!', 38, 13),
    ('m', 1, 'Chal na bhai, aaj chhod de, kal dekhunga.', 'चल ना भाई, आज छोड़ दे, कल देखूँगा।', 34, 11),
    ('m', 0, 'Teri maa ki, bhaag Faizu bhaag!', 'तेरी माँ की, भाग फ़ैज़ू भाग!', 38, 13),
  ],
  # drinking Fanta
  'fanta': [
    ('m', 1, 'Feeeenta piyunga, paise tu dega.', 'फ़ीईईंटा पियूँगा, पैसे तू देगा।', 32, 10),
    ('m', 1, 'Fanta ke bina toh blade bhi nahi chalta.', 'फैंटा के बिना तो ब्लेड भी नहीं चलता।', 34, 10),
    ('m', 1, 'Aaah, Fanta, bhaaai, jaan hai!', 'आआह, फैंटा, भाआआई, जान है!', 34, 12),
    ('m', 1, 'Ek aur Fanta, bhai, thanda thanda!', 'एक और फैंटा, भाई, ठंडा ठंडा!', 35, 11),
    ('m', 0, 'Teri maa ki, kitni thandi Fanta hai, bhaaai!', 'तेरी माँ की, कितनी ठंडी फैंटा है, भाआआई!', 36, 12),
  ],
  # honking, or riding fast
  'honk': [
    ('m', 1, 'Side de bhaaai, Faizu aa raha hai!', 'साइड दे भाआआई, फ़ैज़ू आ रहा है!', 36, 11),
    ('m', 1, 'Hat ja, blade wali bike hai!', 'हट जा, ब्लेड वाली बाइक है!', 34, 10),
    ('m', 0, 'Hat ja bhosdike, side de!', 'हट जा भोसड़ीके, साइड दे!', 38, 12),
    ('m', 0, 'Abe behn chod, hat na, bike aa rahi hai!', 'अबे बहन चोद, हट ना, बाइक आ रही है!', 38, 12),
    ('m', 1, 'Oye! Raasta de, bhaaai, jaldi hai!', 'ओए! रास्ता दे, भाआआई, जल्दी है!', 36, 11),
  ],
  # a crash
  'crash': [
    ('m', 1, 'Bike pe scratch aaya toh cheere padenge!', 'बाइक पे स्क्रैच आया तो चीरे पड़ेंगे!', 34, 10),
    ('m', 0, 'Bhosdike, bike dekh ke chala na!', 'भोसड़ीके, बाइक देख के चला ना!', 36, 12),
    ('m', 0, 'Teri maa ki, meri bike ko thok diya!', 'तेरी माँ की, मेरी बाइक को ठोक दिया!', 36, 12),
    ('m', 1, 'Abe oye, dekh ke chal bhaaai!', 'अबे ओए, देख के चल भाआआई!', 35, 11),
    ('m', 1, 'Ye kya kar diya, bhai, mudguard gaya!', 'ये क्या कर दिया, भाई, मडगार्ड गया!', 34, 10),
  ],
  # police after him (wanted 1 or more)
  'cop': [
    ('m', 1, 'Sir main toh Fanta lene aaya tha!', 'सर मैं तो फैंटा लेने आया था!', 36, 12),
    ('m', 1, 'Sir bhai ka bhai hu, chhod do na.', 'सर भाई का भाई हूँ, छोड़ दो ना।', 34, 11),
    ('m', 1, 'Sir sir sir, main toh kuch na kiya!', 'सर सर सर, मैं तो कुछ ना किया!', 36, 12),
    ('m', 0, 'Aiyo bhosdike, police aa gayi, bhaag!', 'अइयो भोसड़ीके, पुलिस आ गई, भाग!', 38, 13),
    ('m', 1, 'Aiyo police! Faizu bhaag!', 'अइयो पुलिस! फ़ैज़ू भाग!', 38, 13),
  ],
  # a steal that worked
  'steal': [
    ('m', 1, 'Bhai ne liya, bhai ka hi tha.', 'भाई ने लिया, भाई का ही था।', 34, 10),
    ('m', 1, 'Chhoti si cheez hai bhai, hisaab baad mein.', 'छोटी सी चीज़ है भाई, हिसाब बाद में।', 34, 10),
    ('m', 1, 'Kisi ne dekha toh blade se baat hogi.', 'किसी ने देखा तो ब्लेड से बात होगी।', 34, 11),
    ('m', 0, 'Bhosdike, bhai ka maal hai, haath mat laga.', 'भोसड़ीके, भाई का माल है, हाथ मत लगा।', 36, 12),
  ],
  # hurt, or wasted
  'hurt': [
    ('m', 1, 'Blade ghar pe reh gaya tha, warna...', 'ब्लेड घर पे रह गया था, वरना...', 32, 10),
    ('m', 1, 'Aaj mood kharab hai, kal dekhunga.', 'आज मूड ख़राब है, कल देखूँगा।', 32, 10),
    ('m', 0, 'Teri maa ki, peeche se maara bhosdike!', 'तेरी माँ की, पीछे से मारा भोसड़ीके!', 36, 12),
    ('m', 0, 'Behn chod, mera tee phat gaya, naya tha!', 'बहन चोद, मेरा टी फट गया, नया था!', 36, 12),
    ('m', 1, 'Aiyo, meri kamar, bhaaai!', 'अइयो, मेरी कमर, भाआआई!', 34, 12),
  ],
  # every minute or so while he walks
  'idle': [
    ('m', 1, 'Koi aankh dikha ke toh dekhe.', 'कोई आँख दिखा के तो देखे।', 30, 9),
    ('m', 1, 'Ek Fanta mil jaati yaar.', 'एक फैंटा मिल जाती यार।', 28, 9),
    ('m', 1, 'Bhaaai, aaj bike pe teen log baithenge, maza aayega.', 'भाआआई, आज बाइक पे तीन लोग बैठेंगे, मज़ा आएगा।', 32, 10),
    ('m', 0, 'Bhosdike, aaj koi pange wala nahi dikha, bore!', 'भोसड़ीके, आज कोई पंगे वाला नहीं दिखा, बोर!', 34, 11),
    ('m', 1, 'Seelampur mein toh sab darte hain, yahan kisi ko Faizu ka pata hi nahi.', 'सीलमपुर में तो सब डरते हैं, यहाँ किसी को फ़ैज़ू का पता ही नहीं।', 36, 10),
  ],
  # a cop shouting at him on a triple-riding bike (the cop's voice, so lower and calmer)
  'triple': [
    ('m', 1, 'Teen sawari? Ruk!', 'तीन सवारी? रुक!', 20, -2),
    ('m', 1, 'Oye! Teen sawari, bike side mein laga!', 'ओए! तीन सवारी, बाइक साइड में लगा!', 18, -4),
  ],
 },
}

def fname(cid, sit, n, mild):
    return '%s_%s_%d%s.mp3' % (cid, sit, n, '_m' if mild else '')

def loudness_fix(path, target_rms=0.19):
    """edge-tts output is quiet (about -22 dBFS) next to the game's engines and horns. Decode with afconvert (macOS), lift the
    level to a target RMS, soft-limit the peaks (so nothing clips) and re-encode as a 48 kbps mono mp3 of the same size."""
    if lameenc is None:
        print('lameenc missing: volume not raised for', path); return
    wav = tempfile.mktemp(suffix='.wav')
    subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16', path, wav], check=True)
    w = wave.open(wav); rate, ch, n = w.getframerate(), w.getnchannels(), w.getnframes(); raw = w.readframes(n); w.close(); os.remove(wav)
    xs = struct.unpack('<%dh' % (len(raw) // 2), raw)
    rms = math.sqrt(sum(x * x for x in xs) / max(1, len(xs))) / 32768 or 1e-6
    g = min(4.0, target_rms / rms)
    def lim(v):
        a = abs(v)
        return v if a < 0.7 else math.copysign(0.7 + 0.28 * math.tanh((a - 0.7) / 0.28), v)
    out = struct.pack('<%dh' % len(xs), *[int(max(-1, min(1, lim(x / 32768 * g))) * 32767) for x in xs])
    enc = lameenc.Encoder(); enc.set_bit_rate(48); enc.set_in_sample_rate(rate); enc.set_channels(ch); enc.set_quality(2)
    open(path, 'wb').write(enc.encode(out) + enc.flush())

async def make(cid, sit, n, line):
    v, mild, shown, spoken, rate, pitch = line
    path = os.path.join(OUT, fname(cid, sit, n, mild))
    await edge_tts.Communicate(spoken, VOICE[v], rate='%+d%%' % rate, pitch='%+dHz' % pitch, volume=VOL[v]).save(path)
    loudness_fix(path, LOUD[v])
    return os.path.getsize(path)

async def main(only):
    os.makedirs(OUT, exist_ok=True)
    manifest = {}
    for cid, sits in LINES.items():
        manifest[cid] = {}
        for sit, lines in sits.items():
            manifest[cid][sit] = []
            for i, l in enumerate(lines):
                f = fname(cid, sit, i + 1, l[1])
                entry = {'f': f, 'mild': bool(l[1]), 't': l[2]}
                own = os.path.join(OWN, f.replace('.mp3', '.m4a'))
                if os.path.exists(own): entry['own'] = 'audio/chars/own/' + f.replace('.mp3', '.m4a')
                manifest[cid][sit].append(entry)
                if only and sit not in only and cid not in only and (cid + ':' + sit) not in only: continue
                for attempt in range(3):
                    try:
                        size = await make(cid, sit, i + 1, l); break
                    except Exception as e:
                        print('retry', f, e); await asyncio.sleep(2)
                else:
                    print('FAILED', f); continue
                print('%-30s %5.1f KB %s' % (f, size / 1024, '' if size < 40960 else 'TOO BIG'))
    with open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    js = os.path.join(ROOT, 'js', '12b-characters.js')
    if os.path.exists(js):
        src = open(js, encoding='utf-8').read()
        block = '// BEGIN CHAR DATA (written by tools/gen-characters.py, same as audio/chars/manifest.json)\nconst CHAR_DATA = ' + json.dumps(manifest, ensure_ascii=False, separators=(',', ':')) + ';\n// END CHAR DATA'
        src = re.sub(r'// BEGIN CHAR DATA.*?// END CHAR DATA', lambda m: block, src, flags=re.S)
        open(js, 'w', encoding='utf-8').write(src)

asyncio.run(main(set(sys.argv[1:])))
