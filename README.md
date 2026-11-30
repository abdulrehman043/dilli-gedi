# Dilli Drive

A pocket-sized, GTA-style Delhi you can walk, drive and earn a living in. It runs in the browser on desktop and phones. Start at Connaught Place, take auto fares, deliver parcels, race the Outer Circle, bribe the constable, and try not to get five stars.

Built with plain JavaScript and [three.js r128](https://threejs.org/). There is **no build step and no npm**: open the page and play.

## Run it

**Quickest:** double-click `index.html`. The scripts are classic (not ES modules), so the page works from `file://`.

**With a local server** (needed to test on your phone over Wi-Fi):

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`. On a phone on the same Wi-Fi, use `http://<your-computer-ip>:8000`.

You need an internet connection the first time, because three.js loads from cdnjs.

## Controls

| Action | Keyboard | Phone |
|---|---|---|
| Walk / drive | WASD or arrows | ◀ ▶ steer, ▲ ▼ go/brake |
| Sprint (on foot) | Shift | Run |
| Handbrake / drift | Space | Drift |
| Enter or exit a vehicle; throw a driver out; use a stall; open a shop (buy, steal or rob) | E | In/out |
| Horn | H | Horn |
| Radio / camera view | Q / V | Radio / View |
| Map | M | Map |
| Pollution on/off | F | Smog |
| Graphics high/low | G | none |
| Respawn on the nearest road | R | Reset |
| Cancel the current job | X | none |
| Pause | P or Esc | Pause |

## Project layout

```
index.html          markup: HUD, menus, touch buttons, and the <script> list
css/style.css       all styles, including the phone layout (body.touch, @media rules)
js/01-core.js  …    game code, one file per system, loaded in number order
js/27-main.js       the main loop (always loads last)
tools/check.js      health check: syntax, script list, load order
tools/gen-characters.py  makes the playable characters' voice lines (audio/chars/*.mp3, manifest.json, CHAR_DATA in js/12b-characters.js)
tools/gen-gaali.py  makes the street-abuse voices (audio/gaali/*.mp3 + manifest.json + the list in js/20b-gaali.js) with edge-tts
```

| File | What lives there |
|---|---|
| `01-core` | helpers (`$`, `clamp`, `lerp`, `hyp`, `rnd`), renderer, scene, lights, `IS_TOUCH`, map size |
| `02-collision` | collision shapes (`addCircle`, boxes, ring sectors), spatial hash |
| `03-roads` | road list and road graph used by traffic and police |
| `04-geometry` | `gB` merged-geometry builder (`gB.box`, `gB.cyl`, `gB.boxAO`), instancing |
| `05-textures` | every texture painted on a canvas (`makeTex`, `drawShop`) |
| `05b-shop-defs` | shop types, prices and the list of shop spots (`SHOP_TYPES`, `SHOP_DEFS`) |
| `05c-shop-build` | geometry and colliders for walk-in shops (`buildShopRoom`, `buildCpBay`); `cpBlocks()` in `06-world` carves the bays |
| `06-world` | Connaught Place rings and colonnades, market street, avenue and arch, parks, old city |
| `07-street-life` | kerbs, golgappa/juice stalls, `chaiStall()`, barricades, posters |
| `07b-shop-interiors` | builds every shop: `shopSpots`, signboards, keepers, and the Janpath and old-city rooms |
| `08-services` | police station, petrol pumps, mechanics, dhaba, banquet hall, metro |
| `09-minimap` | static minimap layer |
| `10-people-models` | low-poly humans (`makeFigure`, `PRESETS`) |
| `11-vehicles` | vehicle types (`VT`) and models, parked vehicles |
| `12-people` | player and pedestrians (`peds`, `updatePeds`) |
| `12b-characters` | playable characters (Dilli Boy, Shanaya, Monu Bhati, Faizu Blade): picker, stats, voice lines, itchy fingers, followers, Gussa, blade, triple riding |
| `13-traffic` | traffic lanes and AI |
| `14-police` | `money`, `wanted`, `addWanted()`, police chase |
| `15-missions` | fares, parcels, Outer Circle race |
| `16-scuffles` | NPC street fights with a crowd |
| `16b-melee` | player punch and kick (C), player health, WASTED, knocked-out peds, constables fighting back |
| `17-player` | keyboard input, walking, driving, enter/exit, respawn |
| `18-hud` | camera, HUD, `toast()`, `hintFlash()`, minimap drawing |
| `19-audio` | Web Audio engine `Snd` (horn, siren, crashes, blips) |
| `20-dialogs` | `openDialog()`, speech bubbles `say()`, `shoutAt()` and the text-only abuse lines (`ABUSE`, `MILD`) |
| `20b-gaali` | NPC gaali with voices: Gaali Full / Mild / Off and Voices On / Off, `gaaliSay()`, horn and police triggers |
| `21-carjack` | throwing drivers out of vehicles |
| `22-five-star` | police bikes, roadblocks, challan or chai-paani bribe |
| `23-vehicle-systems` | damage, petrol, lights, skid marks, stalls (`nearStall`, `useStall`) |
| `23b-shops` | shop counter logic: `nearShop`, `useShop`, buy / steal / rob, the bag (`pl.inv`) |
| `24-city-events` | radio, rain, signals, baraat, VIP convoy, monkeys, dogs, cricket |
| `25-jobs` | tow pickups, wedding car, food delivery, fare haggling |
| `26-look` | tone mapping, glow halos, extra HUD |
| `27-main` | day/night cycle, game state, animation loop |

### The one rule: load order

All files share one global scope, and `index.html` loads them in file-name order. So:

- **Code inside a function** can use anything from any file, because it runs later, during the game.
- **Top-level code**, which runs while the page loads (building the world, creating meshes, filling arrays), can only use things defined in **earlier** files.

If you break this, `node tools/check.js` tells you which file and which line.

### Adding a new system

1. Create `js/NN-name.js`, numbered so that it loads after what it needs and before `27-main.js`. If it has to sit between two files, rename with a gap (for example `23b-shops.js` sorts after `23-vehicle-systems.js`).
2. Start it with `'use strict';`.
3. Add `<script src="js/NN-name.js"></script>` to `index.html` in the same order.
4. If it needs to run every frame, call it from the main loop in `27-main.js` (or from the per-frame hook in `26-look.js`).
5. Run `node tools/check.js`.

## Checking your changes

```bash
node tools/check.js
```

This checks that every file parses, that `index.html` loads every file in order, and that all files load without errors against a stubbed browser. It **can't** tell whether the game plays correctly, so after it passes, open the game and play.

For phones: Chrome DevTools → device toolbar (Cmd+Shift+M) → iPhone 12 → reload. Check portrait and landscape.

**Screenshots without opening a browser** (uses the installed Google Chrome in headless mode):

```bash
tools/shot.sh cp "x=0&z=-150&tod=12&hud=0" all
```

This writes `shots/cp-desktop.png`, `shots/cp-phone.png` and `shots/cp-phone-land.png`. The URL options live in `js/99-dev.js`, a dev-only hook that does nothing unless the URL has `?shot=1`.

For debugging in the browser console, `window.__dilli` exposes game state, such as `__dilli.money2 = 5000`.

## Performance budget

The game has to run on mid-range phones.

- Draw textures on canvases with `makeTex`, at 256×256 or smaller. Photo textures are 512×512 at most and under 150 KB each.
- Don't add lights or shadow casters.
- Build static scenery with `gB` (merged into a few draw calls), not one mesh per object.
- Respect `IS_TOUCH` and the low-quality mode (G key): skip optional detail there.

## Assets

Most visuals and sounds are generated in code. Extra media lives in:

- `refs/` holds reference photos for the AI to look at. The game doesn't load them.
- `textures/` holds photo textures (512×512 or smaller, under 150 KB each).
- `audio/gaali/` holds short voice clips (`<situation>_<n>.mp3`; a name ending in `_m` means a mild line).
