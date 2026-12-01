/* MazeQuest Mini – controller, renderer and UI
 * ------------------------------------------------------------------
 * Flow:  input (keys / clicks / D-pad) → MQ.move() in game.js → afterAction()
 *        reads the events → toasts, sounds, particles, HUD → draw() every frame.
 * This file never changes the rules itself; it only asks game.js to act and then
 * shows the result. It also manages screens, level progression and saved progress.
 * AI-assisted: generated with Claude from the PRD's "UI & UX" section and the
 * wireframes in docs/mockups, then tuned after browser testing. */
(function () {
  const MQ = window.MQ;
  const LEVELS = MQ.LEVELS;
  const HINTS = LEVELS[0].hints;
  const TILE = 40;
  let levelIndex = 0;

  const $ = (sel) => document.querySelector(sel);
  const canvas = $("#board");
  const ctx = canvas.getContext("2d");

  let game = null;
  let running = false;      // game clock advancing?
  let lastFrame = 0;
  let lastMoveAt = 0;
  let soundOn = loadPref("mq-sound", true);
  let screen = "menu";
  const render = { x: 0, y: 0, hurtFlash: 0, bob: 0 };
  const particles = [];

  // ------------------------------------------------------------------ screens
  function show(name) {
    screen = name;
    document.querySelectorAll(".screen").forEach((el) => el.classList.remove("active"));
    $("#screen-" + name).classList.add("active");
    document.querySelectorAll(".overlay").forEach((el) => el.classList.remove("active"));
    if (name === "menu") updateBest();
    if (name === "levels") renderLevelGrid();
  }
  function overlay(name) {
    document.querySelectorAll(".overlay").forEach((el) => el.classList.remove("active"));
    if (name) $("#overlay-" + name).classList.add("active");
  }

  // ------------------------------------------------------------------ progress (saved in the browser)
  function progress() {
    const p = loadPref("mq-progress", null) || { unlocked: 1, best: {} };
    const old = loadPref("mq-best", null); // v1.0 save → level 1 best
    if (old && !p.best[1]) p.best[1] = old;
    // a finished level always unlocks the one after it
    const maxDone = Math.max(0, ...Object.keys(p.best).map(Number));
    p.unlocked = Math.min(LEVELS.length, Math.max(p.unlocked, maxDone + 1));
    return p;
  }
  function saveProgress(p) { savePref("mq-progress", p); }

  function nextUnplayed() {
    const p = progress();
    for (let i = 0; i < p.unlocked; i++) if (!p.best[LEVELS[i].id]) return i;
    return Math.min(p.unlocked, LEVELS.length) - 1;
  }

  // Level manager: build a new game state for level idx and switch to the game screen.
  function startGame(idx = levelIndex) {
    levelIndex = Math.max(0, Math.min(LEVELS.length - 1, idx));
    const level = LEVELS[levelIndex];
    game = MQ.createGame(level);
    render.x = game.player.x; render.y = game.player.y;
    particles.length = 0;
    $("#hud-level-num").textContent = `Level ${level.id} of ${LEVELS.length}`;
    $("#hud-level").textContent = level.name;
    buildObjectives();
    show("game");
    running = true;
    updateHud();
    toast(level.intro, false, 3200);
  }

  // Objectives checklist is generated from what each level contains (spikes, keys, plates…).
  function buildObjectives() {
    const g = game, list = [];
    if (g.spikeRuns) list.push(["spikes", g.spikeRuns > 1 ? "Cross the spike runs" : "Cross the spike run"]);
    if (g.totalKeys) list.push(["key", g.totalKeys > 1 ? "Collect the gold keys" : "Find the gold key"]);
    if (g.totalDoors) list.push(["door", g.totalDoors > 1 ? "Unlock the doors" : "Unlock the door"]);
    if (g.hasLever) list.push(["lever", "Pull the lever"]);
    if (g.totalPlates) list.push(["plate", g.totalPlates > 1 ? "Crates onto every plate" : "Push the crate onto the plate"]);
    list.push(["exit", "Reach the exit portal"]);
    $("#objectives").innerHTML = list
      .map(([k, t]) => `<li data-obj="${k}"><span class="t">${t}</span> <span class="n"></span></li>`).join("");
  }

  function renderLevelGrid() {
    const p = progress();
    $("#level-grid").innerHTML = LEVELS.map((l, i) => {
      const locked = i >= p.unlocked;
      const b = p.best[l.id];
      const stars = b ? "★".repeat(b.stars) + `<span class="off">${"★".repeat(3 - b.stars)}</span>` : `<span class="off">★★★</span>`;
      const diff = "●".repeat(i + 1) + "○".repeat(LEVELS.length - i - 1);
      return `<button class="level-card" data-level="${i}" ${locked ? "disabled" : ""}>
        <span class="num">${locked ? "🔒" : l.id}</span>
        <span class="nm">${l.name}</span>
        <span class="st">${stars}</span>
        <span class="df" title="Difficulty">${diff}</span>
      </button>`;
    }).join("");
  }

  function pause(on) {
    if (!game || game.status !== "playing") return;
    running = !on;
    overlay(on ? "pause" : null);
  }

  // ------------------------------------------------------------------ input
  const KEYMAP = {
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  };

  document.addEventListener("keydown", (e) => {
    if (screen !== "game") {
      if (e.code === "Enter" && screen === "menu") startGame(nextUnplayed());
      return;
    }
    if (e.code === "Escape" || e.code === "KeyP") { pause(running); e.preventDefault(); return; }
    if (e.code === "KeyR") { startGame(levelIndex); return; }
    if (!running) return;
    const dir = KEYMAP[e.code];
    if (dir) { e.preventDefault(); tryMove(dir); pressPad(dir); }
    if (e.code === "KeyE" || e.code === "Space") { e.preventDefault(); MQ.interact(game); afterAction(); }
  });

  // Ask the rules engine to move, then show what happened.
  function tryMove(dir) {
    const now = performance.now();
    if (now - lastMoveAt < 95) return; // gentle key-repeat limit so held keys don't race
    lastMoveAt = now;
    MQ.move(game, dir);
    afterAction();
  }

  function pressPad(dir) {
    const b = document.querySelector(`.dpad [data-dir="${dir}"]`);
    if (!b) return;
    b.classList.add("pressed");
    setTimeout(() => b.classList.remove("pressed"), 120);
  }

  canvas.addEventListener("click", (e) => {
    if (!running) return;
    const r = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * game.w);
    const y = Math.floor(((e.clientY - r.top) / r.height) * game.h);
    if (!MQ.clickTile(game, x, y)) toast("Click a tile right next to your explorer.", false, 1400);
    afterAction();
  });

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action],[data-dir],[data-level]");
    if (!btn) return;
    if (btn.dataset.level) { startGame(+btn.dataset.level); return; }
    if (btn.dataset.dir) { if (running) tryMove(btn.dataset.dir); return; }
    const a = btn.dataset.action;
    if (a === "play") startGame(nextUnplayed());
    else if (a === "restart") startGame(levelIndex);
    else if (a === "next") startGame(levelIndex + 1);
    else if (a === "levels") { running = false; show("levels"); }
    else if (a === "howto") show("howto");
    else if (a === "menu") { running = false; show("menu"); }
    else if (a === "pause") pause(true);
    else if (a === "resume") pause(false);
    else if (a === "interact" && running) { MQ.interact(game); afterAction(); }
    else if (a === "sound") { soundOn = !soundOn; savePref("mq-sound", soundOn); updateSoundButtons(); beep("gem"); }
  });

  // ------------------------------------------------------------------ events → feedback
  const MESSAGES = {
    key: [HINTS.key], door: [HINTS.door], locked: [HINTS.locked, true],
    lever: [HINTS.lever], leverOff: [HINTS.leverOff, true], gate: [HINTS.gate, true],
    field: [HINTS.field, true], plateOn: [HINTS.plateOn], plateOff: [HINTS.plateOff, true], plateOne: [HINTS.plateOne],
    crateStuck: [HINTS.crateStuck, true], spikes: [HINTS.spikes],
    hurt: ["Ouch! −1 ❤️  Back to safety.", true], heart: ["+1 ❤️"], gem: null,
  };

  // Turn rule events from game.js into player feedback (message, sound, particles, HUD flash).
  function afterAction() {
    for (const ev of MQ.drainEvents(game)) {
      const m = MESSAGES[ev.type];
      if (m) toast(m[0], m[1]);
      beep(ev.type);
      if (ev.type === "gem") { burst(game.player.x, game.player.y, "#7df9ff"); flashStat("#hud-gems"); toast(`💎 Gem ${game.gems}/${game.totalGems}`); }
      if (ev.type === "key") { burst(game.player.x, game.player.y, "#ffc94d"); flashStat("#hud-keys"); }
      if (ev.type === "heart") { burst(game.player.x, game.player.y, "#ff5d73"); flashStat("#hud-hearts"); }
      if (ev.type === "hurt") { render.hurtFlash = 1; render.x = game.player.x; render.y = game.player.y; flashStat("#hud-hearts"); }
      if (ev.type === "won") setTimeout(showWin, 450);
      if (ev.type === "lost") setTimeout(() => { running = false; overlay("lose"); }, 400);
    }
    updateHud();
  }

  // ------------------------------------------------------------------ HUD
  function fmtTime(ms) {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }
  function updateHud() {
    if (!game) return;
    $("#hud-hearts").textContent = "❤️".repeat(Math.max(0, game.hearts)) + "🖤".repeat(game.maxHearts - Math.max(0, game.hearts));
    $("#hud-gems").textContent = `${game.gems}/${game.totalGems}`;
    $("#hud-keys").textContent = game.keys;
    $("#hud-moves").textContent = game.moves;
    $("#hud-time").textContent = fmtTime(game.clock);
    const g = game;
    const state = {
      spikes: [MQ.spikesCrossed(g), g.spikeRuns],
      key: [g.keysCollected, g.totalKeys],
      door: [g.doorsOpened, g.totalDoors],
      lever: [g.leverOn ? 1 : 0, 1],
      plate: [g.platesPressed, g.totalPlates],
      exit: [g.status === "won" ? 1 : 0, 1],
    };
    for (const li of document.querySelectorAll("#objectives li")) {
      const [have, need] = state[li.dataset.obj];
      li.classList.toggle("done", have >= need);
      li.querySelector(".n").textContent = need > 1 ? `(${Math.min(have, need)}/${need})` : "";
    }
  }
  function flashStat(sel) {
    const el = $(sel).closest(".stat");
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  }

  let toastTimer = 0;
  function toast(msg, bad = false, ms = 2200) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.toggle("bad", !!bad);
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), ms);
  }

  // Win screen: show stars/time/moves, save the best run and unlock the next level.
  function showWin() {
    running = false;
    const stars = game.stars;
    $("#win-stars").innerHTML = "★".repeat(stars) + `<span class="off">${"★".repeat(3 - stars)}</span>`;
    $("#win-gems").textContent = `${game.gems}/${game.totalGems}`;
    $("#win-time").textContent = fmtTime(game.clock);
    $("#win-moves").textContent = game.moves;
    $("#win-hearts").textContent = game.hearts;
    const p = progress();
    const id = LEVELS[levelIndex].id;
    const best = p.best[id];
    const run = { stars, time: game.clock, moves: game.moves };
    let note = "";
    if (!best || stars > best.stars || (stars === best.stars && game.clock < best.time)) {
      p.best[id] = run;
      if (best) note = "New best run!";
    }
    const isLast = levelIndex === LEVELS.length - 1;
    if (!isLast && p.unlocked < levelIndex + 2) {
      p.unlocked = levelIndex + 2;
      note = `Level ${levelIndex + 2} unlocked: ${LEVELS[levelIndex + 1].name}`;
    }
    saveProgress(p);
    $("#win-title").textContent = isLast ? "Vault Conquered! 👑" : `Level ${id} Complete! 🎉`;
    if (isLast) note = "You escaped all 5 vaults. Go back for 3 stars on every level!";
    $("#win-note").textContent = note;
    $("#btn-next").style.display = isLast ? "none" : "";
    overlay("win");
  }
  function updateBest() {
    const p = progress();
    const done = Object.keys(p.best).length;
    const stars = Object.values(p.best).reduce((n, b) => n + b.stars, 0);
    $("#best-run").textContent = done ? `Progress: ${done}/${LEVELS.length} levels · ${stars}/${LEVELS.length * 3} ★` : "";
    $("#btn-play").textContent = done ? `▶ Continue (Level ${LEVELS[nextUnplayed()].id})` : "▶ Play";
  }
  function updateSoundButtons() {
    $("#btn-sound").textContent = soundOn ? "🔊" : "🔇";
    $("#btn-sound-menu").textContent = soundOn ? "🔊 Sound: On" : "🔇 Sound: Off";
  }

  // ------------------------------------------------------------------ sound (tiny synth, no files)
  let audio = null;
  const SOUNDS = {
    step: [[220, 0.03, "square", 0.03]],
    bump: [[90, 0.06, "square", 0.05]],
    gem: [[880, 0.07, "triangle"], [1320, 0.1, "triangle"]],
    key: [[660, 0.08, "triangle"], [990, 0.08, "triangle"], [1320, 0.14, "triangle"]],
    heart: [[523, 0.08, "sine"], [784, 0.14, "sine"]],
    door: [[160, 0.12, "sawtooth", 0.06], [240, 0.16, "sawtooth", 0.06]],
    locked: [[120, 0.08, "square", 0.05], [100, 0.1, "square", 0.05]],
    lever: [[300, 0.05, "square"], [450, 0.12, "square"]],
    leverOff: [[450, 0.05, "square"], [300, 0.12, "square"]],
    push: [[110, 0.07, "sawtooth", 0.05]],
    plateOn: [[392, 0.08, "triangle"], [587, 0.08, "triangle"], [784, 0.16, "triangle"]],
    plateOff: [[587, 0.08, "triangle"], [392, 0.14, "triangle"]],
    hurt: [[200, 0.08, "sawtooth"], [120, 0.18, "sawtooth"]],
    won: [[523, 0.1, "triangle"], [659, 0.1, "triangle"], [784, 0.1, "triangle"], [1047, 0.3, "triangle"]],
    lost: [[300, 0.15, "sawtooth"], [200, 0.15, "sawtooth"], [120, 0.35, "sawtooth"]],
  };
  function beep(type) {
    if (!soundOn || !SOUNDS[type]) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      let t = audio.currentTime;
      for (const [freq, dur, wave = "square", vol = 0.08] of SOUNDS[type]) {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = wave; o.frequency.value = freq;
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(audio.destination);
        o.start(t); o.stop(t + dur);
        t += dur * 0.9;
      }
    } catch (_) { /* audio not available */ }
  }

  // ------------------------------------------------------------------ particles
  function burst(tx, ty, color) {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 80;
      particles.push({ x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6, color });
    }
  }

  // ------------------------------------------------------------------ drawing
  const C = {
    floorA: "#2a2340", floorB: "#272038", wall: "#4a3f72", wallTop: "#5d5190", wallDark: "#2f2850",
    gold: "#ffc94d", goldDark: "#b9701c", teal: "#42e2c6",
  };

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
  }

  function drawFloor(x, y) {
    ctx.fillStyle = (x + y) % 2 ? C.floorA : C.floorB;
    ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    ctx.fillRect(x * TILE + 3, y * TILE + 3, TILE - 6, 2);
  }

  function drawWall(x, y) {
    const px = x * TILE, py = y * TILE;
    ctx.fillStyle = C.wallDark; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = C.wall; ctx.fillRect(px, py, TILE, TILE - 6);
    ctx.fillStyle = C.wallTop; ctx.fillRect(px, py, TILE, 5);
    ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 1;
    const off = y % 2 ? TILE / 2 : 0;
    ctx.beginPath();
    ctx.moveTo(px, py + 17); ctx.lineTo(px + TILE, py + 17);
    ctx.moveTo(px + ((off + 10) % TILE), py + 5); ctx.lineTo(px + ((off + 10) % TILE), py + 17);
    ctx.moveTo(px + ((off + 30) % TILE), py + 17); ctx.lineTo(px + ((off + 30) % TILE), py + 34);
    ctx.stroke();
  }

  function drawExit(x, y, t) {
    const cx = (x + 0.5) * TILE, cy = (y + 0.5) * TILE;
    const pulse = 1 + Math.sin(t / 300) * 0.08;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18 * pulse);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, C.teal); g.addColorStop(1, "rgba(27,109,132,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 19 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(66,226,198,0.8)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 13, t / 400, t / 400 + Math.PI * 1.3); ctx.stroke();
  }

  function drawDoor(x, y) {
    const px = x * TILE, py = y * TILE;
    ctx.fillStyle = "#6b4423"; rr(px + 3, py + 2, TILE - 6, TILE - 4, 5); ctx.fill();
    ctx.strokeStyle = "#3e2410"; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(px + 3 + i * 8.5, py + 4); ctx.lineTo(px + 3 + i * 8.5, py + TILE - 4); ctx.stroke(); }
    ctx.fillStyle = C.gold; rr(px + 14, py + 14, 12, 12, 3); ctx.fill();
    ctx.fillStyle = "#3a2105"; ctx.beginPath(); ctx.arc(px + 20, py + 19, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(px + 19, py + 19, 2, 5);
  }

  function drawGate(x, y, open) {
    const px = x * TILE, py = y * TILE;
    if (open) {
      ctx.fillStyle = "#6f6a86"; ctx.fillRect(px + 2, py, TILE - 4, 5);
      return;
    }
    ctx.fillStyle = "#8a85a3";
    for (let i = 0; i < 5; i++) ctx.fillRect(px + 4 + i * 8, py + 2, 3, TILE - 4);
    ctx.fillRect(px + 2, py + 10, TILE - 4, 3);
    ctx.fillRect(px + 2, py + 27, TILE - 4, 3);
  }

  function drawLever(x, y, on) {
    const px = x * TILE, py = y * TILE;
    ctx.fillStyle = "#3a3355"; rr(px + 8, py + 24, 24, 10, 3); ctx.fill();
    ctx.save(); ctx.translate(px + 20, py + 28); ctx.rotate(on ? 0.7 : -0.7);
    ctx.fillStyle = "#d9d3ea"; ctx.fillRect(-2, -20, 4, 20);
    ctx.fillStyle = on ? "#42e2c6" : "#ff5d73"; ctx.beginPath(); ctx.arc(0, -20, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawSpikes(x, y, up, warn) {
    const px = x * TILE, py = y * TILE;
    ctx.fillStyle = "#1d1830"; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const sx = px + 8 + i * 12, sy = py + 9 + j * 11;
      if (up) {
        ctx.fillStyle = "#d8d2ea";
        ctx.beginPath(); ctx.moveTo(sx - 4, sy + 5); ctx.lineTo(sx, sy - 6); ctx.lineTo(sx + 4, sy + 5); ctx.fill();
      } else {
        ctx.fillStyle = warn ? "#ff5d73" : "#0d0a16";
        ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawPlate(x, y, down) {
    const px = x * TILE, py = y * TILE;
    ctx.fillStyle = down ? "#2f8f7d" : "#5d5a74"; rr(px + 6, py + 6, TILE - 12, TILE - 12, 4); ctx.fill();
    ctx.strokeStyle = down ? C.teal : "#8a85a3"; ctx.lineWidth = 2; ctx.stroke();
  }

  function drawField(x, y, t, down) {
    const px = x * TILE, py = y * TILE;
    if (down) { ctx.fillStyle = "rgba(66,180,255,0.12)"; ctx.fillRect(px, py, TILE, TILE); return; }
    ctx.fillStyle = "rgba(66,180,255,0.35)"; ctx.fillRect(px + 4, py, TILE - 8, TILE);
    ctx.strokeStyle = "rgba(170,225,255,0.9)"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= TILE; i += 4) {
      const wx = px + TILE / 2 + Math.sin((i + t / 40) / 5) * 8;
      i ? ctx.lineTo(wx, py + i) : ctx.moveTo(wx, py + i);
    }
    ctx.stroke();
  }

  function drawCrate(cx, cy, onPlate) {
    const px = cx * TILE, py = cy * TILE;
    ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.fillRect(px + 5, py + 33, TILE - 10, 4);
    ctx.fillStyle = onPlate ? "#c48a4a" : "#b07a3f"; rr(px + 4, py + 3, TILE - 8, TILE - 8, 4); ctx.fill();
    ctx.strokeStyle = "#5c3a17"; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 7, py + 6); ctx.lineTo(px + TILE - 7, py + TILE - 8);
    ctx.moveTo(px + TILE - 7, py + 6); ctx.lineTo(px + 7, py + TILE - 8); ctx.lineWidth = 2; ctx.stroke();
  }

  function drawItem(x, y, ch, t) {
    const cx = (x + 0.5) * TILE, cy = (y + 0.5) * TILE + Math.sin(t / 250 + x) * 2;
    if (ch === "*") {
      ctx.fillStyle = "rgba(125,249,255,0.18)"; ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3aa8ff";
      ctx.beginPath(); ctx.moveTo(cx, cy - 10); ctx.lineTo(cx + 9, cy - 2); ctx.lineTo(cx, cy + 10); ctx.lineTo(cx - 9, cy - 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#7df9ff";
      ctx.beginPath(); ctx.moveTo(cx, cy - 10); ctx.lineTo(cx + 9, cy - 2); ctx.lineTo(cx, cy - 1); ctx.lineTo(cx - 9, cy - 2); ctx.closePath(); ctx.fill();
    } else if (ch === "K") {
      ctx.fillStyle = "rgba(255,201,77,0.2)"; ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.gold; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(cx - 6, cy, 5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 1, cy); ctx.lineTo(cx + 11, cy); ctx.moveTo(cx + 7, cy); ctx.lineTo(cx + 7, cy + 5); ctx.moveTo(cx + 11, cy); ctx.lineTo(cx + 11, cy + 4); ctx.stroke();
    } else if (ch === "H") {
      ctx.fillStyle = "#ff5d73";
      ctx.beginPath();
      ctx.moveTo(cx, cy + 9);
      ctx.bezierCurveTo(cx - 14, cy - 1, cx - 7, cy - 12, cx, cy - 4);
      ctx.bezierCurveTo(cx + 7, cy - 12, cx + 14, cy - 1, cx, cy + 9);
      ctx.fill();
    }
  }

  function drawPlayer(t) {
    const p = game.player;
    const cx = (render.x + 0.5) * TILE, cy = (render.y + 0.5) * TILE;
    const blink = game.clock < game.invulnUntil && Math.floor(t / 90) % 2 === 0;
    if (blink) return;
    const bob = Math.sin(t / 180) * 1.2;
    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(cx, cy + 14, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    // body
    ctx.fillStyle = "#2f7dd1"; rr(cx - 9, cy - 3 + bob, 18, 16, 6); ctx.fill();
    // backpack / scarf toward facing
    ctx.fillStyle = "#ff8a3d";
    if (p.dir === "up") ctx.fillRect(cx - 7, cy + 1 + bob, 14, 8);
    else ctx.fillRect(cx - 9, cy - 3 + bob, 18, 4);
    // head
    ctx.fillStyle = "#ffd7b0"; ctx.beginPath(); ctx.arc(cx, cy - 8 + bob, 8, 0, Math.PI * 2); ctx.fill();
    // hat
    ctx.fillStyle = "#8a5a2b"; rr(cx - 11, cy - 14 + bob, 22, 4, 2); ctx.fill();
    rr(cx - 7, cy - 20 + bob, 14, 8, 3); ctx.fill();
    ctx.fillStyle = C.gold; ctx.fillRect(cx - 7, cy - 15 + bob, 14, 2);
    // eyes
    if (p.dir !== "up") {
      const ex = p.dir === "left" ? -3 : p.dir === "right" ? 3 : 0;
      ctx.fillStyle = "#1b1530";
      ctx.fillRect(cx - 4 + ex, cy - 8 + bob, 2.5, 3);
      ctx.fillRect(cx + 2 + ex, cy - 8 + bob, 2.5, 3);
    }
  }

  // Paint one frame: tiles → items → crates → explorer → particles → lighting.
  function draw(t, dt) {
    // tween player position (slides between tiles instead of jumping)
    const k = Math.min(1, dt / 70);
    render.x += (game.player.x - render.x) * k;
    render.y += (game.player.y - render.y) * k;
    if (Math.abs(game.player.x - render.x) > 1.5 || Math.abs(game.player.y - render.y) > 1.5) {
      render.x = game.player.x; render.y = game.player.y;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < game.h; y++) {
      for (let x = 0; x < game.w; x++) {
        const ch = game.grid[y][x];
        if (ch === "#") { drawWall(x, y); continue; }
        drawFloor(x, y);
        if (ch === "E") drawExit(x, y, t);
        else if (ch === "D") drawDoor(x, y);
        else if (ch === "G") drawGate(x, y, game.leverOn);
        else if (ch === "L") drawLever(x, y, game.leverOn);
        else if (ch === "^") {
          const up = MQ.spikeUp(game, x);
          const warn = !up && MQ.spikeUp(game, x, game.clock + 500);
          drawSpikes(x, y, up, warn);
        }
        else if (ch === "P") drawPlate(x, y, game.plateDown);
        else if (ch === "F") drawField(x, y, t, game.plateDown);
      }
    }
    for (const [k2, ch] of game.items) { const [x, y] = k2.split(",").map(Number); drawItem(x, y, ch, t); }
    for (const c of game.crates) drawCrate(c.x, c.y, MQ.tileAt(game, c.x, c.y) === "P");
    drawPlayer(t);

    // particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt / 1000; if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000;
      ctx.globalAlpha = Math.max(0, p.life / 0.6);
      ctx.fillStyle = p.color; ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      ctx.globalAlpha = 1;
    }

    // torch-light vignette around the player
    const lx = (render.x + 0.5) * TILE, ly = (render.y + 0.5) * TILE;
    const v = ctx.createRadialGradient(lx, ly, 90, lx, ly, 520);
    v.addColorStop(0, "rgba(10,7,18,0)"); v.addColorStop(1, "rgba(10,7,18,0.55)");
    ctx.fillStyle = v; ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (render.hurtFlash > 0) {
      ctx.fillStyle = `rgba(255,60,90,${render.hurtFlash * 0.35})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      render.hurtFlash = Math.max(0, render.hurtFlash - dt / 400);
    }
  }

  // Main game loop (~60 fps): advance the game clock only while playing, then draw.
  function loop(t) {
    const dt = Math.min(50, t - (lastFrame || t));
    lastFrame = t;
    if (game && screen === "game") {
      if (running) {
        const before = game.hearts;
        MQ.tick(game, dt);
        if (game.hearts !== before || game.events.length) afterAction();
        $("#hud-time").textContent = fmtTime(game.clock);
      }
      draw(t, dt);
    }
    requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------------ prefs
  function loadPref(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } }
  function savePref(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }

  // expose a tiny hook for automated tests/screenshots
  window.MQ.debug = { get game() { return game; }, startGame, afterAction };

  updateSoundButtons();
  updateBest();
  requestAnimationFrame(loop);
})();
