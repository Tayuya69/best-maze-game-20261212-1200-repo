// minimap.js — the map that fills as you go. It starts as blank
// parchment; every corridor you walk (and the hedges beside it)
// inks itself in. Shards, seeds and the golden gate appear once
// you have actually seen them, so the map rewards exploring.

import { PATH, tileKey } from "./maze-generator.js";

export function markExplored(game, cx, cy, radius) {
  const maze = game.maze;
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      if (x < 0 || y < 0 || x >= maze.width || y >= maze.height) continue;
      if (Math.abs(x - cx) + Math.abs(y - cy) > radius + 1) continue;
      game.explored.add(tileKey(x, y));
    }
  }
}

export function exploredShare(game) {
  const total = game.maze.width * game.maze.height;
  return Math.min(1, game.explored.size / total);
}

export function drawMinimap(ctx, game, box, now) {
  const maze = game.maze;
  // Parchment panel.
  ctx.save();
  roundRect(ctx, box.x, box.y, box.w, box.h, 14);
  ctx.fillStyle = "#fff8e2";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#b98a3e";
  ctx.stroke();
  ctx.clip();

  const pad = 10;
  const cell = Math.min((box.w - pad * 2) / maze.width, (box.h - pad * 2) / maze.height);
  const ox = box.x + (box.w - cell * maze.width) / 2;
  const oy = box.y + (box.h - cell * maze.height) / 2;

  // Unexplored parchment is pale and blank; explored hedges ink in
  // green, explored paths stay cream with a stone outline.
  ctx.fillStyle = "#f3e7c8";
  ctx.fillRect(box.x, box.y, box.w, box.h);
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (!game.explored.has(tileKey(x, y))) continue;
      if (maze.tiles[y][x] === PATH) {
        ctx.fillStyle = "#fffdf4";
        ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.5, cell + 0.5);
      } else {
        ctx.fillStyle = "#4c9a3f";
        ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.5, cell + 0.5);
      }
    }
  }

  const dot = (tx, ty, r, fill, ring) => {
    ctx.beginPath();
    ctx.arc(ox + (tx + 0.5) * cell, oy + (ty + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (ring) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = ring;
      ctx.stroke();
    }
  };

  for (const seed of game.seeds) {
    if (!seed.taken && game.explored.has(tileKey(seed.x, seed.y))) {
      dot(seed.x, seed.y, Math.max(2.5, cell * 0.28), "#8a5a1e", "#ffd34d");
    }
  }
  for (const shard of game.shards) {
    if (!shard.taken && game.explored.has(tileKey(shard.x, shard.y))) {
      const pulse = 1 + Math.sin(now * 5) * 0.25;
      dot(shard.x, shard.y, Math.max(3.5, cell * 0.42) * pulse, "#ffb300", "#8a5a00");
    }
  }
  if (game.explored.has(tileKey(maze.exit.x, maze.exit.y))) {
    const open = game.gateOpen;
    dot(maze.exit.x, maze.exit.y, Math.max(5, cell * 0.62), open ? "#ffd34d" : "#c9a227", "#7a5200");
    ctx.fillStyle = "#7a5200";
    ctx.font = "900 " + Math.max(9, cell * 0.9) + "px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("★", ox + (maze.exit.x + 0.5) * cell, oy + (maze.exit.y + 0.52) * cell);
  }
  // Player: a teal dot with a white ring, impossible to lose.
  const p = game.playerPos;
  dot(p.x, p.y, Math.max(4.5, cell * 0.55), "#0e7c86", "#ffffff");
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
