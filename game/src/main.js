// main.js — Lantern Deep run control: floor setup, input (keyboard +
// mouse route + tool buttons), the timed/counted run loop, damage and
// respawn, floor-clear scoring, and screenshot staging states.
import { floorSpec, FLOORS } from "./floor-table.js";
import { rngForFloor } from "./rng-seeds.js";
import { generateMaze } from "./maze-gen.js";
import { bfsPath, lockedDoorCells } from "./pathfinding.js";
import { createFog, countOpenCells, revealAround, revealPath, lanternRadius } from "./fog-map.js";
import { placeFloorItems, itemAtCell, collectItem, trapAtCell } from "./traps-pickups.js";
import { spawnSentries, updateSentries, sentryCaughtPlayer } from "./sentries.js";
import { freshTools, useCompass, useWallPick, maybeDropCrumb, toggleCrumbs, dashSpeed, exitDistanceCells } from "./tools.js";
import { freshPlayer, updatePlayer, setRoute } from "./player-move.js";
import { VIEW, CELL, cameraFor, drawMazeViewport, drawLanternDarkness } from "./render-maze.js";
import { drawItems, drawTraps, drawSentries, drawPlayer, drawParticles, spawnBurst } from "./render-actors.js";
import { drawTopHud, drawSidePanel, drawBottomBar, drawExitArrow, TOOL_BUTTONS } from "./hud-panels.js";
import { drawMenu, drawPause, drawFloorClear, drawGameOver, drawVictory, starRating } from "./overlays.js";
import { sfx, ensureAudio } from "./audio-synth.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const keysDown = new Set();
let state = null;
let lastNoteAt = 0;

