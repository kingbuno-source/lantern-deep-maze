// maze-gen.js — carves each floor: recursive-backtracker corridors,
// braided loops so a wrong turn can be recovered, and the exit placed
// at the cell farthest (by walking distance) from the entrance.
import { shuffleInPlace } from "./rng-seeds.js";
import { bfsDistances, bfsPath } from "./pathfinding.js";

export const WALL = 1;
export const OPEN = 0;
export function idx(w, x, y) { return y * w + x; }
export function inBounds(w, h, x, y) { return x >= 0 && y >= 0 && x < w && y < h; }

export function generateMaze(spec, rng) {
  const { w, h } = spec;
  const grid = new Uint8Array(w * h).fill(WALL);
  const stack = [{ x: 1, y: 1 }];
  grid[idx(w, 1, 1)] = OPEN;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = dirs
      .map(([dx, dy]) => ({ x: cur.x + dx, y: cur.y + dy, mx: cur.x + dx / 2, my: cur.y + dy / 2 }))
      .filter((c) => c.x > 0 && c.y > 0 && c.x < w - 1 && c.y < h - 1 && grid[idx(w, c.x, c.y)] === WALL);
    if (!options.length) { stack.pop(); continue; }
    shuffleInPlace(rng, options);
    const next = options[0];
    grid[idx(w, next.mx, next.my)] = OPEN;
    grid[idx(w, next.x, next.y)] = OPEN;
    stack.push({ x: next.x, y: next.y });
  }
  // Braid: knock through some dead-end walls to make loops. A loop is
  // what lets a chased runner break line of sight instead of dying.
  let braided = 0;
  const deadEnds = findDeadEnds(grid, w, h);
  shuffleInPlace(rng, deadEnds);
  for (const cell of deadEnds) {
    if (braided >= spec.braid) break;
    const walls = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => ({ x: cell.x + dx, y: cell.y + dy, bx: cell.x + dx * 2, by: cell.y + dy * 2 }))
      .filter((c) => c.bx > 0 && c.by > 0 && c.bx < w - 1 && c.by < h - 1
        && grid[idx(w, c.x, c.y)] === WALL && grid[idx(w, c.bx, c.by)] === OPEN);
    if (walls.length) {
      shuffleInPlace(rng, walls);
      grid[idx(w, walls[0].x, walls[0].y)] = OPEN;
      braided++;
    }
  }
  const start = { x: 1, y: 1 };
  const dist = bfsDistances(grid, w, h, start, null);
  let exit = { x: w - 2, y: h - 2 };
  let best = -1;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const d = dist[idx(w, x, y)];
    if (d > best) { best = d; exit = { x, y }; }
  }
  const solution = bfsPath(grid, w, h, start, exit, null);
  return { grid, w, h, start, exit, solution, braided, solutionLength: solution.length };
}

export function openNeighbors(grid, w, h, x, y) {
  const out = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy;
    if (inBounds(w, h, nx, ny) && grid[idx(w, nx, ny)] === OPEN) out.push({ x: nx, y: ny });
  }
  return out;
}
export function findDeadEnds(grid, w, h) {
  const ends = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (grid[idx(w, x, y)] === OPEN && openNeighbors(grid, w, h, x, y).length === 1) {
      ends.push({ x, y });
    }
  }
  return ends;
}
export function corridorCells(grid, w, h) {
  const cells = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (grid[idx(w, x, y)] === OPEN) cells.push({ x, y });
  }
  return cells;
}
export function isWallAt(maze, doors, x, y) {
  if (!inBounds(maze.w, maze.h, x, y)) return true;
  if (maze.grid[idx(maze.w, x, y)] === WALL) return true;
  const door = doors.get(x + "," + y);
  return Boolean(door && door.locked);
}
