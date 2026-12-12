// player-move.js — lantern-bearer movement: instant keyboard answer,
// mouse click-to-walk along a real route, step counting, dead-end
// (wrong turn) detection and door unlocking by walking into a door.
import { isWallAt, openNeighbors } from "./maze-gen.js";

export function freshPlayer(start) {
  return {
    x: start.x + 0.5, y: start.y + 0.5, facing: 0, walkPhase: 0,
    route: [], routeAt: 0, lastCell: { x: start.x, y: start.y },
  };
}
function circleHitsWall(state, x, y, r) {
  const cells = [
    [Math.floor(x - r), Math.floor(y - r)], [Math.floor(x + r), Math.floor(y - r)],
    [Math.floor(x - r), Math.floor(y + r)], [Math.floor(x + r), Math.floor(y + r)],
  ];
  return cells.some(([cx, cy]) => isWallAt(state.maze, state.doors, cx, cy));
}
export function tryUnlockDoor(state, cx, cy) {
  const door = state.doors.get(cx + "," + cy);
  if (!door || !door.locked) return null;
  if ((state.keysHeld[door.color] || 0) > 0) {
    state.keysHeld[door.color]--;
    door.locked = false;
    state.doorsOpened++;
    state.score += 250;
    return door.color.toUpperCase() + " DOOR OPEN +250";
  }
  return "LOCKED: NEED " + door.color.toUpperCase() + " KEY";
}
export function updatePlayer(state, input, speed, dt) {
  const p = state.player;
  let vx = input.x, vy = input.y;
  if (vx || vy) { p.route = []; p.routeAt = 0; }
  else if (p.route.length && p.routeAt < p.route.length) {
    const target = p.route[p.routeAt];
    const dx = target.x + 0.5 - p.x, dy = target.y + 0.5 - p.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.09) p.routeAt++;
    else { vx = dx / len; vy = dy / len; }
  }
  const len = Math.hypot(vx, vy);
  state.moving = len > 0.01;
  if (!state.moving) return null;
  vx /= len; vy /= len;
  p.facing = Math.atan2(vy, vx);
  p.walkPhase += dt * (state.dashing ? 15 : 10);
  const r = 0.30;
  const nx = p.x + vx * speed * dt;
  const ny = p.y + vy * speed * dt;
  let note = null;
  // Probe the cell we are pushing into: a locked door answers here.
  const probeX = Math.floor(p.x + vx * 0.62), probeY = Math.floor(p.y + vy * 0.62);
  if (state.doors.has(probeX + "," + probeY)) note = tryUnlockDoor(state, probeX, probeY);
  if (!circleHitsWall(state, nx, p.y, r)) p.x = nx;
  if (!circleHitsWall(state, p.x, ny, r)) p.y = ny;
  const cell = { x: Math.floor(p.x), y: Math.floor(p.y) };
  if (cell.x !== p.lastCell.x || cell.y !== p.lastCell.y) {
    state.steps++;
    state.floorSteps++;
    const key = cell.x + "," + cell.y;
    const isDeadEnd = openNeighbors(state.maze.grid, state.maze.w, state.maze.h, cell.x, cell.y).length === 1
      && !(cell.x === state.maze.exit.x && cell.y === state.maze.exit.y)
      && !(cell.x === state.maze.start.x && cell.y === state.maze.start.y);
    if (isDeadEnd && !state.visitedDeadEnds.has(key)) {
      state.visitedDeadEnds.add(key);
      state.wrongTurns++;
      state.alert = Math.min(100, state.alert + 7);
      note = note || "DEAD END — WRONG TURN " + state.wrongTurns;
    }
    p.lastCell = cell;
  }
  return note;
}
export function setRoute(state, path) {
  state.player.route = path.slice(1);
  state.player.routeAt = 0;
  return state.player.route.length;
}