function newRun() {
  return {
    phase: "menu", floor: 1, score: 0, lives: 3, steps: 0,
    totalElapsed: 0, totalGems: 0, totalWrongTurns: 0,
    totalWallsBroken: 0, totalStars: 0, tools: freshTools(),
  };
}
function loadFloor(run, floorNumber) {
  const spec = floorSpec(floorNumber);
  const rng = rngForFloor(floorNumber, "maze");
  const maze = generateMaze(spec, rng);
  const placed = placeFloorItems(maze, spec, rngForFloor(floorNumber, "items"));
  const fog = createFog(maze.w, maze.h);
  countOpenCells(fog, maze.grid);
  const s = {
    ...run, spec, maze, fog,
    doors: placed.doors, items: placed.items, traps: placed.traps,
    sentries: spawnSentries(maze, spec, rngForFloor(floorNumber, "wardens"), floorNumber),
    player: freshPlayer(maze.start),
    keysHeld: {}, gemsFound: 0, doorsOpened: 0, wrongTurns: 0, wallsBroken: 0,
    floorSteps: 0, elapsed: 0, clock: spec.clock, oil: 100, stamina: 100,
    alert: 0, moving: false, dashing: false, lanternBonus: 0,
    crumbs: [], compassHint: [], compassUntil: -1, exitDistance: -1,
    visitedDeadEnds: new Set(), particles: [], floorCleared: false,
    hurtCooldown: 0, message: "Find the " + spec.keys + " key(s). EXIT is "
      + maze.solutionLength + " cells by the true route.",
    rng: rngForFloor(floorNumber, "live"),
  };
  revealAround(s.fog, maze, maze.start.x, maze.start.y, lanternRadius(s.oil, 0));
  s.exitDistance = exitDistanceCells(s);
  return s;
}
function say(note) {
  if (!note) return;
  state.message = note;
  lastNoteAt = state.elapsed;
}
function hurt(reason) {
  if (state.hurtCooldown > 0 || state.phase !== "play") return;
  state.hurtCooldown = 1.6;
  state.lives--;
  state.clock = Math.max(5, state.clock - 10);
  state.alert = Math.max(0, state.alert - 45);
  spawnBurst(state, state.player.x, state.player.y, "#ff5d73", 20);
  say(reason + " −1 LIFE, −10s · LIVES " + state.lives + "/5");
  sfx.hurt();
  if (state.lives <= 0) {
    state.phase = "gameover";
    sfx.gameover();
    return;
  }
  state.player.x = state.maze.start.x + 0.5;
  state.player.y = state.maze.start.y + 0.5;
  state.player.route = [];
  state.player.lastCell = { ...state.maze.start };
}
function clearFloor() {
  state.floorCleared = true;
  state.phase = "clear";
  const timeBonus = Math.round(state.clock) * 10;
  const mapBonus = Math.round((state.fog.seenCount / Math.max(1, state.fog.totalOpen)) * 500);
  state.score += 1000 + timeBonus + mapBonus;
  state.totalGems += state.gemsFound;
  state.totalWrongTurns += state.wrongTurns;
  state.totalWallsBroken += state.wallsBroken;
  state.totalStars += starRating(state);
  spawnBurst(state, state.maze.exit.x + 0.5, state.maze.exit.y + 0.5, "#51ff8e", 42);
  spawnBurst(state, state.player.x, state.player.y, "#ffd84d", 30);
  say("FLOOR CLEAR +1000 · TIME BONUS +" + timeBonus + " · MAP BONUS +" + mapBonus);
  sfx.clear();
}
function advance() {
  ensureAudio();
  if (state.phase === "menu") { state.phase = "play"; say(state.message); return; }
  if (state.phase === "pause") { state.phase = "play"; return; }
  if (state.phase === "clear") {
    if (state.floor >= FLOORS.length) { state.phase = "victory"; return; }
    const run = {
      phase: "play", floor: state.floor + 1, score: state.score, lives: state.lives,
      steps: state.steps, totalElapsed: state.totalElapsed, totalGems: state.totalGems,
      totalWrongTurns: state.totalWrongTurns, totalWallsBroken: state.totalWallsBroken,
      totalStars: state.totalStars, tools: state.tools,
    };
    state = loadFloor(run, run.floor);
    return;
  }
  if (state.phase === "gameover" || state.phase === "victory") {
    state = loadFloor(newRun(), 1);
    state.phase = "play";
  }
}
function inputVector() {
  let x = 0, y = 0;
  if (keysDown.has("a") || keysDown.has("arrowleft")) x -= 1;
  if (keysDown.has("d") || keysDown.has("arrowright")) x += 1;
  if (keysDown.has("w") || keysDown.has("arrowup")) y -= 1;
  if (keysDown.has("s") || keysDown.has("arrowdown")) y += 1;
  return { x, y };
}
function update(dt) {
  if (state.phase !== "play") {
    updateParticles(dt);
    return;
  }
  state.elapsed += dt;
  state.totalElapsed += dt;
  state.clock -= dt;
  state.hurtCooldown = Math.max(0, state.hurtCooldown - dt);
  state.oil = Math.max(0, state.oil - dt * 0.55);
  if (state.clock <= 0) {
    state.clock = 30;
    hurt("THE CLOCK RAN OUT");
    if (state.phase === "play") say("CLOCK RESET +30s — HURRY");
  }
  const wantDash = keysDown.has("shift");
  const speed = dashSpeed(state, wantDash, dt);
  const stepsBefore = state.steps;
  const note = updatePlayer(state, inputVector(), speed, dt);
  if (note) {
    say(note);
    if (note.includes("DOOR OPEN")) sfx.door();
    else if (note.startsWith("LOCKED")) sfx.locked();
  }
  if (state.steps > stepsBefore) {
    maybeDropCrumb(state);
    if (state.steps % 2 === 0) sfx.step();
    state.exitDistance = exitDistanceCells(state);
  }
  const cx = Math.floor(state.player.x), cy = Math.floor(state.player.y);
  revealAround(state.fog, state.maze, cx, cy, lanternRadius(state.oil, state.lanternBonus));
  const item = itemAtCell(state.items, cx, cy);
  if (item) {
    const label = collectItem(state, item);
    say(label + " · SCORE " + state.score.toLocaleString("en-US"));
    spawnBurst(state, state.player.x, state.player.y,
      item.kind === "gem" ? "#4dd8ff" : "#ffd84d", 16);
    if (item.kind === "key") sfx.key(); else sfx.gem();
  }
  const trap = trapAtCell(state.traps, cx, cy);
  if (trap && !trap.sprung) {
    trap.sprung = true;
    sfx.trap();
    hurt("SPIKE TRAP SPRUNG");
  }
  const wasQuiet = state.alert < 55;
  updateSentries(state, dt, state.rng);
  if (wasQuiet && state.alert >= 55) { sfx.bell(); say("SPOTTED — BREAK LINE OF SIGHT!"); }
  const catcher = sentryCaughtPlayer(state);
  if (catcher) hurt("WARDEN W" + catcher.id + " CAUGHT YOU");
  if (cx === state.maze.exit.x && cy === state.maze.exit.y && state.phase === "play") {
    clearFloor();
  }
  updateParticles(dt);
}
function updateParticles(dt) {
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += dt * 1.4; pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
}
function render(t) {
  ctx.fillStyle = "#070b14";
  ctx.fillRect(0, 0, 1280, 720);
  const cam = drawMazeViewport(ctx, state, t);
  drawTraps(ctx, state, cam, t);
  drawItems(ctx, state, cam, t);
  drawSentries(ctx, state, cam, t);
  drawPlayer(ctx, state, cam, t);
  drawParticles(ctx, state, cam);
  drawLanternDarkness(ctx, state, cam, t);
  drawExitArrow(ctx, state, cam, t);
  drawTopHud(ctx, state);
  drawSidePanel(ctx, state, t);
  drawBottomBar(ctx, state);
  if (state.phase === "menu") drawMenu(ctx, state, t);
  else if (state.phase === "pause") drawPause(ctx);
  else if (state.phase === "clear") drawFloorClear(ctx, state);
  else if (state.phase === "gameover") drawGameOver(ctx, state);
  else if (state.phase === "victory") drawVictory(ctx, state);
}
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);
  render(ts / 1000);
  requestAnimationFrame(frame);
}
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  ensureAudio();
  if (key === "enter" || key === " ") { advance(); return; }
  if (key === "p" || key === "escape") {
    if (state.phase === "play") state.phase = "pause";
    else if (state.phase === "pause") state.phase = "play";
    return;
  }
  if (key === "shift") keysDown.add("shift");
  else keysDown.add(key);
  if (state.phase !== "play") return;
  if (key === "c") { say(useCompass(state)); sfx.compass(); }
  if (key === "x") { const n = useWallPick(state); say(n); if (n.includes("OPEN")) sfx.pick(); }
  if (key === "b") say(toggleCrumbs(state));
  if (key === "r") {
    const run = { ...newRun(), phase: "play", floor: state.floor, score: state.score,
      lives: state.lives, steps: state.steps, totalElapsed: state.totalElapsed,
      totalGems: state.totalGems, totalWrongTurns: state.totalWrongTurns,
      totalWallsBroken: state.totalWallsBroken, totalStars: state.totalStars, tools: state.tools };
    state = loadFloor(run, state.floor);
    say("FLOOR " + state.floor + " RESTARTED — CLOCK " + state.spec.clock + "s");
  }
});
window.addEventListener("keyup", (event) => {
  keysDown.delete(event.key.toLowerCase());
  if (event.key === "Shift") keysDown.delete("shift");
});
canvas.addEventListener("click", (event) => {
  ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const mx = (event.clientX - rect.left) * (1280 / rect.width);
  const my = (event.clientY - rect.top) * (720 / rect.height);
  if (state.phase !== "play") { advance(); return; }
  for (const btn of TOOL_BUTTONS) {
    if (mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h) {
      if (btn.id === "compass") { say(useCompass(state)); sfx.compass(); }
      if (btn.id === "pick") { const n = useWallPick(state); say(n); if (n.includes("OPEN")) sfx.pick(); }
      if (btn.id === "crumbs") say(toggleCrumbs(state));
      return;
    }
  }
  if (mx >= VIEW.x && mx <= VIEW.x + VIEW.w && my >= VIEW.y && my <= VIEW.y + VIEW.h) {
    const cam = cameraFor(state);
    const cell = {
      x: Math.floor(cam.x + (mx - VIEW.x) / CELL),
      y: Math.floor(cam.y + (my - VIEW.y) / CELL),
    };
    if (cell.x < 0 || cell.y < 0 || cell.x >= state.maze.w || cell.y >= state.maze.h) return;
    if (state.maze.grid[cell.y * state.maze.w + cell.x] !== 0) { say("THAT IS WALL — CLICK A CORRIDOR"); return; }
    const from = { x: Math.floor(state.player.x), y: Math.floor(state.player.y) };
    const path = bfsPath(state.maze.grid, state.maze.w, state.maze.h, from, cell, lockedDoorCells(state.doors));
    if (path.length > 1) say("ROUTE SET: " + setRoute(state, path) + " CELLS — CLICK ELSEWHERE TO REROUTE");
    else say("NO OPEN ROUTE THERE — A LOCKED DOOR BLOCKS IT");
  }
});
// ---- Screenshot staging: real floors, real systems, mid-run states ----
function stageAt(floorNumber, fraction, patch) {
  const run = { ...newRun(), phase: "play", floor: floorNumber };
  state = loadFloor(run, floorNumber);
  const sol = state.maze.solution;
  const at = Math.max(2, Math.min(sol.length - 3, Math.floor(sol.length * fraction)));
  const cell = sol[at];
  state.player.x = cell.x + 0.5;
  state.player.y = cell.y + 0.5;
  state.player.lastCell = { ...cell };
  const next = sol[Math.min(sol.length - 1, at + 1)];
  state.player.facing = Math.atan2(next.y - cell.y, next.x - cell.x);
  revealPath(state.fog, state.maze, sol.slice(0, at + 1), 3.4);
  // Breadcrumbs along the walked route, every third cell.
  state.crumbs = sol.slice(0, at).filter((_, i) => i % 3 === 0).map((c) => ({ ...c }));
  state.tools.crumbs = Math.max(0, 40 - state.crumbs.length);
  Object.assign(state, patch || {});
  state.exitDistance = exitDistanceCells(state);
  state.moving = true;
  return state;
}
// Place a staged warden on the nearest real corridor cell to a target
// offset from the player, so it never stands inside a wall.
function stageWarden(index, dx, dy, mode, seesPlayer) {
  const sentry = state.sentries[index];
  if (!sentry) return;
  const tx = Math.floor(state.player.x) + dx, ty = Math.floor(state.player.y) + dy;
  let best = null, bestDist = 1e9;
  for (let y = 1; y < state.maze.h - 1; y++) for (let x = 1; x < state.maze.w - 1; x++) {
    if (state.maze.grid[y * state.maze.w + x] !== 0) continue;
    const d = Math.hypot(x - tx, y - ty);
    if (d < bestDist) { bestDist = d; best = { x, y }; }
  }
  sentry.x = best.x + 0.5;
  sentry.y = best.y + 0.5;
  sentry.mode = mode;
  sentry.seesPlayer = seesPlayer;
  sentry.facing = Math.atan2(state.player.y - sentry.y, state.player.x - sentry.x);
}
function stageShot(name) {
  if (name === "cover") {
    stageAt(7, 0.52, {
      score: 12840, steps: 486, floorSteps: 118, elapsed: 96, totalElapsed: 612,
      clock: 144, lives: 3, gemsFound: 7, doorsOpened: 1, wrongTurns: 4,
      wallsBroken: 1, oil: 68, stamina: 68, alert: 65, hurtCooldown: 8,
      message: "SPOTTED — A WARDEN HAS YOUR LANTERN LIGHT!",
    });
    // Explored ground from the walk in, plus a scouted stretch ahead:
    // the minimap sits mid-fill, the way a real run looks here.
    revealPath(state.fog, state.maze,
      state.maze.solution.slice(0, Math.floor(state.maze.solution.length * 0.8)), 4.2);
    state.keysHeld = { silver: 1 };
    state.items.filter((i) => i.kind === "key").slice(0, 2).forEach((i) => { i.taken = true; });
    state.items.filter((i) => i.kind === "gem").slice(0, 7).forEach((i) => { i.taken = true; });
    const doors = [...state.doors.values()];
    if (doors[0]) doors[0].locked = false;
    stageWarden(0, 5, -3, "chase", true);
    stageWarden(1, -6, 4, "patrol", false);
    say(useCompass(state));
    state.message = "SPOTTED — WARDEN W" + state.sentries[0].id + " HAS YOUR LANTERN LIGHT!";
  } else if (name === "keys") {
    stageAt(4, 0.30, {
      score: 5120, steps: 231, floorSteps: 64, elapsed: 58, totalElapsed: 301,
      clock: 137, lives: 4, gemsFound: 4, doorsOpened: 0, wrongTurns: 2,
      oil: 82, stamina: 100, alert: 24, hurtCooldown: 8,
      message: "BRONZE + SILVER KEYS IN HAND — DOORS AHEAD",
    });
    state.keysHeld = { bronze: 1, silver: 1 };
    state.items.filter((i) => i.kind === "key").forEach((i) => { i.taken = true; });
    state.items.filter((i) => i.kind === "gem").slice(0, 4).forEach((i) => { i.taken = true; });
    stageWarden(0, 6, 3, "patrol", false);
    stageWarden(1, 8, 5, "patrol", false);
    say(useCompass(state));
    state.message = "BRONZE + SILVER KEYS IN HAND — DOORS AHEAD";
  } else if (name === "deep") {
    stageAt(11, 0.62, {
      score: 21960, steps: 1042, floorSteps: 203, elapsed: 171, totalElapsed: 1480,
      clock: 159, lives: 2, gemsFound: 11, doorsOpened: 3, wrongTurns: 9,
      wallsBroken: 3, oil: 24, stamina: 25, alert: 98, hurtCooldown: 8,
      message: "HUNTED — OIL LOW, DASH FOR THE TORCH!",
    });
    revealPath(state.fog, state.maze,
      state.maze.solution.slice(0, Math.floor(state.maze.solution.length * 0.85)), 3.9);
    state.keysHeld = { ruby: 1 };
    state.items.filter((i) => i.kind === "key").forEach((i) => { i.taken = true; });
    state.items.filter((i) => i.kind === "gem").slice(0, 11).forEach((i) => { i.taken = true; });
    [...state.doors.values()].slice(0, 3).forEach((d) => { d.locked = false; });
    stageWarden(0, -5, -2, "chase", true);
    stageWarden(1, 6, 4, "chase", true);
    stageWarden(2, 2, -6, "patrol", false);
    say(useCompass(state));
    state.message = "HUNTED — OIL LOW, DASH FOR THE TORCH!";
  } else if (name === "finish") {
    stageAt(7, 0.985, {
      score: 14180, steps: 612, floorSteps: 244, elapsed: 132, totalElapsed: 744,
      clock: 108, lives: 3, gemsFound: 10, doorsOpened: 3, wrongTurns: 5,
      wallsBroken: 2, oil: 54, stamina: 88, alert: 9,
    });
    state.items.filter((i) => i.kind === "key").forEach((i) => { i.taken = true; });
    state.items.filter((i) => i.kind === "gem").slice(0, 10).forEach((i) => { i.taken = true; });
    [...state.doors.values()].forEach((d) => { d.locked = false; });
    revealPath(state.fog, state.maze, state.maze.solution, 3.2);
    clearFloor();
    state.exitDistance = 0;
  }
}
const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);
else state = loadFloor(newRun(), 1);
window.lanternDeep = { get state() { return state; }, stageShot, advance };
requestAnimationFrame(frame);
