// player.js — the keeper's apprentice: smooth tile-to-tile gliding
// with a squash-and-stretch hop, a dash with a cooldown meter, and
// click-to-walk routing. Movement answers the instant a key lands.

import { findRoute, isPath, tileKey } from "./maze-generator.js";

export const WALK_SPEED = 5.2;   // tiles per second
export const DASH_SPEED = 11.5;
export const DASH_TIME = 0.55;   // seconds of dash
export const DASH_COOLDOWN = 3.0;

export function makePlayer(start) {
  return {
    tile: { x: start.x, y: start.y },
    from: { x: start.x, y: start.y },
    to: null,          // tile currently gliding toward
    glide: 0,          // 0..1 progress of the current glide
    facing: 1,
    steps: 0,
    route: [],         // queued tiles from a mouse click
    dashLeft: 0,
    dashCooldown: 0,
    invulnerable: 0,   // seconds of sting grace
    lastJunction: { x: start.x, y: start.y },
    hopPhase: 0,
  };
}

export function playerPosition(player) {
  if (!player.to) return { x: player.tile.x, y: player.tile.y };
  const t = player.glide;
  // Ease-out glide: quick off the mark, soft landing.
  const eased = 1 - (1 - t) * (1 - t);
  return {
    x: player.from.x + (player.to.x - player.from.x) * eased,
    y: player.from.y + (player.to.y - player.from.y) * eased,
  };
}

export function tryDash(player) {
  if (player.dashCooldown > 0 || player.dashLeft > 0) return false;
  player.dashLeft = DASH_TIME;
  player.dashCooldown = DASH_COOLDOWN;
  return true;
}

export function dashMeter(player) {
  if (player.dashLeft > 0) return 1;
  return 1 - Math.max(0, player.dashCooldown) / DASH_COOLDOWN;
}

// Ask to walk to a clicked tile; returns true if a route exists.
export function routePlayerTo(player, maze, target, blocked) {
  const origin = player.to || player.tile;
  const route = findRoute(maze, origin, target, blocked);
  if (!route) return false;
  player.route = route;
  return true;
}

// Advance one frame. `heldDir` is the keyboard direction or null.
// `canEnter(x, y)` decides whether a tile may be stepped onto
// (hedges and spraying sprinklers say no). `onArrive(tile)` fires
// each time a tile is fully entered: pickups, gate, junctions.
export function updatePlayer(player, dt, heldDir, maze, canEnter, onArrive) {
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.dashLeft = Math.max(0, player.dashLeft - dt);
  player.invulnerable = Math.max(0, player.invulnerable - dt);

  if (!player.to) {
    let next = null;
    if (heldDir) {
      player.route = [];
      const nx = player.tile.x + heldDir.x;
      const ny = player.tile.y + heldDir.y;
      if (isPath(maze, nx, ny) && canEnter(nx, ny)) next = { x: nx, y: ny };
      if (heldDir.x !== 0) player.facing = heldDir.x;
    } else if (player.route.length > 0) {
      const candidate = player.route[0];
      if (canEnter(candidate.x, candidate.y)) {
        next = player.route.shift();
      }
      // If spray blocks the route, wait in place; the water stops.
    }
    if (next) {
      player.from = { x: player.tile.x, y: player.tile.y };
      player.to = next;
      player.glide = 0;
      if (next.x !== player.tile.x) player.facing = next.x > player.tile.x ? 1 : -1;
    }
  }

  if (player.to) {
    const speed = player.dashLeft > 0 ? DASH_SPEED : WALK_SPEED;
    player.glide += dt * speed;
    player.hopPhase += dt * speed;
    if (player.glide >= 1) {
      player.tile = player.to;
      player.to = null;
      player.glide = 0;
      player.steps += 1;
      onArrive(player.tile);
    }
  }
}

// A sting sends you back to the last junction you crossed.
export function knockBackToJunction(player) {
  player.tile = { x: player.lastJunction.x, y: player.lastJunction.y };
  player.from = { x: player.tile.x, y: player.tile.y };
  player.to = null;
  player.route = [];
  player.invulnerable = 2.2;
}

export function noteJunction(player, maze) {
  const t = player.tile;
  let degree = 0;
  for (const d of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
    if (isPath(maze, t.x + d.x, t.y + d.y)) degree += 1;
  }
  if (degree >= 3) player.lastJunction = { x: t.x, y: t.y };
}

export { tileKey };
