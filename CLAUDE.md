# Rules for working on Dilli Drive

Browser game. Plain JS + three.js r128 (global `THREE`). No build step, no npm for the game, no ES modules. Read `README.md` for the file map.

**Work on your own.** I give one task and expect you to research, find or make any assets, implement, test with the tools below, fix what you see, and finish. Don't stop to ask me unless something is truly impossible.

## How the code is organised
- `js/NN-name.js` files are classic scripts loaded **in file-name order** by `index.html`, sharing one global scope.
- **Top-level code can only use things from EARLIER files.** Code inside functions that run during play can use anything.
- A new file needs `'use strict';` on line 1 and a `<script src="js/...">` line in `index.html` in the same order. `27-main.js` is the last game file; `99-dev.js` (screenshot hook) stays at the very end.
- Styles live in `css/style.css`; phone-only rules use `body.touch` and `@media`.

## The loop for every task
1. **Understand:** grep for the names the task mentions and read about 60 lines around each match, not whole files.
2. **Research and assets** (if the task needs them): get them yourself, following "Assets" below. Save them in the repo.
3. **Implement:** make the smallest change that does the job. Don't rename, reformat or "clean up" code you weren't asked to touch.
4. **Check:** run `node tools/check.js` until it prints "All checks passed".
5. **Look:** run `tools/shot.sh <name> "<params>" <view>` and open the PNGs in `shots/` with the Read tool.
   Compare them with the goal and any reference images. Fix what looks wrong and shoot again; up to 3 rounds is normal.
6. **Finish:** commit with a clear message and push to `main` (`git push origin HEAD:main`). Never add a "Co-Authored-By" line or any Claude attribution.
7. **Report back:** what you changed (files and functions), what the screenshots showed, how I can try it in the game, and anything that didn't work.

## Screenshots (tools/shot.sh)
Headless Chrome; nothing to install. It takes 10-30 s per view.
- Views: `desktop` (1280x800), `phone` (390x844), `phone-land` (844x390), or `all`.
- Params (see `js/99-dev.js`): `x=..&z=..` player position, `h=` facing in radians, `tod=` hour (e.g. 13 or 19.5),
  `cam=0|1|2`, `smog=0`, `hud=0` (clean shot without the HUD).
- Places: Connaught Place centre (Central Park) is x=0,z=0. Ring roads are at radius 67 / 125.5 / 171, with seven radials (from OpenStreetMap, see `tools/osm-cp-summary.js`)
  (`RING` in `js/01-core.js`), and the colonnaded blocks sit between them. The spawn point is on Janpath, south of CP.
  For anything else, grep its coordinates in the code (e.g. `chaiStall(192, -42` means x=192, z=-42).
- Screenshots use software rendering: geometry, colours, layout and HUD are accurate, but they're a bit slower and plainer than on a real GPU.

## Assets: you find or make them yourself
- **Photos and reference images:** the Wikimedia Commons API, no key needed. Example:
  `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=categorymembers&gcmtitle=Category:Connaught_Place,_New_Delhi&gcmtype=file&gcmlimit=50&prop=imageinfo&iiprop=url&iiurlwidth=1024`
  (subcategories exist too: list them with `gcmtype=subcat`). Download the `thumburl` with curl and a User-Agent header.
  Use web search for other sources. Save references in `refs/<area>/` and look at them with the Read tool.
- **Map data:** the OpenStreetMap Overpass API at `https://overpass-api.de/api/interpreter` (POST `data=<query>`).
- **Voices:** `pip3 install edge-tts`, then `edge-tts --voice hi-IN-MadhurNeural --text "..." --write-media out.mp3`
  (also `hi-IN-SwaraNeural` for a female voice; `--rate=+15%` and `--pitch=+10Hz` vary it). Fallback: macOS `say -v Lekha` with `afconvert` to make an m4a.
- **Images to textures:** macOS `sips` (crop with `-c`, resize with `-Z`, JPEG quality with `-s formatOptions 70`). Game textures go in `textures/`, 512x512 or smaller and under 150 KB, with a 256 version for phones.
- **Sound effects:** synthesize them in Web Audio (`Snd` in `js/19-audio.js`) instead of using files where you can.
- Keep the repo small: no file over 300 KB, and less than 5 MB of new media per task.

## Helpers to reuse
- `hintFlash(msg)` shows a short message at the bottom; `toast(title, sub, cls, dur)` shows a big centre message (`cls`: 'ok' | 'bad' | 'info')
- `openDialog({ title, text, buttons: [{ label, fn }] })` and `closeDialog()` for menus
- `say(obj, text, dur)` puts a speech bubble over a person or vehicle
- `money`, `wanted`, `addWanted(n)` (max 5), and the player `pl` (`pl.x`, `pl.z`, `pl.h`, `pl.stam`, `pl.boost`, `pl.vehicle`)
- `stallSpots` (`[x, z, name, price]`), `nearStall()`, `useStall()`
- `Snd.blip('ok' | 'bad')` and the other `Snd` sounds
- `gB.box`, `gB.cyl`, `gB.boxAO` for static scenery (copy the usage in `chaiStall()`); `makeTex(w, h, drawFn)` for canvas textures
- `staticPeople.push([x, z, rot, look, 'sit' | 'stand'])` for decorative people; `peds` and `updatePeds(dt)` for pedestrians
- `IS_TOUCH` is true on phones. The per-frame hook for new systems is in `js/26-look.js` (search "called once per frame").

## Limits
- Every new action needs a keyboard key (in the `keydown` listener, `js/17-player.js`) AND a touch button (`<button class="tbtn sm" data-k="KeyX">` inside `#touch` in `index.html`). Keys already taken: C (if melee exists), E F G H M P Q R V X, Space, Shift, Enter, Esc, arrows, WASD, 1-4.
- Phones must stay fast: no new lights or shadow casters, canvas textures 256x256 or smaller, and static scenery built through `gB`. Skip optional detail when `IS_TOUCH` is true or quality is low.
- The game must still start if any asset file fails to load. Fall back to what exists today.
