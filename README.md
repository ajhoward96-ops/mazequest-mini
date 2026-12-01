# 🗝️ MazeQuest Mini

A mini top-down puzzle adventure that runs in your browser, with **5 levels** that get a little harder each time. Time your run past the spike traps, find the gold keys, pull the lever and push crates onto the plates to reach the glowing exit portal. Collect every gem for a 3-star escape.

![Gameplay](docs/screenshots/4-midgame.png)

## ▶️ Play
### 👉 **[Play MazeQuest Mini](https://ajhoward96-ops.github.io/mazequest-mini/)** 👈

Or play it on your own computer: download the repo (**Code → Download ZIP**), unzip it, and double-click `index.html`. There's nothing to install.

## 🎮 Controls
| Action | Keys / input |
|---|---|
| Move | Arrow keys, WASD, the on-screen D-pad, or click a tile next to you |
| Interact (lever) | E / Space, the centre **E** button, or walk into it |
| Pause | Esc / P |
| Restart | R |

## 🧩 Levels
| # | Level | New twist | Spike safe window |
|---|---|---|---|
| 1 | The Sunken Vault | learn the basics | 1.70 s |
| 2 | Crystal Cellars | two keys, two doors | 1.55 s |
| 3 | Twin Plates | two plates, a crate around a corner | 1.40 s |
| 4 | Spike Gallery | two spike runs | 1.30 s |
| 5 | Heart of the Vault | everything, crates in the right order | 1.15 s |

![Levels 2-5](docs/screenshots/8-levels-2-5.png)

## ✨ Features
- **5 maze levels**, each with a clear start and exit. Finishing one unlocks the next, and progress is saved.
- **Puzzles:** ⚠️ timed spike traps, 🗝️ keys & locked doors, 🕹️ lever & iron gate, 📦 crates onto pressure plates to switch off a force field.
- **Collectibles:** 7 gems and a heart pickup, plus a star rating and a saved best run.
- **Character:** an animated explorer with 4-direction movement, smooth sliding between tiles, wall collision and brief invincibility after a hit.
- **UI:** start menu with Continue, level select, how-to-play screen, Next Level button, HUD (hearts, gems, keys, timer, moves), live objectives checklist, clickable D-pad, pause / win / game-over screens, and sound effects you can mute.

## 📄 Docs
- **[TECHNICAL_README.md](TECHNICAL_README.md)**: code overview, architecture and logic flow (scripts, how they interact, start-to-end event sequence).
- **[PRD.md](PRD.md)**: product requirements, level design, mechanics, acceptance criteria and milestones.
- **[docs/mockups/](docs/mockups/)**: UI wireframes made before the build.
- **[docs/screenshots/](docs/screenshots/)**: the finished game.

| Menu | Level select | Final win |
|---|---|---|
| ![](docs/screenshots/1-menu.png) | ![](docs/screenshots/7-level-select.png) | ![](docs/screenshots/9-final-win.png) |

## ✅ Tests
```bash
node --test tests/level.test.mjs
```
A puzzle solver checks that **all 5 levels** can be beaten, that every gem is reachable, that **each puzzle in each level is required**, and that difficulty goes up level by level. Other tests cover collision, spike damage, game over, click-to-move, the lever and the plate. All 5 levels were also played back to back in headless Chrome with no errors.

## 🗂 Structure
```
index.html      screens, HUD, overlays
css/style.css   look & responsive layout
js/level.js     the 5 level maps (ASCII) + spike timing + hint text
js/game.js      game rules (no DOM, so they can be tested in Node)
js/main.js      canvas drawing, input, HUD, sound
tests/          automated tests
docs/           mockups + screenshots
PRD.md          product requirements document
```

*Built with vibe coding tools (Claude).*
