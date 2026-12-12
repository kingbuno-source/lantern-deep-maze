// pathfinding.js — breadth-first routes: the solution line, mouse
// click-to-walk, sentry hunting and the compass hint all walk this.
export function bfsDistances(grid, w, h, from, blocked) {
  const dist = new Int32Array(w * h).fill(-1);
  const queue = [from];
  dist[from.y * w + from.x] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const d = dist[cur.y * w + cur.x];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (grid[ny * w + nx] !== 0) continue;
      if (blocked && blocked.has(nx + "," + ny)) continue;
      if (dist[ny * w + nx] !== -1) continue;
      dist[ny * w + nx] = d + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}
export function bfsPath(grid, w, h, from, to, blocked) {
  if (from.x === to.x && from.y === to.y) return [{ x: from.x, y: from.y }];
  const prev = new Int32Array(w * h).fill(-2);
  const queue = [from];
  prev[from.y * w + from.x] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur.x === to.x && cur.y === to.y) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (grid[ny * w + nx] !== 0) continue;
      if (blocked && blocked.has(nx + "," + ny) && !(nx === to.x && ny === to.y)) continue;
      if (prev[ny * w + nx] !== -2) continue;
      prev[ny * w + nx] = cur.y * w + cur.x;
      queue.push({ x: nx, y: ny });
    }
  }
  if (prev[to.y * w + to.x] === -2) return [];
  const path = [];
  let at = to.y * w + to.x;
  while (at !== -1) {
    path.push({ x: at % w, y: Math.floor(at / w) });
    at = prev[at];
  }
  return path.reverse();
}
export function lockedDoorCells(doors) {
  const blocked = new Set();
  for (const [key, door] of doors) if (door.locked) blocked.add(key);
  return blocked;
}
export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}
export function hasLineOfSight(grid, w, h, a, b) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 4));
  for (let i = 1; i < steps; i++) {
    const x = Math.floor(a.x + (b.x - a.x) * (i / steps));
    const y = Math.floor(a.y + (b.y - a.y) * (i / steps));
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    if (grid[y * w + x] !== 0) return false;
  }
  return true;
}
