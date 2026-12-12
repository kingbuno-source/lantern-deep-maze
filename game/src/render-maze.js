// render-maze.js — the visible maze: brick walls with lit tops, tiled
// floors, the glowing EXIT gate, breadcrumb trail, compass hint line,
// lantern darkness, and the fog minimap that fills as you explore.
import { idx, WALL } from "./maze-gen.js";
import { THEMES, KEY_COLORS } from "./floor-table.js";
import { cellHash } from "./rng-seeds.js";
import { lanternRadius } from "./fog-map.js";

export const VIEW = { x: 16, y: 76, w: 836, h: 556 };
export const SIDE = { x: 868, y: 76, w: 396, h: 556 };
export const CELL = 37;

export function cameraFor(state) {
  const vw = VIEW.w / CELL, vh = VIEW.h / CELL;
  const cx = Math.max(vw / 2, Math.min(state.maze.w - vw / 2, state.player.x));
  const cy = Math.max(vh / 2, Math.min(state.maze.h - vh / 2, state.player.y));
  return { x: Math.max(0, cx - vw / 2), y: Math.max(0, cy - vh / 2), vw, vh };
}
export function cellToScreen(cam, cx, cy) {
  return { x: VIEW.x + (cx - cam.x) * CELL, y: VIEW.y + (cy - cam.y) * CELL };
}
function drawWallCell(ctx, theme, sx, sy, hash, lit) {
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(sx, sy, CELL, CELL);
  ctx.fillStyle = theme.wall;
  ctx.fillRect(sx + 1, sy + 3, CELL - 2, CELL - 6);
  ctx.fillStyle = theme.wallTop;
  ctx.fillRect(sx + 1, sy + 1, CELL - 2, 7);
  ctx.strokeStyle = "rgba(0,0,0,.45)";
  ctx.lineWidth = 1;
  const row = hash > 0.5 ? 12 : 20;
  ctx.beginPath();
  ctx.moveTo(sx + 2, sy + row); ctx.lineTo(sx + CELL - 2, sy + row);
  ctx.moveTo(sx + 2, sy + row + 11); ctx.lineTo(sx + CELL - 2, sy + row + 11);
  const joint = sx + 6 + hash * 22;
  ctx.moveTo(joint, sy + 8); ctx.lineTo(joint, sy + row);
  ctx.moveTo(joint - 10, sy + row); ctx.lineTo(joint - 10, sy + row + 11);
  ctx.stroke();
  if (hash > 0.82) { // moss / rune fleck
    ctx.fillStyle = theme.accent;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(sx + 6 + hash * 20, sy + 14 + hash * 12, 4, 4);
    ctx.globalAlpha = 1;
  }
  if (!lit) { ctx.fillStyle = "rgba(4,6,14,.34)"; ctx.fillRect(sx, sy, CELL, CELL); }
}
function drawFloorCell(ctx, theme, sx, sy, x, y, hash) {
  ctx.fillStyle = (x + y) % 2 ? theme.floorA : theme.floorB;
  ctx.fillRect(sx, sy, CELL, CELL);
  ctx.strokeStyle = "rgba(255,255,255,.05)";
  ctx.strokeRect(sx + 0.5, sy + 0.5, CELL - 1, CELL - 1);
  if (hash > 0.78) {
    ctx.strokeStyle = "rgba(0,0,0,.5)";
    ctx.beginPath();
    ctx.moveTo(sx + 6, sy + 8 + hash * 18);
    ctx.lineTo(sx + 16, sy + 18 + hash * 10);
    ctx.lineTo(sx + 27, sy + 12 + hash * 16);
    ctx.stroke();
  }
  if (hash < 0.08) {
    ctx.fillStyle = "rgba(255,216,120,.20)";
    ctx.beginPath(); ctx.arc(sx + 10 + hash * 200, sy + 24, 2.2, 0, 7); ctx.fill();
  }
}
export function drawExitGate(ctx, state, cam, t) {
  const { exit } = state.maze;
  const s = cellToScreen(cam, exit.x, exit.y);
  if (s.x < VIEW.x - CELL || s.y < VIEW.y - CELL || s.x > VIEW.x + VIEW.w || s.y > VIEW.y + VIEW.h) return;
  const pulse = 0.72 + Math.sin(t * 4.2) * 0.28;
  const grad = ctx.createRadialGradient(s.x + CELL / 2, s.y + CELL / 2, 2, s.x + CELL / 2, s.y + CELL / 2, CELL * 1.5);
  grad.addColorStop(0, "rgba(140,255,170," + (0.85 * pulse) + ")");
  grad.addColorStop(1, "rgba(60,255,140,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(s.x - CELL, s.y - CELL, CELL * 3, CELL * 3);
  ctx.fillStyle = "#0d3d22";
  ctx.fillRect(s.x + 3, s.y + 2, CELL - 6, CELL - 4);
  ctx.strokeStyle = "#7dffb0"; ctx.lineWidth = 3;
  ctx.strokeRect(s.x + 3, s.y + 2, CELL - 6, CELL - 4);
  ctx.fillStyle = "#baffd2";
  ctx.font = "bold 11px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("EXIT", s.x + CELL / 2, s.y + 17);
  ctx.font = "bold 15px Georgia, serif";
  ctx.fillText("▲", s.x + CELL / 2, s.y + 33);
}
export function drawDoor(ctx, door, sx, sy) {
  const color = KEY_COLORS.find((c) => c.id === door.color) || KEY_COLORS[0];
  ctx.fillStyle = door.locked ? "#3a2a16" : "#241a0e";
  ctx.fillRect(sx + 2, sy + 1, CELL - 4, CELL - 2);
  ctx.strokeStyle = color.fill; ctx.lineWidth = 3;
  ctx.strokeRect(sx + 3, sy + 2, CELL - 6, CELL - 4);
  ctx.strokeStyle = "rgba(0,0,0,.55)"; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(sx + 3 + i * (CELL - 6) / 4, sy + 3);
    ctx.lineTo(sx + 3 + i * (CELL - 6) / 4, sy + CELL - 3);
    ctx.stroke();
  }
  if (door.locked) {
    ctx.fillStyle = color.fill;
    ctx.beginPath(); ctx.arc(sx + CELL / 2, sy + CELL / 2 - 2, 7, 0, 7); ctx.fill();
    ctx.fillStyle = color.dark;
    ctx.fillRect(sx + CELL / 2 - 2, sy + CELL / 2 - 2, 4, 9);
  }
}
export function drawMazeViewport(ctx, state, t) {
  const theme = THEMES[state.spec.theme];
  const cam = cameraFor(state);
  ctx.save();
  ctx.beginPath(); ctx.rect(VIEW.x, VIEW.y, VIEW.w, VIEW.h); ctx.clip();
  ctx.fillStyle = "#05080f";
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  const x0 = Math.max(0, Math.floor(cam.x)), y0 = Math.max(0, Math.floor(cam.y));
  const x1 = Math.min(state.maze.w - 1, Math.ceil(cam.x + cam.vw));
  const y1 = Math.min(state.maze.h - 1, Math.ceil(cam.y + cam.vh));
  const radius = lanternRadius(state.oil, state.lanternBonus);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const s = cellToScreen(cam, x, y);
    const hash = cellHash(x, y, state.floor);
    const dist = Math.hypot(x + 0.5 - state.player.x, y + 0.5 - state.player.y);
    const lit = dist <= radius;
    const seen = state.fog.seen[idx(state.maze.w, x, y)];
    if (state.maze.grid[idx(state.maze.w, x, y)] === WALL) {
      drawWallCell(ctx, theme, s.x, s.y, hash, lit || seen);
    } else {
      drawFloorCell(ctx, theme, s.x, s.y, x, y, hash);
      if (!lit) { ctx.fillStyle = seen ? "rgba(4,6,14,.26)" : "rgba(3,5,11,.58)"; ctx.fillRect(s.x, s.y, CELL, CELL); }
    }
  }
  // Breadcrumb trail: your own route, dotted gold.
  ctx.fillStyle = "#ffd84d";
  for (const crumb of state.crumbs) {
    const s = cellToScreen(cam, crumb.x, crumb.y);
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(s.x + CELL / 2, s.y + CELL / 2, 3.4, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Compass hint: next cells toward the exit, bright cyan.
  if (state.elapsed < state.compassUntil && state.compassHint.length) {
    ctx.strokeStyle = "#6bf3ff"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath();
    const p = cellToScreen(cam, state.player.x - 0.5, state.player.y - 0.5);
    ctx.moveTo(p.x + CELL / 2, p.y + CELL / 2);
    for (const cell of state.compassHint) {
      const s = cellToScreen(cam, cell.x, cell.y);
      ctx.lineTo(s.x + CELL / 2, s.y + CELL / 2);
    }
    ctx.stroke();
  }
  // Entrance marker.
  const st = cellToScreen(cam, state.maze.start.x, state.maze.start.y);
  ctx.fillStyle = "#9fd8ff"; ctx.font = "bold 10px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("IN", st.x + CELL / 2, st.y + 14);
  for (const door of state.doors.values()) {
    const s = cellToScreen(cam, door.x, door.y);
    if (s.x > VIEW.x - CELL && s.y > VIEW.y - CELL && s.x < VIEW.x + VIEW.w && s.y < VIEW.y + VIEW.h) {
      drawDoor(ctx, door, s.x, s.y);
    }
  }
  drawExitGate(ctx, state, cam, t);
  ctx.restore();
  ctx.strokeStyle = "#8a6a2f"; ctx.lineWidth = 2;
  ctx.strokeRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  return cam;
}
export function drawLanternDarkness(ctx, state, cam, t) {
  const p = cellToScreen(cam, state.player.x - 0.5, state.player.y - 0.5);
  const px = p.x + CELL / 2, py = p.y + CELL / 2;
  const flicker = Math.sin(t * 11) * 6 + Math.sin(t * 23.7) * 4;
  const radius = lanternRadius(state.oil, state.lanternBonus) * CELL + flicker;
  const grad = ctx.createRadialGradient(px, py, radius * 0.35, px, py, radius * 1.45);
  grad.addColorStop(0, "rgba(255,190,90,0.10)");
  grad.addColorStop(0.55, "rgba(5,6,16,0.08)");
  grad.addColorStop(1, "rgba(3,4,12,0.52)");
  ctx.save();
  ctx.beginPath(); ctx.rect(VIEW.x, VIEW.y, VIEW.w, VIEW.h); ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.restore();
}
export function drawMinimap(ctx, state, box, t) {
  const { maze, fog } = state;
  const cw = box.w / maze.w, ch = box.h / maze.h;
  ctx.fillStyle = "#070d1c";
  ctx.fillRect(box.x, box.y, box.w, box.h);
  for (let y = 0; y < maze.h; y++) for (let x = 0; x < maze.w; x++) {
    const i = idx(maze.w, x, y);
    if (!fog.seen[i]) continue;
    ctx.fillStyle = maze.grid[i] === WALL ? "#3d5484" : "#c9b083";
    ctx.fillRect(box.x + x * cw, box.y + y * ch, Math.max(1, cw - 0.4), Math.max(1, ch - 0.4));
  }
  for (const door of state.doors.values()) {
    if (!fog.seen[idx(maze.w, door.x, door.y)]) continue;
    const color = KEY_COLORS.find((c) => c.id === door.color) || KEY_COLORS[0];
    ctx.fillStyle = door.locked ? color.fill : "#5c4a26";
    ctx.fillRect(box.x + door.x * cw - 1, box.y + door.y * ch - 1, cw + 2, ch + 2);
  }
  // Exit always beacons on the map: the way out is worth finding.
  const ex = box.x + (maze.exit.x + 0.5) * cw, ey = box.y + (maze.exit.y + 0.5) * ch;
  const pulse = 4 + Math.sin(t * 5) * 1.6;
  ctx.fillStyle = "#51ff8e";
  ctx.beginPath(); ctx.arc(ex, ey, pulse, 0, 7); ctx.fill();
  ctx.strokeStyle = "#baffd2"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(ex, ey, pulse + 3.5, 0, 7); ctx.stroke();
  for (const s of state.sentries) {
    if (!fog.seen[idx(maze.w, Math.floor(s.x), Math.floor(s.y))]) continue;
    ctx.fillStyle = s.seesPlayer ? "#ff4040" : "#ff8a5c";
    ctx.beginPath(); ctx.arc(box.x + s.x * cw, box.y + s.y * ch, 3, 0, 7); ctx.fill();
  }
  const px = box.x + state.player.x * cw, py = box.y + state.player.y * ch;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(px, py, 4.2, 0, 7); ctx.fill();
  ctx.strokeStyle = "#ffb84d"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, 6.5, 0, 7); ctx.stroke();
  ctx.strokeStyle = "#8a6a2f"; ctx.lineWidth = 1.5;
  ctx.strokeRect(box.x, box.y, box.w, box.h);
}
