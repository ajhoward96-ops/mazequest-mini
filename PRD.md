# MazeQuest Mini — Product Requirements Document

| | |
|---|---|
| **Product** | MazeQuest Mini, a top-down puzzle adventure that runs in the browser |
| **Release** | v1.1: 5 levels with gently rising difficulty (v1.0 shipped level 1) |
| **Owner** | AJ |
| **Platform** | Web (desktop and mobile browsers). No install, no build step |
| **Tech** | HTML5 Canvas, vanilla JavaScript, CSS |
| **Status** | ✅ Shipped. Every requirement below is built and tested |

---

## 1. Overview

**What it is:** a small top-down maze game. The player guides an explorer through one dungeon level, solving four short puzzles in a row to reach the exit portal and collecting gems along the way.

**Why:** it's a first playable slice that proves the core loop (*explore → hit an obstacle → find the thing that solves it → move on*). The loop has to feel good in about 2–5 minutes of play before more levels get added.

**Goals for v1.0**
1. One complete level with a clear start and exit that a new player can finish in under 5 minutes.
2. At least 3 puzzles or obstacles that must be solved in order (we built 4).
3. Collectibles that reward exploring off the main path.
4. A controllable character with 4-direction movement and wall collision.
5. Clickable UI: start menu, level interface (HUD), and pause, win and game-over screens.

**Non-goals for v1.0:** multiple levels, enemies that chase you, save slots, accounts, level editor.

---

## 2. Target players

- **Casual puzzle fans** who want a short session without a tutorial.
- **Students and instructors** who want to see how a small game is built (simple, readable code with no framework).
- **Mobile players**: the whole game can be played by tapping.

---

## 3. Level design: "The Sunken Vault"

A 21 × 14 tile maze split into five rooms. Each room is gated by the puzzle before it.

```
#####################      Legend
#E..#.......*#.....*#      S start         E exit portal
#...#..P.....#......#      ^ spike trap    K gold key
#*..F........G...L..#      D locked door   L lever
#...#.....B..#......#      G iron gate     B crate
#####........#....*.#      P pressure plate F force field
################D####      * gem           H heart
#*........######....#
#.######..#.........#
#.#..*.#..#.####.##.#
#.#....#..#...K#..*.#
#...##.^^^^^..##..H.#
#S..##.#####....#...#
#####################
```

### Critical path (puzzles in order)

| # | Room | Puzzle / obstacle | How it's solved |
|---|---|---|---|
| 1 | Start Hall → Key Cellar | **Spike Run**: 5 spike tiles that rise and fall together | Watch the timing. A red warning glow shows just before spikes rise. Getting hit costs 1 heart and sends you back to the last safe tile. |
| 2 | Key Cellar → Lever Room | **Locked door** | Pick up the gold key in the Key Cellar, then walk into the door. |
| 3 | Lever Room → Crate Chamber | **Iron gate** | Pull the lever (walk into it, click it, or press E). The gate rises. |
| 4 | Crate Chamber → Exit | **Force field** | Push the crate 3 tiles left and 2 tiles up onto the pressure plate. The force field drops. Crates can only be pushed, not pulled. |

### Collectibles & rewards
- **7 gems** spread through every room, including dead ends, to reward exploring.
- **1 heart pickup** in the Key Cellar that refills health after the spike run.
- **Star rating** on the win screen: ★★★ = all gems, ★★ = at least half, ★ = finished.
- **Best run** (stars, time, moves) saved in the browser and shown on the start menu.

### Levels 2–5 (added in v1.1, based on playtest feedback)

Each level adds **one new twist**, and the spike "safe window" (how long the spikes stay down) gets a bit shorter. That way the difficulty only goes up a little each time.

