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
      const sparkle = 0.8 + Math.sin(t * 6 + item.x * 2 + item.y) * 0.2;
      ctx.fillStyle = "rgba(18,140,200,.35)";
      ctx.beginPath(); ctx.arc(cx, cy, 15, 0, 7); ctx.fill();
      ctx.fillStyle = "#12b8f2";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 14 * sparkle); ctx.lineTo(cx + 10, cy - 2);
      ctx.lineTo(cx, cy + 15); ctx.lineTo(cx - 10, cy - 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#075a7d"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#dff7ff";
      ctx.beginPath(); ctx.moveTo(cx, cy - 14 * sparkle); ctx.lineTo(cx + 5, cy - 2); ctx.lineTo(cx, cy + 4); ctx.closePath(); ctx.fill();
    } else if (item.kind === "key") {
      const color = KEY_COLORS.find((c) => c.id === item.color) || KEY_COLORS[0];
      // Dark disc behind a fat colour key: matches its door at a glance.
      ctx.fillStyle = "rgba(10,14,28,.88)";
      ctx.beginPath(); ctx.arc(cx, cy - 2, 16, 0, 7); ctx.fill();
      ctx.strokeStyle = color.fill; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy - 2, 16, 0, 7); ctx.stroke();
      ctx.strokeStyle = color.fill; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(cx - 6, cy - 7, 6.5, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 1, cy - 2); ctx.lineTo(cx + 11, cy + 10); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx + 6, cy + 5); ctx.lineTo(cx + 12, cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 10, cy + 9); ctx.lineTo(cx + 16, cy + 4); ctx.stroke();
      ctx.fillStyle = color.dark;
      ctx.fillRect(cx - 22, s.y + CELL - 1, 44, 13);
      ctx.fillStyle = "#ffffff"; ctx.font = "bold 9.5px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText(color.label + " KEY", cx, s.y + CELL + 9);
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
    const up = trap.sprung ? 1 : 0.55 + Math.max(0, Math.sin(t * 2.2 + trap.phase)) * 0.3;
    // Red hazard plate with white spikes: danger reads on parchment.
    ctx.fillStyle = "#c81e3a";
    ctx.fillRect(s.x + 1, s.y + CELL - 12, CELL - 2, 11);
    ctx.strokeStyle = "#5c0a1a"; ctx.lineWidth = 2;
    ctx.strokeRect(s.x + 1, s.y + CELL - 12, CELL - 2, 11);
    ctx.fillStyle = trap.sprung ? "#ffd7de" : "#ffffff";
    for (let i = 0; i < 4; i++) {
      const bx = s.x + 3 + i * 7.5;
      const hgt = 19 * up;
      ctx.beginPath();
      ctx.moveTo(bx, s.y + CELL - 10);
      ctx.lineTo(bx + 3.5, s.y + CELL - 10 - hgt);
      ctx.lineTo(bx + 7, s.y + CELL - 10);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#5c0a1a"; ctx.lineWidth = 1.2; ctx.stroke();
    }
    if (!trap.sprung) {
      ctx.fillStyle = "#c81e3a";
      ctx.beginPath(); ctx.arc(s.x + CELL / 2, s.y + 8, 7, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("!", s.x + CELL / 2, s.y + 12);
    }
  }
}
export function drawSentries(ctx, state, cam, t) {
  for (const s of state.sentries) {
    const pos = cellToScreen(cam, s.x - 0.5, s.y - 0.5);
    if (!inView(pos)) continue;
    const cx = pos.x + CELL / 2, cy = pos.y + CELL / 2;
    // Vision cone: red when it has you, amber while patrolling, edged
    // so its reach is unmistakable over bright corridors.
    ctx.fillStyle = s.seesPlayer ? "rgba(255,40,60,.42)" : "rgba(255,150,30,.34)";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, CELL * 2.7, s.facing - 0.62, s.facing + 0.62);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = s.seesPlayer ? "rgba(200,20,50,.8)" : "rgba(200,110,20,.7)";
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.beginPath(); ctx.ellipse(cx, cy + 16, 15, 5, 0, 0, 7); ctx.fill();
    // Hooded warden cloak: magenta-red, white-rimmed, bigger than a cell.
    ctx.fillStyle = s.mode === "chase" ? "#d81b4a" : "#a4136e";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 20);
    ctx.quadraticCurveTo(cx + 16, cy - 9, cx + 13, cy + 17);
    ctx.lineTo(cx - 13, cy + 17);
    ctx.quadraticCurveTo(cx - 16, cy - 9, cx, cy - 20);
    ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#1c0512";
    ctx.beginPath(); ctx.arc(cx, cy - 9, 8.5, 0, 7); ctx.fill();
    const ex = Math.cos(s.facing) * 3, ey = Math.sin(s.facing) * 2;
    ctx.fillStyle = s.seesPlayer ? "#ff4040" : "#ffd84d";
    ctx.beginPath(); ctx.arc(cx - 3.5 + ex, cy - 9 + ey, 2.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 3.5 + ex, cy - 9 + ey, 2.4, 0, 7); ctx.fill();
    // Warden bell on a staff.
    ctx.strokeStyle = "#5c3a14"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cx + 14, cy + 16); ctx.lineTo(cx + 17, cy - 15); ctx.stroke();
    ctx.fillStyle = "#ffd84d";
    ctx.beginPath(); ctx.arc(cx + 17, cy - 18 + Math.sin(t * 6 + s.id) * 1.5, 5.5, 0, 7); ctx.fill();
    ctx.strokeStyle = "#8a6a10"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#a4133a";
    ctx.fillRect(cx - 16, cy + 18, 32, 15);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 12px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("W" + s.id, cx, cy + 30);
    if (s.seesPlayer) {
      ctx.fillStyle = "#ff2038"; ctx.font = "bold 22px Georgia, serif";
      ctx.fillText("!", cx, cy - 26);
    }
  }
}
export function drawPlayer(ctx, state, cam, t) {
  const p = state.player;
  const pos = cellToScreen(cam, p.x - 0.5, p.y - 0.5);
  const cx = pos.x + CELL / 2, cy = pos.y + CELL / 2;
  const bob = state.moving ? Math.sin(p.walkPhase) * 2.2 : Math.sin(t * 2.4) * 0.8;
  // Bright pulsing ring first: YOU is findable in every frame.
  const ring = 21 + Math.sin(t * 5) * 2;
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy + 2, ring, 0, 7); ctx.stroke();
  ctx.strokeStyle = "#ff9d00"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy + 2, ring, 0, 7); ctx.stroke();
  ctx.fillStyle = "rgba(0,0,0,.4)";
  ctx.beginPath(); ctx.ellipse(cx, cy + 17, 14, 5, 0, 0, 7); ctx.fill();
  // Teal cloak, cream scarf: reads instantly against every wall theme.
  ctx.fillStyle = "#07989c";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 19 + bob);
  ctx.quadraticCurveTo(cx + 15, cy - 7 + bob, cx + 12, cy + 17);
  ctx.lineTo(cx - 12, cy + 17);
  ctx.quadraticCurveTo(cx - 15, cy - 7 + bob, cx, cy - 19 + bob);
  ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(cx, cy - 10 + bob, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#2b1a10";
  ctx.beginPath(); ctx.arc(cx, cy - 13 + bob, 8.5, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#ffd84d";
  ctx.fillRect(cx - 9, cy - 3 + bob, 18, 5);
  // Lantern held toward facing.
  const lx = cx + Math.cos(p.facing) * 17, ly = cy + 5 + Math.sin(p.facing) * 10 + bob;
  const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 17);
  glow.addColorStop(0, "rgba(255,220,140,.8)");
  glow.addColorStop(1, "rgba(255,160,50,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(lx, ly, 17, 0, 7); ctx.fill();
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
  ctx.font = "bold 12px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillStyle = "#0a3d4a";
  ctx.fillRect(cx - 34, cy - 42 + bob, 68, 17);
  ctx.strokeStyle = "#7df0d4"; ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - 34, cy - 42 + bob, 68, 17);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("YOU · " + state.steps, cx, cy - 30 + bob);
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
