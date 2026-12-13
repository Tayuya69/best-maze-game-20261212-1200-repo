// hazards.js — the two route-changers. Sprinkler Gates spray a
// corridor tile shut on a rhythm you can read and time; wasps
// patrol fixed routes and a sting costs 5 seconds of sunset and
// knocks you back to the last junction. Wrong turns cost something.

import { findRoute, isPath, pathNeighbors, tileKey } from "./maze-generator.js";
import { rngInt, shuffleWith } from "./rng.js";

export const SPRINKLER_PERIOD = 6.4; // seconds per spray cycle
export const SPRINKLER_SPRAY = 2.6;  // seconds the tile is shut

// Sprinkler heads sit on hedge tiles beside a corridor and spray
// across that corridor tile. Picked on busy tiles (junctions and
// straight runs) away from start, exit and pickups.
export function placeSprinklers(maze, count, taken) {
  const spots = [];
  for (let y = 1; y < maze.height - 1; y++) {
    for (let x = 1; x < maze.width - 1; x++) {
      if (!isPath(maze, x, y)) continue;
      if (taken.has(tileKey(x, y))) continue;
      const nearStart = Math.abs(x - maze.start.x) + Math.abs(y - maze.start.y) < 5;
      const nearExit = Math.abs(x - maze.exit.x) + Math.abs(y - maze.exit.y) < 4;
      if (nearStart || nearExit) continue;
      const degree = pathNeighbors(maze, x, y).length;
      if (degree < 2) continue;
      // A hedge tile next door to mount the brass head on.
      const mounts = [
        { x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 },
      ].filter((m) => !isPath(maze, m.x, m.y));
      if (mounts.length === 0) continue;
      spots.push({ sprayTile: { x, y }, mount: mounts[0], degree });
    }
  }
  const shuffled = shuffleWith(maze.rng, spots);
  const chosen = [];
  for (const spot of shuffled) {
    if (chosen.length >= count) break;
    const crowded = chosen.some(
      (c) => Math.abs(c.sprayTile.x - spot.sprayTile.x) + Math.abs(c.sprayTile.y - spot.sprayTile.y) < 7
    );
    if (crowded) continue;
    chosen.push({
      sprayTile: spot.sprayTile,
      mount: spot.mount,
      phase: chosen.length * 1.7 + maze.rng() * 1.2,
    });
    taken.add(tileKey(spot.sprayTile.x, spot.sprayTile.y));
  }
  return chosen;
}

export function sprinklerState(sprinkler, now) {
  const cycle = (now + sprinkler.phase) % SPRINKLER_PERIOD;
  const spraying = cycle < SPRINKLER_SPRAY;
  const warning = !spraying && cycle > SPRINKLER_PERIOD - 0.8;
  return {
    spraying,
    warning,
    // 0..1 progress through the current phase, for the timer ring.
    progress: spraying ? cycle / SPRINKLER_SPRAY : (cycle - SPRINKLER_SPRAY) / (SPRINKLER_PERIOD - SPRINKLER_SPRAY),
  };
}

// Tiles currently shut by spray — the player and click-routing
// must wait or go around.
export function sprayingTiles(sprinklers, now) {
  const blocked = new Set();
  for (const s of sprinklers) {
    if (sprinklerState(s, now).spraying) blocked.add(tileKey(s.sprayTile.x, s.sprayTile.y));
  }
  return blocked;
}

// A wasp patrols the walking route between two corridor tiles a
// good stroll apart, back and forth, forever. Deterministic.
export function placeWasps(maze, count, taken) {
  const corridor = [];
  for (let y = 1; y < maze.height - 1; y++) {
    for (let x = 1; x < maze.width - 1; x++) {
      if (!isPath(maze, x, y)) continue;
      if (Math.abs(x - maze.start.x) + Math.abs(y - maze.start.y) < 6) continue;
      corridor.push({ x, y });
    }
  }
  const wasps = [];
  let guard = 0;
  while (wasps.length < count && guard < 300) {
    guard += 1;
    const a = corridor[rngInt(maze.rng, corridor.length)];
    const b = corridor[rngInt(maze.rng, corridor.length)];
    const manhattan = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    if (manhattan < 8 || manhattan > 18) continue;
    const route = findRoute(maze, a, b);
    if (!route || route.length < 7 || route.length > 22) continue;
    const overlaps = wasps.some((w) =>
      w.route.some((t) => Math.abs(t.x - a.x) + Math.abs(t.y - a.y) < 4)
    );
    if (overlaps) continue;
    wasps.push({
      route: [{ x: a.x, y: a.y }].concat(route),
      speed: 1.55 + maze.rng() * 0.35, // tiles per second
      offset: maze.rng() * 10,
    });
  }
  return wasps;
}

// Where a wasp is right now, in tile coordinates (fractional).
export function waspPosition(wasp, now) {
  const legs = wasp.route.length - 1;
  if (legs <= 0) return { x: wasp.route[0].x, y: wasp.route[0].y, dirX: 1 };
  const cycle = legs * 2;
  const travelled = (now * wasp.speed + wasp.offset) % cycle;
  const leg = Math.floor(travelled);
  const frac = travelled - leg;
  const forward = leg < legs;
  const from = forward ? wasp.route[leg] : wasp.route[cycle - leg];
  const to = forward ? wasp.route[leg + 1] : wasp.route[cycle - leg - 1];
  // Gentle hover bob so it reads as flying, not sliding.
  const bob = Math.sin(now * 9 + wasp.offset * 7) * 0.07;
  return {
    x: from.x + (to.x - from.x) * frac,
    y: from.y + (to.y - from.y) * frac + bob,
    dirX: to.x >= from.x ? 1 : -1,
  };
}
