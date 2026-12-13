// main.js — SOLARIUM game state and the run loop: start a wing,
// gather Sun Shards to unlock the golden gate, beat the sunset
// countdown, and mind the sprinklers and wasps on the way.

import { LEVELS, starsForRun } from "./levels.js";
import { generateMaze, isPath, placePickups, tileKey } from "./maze-generator.js";
import { placeSprinklers, placeWasps, sprayingTiles, waspPosition } from "./hazards.js";
import {
  makePlayer, playerPosition, updatePlayer, tryDash,
  routePlayerTo, knockBackToJunction, noteJunction,
} from "./player.js";
import { markExplored } from "./minimap.js";
import { drawMazeScene, drawWingSelect, drawEndOverlay, tileAtPixel, wingCardRects, overlayButtons } from "./render.js";
import { makeInput } from "./input.js";
import { sounds, setMuted, isMuted } from "./audio.js";
import { setupShot } from "./shots.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const game = {
  screen: "menu", // menu | playing | paused | win | lose
  level: LEVELS[0],
  maze: null,
  player: null,
  playerPos: { x: 1, y: 1 },
  shards: [],
  seeds: [],
  seedsTaken: 0,
  sprinklers: [],
  wasps: [],
  explored: new Set(),
  gateOpen: false,
  timeLeft: 0,
  score: 0,
  clock: 0,
  frozen: false,
  particles: [],
  floaters: [],
  stars: [0, 0, 0, 0, 0],
  unlocked: 0,
  hoverWing: -1,
  menuMazes: LEVELS.map((level) => generateMaze(level)),
  endStars: 0,
  endTimeBonus: 0,
  endAt: 0,
  lockedHintAt: -10,
};

function loadProgress() {
  try {
    const raw = window.localStorage.getItem("solarium-progress");
    if (!raw) return;
    const data = JSON.parse(raw);
    if (Array.isArray(data.stars)) game.stars = data.stars.slice(0, 5);
    if (typeof data.unlocked === "number") game.unlocked = Math.min(4, data.unlocked);
  } catch (err) { /* private mode: progress simply does not persist */ }
}

function saveProgress() {
  try {
    window.localStorage.setItem("solarium-progress", JSON.stringify({
      stars: game.stars, unlocked: game.unlocked,
    }));
  } catch (err) { /* see loadProgress */ }
}

function burst(x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.4 + Math.random() * 0.6) * (speed || 2.2);
    game.particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2,
      life: 0.7 + Math.random() * 0.5, maxLife: 1.1,
      color, size: 0.05 + Math.random() * 0.07,
    });
  }
}

function floater(x, y, text, color) {
  game.floaters.push({ x, y, text, color: color || "#ffb300", life: 1.4 });
}

export function startLevel(index) {
  const level = LEVELS[index];
  game.level = level;
  game.maze = generateMaze(level);
  const taken = new Set([tileKey(game.maze.start.x, game.maze.start.y), tileKey(game.maze.exit.x, game.maze.exit.y)]);
  game.shards = placePickups(game.maze, level.shards, taken, 7)
    .map((t) => ({ x: t.x, y: t.y, taken: false }));
  game.seeds = placePickups(game.maze, level.seeds, taken, 6)
    .map((t) => ({ x: t.x, y: t.y, taken: false }));
  game.sprinklers = placeSprinklers(game.maze, level.sprinklers, taken);
  game.wasps = placeWasps(game.maze, level.wasps, taken);
  game.player = makePlayer(game.maze.start);
  game.playerPos = playerPosition(game.player);
  game.explored = new Set();
  markExplored(game, game.maze.start.x, game.maze.start.y, 4);
  game.gateOpen = false;
  game.seedsTaken = 0;
  game.score = 0;
  game.timeLeft = level.timeLimit;
  game.particles = [];
  game.floaters = [];
  game.screen = "playing";
}

