// fog-map.js — the map that fills as you go. Lantern light reveals a
// radius of cells; revealed cells stay on the minimap forever, dimmed
// once you leave, so explored % is a real count of visited ground.
export function createFog(w, h) {
  return { seen: new Uint8Array(w * h), seenCount: 0, totalOpen: 0 };
}
export function countOpenCells(fog, grid) {
  let total = 0;
  for (let i = 0; i < grid.length; i++) if (grid[i] === 0) total++;
  fog.totalOpen = total;
  return total;
}
export function revealAround(fog, maze, cx, cy, radius) {
  let newly = 0;
  const r = Math.ceil(radius);
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= maze.w || y >= maze.h) continue;
      if (Math.hypot(x - cx, y - cy) > radius + 0.4) continue;
      const i = y * maze.w + x;
      if (!fog.seen[i]) {
        fog.seen[i] = 1;
        if (maze.grid[i] === 0) { fog.seenCount++; newly++; }
      }
    }
  }
  return newly;
}
export function revealPath(fog, maze, path, radius) {
  for (const cell of path) revealAround(fog, maze, cell.x, cell.y, radius);
}
export function exploredPercent(fog) {
  if (!fog.totalOpen) return 0;
  return Math.min(100, Math.round((fog.seenCount / fog.totalOpen) * 100));
}
export function lanternRadius(oil, bonus) {
  // Oil 0..100. A full lantern sees 5.2 cells; a dry one gutters to 2.4.
  return 2.4 + (Math.max(0, Math.min(100, oil)) / 100) * 2.8 + (bonus || 0);
}
