// hud-panels.js — every number on screen: top run bar (floor, clock,
// steps, score, hearts), side panel (fog minimap with explored %,
// objective checklist, tool charges, oil/stamina/alert meters) and
// the bottom control strip. If a system exists, it is counted here.
import { SIDE, VIEW, CELL, drawMinimap } from "./render-maze.js";
import { exploredPercent } from "./fog-map.js";
import { alertLabel } from "./sentries.js";
import { KEY_COLORS } from "./floor-table.js";

export const TOOL_BUTTONS = [
  { id: "compass", label: "C COMPASS", x: SIDE.x + 14, y: 560, w: 112, h: 34 },
  { id: "pick", label: "X WALL PICK", x: SIDE.x + 134, y: 560, w: 122, h: 34 },
  { id: "crumbs", label: "B CRUMBS", x: SIDE.x + 264, y: 560, w: 118, h: 34 },
];
export function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(10,16,32,.94)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#8a6a2f"; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = "rgba(255,216,120,.25)"; ctx.lineWidth = 1;
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
}
function meter(ctx, x, y, w, label, value, max, color, text) {
  ctx.fillStyle = "#cdbd93"; ctx.font = "bold 11px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = "#141f38"; ctx.fillRect(x + 66, y - 7, w, 13);
  ctx.fillStyle = color;
  ctx.fillRect(x + 66, y - 7, w * Math.max(0, Math.min(1, value / max)), 13);
  ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1;
  ctx.strokeRect(x + 66, y - 7, w, 13);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 11px Georgia, serif";
  ctx.fillText(text, x + 72 + w, y + 4);
}
export function drawTopHud(ctx, state) {
  panel(ctx, 16, 12, 1248, 54);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd84d"; ctx.font = "bold 25px Georgia, serif";
  ctx.fillText("LANTERN DEEP", 30, 48);
  ctx.fillStyle = "#9fd8ff"; ctx.font = "bold 13px Georgia, serif";
  ctx.fillText("FLOOR " + state.floor + "/12 · " + state.spec.name.toUpperCase()
    + " · " + state.spec.w + "×" + state.spec.h, 252, 32);
  ctx.fillStyle = "#cdbd93"; ctx.font = "12px Georgia, serif";
  ctx.fillText("PAR " + fmtTime(state.spec.par) + " · SOLUTION " + state.maze.solutionLength
    + " CELLS · EXIT " + (state.exitDistance >= 0 ? state.exitDistance : "?") + " AWAY", 252, 52);
  const stats = [
    ["TIME", fmtTime(state.clock), state.clock < 30 ? "#ff5d73" : "#ffffff"],
    ["ELAPSED", fmtTime(state.elapsed), "#ffffff"],
    ["STEPS", String(state.steps), "#ffffff"],
    ["SCORE", state.score.toLocaleString("en-US"), "#ffd84d"],
    ["GEMS", state.gemsFound + "/" + state.spec.gems, "#4dd8ff"],
    ["MAP", exploredPercent(state.fog) + "%", "#7df0d4"],
  ];
  let x = 640;
  for (const [label, value, color] of stats) {
    ctx.fillStyle = "#8fa3c8"; ctx.font = "bold 10px Georgia, serif";
    ctx.fillText(label, x, 28);
    ctx.fillStyle = color; ctx.font = "bold 21px Georgia, serif";
    ctx.fillText(value, x, 54);
    x += label === "SCORE" ? 118 : 92;
  }
  ctx.font = "20px Georgia, serif"; ctx.textAlign = "right";
  let hearts = "";
  for (let i = 0; i < 5; i++) hearts += i < state.lives ? "♥" : "♡";
  ctx.fillStyle = "#ff5d73";
  ctx.fillText(hearts, 1248, 40);
  ctx.fillStyle = "#cdbd93"; ctx.font = "bold 11px Georgia, serif";
  ctx.fillText("LIVES " + state.lives + "/5", 1248, 58);
  ctx.textAlign = "left";
}
export function objectiveRows(state) {
  const keysTotal = state.spec.keys;
  const keysGot = state.items.filter((i) => i.kind === "key" && i.taken).length;
  return [
    ["Reach the green EXIT gate", state.floorCleared],
    ["Keys " + keysGot + "/" + keysTotal + " · doors " + state.doorsOpened + "/" + keysTotal, state.doorsOpened >= keysTotal],
    ["Gems " + state.gemsFound + "/" + state.spec.gems + " (dead ends pay)", state.gemsFound >= state.spec.gems],
    ["Map explored " + exploredPercent(state.fog) + "% / 60%", exploredPercent(state.fog) >= 60],
    ["Beat par " + fmtTime(state.spec.par) + " for 3 stars", state.floorCleared && state.elapsed <= state.spec.par],
    ["Wrong turns " + state.wrongTurns + " · walls picked " + state.wallsBroken, false],
  ];
}
export function drawSidePanel(ctx, state, t) {
  panel(ctx, SIDE.x, SIDE.y, SIDE.w, SIDE.h);
  const x = SIDE.x + 14;
  ctx.fillStyle = "#ffd84d"; ctx.font = "bold 16px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText("MAP — FILLS AS YOU GO", x, SIDE.y + 26);
  ctx.fillStyle = "#7df0d4"; ctx.font = "bold 15px Georgia, serif"; ctx.textAlign = "right";
  ctx.fillText(exploredPercent(state.fog) + "% EXPLORED", SIDE.x + SIDE.w - 14, SIDE.y + 26);
  ctx.textAlign = "left";
  drawMinimap(ctx, state, { x, y: SIDE.y + 34, w: SIDE.w - 28, h: 168 }, t);
  ctx.fillStyle = "#cdbd93"; ctx.font = "11px Georgia, serif";
  ctx.fillText("● you   ● EXIT beacon   ● wardens   ▦ locked doors", x, SIDE.y + 218);
  ctx.fillStyle = "#ffd84d"; ctx.font = "bold 15px Georgia, serif";
  ctx.fillText("OBJECTIVES — FLOOR " + state.floor + "/12", x, SIDE.y + 240);
  let y = SIDE.y + 260;
  for (const [label, done] of objectiveRows(state)) {
    ctx.fillStyle = done ? "#51ff8e" : "#5c6f96";
    ctx.font = "bold 14px Georgia, serif";
    ctx.fillText(done ? "☑" : "☐", x, y);
    ctx.fillStyle = done ? "#baffd2" : "#e8e2cf";
    ctx.font = "13.5px Georgia, serif";
    ctx.fillText(label, x + 24, y);
    y += 19;
  }
  // Keys held, by colour, with counts.
  y += 2;
  ctx.fillStyle = "#ffd84d"; ctx.font = "bold 14px Georgia, serif";
  ctx.fillText("KEYS HELD", x, y);
  let kx = x + 88;
  for (const color of KEY_COLORS) {
    const held = state.keysHeld[color.id] || 0;
    ctx.fillStyle = held ? color.fill : "#2a3550";
    ctx.beginPath(); ctx.arc(kx + 7, y - 5, 7, 0, 7); ctx.fill();
    ctx.fillStyle = held ? "#ffffff" : "#5c6f96";
    ctx.font = "bold 11px Georgia, serif";
    ctx.fillText(color.label + " ×" + held, kx + 16, y);
    kx += 72;
  }
  y += 24;
  meter(ctx, x, y, 200, "OIL", state.oil, 100, state.oil < 25 ? "#ff5d73" : "#ffb84d", Math.round(state.oil) + "/100");
  y += 24;
  meter(ctx, x, y, 200, "STAMINA", state.stamina, 100, "#51ff8e", Math.round(state.stamina) + (state.dashing ? " DASH!" : ""));
  y += 24;
  meter(ctx, x, y, 200, "ALERT", state.alert, 100,
    state.alert >= 55 ? "#ff4040" : state.alert >= 28 ? "#ffb84d" : "#4dd8ff",
    Math.round(state.alert) + " " + alertLabel(state.alert));
  y += 26;
  ctx.fillStyle = "#e8e2cf"; ctx.font = "bold 13px Georgia, serif";
  ctx.fillText("WARDENS " + state.sentries.length + " · TRAPS " + state.spec.traps
    + " · TORCHES " + state.spec.torches + " · CRUMBS " + state.tools.crumbs, x, y);
  // Tool buttons (mouse-clickable; same keys on keyboard).
  const charges = { compass: state.tools.compass, pick: state.tools.pick, crumbs: state.tools.crumbs };
  for (const btn of TOOL_BUTTONS) {
    const active = btn.id === "crumbs" && state.tools.crumbTrailOn;
    ctx.fillStyle = active ? "#14505a" : "#16213a";
    ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
    ctx.strokeStyle = "#8a6a2f"; ctx.lineWidth = 1.5;
    ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
    ctx.fillStyle = "#ffe9a8"; ctx.font = "bold 12px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(btn.label + " ×" + charges[btn.id], btn.x + btn.w / 2, btn.y + 22);
    ctx.textAlign = "left";
  }
  ctx.fillStyle = "#9fd8ff"; ctx.font = "12.5px Georgia, serif";
  ctx.fillText(state.message || "", x, SIDE.y + SIDE.h - 14);
}
export function drawBottomBar(ctx, state) {
  panel(ctx, 16, 644, 1248, 60);
  ctx.fillStyle = "#e8e2cf"; ctx.font = "bold 14.5px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText("WASD / ARROWS move · CLICK a corridor to walk there · SHIFT dash (noise!) · C compass · X pick wall · B breadcrumbs · P pause · R restart floor", 30, 670);
  ctx.fillStyle = "#8fa3c8"; ctx.font = "12.5px Georgia, serif";
  ctx.fillText("Wrong turns raise ALERT and burn the clock — dead ends hide gems. Wardens chase your lantern light; break line of sight round a loop. 12 floors, "
    + "32 keys, 43 wardens, 172 traps, 139 gems in all.", 30, 692);
  ctx.fillStyle = "#ffd84d"; ctx.font = "bold 14px Georgia, serif"; ctx.textAlign = "right";
  ctx.fillText(state.phase === "play" ? "▶ RUNNING" : state.phase.toUpperCase(), 1248, 670);
  ctx.textAlign = "left";
}
export function drawExitArrow(ctx, state, cam, t) {
  // Edge arrow toward the exit when it is off-screen: the way out is
  // always findable, the route to it is the game.
  const dx = state.maze.exit.x + 0.5 - state.player.x;
  const dy = state.maze.exit.y + 0.5 - state.player.y;
  const gateX = VIEW.x + (state.maze.exit.x - cam.x) * CELL;
  const gateY = VIEW.y + (state.maze.exit.y - cam.y) * CELL;
  const onScreen = gateX > VIEW.x - CELL && gateX < VIEW.x + VIEW.w
    && gateY > VIEW.y - CELL && gateY < VIEW.y + VIEW.h;
  if (onScreen) return;
  const angle = Math.atan2(dy, dx);
  const cx = 16 + 836 / 2, cy = 76 + 556 / 2;
  const ax = cx + Math.cos(angle) * 372, ay = cy + Math.sin(angle) * 238;
  ctx.save();
  ctx.translate(ax, ay); ctx.rotate(angle);
  ctx.fillStyle = "rgba(13,61,34,.92)";
  ctx.strokeStyle = "#51ff8e"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(26, 0); ctx.lineTo(-14, -15); ctx.lineTo(-6, 0); ctx.lineTo(-14, 15);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "#baffd2"; ctx.font = "bold 12px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("EXIT " + (state.exitDistance >= 0 ? state.exitDistance : "?"), ax, ay + 30);
  ctx.textAlign = "left";
}
