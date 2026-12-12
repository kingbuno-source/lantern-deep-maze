// sentries.js — the wardens. They patrol corridor waypoints, chase
// when the lantern gives you away, and raise the shared ALERT meter:
// a wrong turn into their sightline is what a mistake costs here.
import { corridorCells } from "./maze-gen.js";
import { bfsPath, hasLineOfSight, lockedDoorCells, manhattan } from "./pathfinding.js";
import { shuffleInPlace } from "./rng-seeds.js";

export function spawnSentries(maze, spec, rng, floorNumber) {
  const far = shuffleInPlace(rng, corridorCells(maze.grid, maze.w, maze.h)
    .filter((c) => manhattan(c, maze.start) > Math.floor(maze.w * 0.55)));
  const sentries = [];
  for (let i = 0; i < spec.sentries && i < far.length; i++) {
    const home = far[Math.floor((i / Math.max(1, spec.sentries)) * far.length)] || far[i];
    sentries.push({
      id: i + 1, x: home.x + 0.5, y: home.y + 0.5, home,
      path: [], pathAt: 0, mode: "patrol", wait: rng() * 1.5,
      speed: 1.55 + floorNumber * 0.09 + i * 0.05,
      facing: rng() * Math.PI * 2, seesPlayer: false, repath: 0,
    });
  }
  return sentries;
}
function pickPatrolTarget(maze, rng) {
  const cells = corridorCells(maze.grid, maze.w, maze.h);
  return cells[Math.floor(rng() * cells.length)];
}
export function updateSentries(state, dt, rng) {
  const { maze, player } = state;
  const blocked = lockedDoorCells(state.doors);
  let anySees = false;
  for (const s of state.sentries) {
    const cell = { x: Math.floor(s.x), y: Math.floor(s.y) };
    const dist = Math.hypot(player.x - s.x, player.y - s.y);
    const sightRange = state.dashing ? 7.5 : 5.6;
    s.seesPlayer = dist < sightRange
      && hasLineOfSight(maze.grid, maze.w, maze.h, { x: s.x, y: s.y }, { x: player.x, y: player.y });
    if (s.seesPlayer) { anySees = true; s.mode = "chase"; }
    else if (s.mode === "chase" && dist > 8) s.mode = "patrol";
    s.repath -= dt;
    if (s.repath <= 0) {
      s.repath = s.mode === "chase" ? 0.45 : 1.4;
      const goal = s.mode === "chase"
        ? { x: Math.floor(player.x), y: Math.floor(player.y) }
        : pickPatrolTarget(maze, rng);
      const route = bfsPath(maze.grid, maze.w, maze.h, cell, goal, blocked);
      if (route.length > 1) { s.path = route.slice(1); s.pathAt = 0; }
    }
    if (s.wait > 0 && s.mode === "patrol") { s.wait -= dt; continue; }
    const target = s.path[s.pathAt];
    if (!target) { s.wait = 0.4; continue; }
    const tx = target.x + 0.5, ty = target.y + 0.5;
    const dx = tx - s.x, dy = ty - s.y;
    const len = Math.hypot(dx, dy) || 1;
    const step = s.speed * (s.mode === "chase" ? 1.28 : 0.82) * dt;
    if (len < Math.max(0.06, step)) { s.x = tx; s.y = ty; s.pathAt++; }
    else { s.x += (dx / len) * step; s.y += (dy / len) * step; s.facing = Math.atan2(dy, dx); }
  }
  // Alert climbs while seen (faster when dashing: noise), decays hidden.
  if (anySees) state.alert = Math.min(100, state.alert + dt * (state.dashing ? 26 : 15));
  else state.alert = Math.max(0, state.alert - dt * 6);
  return anySees;
}
export function sentryCaughtPlayer(state) {
  return state.sentries.find((s) => Math.hypot(s.x - state.player.x, s.y - state.player.y) < 0.52) || null;
}
export function alertLabel(alert) {
  if (alert >= 80) return "HUNTED";
  if (alert >= 55) return "SPOTTED";
  if (alert >= 28) return "WARY";
  if (alert > 4) return "STIRRED";
  return "QUIET";
}
