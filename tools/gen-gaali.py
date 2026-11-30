#!/usr/bin/env python3
"""Generate the street-abuse voice lines (audio/gaali/*.mp3), audio/gaali/manifest.json and the copy of the list in js/20b-gaali.js.

Needs edge-tts:  python3 -m venv venv && venv/bin/pip install edge-tts   then   venv/bin/python tools/gen-gaali.py [situation ...]
Lines are written twice: Roman Hinglish (what the speech bubble shows) and Devanagari (what the voice reads; far better pronunciation).
File names: <situation>_<n>.mp3, with _m before .mp3 for the mild lines (no swear word in them).
Voice: m = hi-IN-MadhurNeural, f = hi-IN-SwaraNeural. Rate and pitch vary per line so the voices sound angry, fast and different.
"""
import asyncio, json, os, re, sys
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'audio', 'gaali')
VOICE = {'m': 'hi-IN-MadhurNeural', 'f': 'hi-IN-SwaraNeural'}

# situation -> list of (voice, mild, roman, devanagari, rate %, pitch Hz)
LINES = {
  # the player honks at someone, or a driver honks at the player
  'honk': [
    ('m', 0, 'Abe horn kyun bajata hai, chutiye? Dikhta nahi aage jam hai?', 'अबे हॉर्न क्यों बजाता है, चूतिये? दिखता नहीं आगे जाम है?', 22, -2),
    ('m', 0, 'Bhosdike, baar baar horn mat baja! Kaan phat gaye!', 'भोसड़ीके, बार बार हॉर्न मत बजा! कान फट गए!', 28, 2),
    ('m', 0, 'Madarchod, ud ke jaun kya? Jagah hai kahan?', 'मादरचोद, उड़ के जाऊँ क्या? जगह है कहाँ?', 18, -4),
    ('m', 0, 'Behn chod, horn pe haath hi rakh ke baitha hai kya?', 'बहन चोद, हॉर्न पे हाथ ही रख के बैठा है क्या?', 25, 4),
    ('f', 0, 'Oye bhosdike, horn band kar! Sabr nahi hai kya?', 'ओए भोसड़ीके, हॉर्न बंद कर! सब्र नहीं है क्या?', 20, 4),
    ('f', 0, 'Bas kar behn chod, kaan kha gaya!', 'बस कर बहन चोद, कान खा गया!', 26, 8),
    ('m', 1, 'Arre bhai, horn mat baja, dikh raha hai jam!', 'अरे भाई, हॉर्न मत बजा, दिख रहा है जाम!', 15, 0),
    ('m', 1, 'Oye, dheeraj rakh! Sab jaldi mein hain!', 'ओए, धीरज रख! सब जल्दी में हैं!', 20, 3),
    ('f', 1, 'Bhaiya, horn band karo, kaan mein dard ho gaya!', 'भैया, हॉर्न बंद करो, कान में दर्द हो गया!', 14, 3),
  ],
  # the player hits their car or bike, or nearly runs them over
  'crash': [
    ('m', 0, 'Abe saale, andha hai kya? Dikhta nahi?', 'अबे साले, अंधा है क्या? दिखता नहीं?', 24, 0),
    ('m', 0, 'Teri maa ki, gaadi kahan chala raha hai, bhosdike!', 'तेरी माँ की, गाड़ी कहाँ चला रहा है, भोसड़ीके!', 28, -3),
    ('m', 0, 'Madarchod, license kharid ke laya hai kya?', 'मादरचोद, लाइसेंस खरीद के लाया है क्या?', 20, 2),
    ('m', 0, 'Chutiye, mera bumper tod diya! Paise tera baap dega?', 'चूतिये, मेरा बम्पर तोड़ दिया! पैसे तेरा बाप देगा?', 26, 5),
    ('f', 0, 'Oye gandu, aankhen hain ya button? Dekh ke chala!', 'ओए गांडू, आँखें हैं या बटन? देख के चला!', 22, 6),
    ('f', 0, 'Behn chod, mar jata abhi! Pagal hai kya?', 'बहन चोद, मर जाता अभी! पागल है क्या?', 27, 3),
    ('m', 1, 'Dekh ke chalao bhaiya, kisi ko lag jayega!', 'देख के चलाओ भैया, किसी को लग जाएगा!', 16, 0),
    ('m', 1, 'Baap ka road samjha hai kya?', 'बाप का रोड समझा है क्या?', 22, 2),
    ('f', 1, 'Hadd hai yaar! Aankhein khol ke chalao!', 'हद है यार! आँखें खोल के चलाओ!', 18, 4),
  ],
  # the player punches them
  'punch': [
    ('m', 0, 'Abe saale, haath kyun uthaya? Teri maa ki!', 'अबे साले, हाथ क्यों उठाया? तेरी माँ की!', 25, 0),
    ('m', 0, 'Behn chod, maar kyun raha hai? Aaj tera khel khatam!', 'बहन चोद, मार क्यों रहा है? आज तेरा खेल ख़त्म!', 28, 4),
    ('m', 0, 'Madarchod, tune mujhe maara? Ruk, batata hoon!', 'मादरचोद, तूने मुझे मारा? रुक, बताता हूँ!', 22, -3),
    ('m', 0, 'Gandu, pagal ho gaya hai kya, madarchod?', 'गांडू, पागल हो गया है क्या, मादरचोद?', 26, 2),
    ('f', 0, 'Haramkhor, haath lagaya mujhe? Police ko bulaungi!', 'हरामखोर, हाथ लगाया मुझे? पुलिस को बुलाऊँगी!', 20, 5),
    ('f', 0, 'Oye kamine, chhod mujhe! Bachao, koi bachao!', 'ओए कमीने, छोड़ मुझे! बचाओ, कोई बचाओ!', 24, 8),
    ('m', 1, 'Arre, kya kar raha hai? Pagal hai kya?', 'अरे, क्या कर रहा है? पागल है क्या?', 18, 1),
    ('m', 1, 'Bhai, galti ho gayi kya? Maar kyun raha hai?', 'भाई, गलती हो गई क्या? मार क्यों रहा है?', 15, -2),
    ('f', 1, 'Hai Ram! Koi ise roko, police ko bulao!', 'हे राम! कोई इसे रोको, पुलिस को बुलाओ!', 17, 5),
  ],
  # a shopkeeper catches the player stealing or robbing the till
  'steal': [
    ('m', 0, 'Chor! Bhosdike, saaman rakh de, pakdo isko!', 'चोर! भोसड़ीके, सामान रख दे, पकड़ो इसको!', 26, 2),
    ('m', 0, 'Madarchod, meri dukaan se chori? Haath tod dunga!', 'मादरचोद, मेरी दुकान से चोरी? हाथ तोड़ दूँगा!', 24, -4),
    ('m', 0, 'Pakdo is haramkhor ko! Chor hai chor!', 'पकड़ो इस हरामखोर को! चोर है चोर!', 28, 3),
    ('m', 0, 'Teri maa ki, chori karta hai? Ruk, police bulata hoon!', 'तेरी माँ की, चोरी करता है? रुक, पुलिस बुलाता हूँ!', 22, 0),
    ('f', 0, 'Chor, kamina! Mera gallaa! Koi pakdo isko!', 'चोर, कमीना! मेरा गल्ला! कोई पकड़ो इसको!', 24, 7),
    ('f', 0, 'Oye chutiye, saaman wapas kar warna chappal padegi!', 'ओए चूतिये, सामान वापस कर वरना चप्पल पड़ेगी!', 21, 4),
    ('m', 1, 'Arre bhaiya, ye kya kar rahe ho? Saaman wapas rakho!', 'अरे भैया, ये क्या कर रहे हो? सामान वापस रखो!', 16, 0),
    ('m', 1, 'Chor chor! Police ko bulao, jaldi!', 'चोर चोर! पुलिस को बुलाओ, जल्दी!', 24, 3),
    ('f', 1, 'Haye, meri dukaan lut gayi! Pakdo isko!', 'हाय, मेरी दुकान लुट गई! पकड़ो इसको!', 20, 6),
  ],
  # a driver is thrown out of their vehicle
  'carjack': [
    ('m', 0, 'Abe bhosdike, gaadi chhod! Meri gaadi hai!', 'अबे भोसड़ीके, गाड़ी छोड़! मेरी गाड़ी है!', 27, 1),
    ('m', 0, 'Madarchod, neeche utar! Abhi batata hoon tujhe!', 'मादरचोद, नीचे उतर! अभी बताता हूँ तुझे!', 23, -3),
    ('m', 0, 'Teri maa ki, gaadi chor! Pakdo isko!', 'तेरी माँ की, गाड़ी चोर! पकड़ो इसको!', 28, 3),
    ('m', 0, 'Saale gandu, meri gaadi lekar kahan bhaag raha hai?', 'साले गांडू, मेरी गाड़ी लेकर कहाँ भाग रहा है?', 21, 0),
    ('f', 0, 'Oye haramkhor, meri gaadi chhod! Police! Police!', 'ओए हरामखोर, मेरी गाड़ी छोड़! पुलिस! पुलिस!', 25, 7),
    ('f', 0, 'Behn chod, kisne diya tujhe haq? Utar neeche!', 'बहन चोद, किसने दिया तुझे हक़? उतर नीचे!', 22, 4),
    ('m', 1, 'Arre arre, ye kya kar rahe ho? Gaadi chhodo!', 'अरे अरे, ये क्या कर रहे हो? गाड़ी छोड़ो!', 18, 2),
    ('m', 1, 'Bhai, gaadi meri hai, utar jao neeche!', 'भाई, गाड़ी मेरी है, उतर जाओ नीचे!', 15, -1),
    ('f', 1, 'Bachao! Koi meri gaadi bachao!', 'बचाओ! कोई मेरी गाड़ी बचाओ!', 20, 5),
  ],
  # police shouting at the player once they have two stars
  'cop': [
    ('m', 0, 'Ruk ja bhosdike! Bhaag kahan raha hai?', 'रुक जा भोसड़ीके! भाग कहाँ रहा है?', 26, -2),
    ('m', 0, 'Madarchod, aaj tu gaya! Pakdo isko!', 'मादरचोद, आज तू गया! पकड़ो इसको!', 24, 2),
    ('m', 0, 'Behn chod, gaadi side mein laga, warna dande padenge!', 'बहन चोद, गाड़ी साइड में लगा, वरना डंडे पड़ेंगे!', 20, -4),
    ('m', 0, 'Haramkhor, ruk! Bahut bhaaga tu, ab thana chal!', 'हरामखोर, रुक! बहुत भागा तू, अब थाना चल!', 22, 0),
    ('m', 0, 'Oye gandu, police pe haath uthata hai? Andar karunga!', 'ओए गांडू, पुलिस पे हाथ उठाता है? अंदर करूँगा!', 27, 3),
    ('f', 0, 'Ruk jao! Bhaagne ki koshish mat karna, kamine!', 'रुक जाओ! भागने की कोशिश मत करना, कमीने!', 20, 4),
    ('m', 1, 'Ruk jao! Police! Ruk jao!', 'रुक जाओ! पुलिस! रुक जाओ!', 18, 0),
    ('m', 1, 'Gaadi side mein lagao! Kaagaz dikhao!', 'गाड़ी साइड में लगाओ! कागज़ दिखाओ!', 14, -2),
    ('f', 1, 'Bhaago mat, saamne aao, warna chalaan hoga!', 'भागो मत, सामने आओ, वरना चालान होगा!', 16, 3),
  ],
}

