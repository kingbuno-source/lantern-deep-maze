// tools.js — route-changing tools, each with a counted charge:
// compass hint, wall pick, breadcrumb trail and the stamina dash.
import { bfsPath } from "./pathfinding.js";
import { idx, WALL, OPEN } from "./maze-gen.js";

export function freshTools() {
  return { compass: 3, pick: 2, crumbs: 40, crumbTrailOn: true };
}
export function useCompass(state) {
  if (state.tools.compass <= 0) return "NO COMPASS CHARGES";
  state.tools.compass--;
  const from = { x: Math.floor(state.player.x), y: Math.floor(state.player.y) };
  // The compass knows the true route, locked doors included: it points
  // through them, and the key hunt is still yours to walk.
  const route = bfsPath(state.maze.grid, state.maze.w, state.maze.h,
    from, state.maze.exit, null);
  state.compassHint = route.slice(1, 13);
  state.compassUntil = state.elapsed + 6;
  state.exitDistance = Math.max(0, route.length - 1);
  return "COMPASS: EXIT " + state.exitDistance + " CELLS (TRUE ROUTE)";
}
export function useWallPick(state) {
  if (state.tools.pick <= 0) return "NO WALL PICKS";
  const fx = Math.floor(state.player.x + Math.cos(state.player.facing) * 0.9);
  const fy = Math.floor(state.player.y + Math.sin(state.player.facing) * 0.9);
  const { maze } = state;
  if (fx <= 0 || fy <= 0 || fx >= maze.w - 1 || fy >= maze.h - 1) return "OUTER WALL HOLDS";
  if (maze.grid[idx(maze.w, fx, fy)] !== WALL) return "FACE A WALL TO PICK";
  maze.grid[idx(maze.w, fx, fy)] = OPEN;
  state.fog.totalOpen++;
  state.tools.pick--;
  state.score += 75;
  state.wallsBroken++;
  return "WALL PICKED OPEN +75";
}
export function maybeDropCrumb(state) {
  if (!state.tools.crumbTrailOn || state.tools.crumbs <= 0) return;
  const cx = Math.floor(state.player.x), cy = Math.floor(state.player.y);
  const last = state.crumbs[state.crumbs.length - 1];
  if (last && Math.abs(last.x - cx) + Math.abs(last.y - cy) < 3) return;
  state.crumbs.push({ x: cx, y: cy });
  state.tools.crumbs--;
}
export function toggleCrumbs(state) {
  state.tools.crumbTrailOn = !state.tools.crumbTrailOn;
  return state.tools.crumbTrailOn ? "BREADCRUMBS ON" : "BREADCRUMBS OFF";
}
export function dashSpeed(state, wantDash, dt) {
  const base = 3.55;
  state.dashing = Boolean(wantDash && state.stamina > 2 && state.moving);
  if (state.dashing) state.stamina = Math.max(0, state.stamina - dt * 34);
  else state.stamina = Math.min(100, state.stamina + dt * 17);
  return state.dashing ? base * 1.72 : base;
}
export function exitDistanceCells(state) {
  const from = { x: Math.floor(state.player.x), y: Math.floor(state.player.y) };
  const route = bfsPath(state.maze.grid, state.maze.w, state.maze.h,
    from, state.maze.exit, null);
  return route.length ? route.length - 1 : -1;
}