function winRun() {
  game.endTimeBonus = Math.round(game.timeLeft) * 10;
  game.score += game.endTimeBonus;
  game.endStars = starsForRun(game.level, game.timeLeft, game.seedsTaken);
  game.endAt = game.clock;
  game.screen = "win";
  game.stars[game.level.id] = Math.max(game.stars[game.level.id] || 0, game.endStars);
  game.unlocked = Math.max(game.unlocked, Math.min(4, game.level.id + 1));
  saveProgress();
  sounds.win();
  burst(game.maze.exit.x, game.maze.exit.y, "#ffd34d", 42, 3.4);
  burst(game.maze.exit.x, game.maze.exit.y, "#66bb4a", 26, 2.6);
}

function loseRun() {
  game.timeLeft = 0;
  game.endAt = game.clock;
  game.screen = "lose";
  sounds.lose();
}

function onArrive(tile) {
  markExplored(game, tile.x, tile.y, 3);
  noteJunction(game.player, game.maze);
  if (game.player.steps % 2 === 0) sounds.step();
  burst(tile.x, tile.y + 0.35, "rgba(190,170,120,0.8)", 2, 0.7);

  for (const shard of game.shards) {
    if (!shard.taken && shard.x === tile.x && shard.y === tile.y) {
      shard.taken = true;
      game.score += 100;
      sounds.shard();
      burst(tile.x, tile.y, "#ffb300", 20, 2.6);
      const left = game.shards.filter((s) => !s.taken).length;
      floater(tile.x, tile.y, left > 0 ? "◆ +100 · " + left + " to go" : "◆ GATE OPEN!", "#ffb300");
      if (left === 0) {
        game.gateOpen = true;
        sounds.gateOpen();
        markExplored(game, game.maze.exit.x, game.maze.exit.y, 3);
        burst(game.maze.exit.x, game.maze.exit.y, "#ffd34d", 36, 3.2);
      }
    }
  }
  for (const seed of game.seeds) {
    if (!seed.taken && seed.x === tile.x && seed.y === tile.y) {
      seed.taken = true;
      game.seedsTaken += 1;
      game.score += 250;
      sounds.seed();
      burst(tile.x, tile.y, "#b57a28", 14, 2);
      floater(tile.x, tile.y, "● Golden Seed +250", "#8a5a1e");
    }
  }
  if (tile.x === game.maze.exit.x && tile.y === game.maze.exit.y) {
    if (game.gateOpen) {
      winRun();
    } else if (game.clock - game.lockedHintAt > 1.6) {
      game.lockedHintAt = game.clock;
      sounds.locked();
      const left = game.shards.filter((s) => !s.taken).length;
      floater(tile.x, tile.y, "🔒 " + left + " shard" + (left === 1 ? "" : "s") + " first!", "#ffffff");
    }
  }
}

function checkStings() {
  if (game.player.invulnerable > 0) return;
  const p = game.playerPos;
  for (const wasp of game.wasps) {
    const w = waspPosition(wasp, game.clock);
    const dx = w.x - p.x;
    const dy = w.y - p.y;
    if (dx * dx + dy * dy < 0.32) {
      game.timeLeft -= 5;
      sounds.sting();
      burst(p.x, p.y, "#ffd21f", 18, 2.6);
      floater(p.x, p.y, "🐝 STING! −5s", "#ff7043");
      knockBackToJunction(game.player);
      game.playerPos = playerPosition(game.player);
      markExplored(game, game.player.tile.x, game.player.tile.y, 3);
      if (game.timeLeft <= 0) loseRun();
      return;
    }
  }
}

function update(dt) {
  if (game.frozen) return;
  game.clock += dt;
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 3.4 * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const f of game.floaters) f.life -= dt;
  game.floaters = game.floaters.filter((f) => f.life > 0);

  if (game.screen !== "playing") return;
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    loseRun();
    return;
  }
  const spraying = sprayingTiles(game.sprinklers, game.clock);
  const canEnter = (x, y) => isPath(game.maze, x, y) && !spraying.has(tileKey(x, y));
  updatePlayer(game.player, dt, input.heldDir(), game.maze, canEnter, onArrive);
  game.playerPos = playerPosition(game.player);
  if (game.screen === "playing") checkStings();
}

