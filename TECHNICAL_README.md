# MazeQuest Mini — Technical README

- **Repository:** https://github.com/ajhoward96-ops/mazequest-mini
- **Play online:** https://ajhoward96-ops.github.io/mazequest-mini/
- **Tech stack:** HTML5 Canvas · vanilla JavaScript (ES2020) · CSS · Node.js test runner. No frameworks, no build step, no assets to download.

---

## 1. Project Overview

| Item | Details |
|---|---|
| **Game name** | MazeQuest Mini |
| **Genre** | Top-down, tile-based puzzle adventure (maze + light Sokoban + timing) |
| **Objective** | Guide the explorer from the start tile to the glowing exit portal in each of 5 levels. Solve every puzzle blocking the route, keep at least one heart, and collect gems for a 3-star rating. |
| **Platform** | Any modern browser on desktop or mobile (keyboard, mouse or touch) |
| **Length** | 5 levels, about 2–5 minutes each |

### Gameplay mechanics (short)
- **Grid movement:** the explorer moves one tile at a time (up / down / left / right). Walls and closed objects block movement (**collision**).
- **Spike traps:** spike tiles rise and fall on a timer. Stepping on raised spikes costs 1 heart and sends you back to your last safe tile. 0 hearts = game over. The safe window shrinks a little each level (1.7 s → 1.15 s).
- **Key & locked door:** picking up a gold key lets you open one locked door.
- **Lever & gate:** walking into (or clicking) the lever toggles the iron gate open or closed.
- **Crates & pressure plates:** crates can be pushed (never pulled). When **every** plate has a crate on it, the force field switches off.
- **Collectibles:** gems give the star rating (all gems = ★★★). Heart pickups restore health.
- **Progression:** finishing a level unlocks the next. The best stars, time and moves for each level are saved in the browser.

---

## 2. Code Overview

All scripts were generated and refined with AI vibe-coding tools (Claude), then tested with automated tests and in a real browser.

| File | Role | Main responsibilities |
|---|---|---|
| `index.html` | **Page & UI structure** | Screens (start menu, level select, how to play, game), the HUD, objectives panel, D-pad, and the pause / win / game-over overlays. Loads the scripts in order. |
| `css/style.css` | **Styling** | Dungeon theme, buttons, HUD, overlays, level cards, and the responsive layout for phones and tablets. |
| `js/level.js` | **Level data (level manager data)** | The 5 levels as 21×14 ASCII maps, each level's name, intro text and spike timing, and the shared hint messages. |
| `js/game.js` | **Game rules engine** | Movement, collision detection, items, doors, lever and gate, crate pushing, pressure plates, spike damage, hearts, win and lose, scoring. No DOM code, so it also runs in Node for tests. |
| `js/main.js` | **Game controller, renderer & UI** | Input (keyboard, click, D-pad), the game loop, canvas drawing, HUD and objectives updates, toasts, sound effects, particles, screens, level progression and save data. |
| `tests/level.test.mjs` | **Automated tests** | A breadth-first puzzle solver proves every level is beatable and every puzzle is required. Also tests collision, spikes, hearts, clicking, lever and plates, and that difficulty rises. |
| `docs/` | **Design assets** | UI wireframe mockups (SVG) and screenshots. |
| `PRD.md` | **Product requirements** | Goals, level design, mechanics, acceptance criteria, milestones. |

### 2.1 `js/game.js`: game rules engine (pure logic)

| Function | Purpose |
|---|---|
| `createGame(level, opts)` | Parses the ASCII map into a grid, items (keys, gems, hearts), crates and the start position. Groups spike tiles into "runs" and counts keys, doors and plates for the objectives. Returns the full **game state** object. |
| `move(state, dir)` | The core turn. Handles **collision** (walls, closed door, gate, force field, lever), using a key on a door, **pushing crates**, stepping, **picking up items**, entering or leaving spikes, and reaching the exit. |
| `clickTile(state, x, y)` | Click / tap support: converts a click on a neighbouring tile into a `move`. |
| `interact(state)` | E / Space: acts on the tile the player is facing (lever or door). |
| `toggleLever(state)` | Flips `leverOn`, which opens or closes every gate. |
| `crateCanEnter(state, x, y)` | Collision check for crates: only floor or plate tiles with no crate, item or player. |
| `updatePlate(state)` | Counts crates on plates. Turns the force field off only when **all** plates are pressed. |
| `spikeUp(state, x, clock)` | Spike timing: `clock % period < upTime`, using the level's `spikes` settings. |
| `checkSpikes` / `hurt` | Applies damage when standing on raised spikes (with 1.2 s of invincibility), sends the player back to the last safe tile, or ends the game at 0 hearts. |
| `tick(state, dt)` | Advances the **game clock** (only while playing, so spikes freeze when paused) and re-checks spikes. |
| `win(state)` | Sets status to `won` and calculates the **score / star rating** from gems collected. |
| `emit` / `drainEvents` | **Event queue.** Every rule change pushes an event (`key`, `door`, `lever`, `plateOn`, `hurt`, `gem`, `won`, …) that the UI reads afterwards. |

