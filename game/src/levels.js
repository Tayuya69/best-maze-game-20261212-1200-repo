// levels.js — the five glasshouse wings, smallest to grandest.
// Each wing: a bigger maze, more Sun Shards to gather before the
// golden gate opens, more sprinklers and wasps, less spare sunset.

export const LEVELS = [
  {
    id: 0,
    name: "Wing 1 · Seedling Nave",
    shortName: "Seedling Nave",
    cols: 11, rows: 8,
    seed: 12012001,
    shards: 3, seeds: 2,
    sprinklers: 1, wasps: 1,
    timeLimit: 95,
    braid: 5,
    blurb: "Young sprouts, wide sunny paths.",
    accent: "#58a83c",
  },
  {
    id: 1,
    name: "Wing 2 · Fern Gallery",
    shortName: "Fern Gallery",
    cols: 13, rows: 9,
    seed: 12012002,
    shards: 5, seeds: 3,
    sprinklers: 2, wasps: 2,
    timeLimit: 125,
    braid: 7,
    blurb: "Ferns, sprinklers and the first wasps.",
    accent: "#2e9e6b",
  },
  {
    id: 2,
    name: "Wing 3 · Orchid Cloister",
    shortName: "Orchid Cloister",
    cols: 15, rows: 10,
    seed: 12012003,
    shards: 6, seeds: 4,
    sprinklers: 3, wasps: 3,
    timeLimit: 155,
    braid: 9,
    blurb: "Orchid loops where every detour costs sunset.",
    accent: "#c94f8e",
  },
  {
    id: 3,
    name: "Wing 4 · Palm Transept",
    shortName: "Palm Transept",
    cols: 17, rows: 11,
    seed: 12012004,
    shards: 7, seeds: 5,
    sprinklers: 4, wasps: 4,
    timeLimit: 185,
    braid: 11,
    blurb: "Tall palms, long corridors, busy wasps.",
    accent: "#1f8a70",
  },
  {
    id: 4,
    name: "Wing 5 · The Grand Solarium",
    shortName: "Grand Solarium",
    cols: 19, rows: 12,
    seed: 12012005,
    shards: 8, seeds: 6,
    sprinklers: 5, wasps: 5,
    timeLimit: 220,
    braid: 13,
    blurb: "The whole glasshouse. Out before the sun sets!",
    accent: "#e08a1e",
  },
];

export function starsForRun(level, secondsLeft, seedsTaken) {
  let stars = 1;
  if (secondsLeft >= level.timeLimit * 0.28) stars += 1;
  if (secondsLeft >= level.timeLimit * 0.5 || seedsTaken >= Math.ceil(level.seeds / 2)) stars += 1;
  return Math.min(3, stars);
}
