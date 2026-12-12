// render-actors.js — the lantern-bearer, sentries with vision cones,
// keys, gems, torches, spike traps and pickup sparkles.
import { CELL, VIEW, cellToScreen } from "./render-maze.js";
import { KEY_COLORS } from "./floor-table.js";

function inView(s) {
  return s.x > VIEW.x - CELL && s.y > VIEW.y - CELL && s.x < VIEW.x + VIEW.w && s.y < VIEW.y + VIEW.h;
}
export function drawItems(ctx, state, cam, t) {
  for (const item of state.items) {
    if (item.taken) continue;
    const s = cellToScreen(cam, item.x, item.y);
    if (!inView(s)) continue;
    const cx = s.x + CELL / 2, cy = s.y + CELL / 2 + Math.sin(t * 3 + item.x) * 2;
    if (item.kind === "gem") {
      const sparkle = 0.75 + Math.sin(t * 6 + item.x * 2 + item.y) * 0.25;
      ctx.fillStyle = "#4dd8ff";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 11 * sparkle); ctx.lineTo(cx + 8, cy - 2);
      ctx.lineTo(cx, cy + 12); ctx.lineTo(cx - 8, cy - 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#dff7ff";
      ctx.beginPath(); ctx.moveTo(cx, cy - 11 * sparkle); ctx.lineTo(cx + 4, cy - 2); ctx.lineTo(cx, cy + 3); ctx.closePath(); ctx.fill();
    } else if (item.kind === "key") {
      const color = KEY_COLORS.find((c) => c.id === item.color) || KEY_COLORS[0];
      ctx.strokeStyle = color.fill; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx - 6, cy - 4, 7, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 1, cy + 1); ctx.lineTo(cx + 12, cy + 12); ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx + 7, cy + 7); ctx.lineTo(cx + 12, cy + 3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 11, cy + 11); ctx.lineTo(cx + 16, cy + 7); ctx.stroke();
      ctx.fillStyle = color.fill; ctx.font = "bold 8px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText(color.label, cx, s.y + CELL - 3);
    } else if (item.kind === "torch") {
      ctx.fillStyle = "#6b4420"; ctx.fillRect(cx - 2.5, cy - 2, 5, 15);
      const flame = 8 + Math.sin(t * 13 + item.x * 3) * 2.4;
      const grad = ctx.createRadialGradient(cx, cy - 8, 1, cx, cy - 8, 30);
      grad.addColorStop(0, "rgba(255,210,110,.95)");
      grad.addColorStop(0.4, "rgba(255,140,40,.55)");
      grad.addColorStop(1, "rgba(255,100,20,0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy - 8, 30, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffd76b";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 8 - flame); ctx.quadraticCurveTo(cx + 6, cy - 4, cx, cy + 1);
      ctx.quadraticCurveTo(cx - 6, cy - 4, cx, cy - 8 - flame); ctx.fill();
    } else if (item.kind === "heart") {
      ctx.fillStyle = "#ff5d73";
      ctx.beginPath();
      ctx.moveTo(cx, cy + 11);
      ctx.bezierCurveTo(cx - 16, cy - 2, cx - 8, cy - 14, cx, cy - 5);
      ctx.bezierCurveTo(cx + 8, cy - 14, cx + 16, cy - 2, cx, cy + 11);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.75)";
      ctx.beginPath(); ctx.arc(cx - 5, cy - 6, 3, 0, 7); ctx.fill();
    } else if (item.kind === "oil") {
      ctx.fillStyle = "#2e7d5b"; ctx.fillRect(cx - 6, cy - 8, 12, 19);
      ctx.fillStyle = "#ffd84d"; ctx.fillRect(cx - 3, cy - 13, 6, 6);
      ctx.fillStyle = "#eafff2"; ctx.font = "bold 8px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("OIL", cx, cy + 6);
    } else if (item.kind === "compass") {
      ctx.fillStyle = "#12324a"; ctx.beginPath(); ctx.arc(cx, cy, 12, 0, 7); ctx.fill();
      ctx.strokeStyle = "#6bf3ff"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, 12, 0, 7); ctx.stroke();
      ctx.fillStyle = "#ff5d73";
      ctx.beginPath(); ctx.moveTo(cx, cy - 10); ctx.lineTo(cx + 4, cy); ctx.lineTo(cx - 4, cy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#e8fbff";
      ctx.beginPath(); ctx.moveTo(cx, cy + 10); ctx.lineTo(cx + 4, cy); ctx.lineTo(cx - 4, cy); ctx.closePath(); ctx.fill();
    } else if (item.kind === "pick") {
      ctx.strokeStyle = "#cfd8e6"; ctx.lineWidth = 4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(cx - 12, cy - 8); ctx.quadraticCurveTo(cx, cy - 16, cx + 12, cy - 6); ctx.stroke();
      ctx.strokeStyle = "#8a5c2e";
      ctx.beginPath(); ctx.moveTo(cx, cy - 11); ctx.lineTo(cx - 3, cy + 13); ctx.stroke();
    }
  }
}
export function drawTraps(ctx, state, cam, t) {
  for (const trap of state.traps) {
    const s = cellToScreen(cam, trap.x, trap.y);
    if (!inView(s)) continue;
    const up = trap.sprung ? 1 : 0.35 + Math.max(0, Math.sin(t * 2.2 + trap.phase)) * 0.3;
    ctx.fillStyle = "#1a0f14";
    ctx.fillRect(s.x + 4, s.y + CELL - 10, CELL - 8, 6);
    ctx.fillStyle = trap.sprung ? "#ff8a9a" : "#b8c4d8";
    for (let i = 0; i < 4; i++) {
      const bx = s.x + 7 + i * 8;
      const hgt = 15 * up;
      ctx.beginPath();
      ctx.moveTo(bx, s.y + CELL - 8);
      ctx.lineTo(bx + 3.5, s.y + CELL - 8 - hgt);
      ctx.lineTo(bx + 7, s.y + CELL - 8);
      ctx.closePath(); ctx.fill();
    }
    if (!trap.sprung) {
      ctx.fillStyle = "rgba(255,93,115,.85)";
      ctx.font = "bold 9px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("!", s.x + CELL / 2, s.y + 12);
    }
  }
}
export function drawSentries(ctx, state, cam, t) {
  for (const s of state.sentries) {
    const pos = cellToScreen(cam, s.x - 0.5, s.y - 0.5);
    if (!inView(pos)) continue;
    const cx = pos.x + CELL / 2, cy = pos.y + CELL / 2;
    // Vision cone: red when it has you, amber while patrolling.
    ctx.fillStyle = s.seesPlayer ? "rgba(255,60,60,.38)" : "rgba(255,170,60,.24)";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, CELL * 2.6, s.facing - 0.62, s.facing + 0.62);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.beginPath(); ctx.ellipse(cx, cy + 14, 13, 5, 0, 0, 7); ctx.fill();
    // Hooded warden cloak.
    ctx.fillStyle = s.mode === "chase" ? "#7d1f2e" : "#4a2140";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 17);
    ctx.quadraticCurveTo(cx + 14, cy - 8, cx + 11, cy + 15);
    ctx.lineTo(cx - 11, cy + 15);
    ctx.quadraticCurveTo(cx - 14, cy - 8, cx, cy - 17);
    ctx.fill();
    ctx.strokeStyle = "#ff8a5c"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#140a18";
    ctx.beginPath(); ctx.arc(cx, cy - 8, 7.5, 0, 7); ctx.fill();
    const ex = Math.cos(s.facing) * 3, ey = Math.sin(s.facing) * 2;
    ctx.fillStyle = s.seesPlayer ? "#ff4040" : "#ffd84d";
    ctx.beginPath(); ctx.arc(cx - 3 + ex, cy - 8 + ey, 2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 3 + ex, cy - 8 + ey, 2, 0, 7); ctx.fill();
    // Warden bell on a staff.
    ctx.strokeStyle = "#8a5c2e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx + 12, cy + 14); ctx.lineTo(cx + 15, cy - 14); ctx.stroke();
    ctx.fillStyle = "#ffd84d";
    ctx.beginPath(); ctx.arc(cx + 15, cy - 16 + Math.sin(t * 6 + s.id) * 1.5, 4.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 10px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("W" + s.id, cx, cy + 27);
    if (s.seesPlayer) {
      ctx.fillStyle = "#ff4040"; ctx.font = "bold 17px Georgia, serif";
      ctx.fillText("!", cx, cy - 24);
    }
  }
}
export function drawPlayer(ctx, state, cam, t) {
  const p = state.player;
  const pos = cellToScreen(cam, p.x - 0.5, p.y - 0.5);
  const cx = pos.x + CELL / 2, cy = pos.y + CELL / 2;
  const bob = state.moving ? Math.sin(p.walkPhase) * 2.2 : Math.sin(t * 2.4) * 0.8;
  ctx.fillStyle = "rgba(0,0,0,.5)";
  ctx.beginPath(); ctx.ellipse(cx, cy + 15, 13, 5, 0, 0, 7); ctx.fill();
  // Teal cloak, cream scarf: reads instantly against every wall theme.
  ctx.fillStyle = "#0f7a7d";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 16 + bob);
  ctx.quadraticCurveTo(cx + 13, cy - 6 + bob, cx + 10, cy + 15);
  ctx.lineTo(cx - 10, cy + 15);
  ctx.quadraticCurveTo(cx - 13, cy - 6 + bob, cx, cy - 16 + bob);
  ctx.fill();
  ctx.strokeStyle = "#7df0d4"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(cx, cy - 9 + bob, 7.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#2b1a10";
  ctx.beginPath(); ctx.arc(cx, cy - 12 + bob, 7.5, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#ffd84d";
  ctx.fillRect(cx - 8, cy - 3 + bob, 16, 4.5);
  // Lantern held toward facing.
  const lx = cx + Math.cos(p.facing) * 16, ly = cy + 4 + Math.sin(p.facing) * 10 + bob;
  const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 26);
  glow.addColorStop(0, "rgba(255,220,140,.95)");
  glow.addColorStop(1, "rgba(255,160,50,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(lx, ly, 26, 0, 7); ctx.fill();
  ctx.fillStyle = "#3a2a16"; ctx.fillRect(lx - 5, ly - 7, 10, 14);
  ctx.fillStyle = "#ffe9a8"; ctx.fillRect(lx - 3, ly - 4, 6, 8);
  ctx.strokeStyle = "#ffb84d"; ctx.lineWidth = 1.6; ctx.strokeRect(lx - 5, ly - 7, 10, 14);
  // Direction tick + name plate.
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(p.facing) * 22, cy + Math.sin(p.facing) * 22);
  ctx.lineTo(cx + Math.cos(p.facing + 2.5) * 13, cy + Math.sin(p.facing + 2.5) * 13);
  ctx.lineTo(cx + Math.cos(p.facing - 2.5) * 13, cy + Math.sin(p.facing - 2.5) * 13);
  ctx.closePath(); ctx.fill();
  ctx.font = "bold 10px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(5,8,15,.75)";
  ctx.fillRect(cx - 26, cy - 34 + bob, 52, 13);
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText("YOU · " + state.steps, cx, cy - 24 + bob);
}
export function drawParticles(ctx, state, cam) {
  for (const pt of state.particles) {
    const s = cellToScreen(cam, pt.x - 0.5, pt.y - 0.5);
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(s.x + CELL / 2, s.y + CELL / 2, pt.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
export function spawnBurst(state, x, y, color, n) {
  for (let i = 0; i < (n || 14); i++) {
    const a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 1.8;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.7,
      life: 0.55 + Math.random() * 0.4, maxLife: 0.95,
      size: 2 + Math.random() * 3, color,
    });
  }
}
