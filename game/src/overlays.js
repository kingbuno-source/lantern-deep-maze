// overlays.js — menu, pause, floor-clear star card, game over and the
// dawn victory. Panels sit over live gameplay, never instead of it.
import { fmtTime } from "./hud-panels.js";
import { exploredPercent } from "./fog-map.js";

function card(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(7,11,22,.88)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#ffd84d"; ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = "rgba(255,216,120,.3)"; ctx.lineWidth = 1;
  ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
}
export function starRating(state) {
  let stars = 1;
  if (state.elapsed <= state.spec.par * 1.6) stars++;
  if (state.elapsed <= state.spec.par && state.gemsFound >= Math.ceil(state.spec.gems / 2)) stars++;
  return Math.min(3, stars);
}
export function drawMenu(ctx, state, t) {
  card(ctx, 190, 150, 560, 420);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd84d"; ctx.font = "bold 52px Georgia, serif";
  ctx.fillText("LANTERN DEEP", 470, 222);
  ctx.fillStyle = "#9fd8ff"; ctx.font = "bold 17px Georgia, serif";
  ctx.fillText("TWELVE FLOORS · ONE LANTERN · EVERY STEP COUNTED", 470, 252);
  ctx.fillStyle = "#e8e2cf"; ctx.font = "16.5px Georgia, serif";
  const lines = [
    "Descend 12 mazes from 17×13 to 39×25. Find colour keys,",
    "open locked doors, dodge 43 wardens and 172 spike traps,",
    "gather 139 gems from the dead ends, and keep the lantern lit.",
    "The map fills as you go. The clock and your steps never stop.",
    "",
    "WASD / arrows move · click walks a route · Shift dashes",
    "C compass · X wall pick · B breadcrumbs · P pause",
  ];
  lines.forEach((line, i) => ctx.fillText(line, 470, 292 + i * 26));
  const blink = Math.sin(t * 4) > -0.2;
  ctx.fillStyle = blink ? "#51ff8e" : "#2e7d5b";
  ctx.font = "bold 23px Georgia, serif";
  ctx.fillText("PRESS ENTER OR CLICK TO DESCEND", 470, 522);
  ctx.fillStyle = "#8fa3c8"; ctx.font = "13px Georgia, serif";
  ctx.fillText("Floor 1: " + state.spec.name + " · par " + fmtTime(state.spec.par)
    + " · clock " + fmtTime(state.spec.clock), 470, 550);
  ctx.textAlign = "left";
}
export function drawPause(ctx) {
  card(ctx, 300, 250, 340, 170);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd84d"; ctx.font = "bold 40px Georgia, serif";
  ctx.fillText("PAUSED", 470, 318);
  ctx.fillStyle = "#e8e2cf"; ctx.font = "16px Georgia, serif";
  ctx.fillText("The wardens wait. The clock does not forgive.", 470, 350);
  ctx.fillStyle = "#51ff8e"; ctx.font = "bold 17px Georgia, serif";
  ctx.fillText("P OR ENTER TO RESUME", 470, 390);
  ctx.textAlign = "left";
}
export function drawFloorClear(ctx, state) {
  const stars = starRating(state);
  card(ctx, 235, 182, 470, 356);
  ctx.textAlign = "center";
  ctx.fillStyle = "#51ff8e"; ctx.font = "bold 42px Georgia, serif";
  ctx.fillText("FLOOR " + state.floor + " CLEAR!", 470, 232);
  ctx.font = "44px Georgia, serif";
  ctx.fillStyle = "#ffd84d";
  ctx.fillText("★".repeat(stars) + "☆".repeat(3 - stars), 470, 284);
  ctx.fillStyle = "#e8e2cf"; ctx.font = "17px Georgia, serif";
  const rows = [
    "Time " + fmtTime(state.elapsed) + "  ·  par " + fmtTime(state.spec.par)
      + "  ·  clock left " + fmtTime(state.clock),
    "Steps this floor " + state.floorSteps + "  ·  run total " + state.steps,
    "Gems " + state.gemsFound + "/" + state.spec.gems
      + "  ·  map " + exploredPercent(state.fog) + "% explored",
    "Wrong turns " + state.wrongTurns + "  ·  doors " + state.doorsOpened
      + "/" + state.spec.keys + "  ·  walls picked " + state.wallsBroken,
    "Score " + state.score.toLocaleString("en-US") + "  ·  lives " + state.lives + "/5",
  ];
  rows.forEach((row, i) => ctx.fillText(row, 470, 328 + i * 30));
  ctx.fillStyle = "#51ff8e"; ctx.font = "bold 20px Georgia, serif";
  ctx.fillText(state.floor >= 12 ? "ENTER — THROUGH THE DAWN DOOR" : "ENTER — DESCEND TO FLOOR " + (state.floor + 1), 470, 518);
  ctx.textAlign = "left";
}
export function drawGameOver(ctx, state) {
  card(ctx, 215, 180, 510, 350);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ff5d73"; ctx.font = "bold 46px Georgia, serif";
  ctx.fillText("THE LANTERN DIES", 470, 252);
  ctx.fillStyle = "#e8e2cf"; ctx.font = "17px Georgia, serif";
  const rows = [
    "You reached floor " + state.floor + "/12 — " + state.spec.name,
    "Score " + state.score.toLocaleString("en-US") + " · steps " + state.steps
      + " · time " + fmtTime(state.totalElapsed),
    "Gems " + state.totalGems + " · wrong turns " + state.totalWrongTurns
      + " · stars banked " + state.totalStars + "/36",
  ];
  rows.forEach((row, i) => ctx.fillText(row, 470, 302 + i * 32));
  ctx.fillStyle = "#51ff8e"; ctx.font = "bold 20px Georgia, serif";
  ctx.fillText("ENTER — LIGHT IT AGAIN", 470, 452);
  ctx.textAlign = "left";
}
export function drawVictory(ctx, state) {
  card(ctx, 190, 158, 560, 396);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd84d"; ctx.font = "bold 44px Georgia, serif";
  ctx.fillText("☀ THE DAWN DOOR ☀", 470, 230);
  ctx.fillStyle = "#baffd2"; ctx.font = "bold 18px Georgia, serif";
  ctx.fillText("ALL 12 FLOORS CROSSED — THE MAZE LETS YOU GO", 470, 264);
  ctx.fillStyle = "#e8e2cf"; ctx.font = "17.5px Georgia, serif";
  const rows = [
    "Final score " + state.score.toLocaleString("en-US"),
    "Total time " + fmtTime(state.totalElapsed) + " · total steps " + state.steps,
    "Gems " + state.totalGems + "/139 · stars " + state.totalStars + "/36",
    "Wrong turns " + state.totalWrongTurns + " · walls picked " + state.totalWallsBroken,
    "Lives left " + state.lives + "/5",
  ];
  rows.forEach((row, i) => ctx.fillText(row, 470, 308 + i * 31));
  ctx.fillStyle = "#51ff8e"; ctx.font = "bold 20px Georgia, serif";
  ctx.fillText("ENTER — DESCEND AGAIN, FASTER", 470, 506);
  ctx.textAlign = "left";
}
