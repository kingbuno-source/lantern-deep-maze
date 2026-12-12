// traps-pickups.js — placement and collection: colour keys before
// their locked doors on the solution line, gems hiding in dead ends
// (the reward for a wrong turn), torches, hearts, oil and spike traps.
import { corridorCells, findDeadEnds, idx } from "./maze-gen.js";
import { KEY_COLORS } from "./floor-table.js";
import { shuffleInPlace } from "./rng-seeds.js";
import { manhattan } from "./pathfinding.js";

export function placeFloorItems(maze, spec, rng) {
  const doors = new Map();
  const items = [];
  const used = new Set([maze.start.x + "," + maze.start.y, maze.exit.x + "," + maze.exit.y]);
  const claim = (cell) => { used.add(cell.x + "," + cell.y); return cell; };
  // Doors sit on the solution line; each key waits earlier on the same
  // line, so the floor is always solvable in order, never soft-locked.
  const sol = maze.solution;
  for (let i = 0; i < spec.keys; i++) {
    const doorAt = sol[Math.floor(sol.length * (0.38 + 0.55 * (i / Math.max(1, spec.keys))))] || sol[sol.length - 3];
    const keyAt = sol[Math.max(2, Math.floor(sol.length * (0.10 + 0.55 * (i / Math.max(1, spec.keys)))))] || sol[2];
    const color = KEY_COLORS[i % KEY_COLORS.length];
    if (doorAt && !used.has(doorAt.x + "," + doorAt.y)) {
      doors.set(doorAt.x + "," + doorAt.y, { x: doorAt.x, y: doorAt.y, color: color.id, locked: true });
      claim(doorAt);
    }
    if (keyAt && !used.has(keyAt.x + "," + keyAt.y)) {
      items.push({ kind: "key", color: color.id, x: keyAt.x, y: keyAt.y, taken: false });
      claim(keyAt);
    }
  }
  const deadEnds = shuffleInPlace(rng, findDeadEnds(maze.grid, maze.w, maze.h)
    .filter((c) => !used.has(c.x + "," + c.y) && manhattan(c, maze.start) > 4));
  const corridors = shuffleInPlace(rng, corridorCells(maze.grid, maze.w, maze.h)
    .filter((c) => !used.has(c.x + "," + c.y) && manhattan(c, maze.start) > 3));
  const takeFrom = (pool, n, kind, extra) => {
    let placed = 0;
    for (const cell of pool) {
      if (placed >= n) break;
      if (used.has(cell.x + "," + cell.y)) continue;
      items.push({ kind, x: cell.x, y: cell.y, taken: false, ...(extra || {}) });
      claim(cell); placed++;
    }
    return placed;
  };
  // Gems prefer dead ends: exploring a wrong turn pays, but costs time.
  const gemInEnds = takeFrom(deadEnds, Math.ceil(spec.gems * 0.7), "gem", { value: 150 });
  takeFrom(corridors, spec.gems - gemInEnds, "gem", { value: 150 });
  takeFrom(corridors, spec.torches, "torch", { oil: 35 });
  takeFrom(corridors, 2, "oil", { oil: 45 });
  takeFrom(deadEnds, 1, "heart", {});
  takeFrom(corridors, 1, "compass", { charges: 2 });
  takeFrom(corridors, 1, "pick", { charges: 2 });
  const traps = [];
  for (const cell of corridors) {
    if (traps.length >= spec.traps) break;
    if (used.has(cell.x + "," + cell.y)) continue;
    if (manhattan(cell, maze.exit) < 2) continue;
    traps.push({ x: cell.x, y: cell.y, sprung: false, phase: rng() * Math.PI * 2 });
    claim(cell);
  }
  return { doors, items, traps };
}

export function itemAtCell(items, cx, cy) {
  return items.find((it) => !it.taken && it.x === cx && it.y === cy) || null;
}
export function collectItem(state, item) {
  item.taken = true;
  const notes = {
    gem: ["+150 GEM", 150], key: [item.color.toUpperCase() + " KEY", 100],
    torch: ["TORCH +35 OIL", 25], oil: ["OIL FLASK +45", 25],
    heart: ["+1 HEART", 200], compass: ["+2 COMPASS", 50], pick: ["+2 WALL PICKS", 50],
  };
  const [label, points] = notes[item.kind] || ["FOUND", 10];
  state.score += points;
  if (item.kind === "gem") state.gemsFound++;
  if (item.kind === "key") state.keysHeld[item.color] = (state.keysHeld[item.color] || 0) + 1;
  if (item.kind === "torch" || item.kind === "oil") state.oil = Math.min(100, state.oil + item.oil);
  if (item.kind === "heart") state.lives = Math.min(5, state.lives + 1);
  if (item.kind === "compass") state.tools.compass += item.charges;
  if (item.kind === "pick") state.tools.pick += item.charges;
  return label;
}
export function trapAtCell(traps, cx, cy) {
  return traps.find((t) => t.x === cx && t.y === cy) || null;
}
export function doorsOpenedCount(doors) {
  let n = 0;
  for (const door of doors.values()) if (!door.locked) n++;
  return n;
}
export { idx };
