// Run with:  node --test tests/
// Loads the real game files and checks the level with a breadth-first solver.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const ctx = vm.createContext({});
for (const f of ["js/level.js", "js/game.js"]) {
  vm.runInContext(fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"), ctx);
}
const MQ = ctx.MQ;
const LEVEL = MQ.LEVELS[0];
const DIRS = ["up", "down", "left", "right"];

const clone = (s) => ({
  ...s,
  grid: s.grid.map((r) => [...r]),
  items: new Map(s.items),
  crates: s.crates.map((c) => ({ ...c })),
  player: { ...s.player },
  lastSafe: { ...s.lastSafe },
  events: [],
});
const sig = (s) =>
  [s.player.x, s.player.y, s.keys, s.leverOn ? 1 : 0, s.items.has("14,10") ? 1 : 0,
   s.grid.flat().join("").includes("D") ? 1 : 0,
   s.crates.map((c) => c.x + "." + c.y).join("|")].join(",");

/** BFS ignoring spike timing. Returns the move list to the exit, or null. */
function solve(level, { collectAll = false } = {}) {
  const s0 = MQ.createGame(level, { noSpikes: true });
  const goalGems = s0.totalGems;
  const fullSig = (s) => sig(s) + (collectAll ? "," + [...s.items.keys()].join(";") : "");
  const seen = new Set([fullSig(s0)]);
  let frontier = [{ s: s0, path: [] }];
  while (frontier.length) {
    const next = [];
    for (const { s, path } of frontier) {
      for (const d of DIRS) {
        const n = clone(s);
        MQ.move(n, d);
        if (n.status === "won" && (!collectAll || n.gems === goalGems)) return [...path, d];
        if (n.status !== "playing") continue;
        const k = fullSig(n);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push({ s: n, path: [...path, d] });
      }
    }
    frontier = next;
  }
  return null;
}

const without = (ch, replacement = ".") => ({
  ...LEVEL,
  map: LEVEL.map.map((r) => r.replaceAll(ch, replacement)),
});

test("level has exactly one start and one exit", () => {
  const all = LEVEL.map.join("");
  assert.equal(all.split("S").length - 1, 1);
  assert.equal(all.split("E").length - 1, 1);
  assert.ok(LEVEL.map.every((r) => r.length === LEVEL.map[0].length), "rows are equal width");
});

test("level is solvable", () => {
  const path = solve(LEVEL);
  assert.ok(path, "no route to the exit");
  console.log(`  shortest solution: ${path.length} moves`);
});

test("every gem can be collected on a winning run", () => {
  assert.ok(solve(LEVEL, { collectAll: true }));
});

test("puzzle 1 – the locked door needs the key", () => {
  assert.equal(solve(without("K")), null);
});

test("puzzle 2 – the gate needs the lever", () => {
  assert.equal(solve(without("L", "#")), null);
});

test("puzzle 3 – the force field needs the crate on the plate", () => {
  assert.equal(solve(without("B")), null);
  assert.equal(solve(without("P")), null);
});

test("puzzle 4 – the spike run is the only way to the key", () => {
  assert.equal(solve(without("^", "#")), null);
});

test("walls block movement", () => {
  const s = MQ.createGame(LEVEL);
  const before = { ...s.player };
  MQ.move(s, "down"); // wall under the start
  assert.deepEqual({ x: s.player.x, y: s.player.y }, { x: before.x, y: before.y });
  assert.equal(s.moves, 0);
});

test("raised spikes cost a heart and send you back", () => {
  const s = MQ.createGame(LEVEL);
  s.player = { x: 6, y: 11, dir: "right" };
  s.lastSafe = { x: 6, y: 11 };
  s.clock = [...Array(MQ.SPIKE_PERIOD).keys()].find((t) => MQ.spikeUp(s, 7, t));
  MQ.move(s, "right");
  assert.equal(s.hearts, 2);
  assert.deepEqual({ x: s.player.x, y: s.player.y }, { x: 6, y: 11 });
});

test("losing every heart ends the game", () => {
  const s = MQ.createGame(LEVEL);
  s.hearts = 1;
  s.player = { x: 7, y: 11, dir: "right" };
  s.clock = [...Array(MQ.SPIKE_PERIOD).keys()].find((t) => MQ.spikeUp(s, 7, t));
  MQ.tick(s, 0);
  assert.equal(s.status, "lost");
});

test("clicking an adjacent tile moves; far tiles are ignored", () => {
  const s = MQ.createGame(LEVEL);
  assert.equal(MQ.clickTile(s, 5, 5), false);
  assert.equal(MQ.clickTile(s, 2, 12), true);
  assert.equal(s.player.x, 2);
});

test("lever toggles the gate and the crate toggles the force field", () => {
  const s = MQ.createGame(LEVEL);
  s.player = { x: 16, y: 3, dir: "right" };
  MQ.interact(s);
  assert.equal(s.leverOn, true);
  s.crates = [{ x: 7, y: 3 }];
  s.player = { x: 7, y: 4, dir: "up" };
  MQ.move(s, "up");
  assert.equal(s.plateDown, true);
});
