// hud.js — the always-on run counters: sunset countdown, Sun
// Shards gathered, steps taken and score across the top; the
// filling map, dash meter, gate status and legend down the side.
// A run that is timed and counted, readable at a glance.

import { dashMeter } from "./player.js";
import { drawMinimap, exploredShare, roundRect } from "./minimap.js";

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const HUD_H = 94;
export const MAZE_BOX = { x: 14, y: HUD_H + 10, w: 916, h: VIEW_H - HUD_H - 24 };
export const SIDE_BOX = { x: 944, y: HUD_H + 10, w: 322, h: VIEW_H - HUD_H - 24 };

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

function pill(ctx, x, y, w, label, value, fill, textColor) {
  roundRect(ctx, x, y, w, 62, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "rgba(122,82,0,0.55)";
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = textColor;
  ctx.font = "800 13px Trebuchet MS, sans-serif";
  ctx.fillText(label, x + w / 2, y + 20);
  ctx.font = "900 30px Trebuchet MS, sans-serif";
  ctx.fillText(value, x + w / 2, y + 52);
}

export function drawHud(ctx, game, now) {
  // Sunlit header band with glasshouse arches.
  const grad = ctx.createLinearGradient(0, 0, 0, HUD_H);
  grad.addColorStop(0, "#ffe9a8");
  grad.addColorStop(1, "#ffd873");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.strokeStyle = "rgba(185,138,62,0.5)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(90 + i * 150, HUD_H + 30, 78, Math.PI, 0);
    ctx.stroke();
  }
  // Sun badge + title.
  ctx.beginPath();
  ctx.arc(46, 47, 30, 0, Math.PI * 2);
  ctx.fillStyle = "#ffb300";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#e07b00";
  ctx.stroke();
  ctx.fillStyle = "#7a3c00";
  ctx.font = "900 30px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("☀", 46, 58);
  ctx.textAlign = "left";
  ctx.fillStyle = "#5d3a00";
  ctx.font = "900 34px Trebuchet MS, sans-serif";
  ctx.fillText("SOLARIUM", 88, 44);
  ctx.font = "800 17px Trebuchet MS, sans-serif";
  ctx.fillStyle = "#8a5a1e";
  ctx.fillText(game.level.name, 90, 72);

  const taken = game.shards.filter((s) => s.taken).length;
  const urgent = game.timeLeft <= 15 && game.screen === "playing";
  const blink = urgent && Math.floor(now * 3) % 2 === 0;
  pill(ctx, 470, 16, 150, "SUNSET IN", formatTime(game.timeLeft),
    blink ? "#ff6b4a" : "#fff8e2", blink ? "#ffffff" : "#7a3c00");
  pill(ctx, 634, 16, 160, "◆ SUN SHARDS", taken + " / " + game.shards.length,
    game.gateOpen ? "#ffe082" : "#fff8e2", "#7a3c00");
  pill(ctx, 808, 16, 130, "STEPS", String(game.player.steps), "#fff8e2", "#274d1d");
  pill(ctx, 952, 16, 140, "★ SCORE", String(game.score), "#fff8e2", "#7a3c00");
  pill(ctx, 1106, 16, 156, "MAP FILLED", Math.round(exploredShare(game) * 100) + "%",
    "#e8f7d8", "#274d1d");
}

export function drawSidePanel(ctx, game, now) {
  const b = SIDE_BOX;
  roundRect(ctx, b.x, b.y, b.w, b.h, 18);
  ctx.fillStyle = "rgba(255,250,230,0.94)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#b98a3e";
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#5d3a00";
  ctx.font = "900 21px Trebuchet MS, sans-serif";
  ctx.fillText("MAP — fills as you explore", b.x + b.w / 2, b.y + 32);

  drawMinimap(ctx, game, { x: b.x + 14, y: b.y + 44, w: b.w - 28, h: 252 }, now);

  // Gate status banner: the goal, always in words.
  const remaining = game.shards.filter((s) => !s.taken).length;
  const bannerY = b.y + 308;
  roundRect(ctx, b.x + 14, bannerY, b.w - 28, 52, 14);
  ctx.fillStyle = game.gateOpen ? "#ffb300" : "#e9dfc4";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#8a5a00";
  ctx.stroke();
  ctx.fillStyle = "#5d3a00";
  ctx.font = "900 18px Trebuchet MS, sans-serif";
  ctx.fillText(
    game.gateOpen ? "★ GOLDEN GATE OPEN — GO! ★" : "🔒 Gate locked · " + remaining + " shard" + (remaining === 1 ? "" : "s") + " left",
    b.x + b.w / 2, bannerY + 34
  );

  // Dash meter.
  const dashY = bannerY + 66;
  ctx.textAlign = "left";
  ctx.fillStyle = "#274d1d";
  ctx.font = "900 17px Trebuchet MS, sans-serif";
  ctx.fillText("DASH  (Shift / Space)", b.x + 16, dashY + 16);
  roundRect(ctx, b.x + 16, dashY + 24, b.w - 32, 20, 10);
  ctx.fillStyle = "#e3d9bd";
  ctx.fill();
  const meter = dashMeter(game.player);
  if (meter > 0.02) {
    roundRect(ctx, b.x + 16, dashY + 24, (b.w - 32) * meter, 20, 10);
    ctx.fillStyle = meter >= 1 ? "#19b5a6" : "#8fd8d0";
    ctx.fill();
  }
  ctx.strokeStyle = "#7fae4c";
  ctx.lineWidth = 2;
  roundRect(ctx, b.x + 16, dashY + 24, b.w - 32, 20, 10);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 14px Trebuchet MS, sans-serif";
  if (meter >= 1) ctx.fillText("READY!", b.x + b.w / 2, dashY + 39);

  // Legend: every named mechanic, visible on screen.
  const legendY = dashY + 62;
  ctx.textAlign = "left";
  ctx.fillStyle = "#5d3a00";
  ctx.font = "800 16.5px Trebuchet MS, sans-serif";
  const lines = [
    ["◆", "#e07b00", "Sun Shard — unlocks the gate"],
    ["●", "#8a5a1e", "Golden Seed — +250, risky detour"],
    ["💦", "#1e88c7", "Sprinkler — sprays a path shut"],
    ["🐝", "#b8860b", "Wasp — sting: −5s + knocked back"],
    ["★", "#c9a227", "Golden Gate — the way out"],
  ];
  lines.forEach((line, i) => {
    ctx.fillStyle = line[1];
    ctx.font = "900 17px Trebuchet MS, sans-serif";
    ctx.fillText(line[0], b.x + 18, legendY + i * 25);
    ctx.fillStyle = "#4a3a14";
    ctx.font = "700 15px Trebuchet MS, sans-serif";
    ctx.fillText(line[2], b.x + 46, legendY + i * 25);
  });

  ctx.fillStyle = "#6b5a2e";
  ctx.font = "700 14.5px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("WASD / arrows move · click a path", b.x + b.w / 2, legendY + 140);
  ctx.fillText("to walk there · P pause", b.x + b.w / 2, legendY + 161);
}
