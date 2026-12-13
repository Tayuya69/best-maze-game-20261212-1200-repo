// shots.js — deterministic screenshot states (?shot=cover|wings|
// deep|win). Fixed seeds already make every maze identical; these
// presets freeze the clock mid-run with real progress on the map,
// so each screenshot shows the game exactly as it plays.

import { findRoute, tileKey } from "./maze-generator.js";
import { SPRINKLER_PERIOD, waspPosition } from "./hazards.js";
import { markExplored } from "./minimap.js";
import { playerPosition } from "./player.js";

// Walk the apprentice along the real route toward the gate and
// ink the map along the way, like a run genuinely in progress.
function walkPartway(game, share, radius) {
  const route = findRoute(game.maze, game.maze.start, game.maze.exit) || [];
  // Stop where the route passes nearest the middle of the wing,
  // so the apprentice stands hero-sized in frame, not in a corner.
  const cx = game.maze.width / 2;
  const cy = game.maze.height / 2;
  let stop = Math.max(1, Math.floor(route.length * share));
  let bestDist = Infinity;
  const lo = Math.floor(route.length * Math.max(0.15, share - 0.25));
  const hi = Math.ceil(route.length * Math.min(0.95, share + 0.25));
  for (let i = lo; i < hi && i < route.length; i++) {
    const d = Math.abs(route[i].x - cx) + Math.abs(route[i].y - cy);
    if (d < bestDist) { bestDist = d; stop = i + 1; }
  }
  for (let i = 0; i < stop; i++) {
    markExplored(game, route[i].x, route[i].y, radius);
  }
  const here = route[stop - 1] || game.maze.start;
  game.player.tile = { x: here.x, y: here.y };
  game.player.from = { x: here.x, y: here.y };
  game.player.to = null;
  game.player.lastJunction = { x: here.x, y: here.y };
  game.playerPos = playerPosition(game.player);
  markExplored(game, here.x, here.y, radius + 1);
  return here;
}

function takeShards(game, count) {
  let taken = 0;
  for (const shard of game.shards) {
    if (taken >= count) break;
    shard.taken = true;
    taken += 1;
    markExplored(game, shard.x, shard.y, 2);
  }
  game.gateOpen = game.shards.every((s) => s.taken);
}

function forceSpraying(game) {
  // Phase the sprinkler nearest the player so it is mid-spray
  // at the frozen clock, water arc and all.
  let best = null;
  let bestDist = Infinity;
  for (const s of game.sprinklers) {
    const d = Math.abs(s.sprayTile.x - game.player.tile.x) + Math.abs(s.sprayTile.y - game.player.tile.y);
    if (d < bestDist) { bestDist = d; best = s; }
  }
  if (best) {
    best.phase = ((-(game.clock % SPRINKLER_PERIOD)) + SPRINKLER_PERIOD + 0.9) % SPRINKLER_PERIOD;
  }
  for (const s of game.sprinklers) {
    if (s !== best) s.phase = (s.phase + 2.2) % SPRINKLER_PERIOD;
  }
}

function bringWaspIntoView(game) {
  // Slide the first wasp along its real patrol until it hovers a
  // few tiles from the player — visible, not stinging.
  const wasp = game.wasps[0];
  if (!wasp) return;
  let bestOffset = wasp.offset;
  let bestScore = Infinity;
  for (let i = 0; i < 400; i++) {
    const offset = i * 0.11;
    const probe = { route: wasp.route, speed: wasp.speed, offset };
    const pos = waspPosition(probe, game.clock);
    const d = Math.abs(pos.x - game.player.tile.x) + Math.abs(pos.y - game.player.tile.y);
    const score = Math.abs(d - 4.5);
    if (score < bestScore) { bestScore = score; bestOffset = offset; }
  }
  wasp.offset = bestOffset;
}

export function setupShot(game, name, startLevel) {
  game.frozen = true;
  game.clock = 100;
  if (name === "wings") {
    game.screen = "menu";
    game.stars = [3, 2, 0, 0, 0];
    game.unlocked = 2;
    game.hoverWing = 2;
    return true;
  }
  if (name === "cover") {
    startLevel(1);
    walkPartway(game, 0.52, 4);
    takeShards(game, 2);
    game.seeds[0].taken = true;
    game.seedsTaken = 1;
    game.player.steps = 87;
    game.timeLeft = 84;
    game.score = 2 * 100 + 250;
    game.player.dashCooldown = 1.1;
    forceSpraying(game);
    bringWaspIntoView(game);
    game.screen = "playing";
    return true;
  }
  if (name === "deep") {
    startLevel(3);
    walkPartway(game, 0.86, 4);
    // A long run in: most of the wing inked onto the map.
    for (let y = 0; y < game.maze.height; y++) {
      for (let x = 0; x < game.maze.width; x++) {
        if (x < game.maze.width * 0.88 || y > game.maze.height * 0.35) {
          game.explored.add(tileKey(x, y));
        }
      }
    }
    takeShards(game, game.shards.length);
    game.seedsTaken = 3;
    game.seeds.forEach((s, i) => { s.taken = i < 3; });
    game.player.steps = 231;
    game.timeLeft = 47;
    game.score = game.shards.length * 100 + 3 * 250;
    game.player.dashCooldown = 0;
    forceSpraying(game);
    bringWaspIntoView(game);
    game.screen = "playing";
    return true;
  }
  if (name === "win") {
    startLevel(1);
    walkPartway(game, 0.97, 4);
    for (let y = 0; y < game.maze.height; y++) {
      for (let x = 0; x < game.maze.width; x++) {
        if (x < game.maze.width * 0.8 || y > game.maze.height * 0.3) {
          game.explored.add(tileKey(x, y));
        }
      }
    }
    takeShards(game, game.shards.length);
    game.seedsTaken = 2;
    game.seeds.forEach((s, i) => { s.taken = i < 2; });
    game.player.tile = { x: game.maze.exit.x, y: game.maze.exit.y };
    game.player.from = { x: game.maze.exit.x, y: game.maze.exit.y };
    game.playerPos = playerPosition(game.player);
    game.player.steps = 164;
    game.timeLeft = 38;
    game.endTimeBonus = 380;
    game.score = game.shards.length * 100 + 2 * 250 + game.endTimeBonus;
    game.endStars = 3;
    game.endAt = game.clock - 2;
    game.screen = "win";
    return true;
  }
  return false;
}
