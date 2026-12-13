// render.js — draws the sunlit glasshouse: vivid hedge walls with
// flowers, cream stone paths, the chained golden gate, sprinklers
// mid-spray, patrol wasps and the apprentice in a straw sun hat.
// Bright on purpose — the exit stays findable at thumbnail size.

import { PATH, tileKey } from "./maze-generator.js";
import { sprinklerState, waspPosition } from "./hazards.js";
import { tileHash } from "./rng.js";
import { roundRect } from "./minimap.js";
import { HUD_H, MAZE_BOX, VIEW_H, VIEW_W, drawHud, drawSidePanel, formatTime } from "./hud.js";
import { LEVELS } from "./levels.js";

export function mazeGeometry(game) {
  const maze = game.maze;
  const tile = Math.floor(Math.min(MAZE_BOX.w / maze.width, MAZE_BOX.h / maze.height));
  const w = tile * maze.width;
  const h = tile * maze.height;
  return {
    tile,
    ox: MAZE_BOX.x + Math.floor((MAZE_BOX.w - w) / 2),
    oy: MAZE_BOX.y + Math.floor((MAZE_BOX.h - h) / 2),
    w, h,
  };
}

export function tileAtPixel(game, px, py) {
  const g = mazeGeometry(game);
  const x = Math.floor((px - g.ox) / g.tile);
  const y = Math.floor((py - g.oy) / g.tile);
  if (x < 0 || y < 0 || x >= game.maze.width || y >= game.maze.height) return null;
  return { x, y };
}

function drawBackdrop(ctx, now) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, "#cdeffb");
  sky.addColorStop(0.45, "#fdf3d0");
  sky.addColorStop(1, "#f6dfa8");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun rays fanning from the top-right glass.
  ctx.save();
  ctx.globalAlpha = 0.13;
  ctx.fillStyle = "#ffb300";
  for (let i = 0; i < 7; i++) {
    const a = 2.25 + i * 0.16 + Math.sin(now * 0.25) * 0.01;
    ctx.beginPath();
    ctx.moveTo(VIEW_W - 60, -40);
    ctx.lineTo(VIEW_W - 60 + Math.cos(a) * 1500, -40 + Math.sin(a) * 1500);
    ctx.lineTo(VIEW_W - 60 + Math.cos(a + 0.07) * 1500, -40 + Math.sin(a + 0.07) * 1500);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Glasshouse arch ribs.
  ctx.strokeStyle = "rgba(90,140,160,0.35)";
  ctx.lineWidth = 5;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(160 + i * 260, VIEW_H + 180, 330, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
}

function drawStonePath(ctx, game, g, x, y) {
  const px = g.ox + x * g.tile;
  const py = g.oy + y * g.tile;
  const seen = game.explored.has(tileKey(x, y));
  ctx.fillStyle = seen ? "#fff6da" : "#e8d9b4";
  ctx.fillRect(px, py, g.tile, g.tile);
  ctx.strokeStyle = seen ? "rgba(185,150,90,0.35)" : "rgba(160,130,80,0.3)";
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, g.tile - 1, g.tile - 1);
  // Stone flecks, stable per tile.
  ctx.fillStyle = "rgba(190,155,95,0.5)";
  const h1 = tileHash(x, y, 3);
  const h2 = tileHash(x, y, 4);
  ctx.beginPath();
  ctx.arc(px + g.tile * (0.25 + h1 * 0.5), py + g.tile * (0.25 + h2 * 0.5), Math.max(1.4, g.tile * 0.05), 0, Math.PI * 2);
  ctx.fill();
}

const FLOWER_COLORS = ["#ff5d8f", "#ffd34d", "#ffffff", "#ff8a3d", "#c77dff"];

