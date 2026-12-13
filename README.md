# SOLARIUM — The Glasshouse Maze

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Tayuya69/best-maze-game-20261212-1200-repo/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Tayuya69/best-maze-game-20261212-1200-repo/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A bright botanical maze game built for the make.fun bounty
[Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200).
No lantern, no fog: a sunlit glasshouse of vivid hedge walls, cream stone
paths, terracotta pots and one glowing golden gate.

You are the keeper's apprentice, straw sun hat and all. Escape five
glasshouse wings before the sun sets.

## How to play

- **Goal:** collect every **Sun Shard** ◆ in the wing to unlock the chained
  **Golden Gate** ★, then reach the EXIT before the sunset countdown ends.
- **Move:** WASD / arrow keys, or click any reachable path tile to walk there.
- **Dash:** Shift / Space (watch the dash meter) to slip past hazards.
- **Map:** the side map starts blank and fills in as you explore — shards,
  seeds and the gate appear once you have seen them.
- **Sprinkler Gates** 💦 spray a corridor shut on a rhythm; the ring around
  the brass head tells you when it flips. Wait, detour, or dash through.
- **Wasps** 🐝 patrol fixed routes. A sting costs **5 seconds** and knocks
  you back to the last junction — a wrong turn is never free.
- **Golden Seeds** ● hide off the main path for +250 points, if you dare the
  detour against the clock.
- **Pause:** P / Esc · **Restart:** R · **Mute:** M. Stars and unlocked wings
  are remembered between visits.

Five wings — Seedling Nave, Fern Gallery, Orchid Cloister, Palm Transept
and the Grand Solarium — grow bigger, busier and tighter on sunset.

## Run it

Static files, no build step, no network:

```sh
node serve.ts        # then open http://localhost:8080
```

or serve `game/` with any static HTTP server and open `game/index.html`
in desktop Chrome. Screenshot states live at `?shot=cover`, `?shot=wings`,
`?shot=deep` and `?shot=win`.

## Layout

- `game/index.html` + `game/style.css` — page frame and toolbar
- `game/src/maze-generator.js` — seeded hedge mazes, routes, pickup placement
- `game/src/levels.js` — the five wings and star scoring
- `game/src/player.js` — gliding movement, dash, click-to-walk
- `game/src/hazards.js` — sprinkler gates and wasp patrols
- `game/src/minimap.js` — the map that fills as you explore
- `game/src/render.js` — the sunlit glasshouse, gate, wasps, screens
- `game/src/hud.js` — countdown, shards, steps, score, dash meter, legend
- `game/src/audio.js` — synthesized WebAudio chimes, fanfares and stings
- `game/src/input.js` — keyboard and mouse intentions
- `game/src/shots.js` — deterministic screenshot states
- `game/src/main.js` — game state and the run loop
- `main.ts` — copies `game/` + `screenshots/` out and writes the dossier

MIT licensed. Original idea, art, names and sounds.
