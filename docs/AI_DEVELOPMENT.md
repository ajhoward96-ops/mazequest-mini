# AI-Assisted Development Log: MazeQuest Mini

This document shows **how the PRD became AI prompts**, how the prototype was built and tested with an AI pair-programmer (Claude), and what changed after each round of feedback.

## The workflow

```mermaid
flowchart LR
    A[1. Define<br/>Write the PRD] --> B[2. Translate<br/>PRD sections → prompts]
    B --> C[3. Generate<br/>AI writes code]
    C --> D[4. Test<br/>solver tests + headless browser]
    D -->|bug or failing test| E[5. Debug with AI<br/>explain → fix → re-test]
    E --> D
    D -->|all green| F[6. Playtest<br/>human feedback]
    F -->|"too hard / unclear"| B
    F -->|happy| G[7. Document<br/>README · PRD · comments]
    G --> H[8. Ship<br/>GitHub + GitHub Pages]
```

**Key idea:** the AI writes the code, but **tests decide whether it's right.** The puzzle solver (`tests/level.test.mjs`) plays every level, so a "looks fine" level that is actually impossible gets caught straight away.

---

## Step 1 → 2: Translating the PRD into prompts

Each PRD section became one focused prompt. Smaller prompts gave better, more checkable results than one giant "build me a game" prompt.

| PRD section | Prompt given to the AI (condensed) | What it produced |
|---|---|---|
| §3 Level design | *"Design a 21×14 ASCII maze using this legend (# wall, S start, E exit, ^ spikes, K key, D door, L lever, G gate, B crate, P plate, F force field, * gem, H heart). Five rooms in a chain; each room must be gated by the puzzle before it: spike run → key → locked door → lever/gate → crate onto plate → force field → exit. Put gems in side pockets to reward exploring."* | `js/level.js` (level 1 map + hint text) |
| §5 Mechanics | *"Write a pure-JavaScript rules engine with no DOM: createGame(level), move(state, dir), interact, clickTile, tick(dt). Handle wall collision, keys opening doors, a lever toggling gates, Sokoban-style crate pushing, plates lowering the force field, timed spikes with a heart system and respawn to the last safe tile, gem/heart pickups, win/lose. Record events in a queue instead of touching the UI."* | `js/game.js` |
| §4 Character | *"Draw a small explorer with canvas primitives only: hat, scarf, tunic, eyes that face the movement direction, idle bob, drop shadow, slide between tiles, blink while invincible."* | `drawPlayer()` in `js/main.js` |
| §6 UI & UX | *"Using the wireframes in docs/mockups, build index.html + CSS: start menu, how-to-play, HUD (hearts, gems, keys, timer, moves), objectives checklist, clickable D-pad, pause/win/game-over overlays. Dark dungeon theme, gold for rewards, teal for the exit. Responsive for phones."* | `index.html`, `css/style.css` |
| §6 Feedback | *"Turn each rule event into feedback: a toast message, a short Web-Audio sound (no audio files), particles for pickups, HUD stat flash, screen flash when hurt."* | `afterAction()`, `beep()`, `burst()` |
| §8 Acceptance criteria | *"Write Node tests that load level.js + game.js, then use breadth-first search to prove the level is solvable, every gem is reachable, and that removing the key, lever, crate, plate or spikes makes the level impossible (so every puzzle is required)."* | `tests/level.test.mjs` |
| §6 Mockups | *"Create low-fidelity SVG wireframes for the start menu, level interface and overlays to use as the UI reference."* | `docs/mockups/*.svg` |

---

## Step 2: Build, test and debug iterations

These are the real feedback prompts from the build, in order, with what the AI changed and how the change was checked.

| # | Prompt / feedback | Problem found | Fix | How it was verified |
|---|---|---|---|---|
| 1 | *(AI self-review of the first map draft)* | The crate started against a wall, so it could never be pushed onto the plate: an **unwinnable level**. | Moved the crate and plate. | Solver test "level is solvable" (54 moves). |
| 2 | *(browser test)* | How to Play said **6 gems**, but the level has **7**. | Fixed the text; the HUD now reads the count from the level data. | Headless-Chrome run checked the HUD and win screen (7/7 gems, 3 stars). |
| 3 | **"how do i play it when i click on the link it goes to github"** | The repo link shows code, not the game. | Turned on **GitHub Pages** and added a big *Play* link at the top of the README. | Opened the live URL and confirmed the start menu loads. |
| 4 | **"level 1 the spike path is to fast"** | Spikes were up 45% of the time and moved in a wave *toward* the player. | All spikes now rise and fall together, with a 1.7 s safe window (was ~1.0 s) and a 0.5 s red warning glow (was 0.25 s). | Real-timing browser test: wait for the spikes to drop, walk across at 0.3 s/step → 0 hearts lost. |
| 5 | *(live check after #4)* | The browser kept the **old cached script**. | Added version tags to the script links (`?v=N`). | Confirmed the live page reports the new spike timing (2600 ms). |
| 6 | **"make 5 levels only slightly harder"** | Only 1 level existed. | Added 4 levels, each with one new twist and a slightly shorter spike window (1.7 → 1.55 → 1.4 → 1.3 → 1.15 s). Added level select, Next Level, saved progress, and objectives built per level. | 43 solver tests (every level solvable, every puzzle required, difficulty rises) + all 5 levels played back to back in headless Chrome. |
| 7 | *(test failure)* | The two-plate test reused a crate that was already sitting on a plate. | Fixed the test setup. | 43/43 pass. |
| 8 | *(screenshot review)* | The level select screen wasn't centered. | Added it to the centered-screens CSS rule. | Re-screenshot. |
| 9 | *(save-data review)* | Players with an old level-1 save would still see level 2 locked. | A finished level now always unlocks the next one. | Browser test with an old save → "Continue (Level 2)". |
| 10 | **"create a technical README…"** | No technical documentation yet. | `TECHNICAL_README.md`: scripts, functions, architecture diagram, event sequence. | Function names checked against the code. |

---

## Lessons learned working with AI

1. **Small prompts per PRD section** beat one huge prompt: each piece could be tested before moving on.
2. **Make the AI write the tests too, then trust the tests.** The solver caught an impossible level that "looked fine".
3. **Keep the rules engine free of UI code.** That one decision made automated testing (and the solver) possible.
4. **Playtesting matters.** The AI's first spike timing was technically correct but too hard for a human; one sentence of feedback fixed it.
5. **Verify in a real browser.** Caching, layout centering and the gem-count text were only visible when actually running the page.
