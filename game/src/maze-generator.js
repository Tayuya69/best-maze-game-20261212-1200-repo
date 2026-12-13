// maze-generator.js — grows a hedge maze from a seed and answers
// every question the game asks about it: where paths run, how far
// apart tiles are, which dead ends hide shards, and the walking
// route between any two tiles (mouse clicks and wasp patrols).

import { makeRng, rngInt, shuffleWith } from "./rng.js";

export const WALL = 1;
export const PATH = 0;
export const DIRS = [
  { x: 1, y: 0, name: "east" },
  { x: -1, y: 0, name: "west" },
  { x: 0, y: 1, name: "south" },
  { x: 0, y: -1, name: "north" },
];

export function tileKey(x, y) {
  return x + "," + y;
}

// Recursive-backtracker over cells, then a few extra hedge gaps
// ("braiding") so the maze has loops worth choosing between
// instead of one forced route.
export function generateMaze(level) {
  const rng = makeRng(level.seed);
  const cols = level.cols;
  const rows = level.rows;
  const width = cols * 2 + 1;
  const height = rows * 2 + 1;
  const tiles = [];
  for (let y = 0; y < height; y++) tiles.push(new Array(width).fill(WALL));

  const visited = new Set();
  const stack = [{ cx: 0, cy: rows - 1 }];
  visited.add("0," + (rows - 1));
  tiles[(rows - 1) * 2 + 1][1] = PATH;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (const d of DIRS) {
      const nx = cur.cx + d.x;
      const ny = cur.cy + d.y;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (!visited.has(nx + "," + ny)) options.push({ nx, ny, d });
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = options[rngInt(rng, options.length)];
    tiles[cur.cy * 2 + 1 + pick.d.y][cur.cx * 2 + 1 + pick.d.x] = PATH;
    tiles[pick.ny * 2 + 1][pick.nx * 2 + 1] = PATH;
    visited.add(pick.nx + "," + pick.ny);
    stack.push({ cx: pick.nx, cy: pick.ny });
  }

  // Braid: knock extra gaps in hedges between two path tiles.
  let gaps = 0;
  let guard = 0;
  while (gaps < level.braid && guard < 4000) {
    guard += 1;
    const x = 1 + rngInt(rng, width - 2);
    const y = 1 + rngInt(rng, height - 2);
    if (tiles[y][x] !== WALL) continue;
    const horizontal = tiles[y][x - 1] === PATH && tiles[y][x + 1] === PATH;
    const vertical = tiles[y - 1][x] === PATH && tiles[y + 1][x] === PATH;
    if (horizontal !== vertical) {
      tiles[y][x] = PATH;
      gaps += 1;
    }
  }

  const start = { x: 1, y: height - 2 };
  const exit = { x: width - 2, y: 1 };
  return { tiles, width, height, start, exit, rng };
}

export function isPath(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.width && y < maze.height && maze.tiles[y][x] === PATH;
}

export function pathNeighbors(maze, x, y) {
  const out = [];
  for (const d of DIRS) {
    if (isPath(maze, x + d.x, y + d.y)) out.push({ x: x + d.x, y: y + d.y });
  }
  return out;
}

// Breadth-first distances from one tile to every reachable tile.
export function distanceMap(maze, from, blocked) {
  const dist = new Map();
  const queue = [{ x: from.x, y: from.y }];
  dist.set(tileKey(from.x, from.y), 0);
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const d = dist.get(tileKey(cur.x, cur.y));
    for (const n of pathNeighbors(maze, cur.x, cur.y)) {
      const k = tileKey(n.x, n.y);
      if (dist.has(k)) continue;
      if (blocked && blocked.has(k)) continue;
      dist.set(k, d + 1);
      queue.push(n);
    }
  }
  return dist;
}

// The walking route from `from` to `to`, tile by tile, or null.
export function findRoute(maze, from, to, blocked) {
  if (from.x === to.x && from.y === to.y) return [];
  const cameFrom = new Map();
  const seen = new Set([tileKey(from.x, from.y)]);
  const queue = [{ x: from.x, y: from.y }];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur.x === to.x && cur.y === to.y) break;
    for (const n of pathNeighbors(maze, cur.x, cur.y)) {
      const k = tileKey(n.x, n.y);
      if (seen.has(k)) continue;
      if (blocked && blocked.has(k) && !(n.x === to.x && n.y === to.y)) continue;
      seen.add(k);
      cameFrom.set(k, cur);
      queue.push(n);
    }
  }
  if (!seen.has(tileKey(to.x, to.y))) return null;
  const route = [];
  let cur = { x: to.x, y: to.y };
  while (!(cur.x === from.x && cur.y === from.y)) {
    route.push(cur);
    cur = cameFrom.get(tileKey(cur.x, cur.y));
  }
  route.reverse();
  return route;
}

export function deadEnds(maze) {
  const ends = [];
  for (let y = 1; y < maze.height - 1; y++) {
    for (let x = 1; x < maze.width - 1; x++) {
      if (!isPath(maze, x, y)) continue;
      if (pathNeighbors(maze, x, y).length === 1) ends.push({ x, y });
    }
  }
  return ends;
}

// Spread pickups over far-apart dead ends so collecting them all
// means really exploring the wing, never one lucky corridor.
export function placePickups(maze, count, taken, minSpread) {
  const fromStart = distanceMap(maze, maze.start);
  const candidates = deadEnds(maze)
    .filter((t) => !taken.has(tileKey(t.x, t.y)))
    .filter((t) => !(t.x === maze.start.x && t.y === maze.start.y))
    .filter((t) => !(t.x === maze.exit.x && t.y === maze.exit.y))
    .sort((a, b) => (fromStart.get(tileKey(b.x, b.y)) || 0) - (fromStart.get(tileKey(a.x, a.y)) || 0));
  const shuffled = shuffleWith(maze.rng, candidates.slice(0, Math.max(count * 4, count)));
  const chosen = [];
  for (const cand of shuffled.concat(candidates)) {
    if (chosen.length >= count) break;
    if (taken.has(tileKey(cand.x, cand.y))) continue;
    const tooClose = chosen.some(
      (c) => Math.abs(c.x - cand.x) + Math.abs(c.y - cand.y) < minSpread
    );
    if (tooClose && chosen.length + 1 < count) continue;
    chosen.push(cand);
    taken.add(tileKey(cand.x, cand.y));
  }
  return chosen;
}