| Level | Name | New twist | Puzzles | Spike safe window | Shortest solution |
|---|---|---|---|---|---|
| 1 | The Sunken Vault | Learn every mechanic | 1 spike run, 1 key, lever, 1 crate | 1.70 s | 54 moves |
| 2 | Crystal Cellars | **Two keys, two locked doors** | 1 spike run, 2 keys, lever, 1 crate | 1.55 s | 72 moves |
| 3 | Twin Plates | **Two plates**; one crate must be pushed around a corner | 1 spike run, 1 key, lever, 2 crates | 1.40 s | 69 moves |
| 4 | Spike Gallery | **Two spike runs** | 2 spike runs, 2 keys, lever, 2 crates | 1.30 s | 72 moves |
| 5 | Heart of the Vault | Everything combined; crates must go in the right order | 2 spike runs, 2 keys, lever, 2 crates | 1.15 s | 79 moves |

**Progression:** finishing a level unlocks the next. The start menu has **Continue** and **Levels** buttons. Level select shows locks, the best stars for each level and a difficulty meter. Progress is saved in the browser.

---

## 4. Character design

**The Explorer**: a small adventurer with a brown hat, a gold hat band, a blue tunic and an orange scarf.
- Faces the direction of travel: the eyes shift left or right, and the back is shown when moving up.
- Idle bob animation and a drop shadow.
- Slides smoothly from tile to tile.
- Blinks while briefly invincible after taking damage.

**Movement:** 4 directions (up, down, left, right), one tile per input.

| Input | Action |
|---|---|
| Arrow keys / WASD | Move |
| E / Space | Interact with what you're facing (lever) |
| Click or tap an adjacent tile | Move there / interact |
| On-screen D-pad | Move; the centre **E** button interacts |
| Esc / P | Pause |
| R | Restart level |

---

## 5. Mechanics

| Mechanic | Rule |
|---|---|
| **Collision** | Walls, closed doors, closed gates, active force fields, levers and blocked crates stop movement. Bumping gives a sound and a message. |
| **Spike traps** | All spike tiles in a level rise and fall together. Level 1 cycles every 2.6 s (down 1.7 s, up 0.9 s); later levels shorten the safe window step by step (see the table above). A red glow warns 0.5 s before they rise. (Tuned after playtesting; the first version used a faster 1.8 s wave that players found too hard.) Damage happens on entering a raised spike or when spikes rise under you. You're invincible for 1.2 s afterwards. |
| **Hearts** | Start with 3. 0 hearts = game over. A heart pickup restores 1 (up to 3). |
| **Key & door** | A key is used up when it opens a door. Without a key the door says "Locked". |
| **Lever & gate** | The lever toggles the gate open and closed. |
| **Crates & plates** | Pushing into a crate moves it one tile if the space behind it is free. A plate only counts a crate, not the player. The force field drops only when **every** plate has a crate; pushing one off turns it back on. |
| **Clock** | The game time pauses while the pause menu is open, so spikes freeze too. |

---

## 6. UI & UX

**Screens:** Start menu → Level select / How to play → Level interface, plus Pause, Win (with **Next Level**) and Game-over overlays.

**Level interface (HUD)**
- Top bar: level name, hearts, gems (x/7), keys, timer, move counter, and Pause / Restart / Sound buttons.
- Board: the canvas maze, with a torch-light vignette that follows the explorer.
- Side panel: a live **objectives checklist** built from each level's puzzles, with counters like "Unlock the doors (1/2)", and a **clickable D-pad**.
- **Toast messages** explain each interaction ("Locked. You need a gold key.").
- Particle bursts and flashing stats when you pick something up.

**Look:** cozy dungeon. A deep purple background, gold for rewards and main buttons, and teal for the exit and progress. Headings use the *Press Start 2P* pixel font, body text uses *Nunito*.

**Sound:** a tiny built-in synthesizer (no audio files) plays sounds for steps, pickups, doors, lever, plate, damage, winning and losing. It can be muted, and the setting is remembered.

**Responsive:** the side panel moves under the board on tablets. On phones the objectives are hidden so the D-pad stays big enough to tap.

**Mockups:** wireframes in [`docs/mockups/`](docs/mockups/) were made first as the UI reference. Screenshots of the finished build are in [`docs/screenshots/`](docs/screenshots/).

