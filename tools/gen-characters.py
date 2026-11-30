#!/usr/bin/env python3
"""Generate the playable characters' voice lines (audio/chars/<id>_<situation>_<n>.mp3), audio/chars/manifest.json and the
copy of the list in js/12b-characters.js (CHAR_DATA).   Modelled on tools/gen-gaali.py.

Needs edge-tts:  python3 -m venv venv && venv/bin/pip install edge-tts   then   venv/bin/python tools/gen-characters.py [situation ...]
Voices: 'e' = en-IN-NeerjaNeural (English-heavy lines: the posh Indian-English accent), 'h' = hi-IN-SwaraNeural (Hindi-heavy lines, Devanagari text).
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
VOICE = {'e': 'en-IN-NeerjaNeural', 'h': 'hi-IN-SwaraNeural'}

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
 }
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
    await edge_tts.Communicate(spoken, VOICE[v], rate='%+d%%' % rate, pitch='%+dHz' % pitch, volume='+15%').save(path)
    loudness_fix(path)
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
                if only and sit not in only: continue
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
