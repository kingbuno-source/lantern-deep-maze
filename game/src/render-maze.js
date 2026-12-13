// render-maze.js — the visible maze: brick walls with lit tops, tiled
// floors, the glowing EXIT gate, breadcrumb trail, compass hint line,
// lantern darkness, and the fog minimap that fills as you explore.
import { idx, WALL } from "./maze-gen.js";
import { THEMES, KEY_COLORS } from "./floor-table.js";
import { cellHash } from "./rng-seeds.js";
import { lanternRadius } from "./fog-map.js";

export const VIEW = { x: 16, y: 76, w: 836, h: 556 };
export const SIDE = { x: 868, y: 76, w: 396, h: 556 };
export const CELL = 32;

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
  // Deep saturated wall mass with a bright lit top edge: the dark half
  // of the corridor/wall contrast pair.
  ctx.fillStyle = theme.wall;
  ctx.fillRect(sx, sy, CELL, CELL);
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(sx, sy + CELL - 7, CELL, 7);
  ctx.fillStyle = theme.wallTop;
  ctx.fillRect(sx, sy, CELL, 5);
  ctx.strokeStyle = "rgba(0,0,0,.5)";
  ctx.lineWidth = 1;
  const row = hash > 0.5 ? 15 : 21;
  ctx.beginPath();
  ctx.moveTo(sx + 2, sy + row); ctx.lineTo(sx + CELL - 2, sy + row);
  const joint = sx + 6 + hash * 20;
  ctx.moveTo(joint, sy + 6); ctx.lineTo(joint, sy + row);
  ctx.moveTo(joint - 9, sy + row); ctx.lineTo(joint - 9, sy + CELL - 7);
  ctx.stroke();
  if (hash > 0.86) { // rune fleck in the theme accent
    ctx.fillStyle = theme.accent;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(sx + 6 + hash * 16, sy + 11 + hash * 10, 4, 4);
    ctx.globalAlpha = 1;
  }
  if (!lit) { ctx.fillStyle = "rgba(4,6,14,.16)"; ctx.fillRect(sx, sy, CELL, CELL); }
}
function drawFloorCell(ctx, theme, sx, sy, x, y, hash) {
  // Bright parchment corridor tile with a grout edge, so adjoining
  // corridors merge into one traceable carved network.
  ctx.fillStyle = (x + y) % 2 ? theme.floorA : theme.floorB;
  ctx.fillRect(sx, sy, CELL, CELL);
  ctx.strokeStyle = theme.grout;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(sx + 0.8, sy + 0.8, CELL - 1.6, CELL - 1.6);
  ctx.fillStyle = "rgba(255,255,255,.35)";
  ctx.fillRect(sx + 3, sy + 3, CELL - 6, 3);
  if (hash > 0.82) {
    ctx.strokeStyle = "rgba(122,84,32,.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx + 6, sy + 8 + hash * 14);
    ctx.lineTo(sx + 15, sy + 16 + hash * 8);
    ctx.lineTo(sx + 25, sy + 11 + hash * 13);
    ctx.stroke();
  }
}
export function drawExitGate(ctx, state, cam, t) {
  const { exit } = state.maze;
  const s = cellToScreen(cam, exit.x, exit.y);
  if (s.x < VIEW.x - CELL || s.y < VIEW.y - CELL || s.x > VIEW.x + VIEW.w || s.y > VIEW.y + VIEW.h) return;
  const pulse = 0.72 + Math.sin(t * 4.2) * 0.28;
  const grad = ctx.createRadialGradient(s.x + CELL / 2, s.y + CELL / 2, 2, s.x + CELL / 2, s.y + CELL / 2, CELL * 1.9);
  grad.addColorStop(0, "rgba(140,255,170," + (0.9 * pulse) + ")");
  grad.addColorStop(1, "rgba(60,255,140,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(s.x - CELL * 1.4, s.y - CELL * 1.4, CELL * 3.8, CELL * 3.8);
  // Gate spills past its cell: the way out is the brightest thing here.
  ctx.fillStyle = "#0a5c2e";
  ctx.fillRect(s.x - 3, s.y - 4, CELL + 6, CELL + 8);
  ctx.strokeStyle = "#51ff8e"; ctx.lineWidth = 4;
  ctx.strokeRect(s.x - 3, s.y - 4, CELL + 6, CELL + 8);
  ctx.fillStyle = "#eafff0";
  ctx.font = "bold 14px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("EXIT", s.x + CELL / 2, s.y + 15);
  ctx.font = "bold 17px Georgia, serif";
  ctx.fillText("▲▲", s.x + CELL / 2, s.y + 33);
}
export function drawDoor(ctx, door, sx, sy) {
  const color = KEY_COLORS.find((c) => c.id === door.color) || KEY_COLORS[0];
  // Colour-matched slab filling the corridor: key colour = door colour.
  ctx.fillStyle = door.locked ? color.fill : "#8a7648";
  ctx.fillRect(sx - 1, sy - 1, CELL + 2, CELL + 2);
  ctx.strokeStyle = color.dark; ctx.lineWidth = 3;
  ctx.strokeRect(sx + 1, sy + 1, CELL - 2, CELL - 2);
  ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(sx + i * CELL / 4, sy + 2);
    ctx.lineTo(sx + i * CELL / 4, sy + CELL - 2);
    ctx.stroke();
  }
  if (door.locked) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(sx + CELL / 2, sy + CELL / 2 - 3, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = color.dark; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(sx + CELL / 2, sy + CELL / 2 - 3, 8, 0, 7); ctx.stroke();
    ctx.fillStyle = color.dark;
    ctx.fillRect(sx + CELL / 2 - 2.5, sy + CELL / 2 - 3, 5, 10);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 8.5px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(color.label, sx + CELL / 2, sy + CELL + 9);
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
      // Fog dims, never hides: the corridor network stays traceable.
      if (!lit) { ctx.fillStyle = seen ? "rgba(20,26,54,.10)" : "rgba(20,26,54,.24)"; ctx.fillRect(s.x, s.y, CELL, CELL); }
    }
  }
  // Breadcrumb trail: your own route, big orange dots with white rings.
  for (const crumb of state.crumbs) {
    const s = cellToScreen(cam, crumb.x, crumb.y);
    ctx.fillStyle = "#ff7a1a";
    ctx.beginPath(); ctx.arc(s.x + CELL / 2, s.y + CELL / 2, 5.5, 0, 7); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.x + CELL / 2, s.y + CELL / 2, 5.5, 0, 7); ctx.stroke();
  }
  // Compass hint: the true route onward, thick cyan with a dark casing
  // and arrowheads, impossible to lose against parchment or wall.
  if (state.elapsed < state.compassUntil && state.compassHint.length) {
    const pts = [cellToScreen(cam, state.player.x - 0.5, state.player.y - 0.5)];
    for (const cell of state.compassHint) pts.push(cellToScreen(cam, cell.x, cell.y));
    for (const [style, width] of [["rgba(6,40,60,.85)", 11], ["#12d6f2", 7], ["#e8fbff", 2.5]]) {
      ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(pts[0].x + CELL / 2, pts[0].y + CELL / 2);
      for (const s of pts.slice(1)) ctx.lineTo(s.x + CELL / 2, s.y + CELL / 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#12d6f2";
    for (let i = 2; i < pts.length; i += 3) {
      const a = pts[i - 1], b = pts[i];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const bx = b.x + CELL / 2, by = b.y + CELL / 2;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(ang) * 10, by + Math.sin(ang) * 10);
      ctx.lineTo(bx + Math.cos(ang + 2.6) * 9, by + Math.sin(ang + 2.6) * 9);
      ctx.lineTo(bx + Math.cos(ang - 2.6) * 9, by + Math.sin(ang - 2.6) * 9);
      ctx.closePath(); ctx.fill();
    }
  }
  // Entrance marker on a dark pill.
  const st = cellToScreen(cam, state.maze.start.x, state.maze.start.y);
  ctx.fillStyle = "#123a6e";
  ctx.fillRect(st.x + CELL / 2 - 13, st.y + 2, 26, 15);
  ctx.fillStyle = "#cfeaff"; ctx.font = "bold 11px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("IN ↓", st.x + CELL / 2, st.y + 14);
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
  grad.addColorStop(0, "rgba(255,190,90,0.13)");
  grad.addColorStop(0.55, "rgba(5,6,16,0.03)");
  grad.addColorStop(1, "rgba(3,4,12,0.20)");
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
    // Same language as the playfield: parchment corridors, deep walls.
    ctx.fillStyle = maze.grid[i] === WALL ? "#2a3f78" : "#f2dcab";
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