function draw() {
  if (game.screen === "menu") {
    drawWingSelect(ctx, game, game.clock);
  } else {
    drawMazeScene(ctx, game, game.clock);
    if (game.screen === "win" || game.screen === "lose" || game.screen === "paused") {
      drawEndOverlay(ctx, game, game.clock);
    }
  }
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (game.screen !== "paused") update(dt);
  draw();
  requestAnimationFrame(frame);
}

// ---- wiring: buttons, keys, clicks -------------------------------

function goToMenu() {
  game.screen = "menu";
  sounds.click();
}

function toggleMute() {
  const nowMuted = setMuted(!isMuted());
  document.getElementById("btn-sound").textContent = nowMuted ? "🔇 Muted" : "🔊 Sound";
  if (!nowMuted) sounds.click();
}

document.getElementById("btn-wings").addEventListener("click", goToMenu);
document.getElementById("btn-restart").addEventListener("click", () => {
  sounds.click();
  startLevel(game.level.id);
});
document.getElementById("btn-sound").addEventListener("click", toggleMute);

function activateOverlayButton(id) {
  sounds.click();
  if (id === "next") {
    if (game.level.id >= 4) goToMenu();
    else startLevel(game.level.id + 1);
  } else if (id === "retry") {
    startLevel(game.level.id);
  } else if (id === "resume") {
    game.screen = "playing";
  } else if (id === "wings") {
    goToMenu();
  }
}

const input = makeInput(canvas, {
  onMoveKey() {
    if (game.screen === "menu") return;
  },
  onDash() {
    if (game.screen === "playing" && tryDash(game.player)) {
      sounds.dash();
      burst(game.playerPos.x, game.playerPos.y + 0.3, "rgba(160,230,220,0.9)", 8, 1.6);
    }
  },
  onPause() {
    if (game.screen === "playing") game.screen = "paused";
    else if (game.screen === "paused") game.screen = "playing";
  },
  onRestart() {
    if (game.screen !== "menu") startLevel(game.level.id);
  },
  onMute: toggleMute,
  onWingKey(index) {
    if (game.screen === "menu" && index <= game.unlocked) {
      sounds.click();
      startLevel(index);
    }
  },
  onConfirm() {
    if (game.screen === "win") activateOverlayButton("next");
    else if (game.screen === "lose") activateOverlayButton("retry");
    else if (game.screen === "paused") activateOverlayButton("resume");
    else if (game.screen === "menu") startLevel(Math.min(game.unlocked, 4));
  },
  onPointer(px, py) {
    if (game.screen === "menu") {
      const rects = wingCardRects();
      for (let i = 0; i < rects.length; i++) {
        const r = rects[i];
        if (px >= r.x && px <= r.x + r.w && py >= r.y - 10 && py <= r.y + r.h) {
          if (i <= game.unlocked) {
            sounds.click();
            startLevel(i);
          } else {
            sounds.locked();
          }
          return;
        }
      }
      return;
    }
    if (game.screen === "win" || game.screen === "lose" || game.screen === "paused") {
      for (const b of overlayButtons(game)) {
        if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
          activateOverlayButton(b.id);
          return;
        }
      }
      return;
    }
    if (game.screen === "playing") {
      const tile = tileAtPixel(game, px, py);
      if (tile && isPath(game.maze, tile.x, tile.y)) {
        const spraying = sprayingTiles(game.sprinklers, game.clock);
        if (routePlayerTo(game.player, game.maze, tile, spraying)) sounds.click();
      }
    }
  },
  onHover(px, py) {
    if (game.screen !== "menu") return;
    game.hoverWing = -1;
    const rects = wingCardRects();
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (px >= r.x && px <= r.x + r.w && py >= r.y - 10 && py <= r.y + r.h) game.hoverWing = i;
    }
  },
});

// ---- boot ---------------------------------------------------------

loadProgress();
startLevel(0);
game.screen = "menu";

const shotName = new URLSearchParams(window.location.search).get("shot");
if (shotName) setupShot(game, shotName, startLevel);

// Exposed for playtesting and curious keepers.
window.__solarium = game;

requestAnimationFrame(frame);