### 2.2 `js/main.js`: controller, renderer and UI

| Area | Functions | Purpose |
|---|---|---|
| Screens | `show`, `overlay`, `pause` | Switch between menu, level select, how to play and game; show the pause / win / lose overlays. |
| Level manager | `startGame(idx)`, `nextUnplayed`, `renderLevelGrid`, `progress` / `saveProgress` | Start or restart a level, unlock the next one, draw the level select cards, save and load progress (`localStorage`). |
| Input | `keydown` handler, `tryMove`, canvas `click`, D-pad buttons, `pressPad` | Arrow keys / WASD, E / Space, R (restart), Esc (pause), click-to-move and touch D-pad. A 95 ms limit stops held keys from running too fast. |
| Event → feedback | `afterAction`, `toast`, `flashStat`, `burst`, `beep` | Reads events from the rules engine and turns them into messages, HUD flashes, particles and sounds. |
| HUD & objectives | `updateHud`, `buildObjectives`, `fmtTime` | Hearts, gems, keys, time and moves. Builds the objectives checklist from each level's puzzles, with counters like "Unlock the doors (1/2)". |
| Game loop | `loop` | `requestAnimationFrame` loop: advances the clock with `MQ.tick`, then calls `draw`. |
| Rendering | `draw`, `drawWall`, `drawFloor`, `drawExit`, `drawDoor`, `drawGate`, `drawLever`, `drawSpikes`, `drawPlate`, `drawField`, `drawCrate`, `drawItem`, `drawPlayer` | Draws every tile and the animated explorer on the canvas with code (no image files), plus smooth sliding, a torch-light vignette and a hurt flash. |
| Results | `showWin`, `updateBest` | Win screen (stars, gems, time, moves), best-run saving, "Next Level" and the menu progress line. |
| Sound | `beep`, `SOUNDS` | A tiny Web Audio synth that plays a short tone pattern for each event. |

### 2.3 `js/level.js`: level data

Each level is a plain object:

```js
{ id: 2, name: "Crystal Cellars", intro: "...", spikes: { period: 2500, up: 950 }, map: [ "#####...", ... ] }
```

Map legend: `#` wall · `.` floor · `S` start · `E` exit · `^` spikes · `K` key · `D` door · `L` lever · `G` gate · `B` crate · `P` plate · `F` force field · `*` gem · `H` heart. Adding a level only means adding another map here. The tests check it automatically.

---

## 3. Game Architecture & Logic Flow

### 3.1 How the scripts interact

```
 ┌──────────────┐   level objects    ┌────────────────────────┐
 │  level.js    │ ─────────────────▶ │  game.js (rules engine)│
 │  (maps,      │                    │  createGame → state     │
 │   timing)    │                    │  move / tick / interact │
 └──────────────┘                    │  emits events ──┐       │
                                     └─────────▲───────┼───────┘
        player input                           │       │ events + state
  (keys · clicks · D-pad)                      │ calls │
            │                         ┌────────┴───────▼───────┐
            └───────────────────────▶ │  main.js (controller)  │
                                      │  input → rules → events│
                                      │  → HUD / toasts / sound│
                                      │  → canvas draw (loop)  │
                                      └───────────┬────────────┘
                                                  │ updates DOM / canvas
                                      ┌───────────▼────────────┐
                                      │ index.html + style.css │
                                      │ screens · HUD · canvas │
                                      └────────────────────────┘
```

**In one line:** *input (main.js) → rules (game.js) → events + new state → UI updates and rendering (main.js → index.html / canvas).*

