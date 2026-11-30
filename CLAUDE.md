# Rules for working on Dilli Drive

Browser game. Plain JS + three.js r128 (global `THREE`). No build step, no npm, no ES modules. Read `README.md` for the file map.

## How the code is organised
- `js/NN-name.js` files are classic scripts loaded **in file-name order** by `index.html`, sharing one global scope.
- **Top-level code can only use things from EARLIER files.** Code inside functions that run during play can use anything.
- A new file needs `'use strict';` on line 1 and a `<script src="js/...">` line in `index.html` in the same order. Keep `27-main.js` last.
- Styles live in `css/style.css`; phone-only rules use `body.touch` and `@media`.

## How to work
- Find code by **searching for names** (grep), not by line numbers. Read about 60 lines around a match, not whole files.
- Make the **smallest change** that does the job. Don't rename, reformat, reorder or "clean up" code you weren't asked to touch.
- For a task that touches more than one file, first list the files and functions you plan to change and wait for my OK.
- Reuse existing helpers instead of writing new systems:
  - `hintFlash(msg)` shows a short message at the bottom; `toast(title, sub, cls, dur)` shows a big centre message (`cls`: 'ok' | 'bad' | 'info')
  - `openDialog({ title, text, buttons: [{ label, fn }] })` and `closeDialog()` for menus
  - `say(obj, text, dur)` puts a speech bubble over a person or vehicle
  - `money`, `wanted`, `addWanted(n)` (max 5), and the player object `pl` (`pl.x`, `pl.z`, `pl.stam`, `pl.boost`, `pl.vehicle`)
  - `stallSpots` (`[x, z, name, price]`), `nearStall()`, `useStall()`
  - `Snd.blip('ok' | 'bad')` and the other `Snd` sounds
  - `gB.box`, `gB.cyl`, `gB.boxAO` for static scenery (copy the usage in `chaiStall()`); `makeTex(w, h, drawFn)` for canvas textures
  - `staticPeople.push([x, z, rot, look, 'sit' | 'stand'])` for decorative people
  - `peds` and `updatePeds(dt)` for pedestrians; `IS_TOUCH` is true on phones
- Every new action needs a keyboard key (in the `keydown` listener, `js/17-player.js`) AND a touch button (`<button class="tbtn sm" data-k="KeyX">` inside `#touch` in `index.html`). Keys already taken: E F G H M P Q R V X, Space, Shift, Enter, Esc, arrows, WASD, 1-4.
- Phones must stay fast: no new lights or shadows, canvas textures 256×256 or smaller, and static scenery built through `gB`. Skip optional detail when `IS_TOUCH` is true or quality is low.
- Never download images or audio from the internet, and never copy from Google Street View or YouTube. Only use files I put in the repo, and list each one in `CREDITS.md`.

## Before you say you're done
1. Run `node tools/check.js`. It must print "All checks passed". If it fails, fix the problem and run it again.
2. Reply with: (a) the files and functions you changed, (b) exact steps for me to test it in the browser, desktop and phone view, and (c) anything you were unsure about.
3. Don't claim it works in the game. Only I can confirm that by playing.
4. Don't commit or push unless I ask. When you commit, never add Claude as a co-author (no "Co-Authored-By" line).