| Start menu | Level interface | Overlays |
|---|---|---|
| ![](docs/mockups/01-start-menu.svg) | ![](docs/mockups/02-level-interface.svg) | ![](docs/mockups/03-overlays.svg) |

---

## 7. Technical design

```
index.html        screens, HUD, overlays
css/style.css     styling and responsive layout
js/level.js       level data (ASCII map + hint text)
js/game.js        game rules: pure logic with no DOM, so it also runs in Node for tests
js/main.js        canvas rendering, input, HUD, sound, particles
tests/            automated level + mechanics tests (node --test)
```

- **Rules are separate from the screen:** `game.js` takes inputs (move, click, interact, tick) and produces events. `main.js` turns those events into messages, sounds and effects.
- **Data-driven levels:** a new level is just another ASCII map in `level.js`.
- **No build step:** open `index.html`, or host it on GitHub Pages.

---

## 8. Acceptance criteria (v1.0) and test results

| Requirement | Verified by |
|---|---|
| One maze level with a clear start and exit | `tests/level.test.mjs`: exactly one `S` and one `E`; the exit portal glows and pulses |
| ≥ 3 puzzles/obstacles | 4+ puzzles per level. For **every level**, a solver test **proves each one is required**: removing the keys, lever, crates, plates or spike runs makes that level impossible |
| Every level is beatable | A breadth-first solver solves all 5 levels (54 / 72 / 69 / 72 / 79 moves), and every gem in every level is reachable |
| Difficulty rises gently | A test checks that each level's spike window is shorter than the one before, and that later levels are longer than level 1 |
| Collectibles encourage exploration | 7 gems (some in dead ends) + 1 heart; star rating depends on gems |
| Controllable character, 4 directions | Keyboard, D-pad and click-to-move all tested |
| Collision with walls/obstacles | "Walls block movement" test, plus door, gate and field tests |
| Interactive objects respond to clicks/movement | Lever (click, walk into it or E), door (walk into it), crate (push), plate (crate), items (step on them) |
| Basic clickable UI | Start menu, How to play, HUD buttons, D-pad, and Pause / Win / Game-over screens |
| No errors in the browser | A headless Chrome test plays **all 5 levels** in a row with Next Level, checking that every objective ticks off, with no script errors |

---

## 9. Milestones

| Milestone | Scope | Status |
|---|---|---|
| **M1: Prototype** | Grid, movement, collision, one room | ✅ Done |
| **M2: Puzzles** | Spikes, key/door, lever/gate, crate/plate/field | ✅ Done |
| **M3: UI** | Start menu, HUD, objectives, D-pad, overlays, sound | ✅ Done |
| **M4: Polish & QA** | Animations, particles, solver tests, browser test, mockups, PRD | ✅ Done (v1.0) |
| **v1.1** | Levels 2–5, level select, Next Level, saved progress, per-level objectives, slower spikes | ✅ Done |
| **v1.2** | Undo last push, hint button | Planned |
| **v2.0** | Moving enemies, pressure-plate timers, teleporters, level editor, leaderboard | Future |

## 10. Bugs found during testing (and fixed)
1. **Gem count mismatch**: How to Play and the HUD said 6 gems, but the level has 7. Text updated, and the HUD now reads the count from the level data.
2. **Crate deadlock in the first map draft**: the crate started against the bottom wall, so it could never be pushed up onto the plate. It was caught while checking the draft map, and the crate and plate were moved. The solver test now guards against this kind of unwinnable layout.
3. **Spike run too fast (playtest feedback)**: the original spikes were up 45% of the time and moved in a wave toward the player. They were slowed to a 2.6 s cycle with a 1.7 s safe window, all tiles now move together, and the warning glow lasts twice as long.
4. **Level select not centered**: the new level select screen sat to the left. It was added to the centered-screens CSS rule.
5. **Offline fonts**: with no internet the pixel font can't download from Google Fonts. The game falls back to system fonts and still works.