def fname(sit, n, mild):
    return '%s_%d%s.mp3' % (sit, n, '_m' if mild else '')

async def make(sit, n, line):
    v, mild, roman, deva, rate, pitch = line
    path = os.path.join(OUT, fname(sit, n, mild))
    com = edge_tts.Communicate(deva, VOICE[v], rate='%+d%%' % rate, pitch='%+dHz' % pitch, volume='+20%')
    await com.save(path)
    return os.path.getsize(path)

async def main(only):
    os.makedirs(OUT, exist_ok=True)
    manifest = {}
    for sit, lines in LINES.items():
        manifest[sit] = [{'f': fname(sit, i + 1, l[1]), 'v': l[0], 'mild': bool(l[1]), 't': l[2]} for i, l in enumerate(lines)]
        if only and sit not in only: continue
        for i, l in enumerate(lines):
            for attempt in range(3):
                try:
                    size = await make(sit, i + 1, l)
                    break
                except Exception as e:
                    print('retry', sit, i + 1, e); await asyncio.sleep(2)
            else:
                print('FAILED', sit, i + 1); continue
            print('%-8s %-18s %5.1f KB %s' % (sit, fname(sit, i + 1, l[1]), size / 1024, '' if size < 40960 else 'TOO BIG'))
    with open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    # keep a copy of the list in the game (fetch fails on file://)
    js = os.path.join(ROOT, 'js', '20b-gaali.js')
    if os.path.exists(js):
        src = open(js, encoding='utf-8').read()
        block = '// BEGIN GAALI DATA (written by tools/gen-gaali.py, same as audio/gaali/manifest.json)\nconst GAALI_DATA = ' + json.dumps(manifest, ensure_ascii=False, separators=(',', ':')) + ';\n// END GAALI DATA'
        src = re.sub(r'// BEGIN GAALI DATA.*?// END GAALI DATA', lambda m: block, src, flags=re.S)
        open(js, 'w', encoding='utf-8').write(src)

asyncio.run(main(set(sys.argv[1:])))
