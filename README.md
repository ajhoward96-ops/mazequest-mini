# 🗝️ MazeQuest Mini

A mini top-down puzzle adventure that runs in your browser. Guide the explorer through **The Sunken Vault**. Time your run past the spike traps, find the gold key, pull the lever and push the crate onto the plate to reach the glowing exit portal. Collect all 7 gems for a 3-star escape.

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

## 🧩 What's in v1.0
- **One maze level** with a clear start and exit (5 rooms).
- **4 puzzles in a row:** ⚠️ timed spike traps → 🗝️ key & locked door → 🕹️ lever & iron gate → 📦 crate onto a pressure plate to switch off a force field.
- **Collectibles:** 7 gems and a heart pickup, plus a star rating and a saved best run.
- **Character:** an animated explorer with 4-direction movement, smooth sliding between tiles, wall collision and brief invincibility after a hit.
- **UI:** start menu, how-to-play screen, HUD (hearts, gems, keys, timer, moves), live objectives checklist, clickable D-pad, pause / win / game-over screens, and sound effects you can mute.

## 📄 Docs
- **[PRD.md](PRD.md)**: product requirements, level design, mechanics, acceptance criteria and milestones.
- **[docs/mockups/](docs/mockups/)**: UI wireframes made before the build.
- **[docs/screenshots/](docs/screenshots/)**: the finished game.

| Menu | Win | Game over |
|---|---|---|
| ![](docs/screenshots/1-menu.png) | ![](docs/screenshots/5-win.png) | ![](docs/screenshots/6-lose.png) |

## ✅ Tests
```bash
node --test tests/level.test.mjs
```
A puzzle solver checks that the level can be beaten (54 moves, or 86 collecting every gem) and that **each puzzle is required**. Other tests cover collision, spike damage, game over, click-to-move, the lever and the plate. The game was also played start to finish in headless Chrome with no errors.

## 🗂 Structure
```
index.html      screens, HUD, overlays
css/style.css   look & responsive layout
js/level.js     the level map (ASCII) + hint text
js/game.js      game rules (no DOM, so they can be tested in Node)
js/main.js      canvas drawing, input, HUD, sound
tests/          automated tests
docs/           mockups + screenshots
PRD.md          product requirements document
```

*Built with vibe coding tools (Claude).*
