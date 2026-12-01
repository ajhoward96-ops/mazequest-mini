/* MazeQuest Mini – game rules engine
 * ------------------------------------------------------------------
 * Pure logic: no DOM, no canvas, no timers. The UI (main.js) calls
 *   createGame → move / clickTile / interact / tick → drainEvents
 * and this file updates the game state and records "events" (key picked up,
 * door opened, hurt, won…) for the UI to turn into sounds, messages and effects.
 * Because it never touches the page, the tests load this file in Node and
 * play every level with a solver (tests/level.test.mjs).
 * All timing uses a game clock in ms that the UI advances only while playing,
 * so pausing also freezes the spike traps.
 * AI-assisted: generated with Claude from the PRD's "Mechanics" table, then
 * refined through playtest feedback (slower spikes, multi-plate fields). */
(function (root) {
  const MQ = (root.MQ = root.MQ || {});

  // Defaults; each level can override with level.spikes = { period, up }.
  const SPIKE_PERIOD = 2600; // ms for one up/down cycle
  const SPIKE_UP = 900;      // ms the spikes are up each cycle (down for 1.7 s)
  const INVULN_MS = 1200;

  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const key = (x, y) => x + "," + y;

  /** Build a fresh game state from a level object (see level.js). */
  function createGame(level, opts = {}) {
    const grid = [];
    const items = new Map();
    const crates = [];
    let start = null;
    let totalGems = 0;

    level.map.forEach((row, y) => {
      const r = [];
      [...row].forEach((ch, x) => {
        // Items, crates and the start are stored separately; the tile underneath is floor.
        let base = ch;
        if (ch === "S") { start = { x, y }; base = "."; }
        else if (ch === "K" || ch === "*" || ch === "H") {
          items.set(key(x, y), ch); base = ".";
          if (ch === "*") totalGems++;
        } else if (ch === "B") { crates.push({ x, y }); base = "."; }
        r.push(base);
      });
      grid.push(r);
    });
    if (!start) throw new Error("Level has no start (S)");

    // Group spike tiles into runs (connected groups) for the objectives list.
    const spikeRun = new Map();
    let runs = 0;
    grid.forEach((row, y) => row.forEach((ch, x) => {
      if (ch !== "^" || spikeRun.has(key(x, y))) return;
      const stack = [[x, y]];
      spikeRun.set(key(x, y), runs);
      while (stack.length) {
        const [cx, cy] = stack.pop();
        for (const [dx, dy] of Object.values(DIRS)) {
          const nx = cx + dx, ny = cy + dy;
          if (grid[ny] && grid[ny][nx] === "^" && !spikeRun.has(key(nx, ny))) {
            spikeRun.set(key(nx, ny), runs); stack.push([nx, ny]);
          }
        }
      }
      runs++;
    }));
    const count = (ch) => grid.reduce((n, r) => n + r.filter((c) => c === ch).length, 0);

    const s = {
      level, grid, items, crates,
      w: grid[0].length, h: grid.length,
      player: { x: start.x, y: start.y, dir: "down" },
      lastSafe: { x: start.x, y: start.y },
      start: { ...start },
      totalGems, gems: 0, keys: 0,
      hearts: level.hearts || 3, maxHearts: level.hearts || 3,
      leverOn: false, plateDown: false,
      spikePeriod: (level.spikes && level.spikes.period) || SPIKE_PERIOD,
      spikeUpMs: (level.spikes && level.spikes.up) || SPIKE_UP,
      spikeRun, spikeRuns: runs, spikesCrossedMask: 0, spikeEntry: null,
      totalKeys: [...items.values()].filter((v) => v === "K").length, keysCollected: 0,
      totalDoors: count("D"), doorsOpened: 0,
      totalPlates: count("P"), platesPressed: 0,
      hasLever: count("L") > 0,
      moves: 0, clock: 0, invulnUntil: -1,
      status: "playing", // playing | won | lost
      events: [],
      noSpikes: !!opts.noSpikes, // used by the solver test
    };
    return s;
  }

  const inside = (s, x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h;
  const tileAt = (s, x, y) => (inside(s, x, y) ? s.grid[y][x] : "#");
  const crateAt = (s, x, y) => s.crates.findIndex((c) => c.x === x && c.y === y);

  function spikeUp(s, x, clock = s.clock) {
    if (s.noSpikes) return false;
    return clock % s.spikePeriod < s.spikeUpMs;
  }

  function emit(s, type, extra = {}) {
    s.events.push({ type, ...extra });
  }

  function updatePlate(s) {
    const before = s.platesPressed;
    s.platesPressed = s.crates.filter((c) => tileAt(s, c.x, c.y) === "P").length;
    const allDown = s.totalPlates > 0 && s.platesPressed === s.totalPlates;
    if (allDown !== s.plateDown) {
      s.plateDown = allDown;
      emit(s, allDown ? "plateOn" : "plateOff");
    } else if (s.platesPressed > before) {
      emit(s, "plateOne");
    } else if (s.platesPressed < before) {
      emit(s, "plateOff");
    }
  }

  function toggleLever(s) {
    s.leverOn = !s.leverOn;
    emit(s, s.leverOn ? "lever" : "leverOff");
  }

  // Can a crate be pushed onto (x, y)?
  function crateCanEnter(s, x, y) {
    const t = tileAt(s, x, y);
    if (t !== "." && t !== "P") return false;
    if (crateAt(s, x, y) !== -1) return false;
    if (s.items.has(key(x, y))) return false;
    if (s.player.x === x && s.player.y === y) return false;
    return true;
  }

  /** Try to move one tile. Returns true if the player moved. */
  function move(s, dirName) {
    if (s.status !== "playing") return false;
    const d = DIRS[dirName];
    if (!d) return false;
    s.player.dir = dirName; // face the direction even if the move is blocked
    const nx = s.player.x + d[0];
    const ny = s.player.y + d[1];
    const t = tileAt(s, nx, ny);

    // 1) Collision and interactive blockers. Each returns early without moving.
    if (t === "#") { emit(s, "bump"); return false; }
    if (t === "L") { toggleLever(s); return false; } // walking into a lever pulls it
    if (t === "D") {
      // A key is used up and the door becomes floor; without a key the door blocks.
      if (s.keys > 0) {
        s.keys--; s.doorsOpened++; s.grid[ny][nx] = "."; emit(s, "door");
      } else { emit(s, "locked"); return false; }
    }
    if (t === "G" && !s.leverOn) { emit(s, "gate"); return false; }
    if (t === "F" && !s.plateDown) { emit(s, "field"); return false; }

    // 2) Crates: walking into one pushes it one tile, if the tile behind it is free.
    const ci = crateAt(s, nx, ny);
    if (ci !== -1) {
      const bx = nx + d[0], by = ny + d[1];
      if (!crateCanEnter(s, bx, by)) { emit(s, "crateStuck"); return false; }
      s.crates[ci] = { x: bx, y: by };
      emit(s, "push");
      updatePlate(s);
    }

    // 3) The move happens: update position and the move counter (used for scoring).
    const fromX = s.player.x, fromY = s.player.y;
    s.player.x = nx; s.player.y = ny; s.moves++;
    emit(s, "step");

    // 4) Pick up whatever is on the tile.
    const k = key(nx, ny);
    const item = s.items.get(k);
    if (item) {
      s.items.delete(k);
      if (item === "K") { s.keys++; s.keysCollected++; emit(s, "key"); }
      if (item === "*") { s.gems++; emit(s, "gem"); }
      if (item === "H") { s.hearts = Math.min(s.maxHearts, s.hearts + 1); emit(s, "heart"); }
    }

    // 5) Spikes: remember where we stepped on (for the objectives counter), take damage
    //    if they're up, and remember the last safe tile so a hit sends you back there.
    const nt = tileAt(s, nx, ny);
    const fromSpike = tileAt(s, fromX, fromY) === "^";
    if (nt === "^") {
      if (!fromSpike) { s.spikeEntry = { x: fromX, y: fromY }; emit(s, "spikes"); }
      checkSpikes(s);
    } else {
      if (fromSpike && s.spikeEntry && !(s.spikeEntry.x === nx && s.spikeEntry.y === ny)) {
        s.spikesCrossedMask |= 1 << s.spikeRun.get(key(fromX, fromY));
      }
      s.lastSafe = { x: nx, y: ny };
    }
    // 6) Reaching the exit portal ends the level.
    if (nt === "E") win(s);
    return true;
  }

  /** Clicking a tile: adjacent tiles are walked into / interacted with. */
  function clickTile(s, x, y) {
    const dx = x - s.player.x, dy = y - s.player.y;
    if (Math.abs(dx) + Math.abs(dy) !== 1) return false;
    const dir = dx === 1 ? "right" : dx === -1 ? "left" : dy === 1 ? "down" : "up";
    move(s, dir);
    return true;
  }

  /** Act on whatever the player is facing (E / Space). */
  function interact(s) {
    const [dx, dy] = DIRS[s.player.dir];
    const t = tileAt(s, s.player.x + dx, s.player.y + dy);
    if (t === "L") { toggleLever(s); return true; }
    if (t === "D") { move(s, s.player.dir); return true; }
    emit(s, "nothing");
    return false;
  }

  function checkSpikes(s) {
    if (s.status !== "playing") return;
    const { x, y } = s.player;
    if (tileAt(s, x, y) === "^" && spikeUp(s, x) && s.clock >= s.invulnUntil) hurt(s);
  }

  // Lose a heart, become briefly invincible, and respawn on the last safe tile (or lose).
  function hurt(s) {
    s.hearts--;
    s.invulnUntil = s.clock + INVULN_MS;
    emit(s, "hurt");
    if (s.hearts <= 0) { s.status = "lost"; emit(s, "lost"); return; }
    s.player.x = s.lastSafe.x; s.player.y = s.lastSafe.y;
  }

  // Score: stars depend on the share of gems collected (all = 3, at least half = 2, else 1).
  function win(s) {
    s.status = "won";
    const ratio = s.totalGems ? s.gems / s.totalGems : 1;
    s.stars = ratio === 1 ? 3 : ratio >= 0.5 ? 2 : 1;
    emit(s, "won");
  }

  /** Advance the game clock (ms). */
  function tick(s, dt) {
    if (s.status !== "playing") return;
    s.clock += dt;
    checkSpikes(s);
  }

  function drainEvents(s) {
    const e = s.events; s.events = []; return e;
  }

  Object.assign(MQ, {
    createGame, move, clickTile, interact, tick, drainEvents,
    spikeUp, tileAt, crateAt, DIRS, SPIKE_PERIOD, SPIKE_UP,
    spikesCrossed: (s) => { let n = 0, m = s.spikesCrossedMask; while (m) { n += m & 1; m >>= 1; } return n; },
  });
})(typeof window !== "undefined" ? window : globalThis);