function drawHedge(ctx, game, g, x, y, now) {
  const px = g.ox + x * g.tile;
  const py = g.oy + y * g.tile;
  const seen = game.explored.has(tileKey(x, y));
  const sway = Math.sin(now * 1.6 + x * 0.7 + y * 0.5) * g.tile * 0.012;
  // Leafy body: two overlapping rounded blobs.
  ctx.fillStyle = seen ? "#2f7d32" : "#3d7a44";
  roundRect(ctx, px + 1, py + 1, g.tile - 2, g.tile - 2, g.tile * 0.32);
  ctx.fill();
  ctx.fillStyle = seen ? "#43a047" : "#4c8a52";
  ctx.beginPath();
  ctx.arc(px + g.tile * 0.38 + sway, py + g.tile * 0.4, g.tile * 0.34, 0, Math.PI * 2);
  ctx.arc(px + g.tile * 0.66 - sway, py + g.tile * 0.62, g.tile * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = seen ? "#66bb4a" : "#63995e";
  ctx.beginPath();
  ctx.arc(px + g.tile * 0.42 + sway, py + g.tile * 0.34, g.tile * 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Flowers sprinkled through the hedge.
  const h = tileHash(x, y, 7);
  if (h > 0.45) {
    const fx = px + g.tile * (0.25 + tileHash(x, y, 8) * 0.5);
    const fy = py + g.tile * (0.25 + tileHash(x, y, 9) * 0.5);
    ctx.fillStyle = FLOWER_COLORS[Math.floor(h * 97) % FLOWER_COLORS.length];
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * g.tile * 0.07, fy + Math.sin(a) * g.tile * 0.07, g.tile * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ffec8b";
    ctx.beginPath();
    ctx.arc(fx, fy, g.tile * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  // A terracotta pot here and there.
  if (tileHash(x, y, 11) > 0.93) {
    ctx.fillStyle = "#c96f3b";
    ctx.beginPath();
    ctx.moveTo(px + g.tile * 0.34, py + g.tile * 0.58);
    ctx.lineTo(px + g.tile * 0.66, py + g.tile * 0.58);
    ctx.lineTo(px + g.tile * 0.6, py + g.tile * 0.86);
    ctx.lineTo(px + g.tile * 0.4, py + g.tile * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#a8542a";
    ctx.fillRect(px + g.tile * 0.31, py + g.tile * 0.5, g.tile * 0.38, g.tile * 0.1);
  }
}

function drawGoldenGate(ctx, game, g, now) {
  const exit = game.maze.exit;
  const cx = g.ox + (exit.x + 0.5) * g.tile;
  const baseY = g.oy + (exit.y + 1) * g.tile;
  const w = g.tile * 1.7;
  const h = g.tile * 2.1;
  ctx.save();
  if (game.gateOpen) {
    // Beams of light pouring through the open gate.
    const beam = ctx.createRadialGradient(cx, baseY - h * 0.5, 4, cx, baseY - h * 0.5, g.tile * 3.2);
    beam.addColorStop(0, "rgba(255,220,90,0.85)");
    beam.addColorStop(1, "rgba(255,220,90,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.arc(cx, baseY - h * 0.5, g.tile * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.5 + Math.sin(now * 4) * 0.15;
    ctx.fillStyle = "#ffe082";
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx, baseY - h * 0.55);
      ctx.lineTo(cx + i * g.tile * 1.15 - g.tile * 0.22, baseY + g.tile * 0.4);
      ctx.lineTo(cx + i * g.tile * 1.15 + g.tile * 0.22, baseY + g.tile * 0.4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Arch pillars and lintel.
  ctx.fillStyle = "#e6a817";
  roundRect(ctx, cx - w / 2, baseY - h, g.tile * 0.34, h, 6);
  ctx.fill();
  roundRect(ctx, cx + w / 2 - g.tile * 0.34, baseY - h, g.tile * 0.34, h, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, baseY - h + g.tile * 0.2, w / 2, Math.PI, 0);
  ctx.lineWidth = g.tile * 0.3;
  ctx.strokeStyle = "#f2b705";
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#8a5a00";
  ctx.beginPath();
  ctx.arc(cx, baseY - h + g.tile * 0.2, w / 2 + g.tile * 0.15, Math.PI, 0);
  ctx.stroke();
  // Doorway glow or chained doors.
  const doorW = w - g.tile * 0.68;
  const doorH = h - g.tile * 0.25;
  if (game.gateOpen) {
    const glow = ctx.createLinearGradient(0, baseY - doorH, 0, baseY);
    glow.addColorStop(0, "#fff7cc");
    glow.addColorStop(1, "#ffd34d");
    ctx.fillStyle = glow;
    ctx.fillRect(cx - doorW / 2, baseY - doorH, doorW, doorH);
  } else {
    ctx.fillStyle = "#8a5a1e";
    ctx.fillRect(cx - doorW / 2, baseY - doorH, doorW / 2 - 2, doorH);
    ctx.fillRect(cx + 2, baseY - doorH, doorW / 2 - 2, doorH);
    ctx.strokeStyle = "rgba(60,35,0,0.6)";
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      const yy = baseY - doorH + (doorH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(cx - doorW / 2, yy);
      ctx.lineTo(cx + doorW / 2, yy);
      ctx.stroke();
    }
    // Heavy chain + padlock across the doors.
    ctx.strokeStyle = "#4a4a55";
    ctx.lineWidth = Math.max(3, g.tile * 0.12);
    ctx.beginPath();
    ctx.moveTo(cx - doorW / 2, baseY - doorH * 0.72);
    ctx.quadraticCurveTo(cx, baseY - doorH * 0.5, cx + doorW / 2, baseY - doorH * 0.72);
    ctx.stroke();
    ctx.fillStyle = "#5a5a66";
    roundRect(ctx, cx - g.tile * 0.24, baseY - doorH * 0.62, g.tile * 0.48, g.tile * 0.42, 5);
    ctx.fill();
    ctx.strokeStyle = "#33333d";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, baseY - doorH * 0.62, g.tile * 0.17, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#ffd34d";
    ctx.beginPath();
    ctx.arc(cx, baseY - doorH * 0.45, g.tile * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  // EXIT sign — the way out, named in lights.
  const signW = g.tile * 1.9;
  const signY = Math.max(g.oy + 2, baseY - h - g.tile * 0.62);
  roundRect(ctx, cx - signW / 2, signY, signW, g.tile * 0.58, 8);
  ctx.fillStyle = game.gateOpen ? "#ffb300" : "#7a5200";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#5d3a00";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 " + Math.max(13, g.tile * 0.42) + "px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(game.gateOpen ? "★ EXIT ★" : "🔒 EXIT", cx, signY + g.tile * 0.44);
  ctx.restore();
}

function drawShard(ctx, g, shard, now) {
  const cx = g.ox + (shard.x + 0.5) * g.tile;
  const cy = g.oy + (shard.y + 0.5) * g.tile + Math.sin(now * 3 + shard.x) * g.tile * 0.06;
  const r = g.tile * 0.34;
  const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, g.tile * 0.85);
  halo.addColorStop(0, "rgba(255,190,40,0.75)");
  halo.addColorStop(1, "rgba(255,190,40,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, g.tile * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.68, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.68, cy);
  ctx.closePath();
  ctx.fillStyle = "#ffb300";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#8a5a00";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r);
  ctx.moveTo(cx - r * 0.68, cy);
  ctx.lineTo(cx + r * 0.68, cy);
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 1.8;
  ctx.stroke();
}

function drawSeed(ctx, g, seed, now) {
  const cx = g.ox + (seed.x + 0.5) * g.tile;
  const cy = g.oy + (seed.y + 0.58) * g.tile;
  const r = g.tile * 0.26;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.78, r, 0.4, 0, Math.PI * 2);
  ctx.fillStyle = "#b57a28";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#6e4510";
  ctx.stroke();
  // Sprout on top.
  ctx.strokeStyle = "#2e7d32";
  ctx.lineWidth = Math.max(2, g.tile * 0.06);
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.8);
  ctx.quadraticCurveTo(cx + r * 0.2, cy - r * 1.5, cx + r * 0.75, cy - r * 1.55);
  ctx.moveTo(cx, cy - r * 0.8);
  ctx.quadraticCurveTo(cx - r * 0.35, cy - r * 1.4, cx - r * 0.85, cy - r * 1.3);
  ctx.stroke();
  ctx.fillStyle = "#43a047";
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.8, cy - r * 1.55, r * 0.42, r * 0.22, -0.5, 0, Math.PI * 2);
  ctx.ellipse(cx - r * 0.9, cy - r * 1.3, r * 0.42, r * 0.22, 0.5, 0, Math.PI * 2);
  ctx.fill();
  if (Math.sin(now * 2.4 + seed.y) > 0.55) {
    ctx.fillStyle = "#fff3b0";
    ctx.font = "900 " + Math.max(11, g.tile * 0.4) + "px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✦", cx + r, cy - r * 1.2);
  }
}

function drawSprinkler(ctx, g, sprinkler, now) {
  const headX = g.ox + (sprinkler.mount.x + 0.5) * g.tile;
  const headY = g.oy + (sprinkler.mount.y + 0.5) * g.tile;
  const tileX = g.ox + (sprinkler.sprayTile.x + 0.5) * g.tile;
  const tileY = g.oy + (sprinkler.sprayTile.y + 0.5) * g.tile;
  const state = sprinklerState(sprinkler, now);

  if (state.spraying) {
    // The shut tile: a sheet of water with splashes.
    ctx.fillStyle = "rgba(64,164,224,0.4)";
    roundRect(ctx, g.ox + sprinkler.sprayTile.x * g.tile + 2, g.oy + sprinkler.sprayTile.y * g.tile + 2, g.tile - 4, g.tile - 4, 8);
    ctx.fill();
    ctx.strokeStyle = "rgba(30,136,199,0.9)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 5; i++) {
      const px = g.ox + sprinkler.sprayTile.x * g.tile + g.tile * (0.18 + i * 0.16);
      const base = g.oy + (sprinkler.sprayTile.y + 1) * g.tile - 3;
      const top = base - g.tile * (0.4 + 0.3 * Math.abs(Math.sin(now * 9 + i * 1.7)));
      ctx.beginPath();
      ctx.moveTo(px, base);
      ctx.lineTo(px, top);
      ctx.stroke();
    }
    // Arcing jet from the brass head to the tile.
    ctx.strokeStyle = "rgba(80,180,240,0.85)";
    ctx.lineWidth = Math.max(2.5, g.tile * 0.09);
    ctx.setLineDash([g.tile * 0.22, g.tile * 0.16]);
    ctx.lineDashOffset = -now * g.tile * 2.2;
    ctx.beginPath();
    ctx.moveTo(headX, headY);
    ctx.quadraticCurveTo((headX + tileX) / 2, Math.min(headY, tileY) - g.tile * 0.75, tileX, tileY);
    ctx.stroke();
    ctx.setLineDash([]);
    // Droplets.
    ctx.fillStyle = "rgba(120,200,250,0.95)";
    for (let i = 0; i < 9; i++) {
      const t = ((now * 1.7 + i / 9) % 1);
      const dx = headX + (tileX - headX) * t;
      const dy = headY + (tileY - headY) * t - Math.sin(t * Math.PI) * g.tile * 0.62;
      ctx.beginPath();
      ctx.arc(dx, dy, Math.max(1.8, g.tile * 0.06), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Brass head with a timer ring: full ring = spray about to flip.
  ctx.beginPath();
  ctx.arc(headX, headY, g.tile * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = "#c98a2e";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#7a5200";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(headX, headY, g.tile * 0.42, -Math.PI / 2, -Math.PI / 2 + state.progress * Math.PI * 2);
  ctx.lineWidth = Math.max(3, g.tile * 0.1);
  ctx.strokeStyle = state.spraying ? "#1e88c7" : state.warning ? "#ff7043" : "#8fd8d0";
  ctx.stroke();
  ctx.fillStyle = "#fff8e2";
  ctx.font = "900 " + Math.max(11, g.tile * 0.38) + "px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("💦", headX, headY + g.tile * 0.14);
}

function drawWasp(ctx, g, wasp, now) {
  const pos = waspPosition(wasp, now);
  const cx = g.ox + (pos.x + 0.5) * g.tile;
  const cy = g.oy + (pos.y + 0.42) * g.tile;
  const r = g.tile * 0.3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pos.dirX, 1);
  // Shadow.
  ctx.fillStyle = "rgba(90,60,10,0.25)";
  ctx.beginPath();
  ctx.ellipse(0, g.tile * 0.34, r * 0.9, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wings, blurred by flapping.
  const flap = Math.sin(now * 55 + wasp.offset * 9) * 0.5;
  ctx.fillStyle = "rgba(220,240,255,0.8)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.15, -r * (0.85 + flap * 0.3), r * 0.85, r * 0.34, -0.6 - flap * 0.4, 0, Math.PI * 2);
  ctx.ellipse(r * 0.3, -r * (0.8 - flap * 0.3), r * 0.7, r * 0.3, -0.2 + flap * 0.4, 0, Math.PI * 2);
  ctx.fill();
  // Striped body.
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.15, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd21f";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#6e5200";
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.15, r * 0.82, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#2b2b2b";
  ctx.fillRect(-r * 0.75, -r, r * 0.34, r * 2);
  ctx.fillRect(-r * 0.12, -r, r * 0.36, r * 2);
  ctx.fillRect(r * 0.52, -r, r * 0.3, r * 2);
  ctx.restore();
  // Stinger + angry eye.
  ctx.fillStyle = "#2b2b2b";
  ctx.beginPath();
  ctx.moveTo(-r * 1.1, 0);
  ctx.lineTo(-r * 1.55, r * 0.16);
  ctx.lineTo(-r * 1.05, r * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.72, -r * 0.22, r * 0.17, 0, Math.PI * 2);
  ctx.fillStyle = "#2b2b2b";
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, game, g, now) {
  const pos = game.playerPos;
  const cx = g.ox + (pos.x + 0.5) * g.tile;
  const moving = !!game.player.to;
  const hop = moving ? Math.abs(Math.sin(game.player.hopPhase * Math.PI)) : Math.sin(now * 2.2) * 0.04;
  const baseY = g.oy + (pos.y + 0.92) * g.tile;
  const r = g.tile * 0.41;
  const squash = moving ? 1 - hop * 0.13 : 1;
  const stretch = moving ? 1 + hop * 0.1 : 1;
  ctx.save();
  if (game.player.invulnerable > 0 && Math.floor(now * 10) % 2 === 0) ctx.globalAlpha = 0.45;
  // A soft white halo keeps the apprentice findable in the hedges.
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = Math.max(2.5, g.tile * 0.09);
  ctx.beginPath();
  ctx.arc(cx, baseY - r * 1.05, r * 1.55, 0, Math.PI * 2);
  ctx.stroke();
  // Shadow shrinks as the hop rises.
  ctx.fillStyle = "rgba(90,60,10,0.3)";
  ctx.beginPath();
  ctx.ellipse(cx, baseY, r * (1 - hop * 0.25), r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  const cy = baseY - r * 1.05 - hop * g.tile * 0.16;
  ctx.translate(cx, cy);
  ctx.scale(game.player.facing * squash, stretch);
  // Boots.
  ctx.fillStyle = "#7a4a21";
  ctx.beginPath();
  ctx.ellipse(-r * 0.42, r * 1.02, r * 0.34, r * 0.2, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.42, r * 1.02, r * 0.34, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Teal overalls body.
  ctx.beginPath();
  ctx.ellipse(0, r * 0.42, r * 0.92, r * 0.78, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#0e7c86";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#084f57";
  ctx.stroke();
  ctx.fillStyle = "#ffd34d";
  ctx.beginPath();
  ctx.arc(-r * 0.4, r * 0.18, r * 0.13, 0, Math.PI * 2);
  ctx.arc(r * 0.4, r * 0.18, r * 0.13, 0, Math.PI * 2);
  ctx.fill();
  // Arms.
  ctx.strokeStyle = "#f2b183";
  ctx.lineWidth = r * 0.34;
  ctx.lineCap = "round";
  const swing = moving ? Math.sin(game.player.hopPhase * Math.PI * 2) * r * 0.3 : 0;
  ctx.beginPath();
  ctx.moveTo(-r * 0.8, r * 0.25);
  ctx.lineTo(-r * 1.12, r * 0.72 + swing);
  ctx.moveTo(r * 0.8, r * 0.25);
  ctx.lineTo(r * 1.12, r * 0.72 - swing);
  ctx.stroke();
  // Face.
  ctx.beginPath();
  ctx.arc(0, -r * 0.52, r * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = "#f7c59a";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#c98a5a";
  ctx.stroke();
  ctx.fillStyle = "#2b2b2b";
  ctx.beginPath();
  ctx.arc(r * 0.26, -r * 0.55, r * 0.1, 0, Math.PI * 2);
  ctx.arc(-r * 0.3, -r * 0.55, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#a85a2a";
  ctx.lineWidth = r * 0.09;
  ctx.beginPath();
  ctx.arc(0, -r * 0.36, r * 0.3, 0.25, Math.PI - 0.25);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,120,120,0.55)";
  ctx.beginPath();
  ctx.arc(-r * 0.52, -r * 0.36, r * 0.16, 0, Math.PI * 2);
  ctx.arc(r * 0.52, -r * 0.36, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  // Straw sun hat with a green band — the apprentice's uniform.
  ctx.beginPath();
  ctx.ellipse(0, -r * 1.02, r * 1.18, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#f4d35e";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#b98a1e";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -r * 1.04, r * 0.62, Math.PI, 0);
  ctx.fillStyle = "#f9e08a";
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#43a047";
  ctx.fillRect(-r * 0.62, -r * 1.16, r * 1.24, r * 0.2);
  ctx.restore();
}

function drawParticlesAndFloaters(ctx, game, g) {
  for (const p of game.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(g.ox + (p.x + 0.5) * g.tile, g.oy + (p.y + 0.5) * g.tile, p.size * g.tile, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = "900 " + Math.max(16, g.tile * 0.55) + "px Trebuchet MS, sans-serif";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(90,55,0,0.85)";
    const fx = g.ox + (f.x + 0.5) * g.tile;
    const fy = g.oy + (f.y + 0.2) * g.tile - (1.4 - f.life) * g.tile * 0.9;
    ctx.strokeText(f.text, fx, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, fx, fy);
  }
  ctx.globalAlpha = 1;
}

export function drawMazeScene(ctx, game, now) {
  drawBackdrop(ctx, now);
  const g = mazeGeometry(game);
  // Terracotta frame around the hedge maze.
  roundRect(ctx, g.ox - 10, g.oy - 10, g.w + 20, g.h + 20, 18);
  ctx.fillStyle = "#c96f3b";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#8a4a21";
  ctx.stroke();
  ctx.fillStyle = "#f3e5bd";
  ctx.fillRect(g.ox, g.oy, g.w, g.h);

  for (let y = 0; y < game.maze.height; y++) {
    for (let x = 0; x < game.maze.width; x++) {
      if (game.maze.tiles[y][x] === PATH) drawStonePath(ctx, game, g, x, y);
    }
  }
  // Click-route dots.
  ctx.fillStyle = "rgba(14,124,134,0.75)";
  for (const t of game.player.route) {
    ctx.beginPath();
    ctx.arc(g.ox + (t.x + 0.5) * g.tile, g.oy + (t.y + 0.5) * g.tile, Math.max(2.5, g.tile * 0.1), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const seed of game.seeds) if (!seed.taken) drawSeed(ctx, g, seed, now);
  for (const shard of game.shards) if (!shard.taken) drawShard(ctx, g, shard, now);
  for (let y = 0; y < game.maze.height; y++) {
    for (let x = 0; x < game.maze.width; x++) {
      if (game.maze.tiles[y][x] !== PATH) drawHedge(ctx, game, g, x, y, now);
    }
  }
  // Gate drawn again over the hedge tops so it always stands proud.
  drawGoldenGate(ctx, game, g, now);
  for (const s of game.sprinklers) drawSprinkler(ctx, g, s, now);
  for (const w of game.wasps) drawWasp(ctx, g, w, now);
  drawPlayer(ctx, game, g, now);
  drawParticlesAndFloaters(ctx, game, g);

  // Sunset warning tint creeping in as time runs low.
  if (game.screen === "playing" && game.timeLeft < 20) {
    ctx.fillStyle = "rgba(255,110,40," + (0.16 * (1 - game.timeLeft / 20)).toFixed(3) + ")";
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
  }

  drawHud(ctx, game, now);
  drawSidePanel(ctx, game, now);
}

// ---- Wing select -------------------------------------------------

export function wingCardRects() {
  const rects = [];
  const cardW = 232;
  const gap = 16;
  const total = cardW * 5 + gap * 4;
  const startX = (VIEW_W - total) / 2;
  for (let i = 0; i < 5; i++) {
    rects.push({ x: startX + i * (cardW + gap), y: 252, w: cardW, h: 392 });
  }
  return rects;
}

function drawMiniMaze(ctx, maze, box, accent) {
  const cell = Math.min(box.w / maze.width, box.h / maze.height);
  const ox = box.x + (box.w - cell * maze.width) / 2;
  const oy = box.y + (box.h - cell * maze.height) / 2;
  ctx.fillStyle = "#fff6da";
  ctx.fillRect(ox, oy, cell * maze.width, cell * maze.height);
  ctx.fillStyle = accent;
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (maze.tiles[y][x] !== PATH) {
        ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.5, cell + 0.5);
      }
    }
  }
  ctx.fillStyle = "#ffb300";
  ctx.beginPath();
  ctx.arc(ox + (maze.exit.x + 0.5) * cell, oy + (maze.exit.y + 0.5) * cell, Math.max(3, cell * 0.7), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0e7c86";
  ctx.beginPath();
  ctx.arc(ox + (maze.start.x + 0.5) * cell, oy + (maze.start.y + 0.5) * cell, Math.max(3, cell * 0.7), 0, Math.PI * 2);
  ctx.fill();
}

export function drawWingSelect(ctx, game, now) {
  drawBackdrop(ctx, now);
  ctx.textAlign = "center";
  ctx.fillStyle = "#5d3a00";
  ctx.font = "900 64px Trebuchet MS, sans-serif";
  ctx.fillText("☀ SOLARIUM ☀", VIEW_W / 2, 92);
  ctx.font = "800 26px Trebuchet MS, sans-serif";
  ctx.fillStyle = "#7a5200";
  ctx.fillText("The Glasshouse Maze — gather every Sun Shard, unlock the golden gate, escape before sunset!", VIEW_W / 2, 134);
  ctx.font = "700 20px Trebuchet MS, sans-serif";
  ctx.fillStyle = "#4a5a2e";
  ctx.fillText("WASD / arrows or click to walk · Shift dash · dodge sprinklers & wasps · the map fills as you explore", VIEW_W / 2, 168);
  ctx.font = "900 24px Trebuchet MS, sans-serif";
  ctx.fillStyle = "#274d1d";
  ctx.fillText("— Choose your wing —", VIEW_W / 2, 222);

  const rects = wingCardRects();
  LEVELS.forEach((level, i) => {
    const r = rects[i];
    const locked = i > game.unlocked;
    const hover = game.hoverWing === i && !locked;
    const lift = hover ? -8 : 0;
    roundRect(ctx, r.x, r.y + lift, r.w, r.h, 20);
    ctx.fillStyle = locked ? "rgba(233,223,196,0.95)" : "#fffdf2";
    ctx.fill();
    ctx.lineWidth = hover ? 5 : 3;
    ctx.strokeStyle = locked ? "#a89a72" : level.accent;
    ctx.stroke();
    ctx.fillStyle = level.accent;
    roundRect(ctx, r.x, r.y + lift, r.w, 58, 20);
    ctx.fill();
    ctx.fillRect(r.x, r.y + lift + 34, r.w, 24);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 21px Trebuchet MS, sans-serif";
    ctx.fillText("WING " + (i + 1), r.x + r.w / 2, r.y + lift + 27);
    ctx.font = "800 17px Trebuchet MS, sans-serif";
    ctx.fillText(level.shortName, r.x + r.w / 2, r.y + lift + 50);

    drawMiniMaze(ctx, game.menuMazes[i], { x: r.x + 14, y: r.y + lift + 70, w: r.w - 28, h: 150 }, level.accent);

    ctx.fillStyle = "#4a3a14";
    ctx.font = "700 15.5px Trebuchet MS, sans-serif";
    wrapText(ctx, level.blurb, r.x + r.w / 2, r.y + lift + 246, r.w - 28, 20);
    ctx.font = "800 16px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#7a5200";
    ctx.fillText("◆ " + level.shards + " shards · " + formatTime(level.timeLimit) + " of sun", r.x + r.w / 2, r.y + lift + 300);
    ctx.fillText("💦 " + level.sprinklers + " sprinkler" + (level.sprinklers === 1 ? "" : "s") + " · 🐝 " + level.wasps + " wasp" + (level.wasps === 1 ? "" : "s"), r.x + r.w / 2, r.y + lift + 324);

    // Stars earned, or the lock.
    const stars = game.stars[i] || 0;
    ctx.font = "900 34px Trebuchet MS, sans-serif";
    for (let s = 0; s < 3; s++) {
      ctx.fillStyle = s < stars ? "#ffb300" : "#d8cba4";
      ctx.fillText("★", r.x + r.w / 2 + (s - 1) * 42, r.y + lift + 368);
    }
    if (locked) {
      ctx.fillStyle = "rgba(90,75,45,0.45)";
      roundRect(ctx, r.x, r.y + lift, r.w, r.h, 20);
      ctx.fill();
      ctx.font = "900 54px Trebuchet MS, sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("🔒", r.x + r.w / 2, r.y + lift + 180);
      ctx.font = "800 17px Trebuchet MS, sans-serif";
      ctx.fillText("Escape Wing " + i + " to open", r.x + r.w / 2, r.y + lift + 214);
    }
  });

  ctx.fillStyle = "#6b5a2e";
  ctx.font = "700 17px Trebuchet MS, sans-serif";
  ctx.fillText("Click a wing (or press 1–5). A wasp sting costs 5 seconds — a wrong turn is never free.", VIEW_W / 2, 692);
  ctx.fillText("Golden Seeds hide off the main path: +250 points if you dare the detour against the clock.", VIEW_W / 2, 720);
}

function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (const word of words) {
    const trial = line ? line + " " + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, cx, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, cx, yy);
}

// ---- Win / lose / pause overlays --------------------------------

export function overlayButtons(game) {
  if (game.screen === "win") {
    return [
      { id: "next", label: game.level.id >= 4 ? "🌿 Back to Wings" : "Next Wing ▶", x: VIEW_W / 2 - 250, y: 560, w: 240, h: 62 },
      { id: "wings", label: "All Wings", x: VIEW_W / 2 + 10, y: 560, w: 240, h: 62 },
    ];
  }
  if (game.screen === "lose") {
    return [
      { id: "retry", label: "↻ Try Again", x: VIEW_W / 2 - 250, y: 540, w: 240, h: 62 },
      { id: "wings", label: "All Wings", x: VIEW_W / 2 + 10, y: 540, w: 240, h: 62 },
    ];
  }
  if (game.screen === "paused") {
    return [
      { id: "resume", label: "▶ Keep Going", x: VIEW_W / 2 - 250, y: 470, w: 240, h: 62 },
      { id: "wings", label: "All Wings", x: VIEW_W / 2 + 10, y: 470, w: 240, h: 62 },
    ];
  }
  return [];
}

function drawOverlayButtons(ctx, game) {
  for (const b of overlayButtons(game)) {
    roundRect(ctx, b.x, b.y, b.w, b.h, 16);
    const grad = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    grad.addColorStop(0, "#7cc24a");
    grad.addColorStop(1, "#4c9a3f");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#2f6428";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 24px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 41);
  }
}

export function drawEndOverlay(ctx, game, now) {
  ctx.fillStyle = "rgba(60,40,5,0.45)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const panel = { x: VIEW_W / 2 - 360, y: 120, w: 720, h: 520 };
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 26);
  ctx.fillStyle = "#fffdf2";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#e6a817";
  ctx.stroke();
  ctx.textAlign = "center";

  if (game.screen === "win") {
    ctx.fillStyle = "#5d3a00";
    ctx.font = "900 52px Trebuchet MS, sans-serif";
    ctx.fillText("☀ YOU ESCAPED! ☀", VIEW_W / 2, panel.y + 78);
    ctx.font = "800 23px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#7a5200";
    ctx.fillText(game.level.name + " — out through the golden gate", VIEW_W / 2, panel.y + 116);
    // Big stars, popping in one by one.
    for (let s = 0; s < 3; s++) {
      const shown = now - game.endAt > 0.25 + s * 0.3;
      const scale = shown ? 1 + Math.max(0, 0.5 - (now - game.endAt - 0.25 - s * 0.3)) : 0.001;
      ctx.save();
      ctx.translate(VIEW_W / 2 + (s - 1) * 110, panel.y + 200);
      ctx.scale(scale, scale);
      ctx.font = "900 96px Trebuchet MS, sans-serif";
      ctx.fillStyle = s < game.endStars ? "#ffb300" : "#e3d9bd";
      ctx.strokeStyle = "#8a5a00";
      ctx.lineWidth = 3;
      ctx.fillText("★", 0, 34);
      ctx.strokeText("★", 0, 34);
      ctx.restore();
    }
    const rows = [
      ["Time left", formatTime(game.timeLeft) + "  (+" + game.endTimeBonus + ")"],
      ["Steps taken", String(game.player.steps)],
      ["◆ Sun Shards", game.shards.length + " / " + game.shards.length],
      ["● Golden Seeds", game.seedsTaken + " / " + game.seeds.length],
      ["★ Final score", String(game.score)],
    ];
    ctx.font = "800 25px Trebuchet MS, sans-serif";
    rows.forEach((row, i) => {
      const yy = panel.y + 274 + i * 37;
      ctx.textAlign = "left";
      ctx.fillStyle = "#6b5a2e";
      ctx.fillText(row[0], panel.x + 120, yy);
      ctx.textAlign = "right";
      ctx.fillStyle = "#274d1d";
      ctx.fillText(row[1], panel.x + panel.w - 120, yy);
    });
    ctx.textAlign = "center";
  } else if (game.screen === "lose") {
    ctx.font = "900 64px Trebuchet MS, sans-serif";
    ctx.fillText("🌇", VIEW_W / 2, panel.y + 110);
    ctx.fillStyle = "#5d3a00";
    ctx.font = "900 48px Trebuchet MS, sans-serif";
    ctx.fillText("The sun has set…", VIEW_W / 2, panel.y + 180);
    ctx.font = "800 23px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#7a5200";
    const remaining = game.shards.filter((s) => !s.taken).length;
    ctx.fillText(
      remaining > 0
        ? "The gate stayed locked — " + remaining + " Sun Shard" + (remaining === 1 ? "" : "s") + " still hidden in the hedges."
        : "So close! The gate was open, but the light ran out.",
      VIEW_W / 2, panel.y + 232
    );
    ctx.font = "800 25px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#274d1d";
    ctx.fillText(game.player.steps + " steps · ★ " + game.score + " points", VIEW_W / 2, panel.y + 300);
    ctx.font = "700 20px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#6b5a2e";
    ctx.fillText("Tip: dash past sprinklers, and let the map remember dead ends for you.", VIEW_W / 2, panel.y + 352);
  } else if (game.screen === "paused") {
    ctx.fillStyle = "#5d3a00";
    ctx.font = "900 52px Trebuchet MS, sans-serif";
    ctx.fillText("❚❚ Paused", VIEW_W / 2, panel.y + 130);
    ctx.font = "800 23px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#7a5200";
    ctx.fillText("The sun waits for no one — except now.", VIEW_W / 2, panel.y + 182);
    ctx.fillText(formatTime(game.timeLeft) + " left · ◆ " +
      game.shards.filter((s) => s.taken).length + "/" + game.shards.length +
      " shards · " + game.player.steps + " steps", VIEW_W / 2, panel.y + 240);
  }
  drawOverlayButtons(ctx, game);
}
