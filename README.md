# 🗝️ MazeQuest Mini

**A top-down puzzle adventure that runs in your browser, built with AI-assisted vibe coding.**
Guide the explorer through 5 dungeon levels. Time your run past spike traps, find gold keys, pull levers, push crates onto pressure plates, and reach the glowing exit portal. Each level is a little harder than the last.

### 👉 **[Play MazeQuest Mini](https://ajhoward96-ops.github.io/mazequest-mini/)** 👈
No install. Works on desktop and mobile.

![Gameplay](docs/screenshots/4-midgame.png)

---

## 📚 Contents
1. [Project overview](#-project-overview)
2. [Features](#-features)
3. [How to play](#-how-to-play)
4. [Running & editing the project](#-running--editing-the-project)
5. [Workflows](#-workflows)
6. [Architecture](#-architecture)
7. [Testing](#-testing)
8. [Documentation map](#-documentation-map)
9. [Project structure](#-project-structure)

---

## 🎯 Project overview

| | |
|---|---|
| **Name** | MazeQuest Mini |
| **Genre** | Top-down tile-based puzzle adventure (maze + light Sokoban + timing) |
| **Objective** | Reach the exit portal in each level, solving every puzzle on the way without running out of hearts. Collect every gem for 3 stars. |
| **Built with** | HTML5 Canvas, vanilla JavaScript, CSS, and Node's built-in test runner. No frameworks, no build step, no image or audio files. |
| **Built by** | AJ, with Claude as the AI pair-programmer (see the [AI development log](docs/AI_DEVELOPMENT.md)) |

This repository is the complete final project. It contains the **PRD**, all **code**, **documentation** (this README, a technical README and inline comments), **mockups**, **screenshots** and **automated tests**.

## ✨ Features
- **5 hand-designed levels** with a clear start and exit, unlocked one after another. Progress and best runs are saved in the browser.
- **Puzzles and obstacles:**
  - ⚠️ timed spike traps (cost a heart, send you back to safety)
  - 🗝️ gold keys and locked doors
  - 🕹️ a lever that raises an iron gate
  - 📦 crates you push onto pressure plates to switch off a force field
- **Collectibles:** 💎 gems (star rating) and ❤️ heart pickups.
- **Character:** an animated explorer with 4-direction movement, wall collision, smooth sliding between tiles and brief invincibility after a hit.
- **Clickable UI:** start menu with *Continue*, level select, how-to-play, a HUD (hearts, gems, keys, time, moves), a live **objectives checklist**, an on-screen **D-pad**, and pause / win / game-over screens with *Next Level*.
- **Feel:** particle bursts, screen flash on damage, torch-light vignette, synthesized sound effects (mutable).
- **Responsive:** playable with keyboard, mouse or touch.

## 🎮 How to play

| Action | Keyboard | Mouse / touch |
|---|---|---|
| Move | Arrow keys or W A S D | Click/tap a tile next to the explorer, or use the D-pad |
| Interact (lever) | E or Space | Centre **E** button, or walk into it |
| Pause | Esc or P | ⏸ button |
| Restart level | R | ↻ button |

**Tips:** wait for the spikes to drop (watch for the red glow), then run. You can only *push* crates, never pull them, so if one gets stuck, press **R**.

| # | Level | New twist | Spike safe window |
|---|---|---|---|
| 1 | The Sunken Vault | learn every mechanic | 1.70 s |
| 2 | Crystal Cellars | two keys, two doors | 1.55 s |
| 3 | Twin Plates | two plates; one crate turns a corner | 1.40 s |
| 4 | Spike Gallery | two spike runs | 1.30 s |
| 5 | Heart of the Vault | everything, and crates must go in the right order | 1.15 s |

![Levels 2–5](docs/screenshots/8-levels-2-5.png)

## 🛠 Running & editing the project

**Play online:** https://ajhoward96-ops.github.io/mazequest-mini/

**Play offline:** **Code → Download ZIP**, unzip, and double-click `index.html`.

**Run the tests** (needs Node.js 18+):
```bash
node --test tests/level.test.mjs
```

**Add or change a level:** edit `js/level.js`. Each level is an ASCII map plus a name, intro and spike timing:
```js
{ id: 6, name: "My Level", intro: "Shown when the level starts", spikes: { period: 2200, up: 1000 },
  map: [ "#####################", "#S....^^^..K..D....E#", /* … 14 rows of 21 chars … */ ] }
```
Then run the tests. They automatically check the new level can be beaten and that every puzzle in it is needed.

**Deploy:** push to `main`. GitHub Pages serves the site from the repo root.

## 🔁 Workflows

### Player workflow
```mermaid
flowchart LR
    M[Start menu] -->|Play / Continue| G[Level N]
    M -->|Levels| LS[Level select] --> G
    G -->|Esc| P[Pause] -->|Resume| G
    G -->|reach exit| W[Win screen<br/>stars · time · moves]
    G -->|0 hearts| L[Game over]
    W -->|Next Level| G2[Level N+1]
    W -->|Play again| G
    L -->|Try again| G
    G2 -.->|after level 5| V[Vault Conquered 👑]
```

### Development workflow (AI-assisted)
```mermaid
flowchart LR
    A[PRD] --> B[PRD section → focused prompt] --> C[AI generates code]
    C --> D[Solver tests + headless browser]
    D -->|fail| E[Debug with AI] --> D
    D -->|pass| F[Human playtest]
    F -->|feedback| B
    F -->|good| G[Document & ship]
```
How each PRD section was turned into a prompt, plus all 10 real build / playtest / debug iterations (such as *"level 1 the spike path is too fast"* → slower, synchronized spikes), is in **[docs/AI_DEVELOPMENT.md](docs/AI_DEVELOPMENT.md)**.

## 🏗 Architecture

```mermaid
flowchart TB
    LV["level.js<br/>level maps + timing"] --> GE
    IN["Player input<br/>keys · clicks · D-pad"] --> MC
    MC["main.js<br/>controller · renderer · UI"] -->|move / tick / interact| GE["game.js<br/>rules engine (no DOM)"]
    GE -->|new state + events| MC
    MC -->|draw every frame| CV["Canvas board"]
    MC -->|update| UI["index.html + style.css<br/>HUD · objectives · overlays"]
    GE -.->|loaded in Node| T["tests/level.test.mjs<br/>BFS puzzle solver"]
```

- **One-way data flow:** input → rules → events → feedback and drawing. `main.js` never changes the rules, and `game.js` never touches the page.
- **Event queue:** the rules engine records events (`key`, `door`, `hurt`, `won`, …) and the UI turns them into messages, sounds and effects.
- Full details (every script, every function, the game-state fields and the start-to-end event sequence) are in the **[Technical README](TECHNICAL_README.md)**.

## ✅ Testing
| What | How | Result |
|---|---|---|
| Every level is beatable | Breadth-first solver plays the real `game.js` | ✅ 54 / 72 / 69 / 72 / 79 moves |
| Every puzzle is required | Remove keys / lever / crates / plates / spikes → level must become impossible | ✅ all 5 levels |
| Every gem reachable | Solver explores all reachable states | ✅ |
| Difficulty rises | Spike window shrinks each level | ✅ |
| Mechanics | Collision, spike damage and respawn, game over, click-to-move, lever, multi-plate field | ✅ |
| End to end | Headless Chrome plays all 5 levels through the real UI | ✅ no JavaScript errors |

**43 automated tests, all passing.**

## 🗺 Documentation map
| Document | What's inside |
|---|---|
| **README.md** (this file) | Overview, features, instructions, workflows, architecture summary |
| **[PRD.md](PRD.md)** | Product requirements: goals, level design, mechanics, UI, acceptance criteria, milestones |
| **[TECHNICAL_README.md](TECHNICAL_README.md)** | Code overview (every script and function), architecture and logic flow, game state, event sequence |
| **[docs/AI_DEVELOPMENT.md](docs/AI_DEVELOPMENT.md)** | PRD → prompt translation, iteration log, lessons learned |
| **[docs/mockups/](docs/mockups/)** | UI wireframes made before building |
| **[docs/screenshots/](docs/screenshots/)** | Screenshots of the finished game |
| **Inline comments** | Every JavaScript file starts with a header explaining its role. The core logic (`move()`, the game loop, rendering, the event handler) is commented step by step. |

| Wireframe (before) | Finished game (after) |
|---|---|
| ![](docs/mockups/02-level-interface.svg) | ![](docs/screenshots/3-game.png) |

| Menu | Level select | Final win |
|---|---|---|
| ![](docs/screenshots/1-menu.png) | ![](docs/screenshots/7-level-select.png) | ![](docs/screenshots/9-final-win.png) |

## 📁 Project structure
```
index.html              screens, HUD, overlays (loads the scripts below)
css/style.css           dungeon theme + responsive layout
js/level.js             the 5 levels (ASCII maps, spike timing, hint text)
js/game.js              rules engine: movement, collision, puzzles, hearts, scoring
js/main.js              controller: input, game loop, canvas drawing, HUD, sound, progression
tests/level.test.mjs    43 tests incl. the BFS puzzle solver
PRD.md                  product requirements document
TECHNICAL_README.md     technical documentation
docs/AI_DEVELOPMENT.md  AI-assisted development log
docs/mockups/           UI wireframes (SVG)
docs/screenshots/       game screenshots
```

---
*Built by AJ with AI-assisted vibe coding (Claude).*