- **One-way data flow:** `main.js` never changes the game state directly. It only calls `MQ.move`, `MQ.clickTile`, `MQ.interact` and `MQ.tick`. `game.js` never touches the page. It only updates the state and emits events.
- **Event queue:** after each action, `main.js` calls `MQ.drainEvents(state)` and reacts to each event (for example `key` → particles + "A gold key!" toast + chime + key counter flash).
- **Shared namespace:** all files attach to one global object, `window.MQ` (`MQ.LEVELS`, `MQ.createGame`, …), so the scripts load as plain `<script>` tags with no bundler.
- **Testability:** because `level.js` and `game.js` don't use the DOM, `tests/level.test.mjs` loads them in Node and plays the levels with a solver.

### 3.2 The game state (owned by game.js)

| Field | Meaning |
|---|---|
| `grid`, `w`, `h` | Tile map (doors become floor when opened) |
| `player {x, y, dir}`, `lastSafe` | Position, facing direction, respawn point |
| `items` (Map), `crates` | Keys, gems and hearts still on the map; crate positions |
| `keys`, `gems`, `hearts` | Inventory and health |
| `leverOn`, `plateDown`, `platesPressed` | Puzzle switches |
| `clock`, `invulnUntil` | Game clock (ms) for spikes and invincibility |
| `moves`, `stars`, `status` | Score data; `playing` / `won` / `lost` |
| `events` | Event queue read by the UI |

### 3.3 Sequence of events: from game start to end

1. **Page load.** `index.html` loads `level.js` → `game.js` → `main.js`. `main.js` reads saved progress, sets the sound button, shows the **start menu** and starts the animation `loop`.
2. **Start.** The player clicks **Play / Continue** (or picks a card in **Level select**). `startGame(idx)` calls `MQ.createGame(MQ.LEVELS[idx])`, builds the objectives list, fills in the HUD, switches to the game screen and shows the level's intro toast.
3. **Every frame (~60×/s):** `loop` → `MQ.tick(state, dt)` advances the clock and checks spikes → if anything happened, `afterAction()` → `draw()` repaints the map, items, crates, explorer, particles and lighting.
4. **Player input.** A key, click or D-pad press → `tryMove(dir)` → `MQ.move(state, dir)`:
   1. Work out the target tile. **Collision**: wall / closed gate / active force field → blocked (`bump`, `gate`, `field` events).
   2. Lever → toggle the gate. Door → use a key or show "Locked".
   3. Crate → push it if `crateCanEnter`, then `updatePlate` (may emit `plateOne` / `plateOn`).
   4. Move the player, count the move, pick up any item (`key`, `gem`, `heart`).
   5. Spikes → `checkSpikes` (may `hurt` → respawn, or `lost`). Otherwise remember `lastSafe` and count a crossed spike run.
   6. Exit tile → `win()` → stars calculated, status `won`.
5. **Feedback.** `afterAction()` drains the events → toasts, sounds, particles, HUD flashes. `updateHud()` refreshes hearts, gems, keys, time, moves and ticks off objectives.
6. **Pause (optional).** Esc → `pause(true)` stops the clock (spikes freeze) and shows the overlay. Resume continues.
7. **End of level:**
   - **Win** → `showWin()` saves the best run, unlocks the next level and shows stars, gems, time and moves with **Next Level / Play Again / Level Select**.
   - **Lose** (0 hearts) → the game-over overlay with **Try Again / Main Menu**.
8. **Next level** → back to step 2 with `idx + 1`. After level 5 the win screen shows **"Vault Conquered! 👑"**, and the menu shows overall progress (levels finished and total stars).

---

## 4. Testing & Quality

- `node --test tests/level.test.mjs` runs 43 tests. A **breadth-first solver** plays each level using the real `game.js` and proves:
  - every level is solvable (shortest solutions: 54 / 72 / 69 / 72 / 79 moves),
  - every gem is reachable,
  - every puzzle is required (removing the keys, lever, crates, plates or spikes makes the level unsolvable),
  - difficulty rises (each level has a shorter spike safe window).
- Mechanics tests cover wall collision, spike damage and respawn, game over, click-to-move, lever toggling, and needing every plate pressed.
- End-to-end: headless Chrome played all 5 levels back to back through the real UI with no JavaScript errors.

## 5. Running & Extending

- **Play:** open the GitHub Pages link, or open `index.html` in any browser.
- **Add a level:** add an object to `MQ.LEVELS` in `js/level.js`, then run the tests to check it's solvable and that every puzzle is required.
- **Tune difficulty:** change `spikes.period` / `spikes.up` for a level.
- **New tile type:** add its letter in `createGame`, its rule in `move`, a `drawX` function in `main.js`, and a test.
