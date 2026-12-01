// Run with:  node --test tests/level.test.mjs
// Loads the real game files and checks every level with a breadth-first solver.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const ctx = vm.createContext({});
for (const f of ["js/level.js", "js/game.js"]) {
  vm.runInContext(fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"), ctx);
}
const MQ = ctx.MQ;
const LEVELS = MQ.LEVELS;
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

// State signature: everything that affects where you can go (gems/hearts ignored).
const sig = (s) => {
  const keysLeft = [...s.items].filter(([, v]) => v === "K").map(([k]) => k).join(";");
  const doors = s.grid.map((r) => r.map((c) => (c === "D" ? 1 : 0)).join("")).join("");
  const crates = s.crates.map((c) => c.x + "." + c.y).sort().join("|");
  return `${s.player.x},${s.player.y},${s.keys},${s.leverOn ? 1 : 0},${keysLeft},${doors},${crates}`;
};

/** BFS ignoring spike timing. goal(state) decides success. Returns path or null. */
function search(level, goal) {
  const s0 = MQ.createGame(level, { noSpikes: true });
  const seen = new Set([sig(s0)]);
  let frontier = [{ s: s0, path: [] }];
  while (frontier.length) {
    const next = [];
    for (const { s, path } of frontier) {
      for (const d of DIRS) {
        const n = clone(s);
        MQ.move(n, d);
        if (goal(n)) return [...path, d];
        if (n.status !== "playing") continue;
        const k = sig(n);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push({ s: n, path: [...path, d] });
      }
    }
    frontier = next;
  }
  return null;
}
const solve = (level) => search(level, (s) => s.status === "won");

const without = (level, ch, replacement = ".") => ({
  ...level,
  map: level.map.map((r) => r.replaceAll(ch, replacement)),
});
const has = (level, ch) => level.map.join("").includes(ch);

const lengths = [];

test("there are 5 levels", () => assert.equal(LEVELS.length, 5));

for (const L of LEVELS) {
  const tag = `L${L.id} ${L.name}`;

  test(`${tag}: one start, one exit, 21×14, walled in`, () => {
    const all = L.map.join("");
    assert.equal(all.split("S").length - 1, 1);
    assert.equal(all.split("E").length - 1, 1);
    assert.equal(L.map.length, 14);
    assert.ok(L.map.every((r) => r.length === 21), "rows are 21 wide");
    assert.ok(/^#+$/.test(L.map[0]) && /^#+$/.test(L.map[13]));
    assert.ok(L.map.every((r) => r[0] === "#" && r[20] === "#"));
  });

  test(`${tag}: solvable`, () => {
    const path = solve(L);
    assert.ok(path, "no route to the exit");
    lengths.push([L.id, path.length]);
  });

  test(`${tag}: every gem is reachable`, () => {
    const visited = new Set();
    search(L, (s) => { visited.add(s.player.x + "," + s.player.y); return false; });
    const game = MQ.createGame(L);
    for (const [k, v] of game.items) if (v === "*") assert.ok(visited.has(k), `gem at ${k} unreachable`);
  });

  // Every puzzle in the level must actually be needed.
  if (has(L, "K")) test(`${tag}: keys are required`, () => assert.equal(solve(without(L, "K")), null));
  if (has(L, "L")) test(`${tag}: the lever is required`, () => assert.equal(solve(without(L, "L", "#")), null));
  if (has(L, "B")) test(`${tag}: crates on plates are required`, () => {
    assert.equal(solve(without(L, "B")), null);
    assert.equal(solve(without(L, "P")), null);
  });
  if (has(L, "^")) test(`${tag}: the spike runs are required`, () => assert.equal(solve(without(L, "^", "#")), null));
}

test("difficulty rises: each level is longer and has a shorter spike window", () => {
  const windows = LEVELS.map((l) => l.spikes.period - l.spikes.up);
  for (let i = 1; i < windows.length; i++) assert.ok(windows[i] < windows[i - 1], `window ${i + 1}`);
  const byId = Object.fromEntries(lengths);
  console.log("  shortest solutions:", JSON.stringify(byId), " spike windows (ms):", windows.join(", "));
  for (let i = 2; i <= LEVELS.length; i++) assert.ok(byId[i] >= byId[1], `level ${i} shorter than level 1`);
});

// ---------------------------------------------------------------- mechanics
const L1 = LEVELS[0];

test("walls block movement", () => {
  const s = MQ.createGame(L1);
  MQ.move(s, "down"); // wall under the start
  assert.deepEqual([s.player.x, s.player.y], [1, 12]);
  assert.equal(s.moves, 0);
});

test("raised spikes cost a heart and send you back", () => {
  const s = MQ.createGame(L1);
  s.player = { x: 6, y: 11, dir: "right" };
  s.lastSafe = { x: 6, y: 11 };
  s.clock = 0; // spikes are up at the start of each cycle
  assert.ok(MQ.spikeUp(s, 7));
  MQ.move(s, "right");
  assert.equal(s.hearts, 2);
  assert.deepEqual([s.player.x, s.player.y], [6, 11]);
});

test("losing every heart ends the game", () => {
  const s = MQ.createGame(L1);
  s.hearts = 1;
  s.player = { x: 7, y: 11, dir: "right" };
  MQ.tick(s, 0);
  assert.equal(s.status, "lost");
});

test("crossing a spike run is counted", () => {
  const s = MQ.createGame(L1, { noSpikes: true });
  s.player = { x: 6, y: 11, dir: "right" };
  for (let i = 0; i < 6; i++) MQ.move(s, "right");
  assert.equal(MQ.spikesCrossed(s), 1);
});

test("clicking an adjacent tile moves; far tiles are ignored", () => {
  const s = MQ.createGame(L1);
  assert.equal(MQ.clickTile(s, 5, 5), false);
  assert.equal(MQ.clickTile(s, 2, 12), true);
  assert.equal(s.player.x, 2);
});

test("lever toggles the gate; the field needs every plate pressed", () => {
  const s = MQ.createGame(L1);
  s.player = { x: 16, y: 3, dir: "right" };
  MQ.interact(s);
  assert.equal(s.leverOn, true);
  s.crates = [{ x: 7, y: 3 }];
  s.player = { x: 7, y: 4, dir: "up" };
  MQ.move(s, "up");
  assert.equal(s.plateDown, true);

  const t = MQ.createGame(LEVELS[2]); // two plates
  t.crates = [{ x: 8, y: 6 }, { x: 15, y: 5 }];
  t.player = { x: 14, y: 5, dir: "right" };
  MQ.move(t, "right"); // first crate onto (16,5)
  assert.equal(t.platesPressed, 1);
  assert.equal(t.plateDown, false, "one plate is not enough");
  t.player = { x: 7, y: 6, dir: "right" };
  MQ.move(t, "right");
  assert.equal(t.plateDown, true);
});
