# Lantern Deep — 12-floor timed maze, 17×13 to 39×25, 32 colour keys and locked doors, 43 chasing wardens, 172 spike traps, 139 dead-end gems, fog minimap that fills as you go, compass, wall picks, breadcrumbs, dash, par times and 3-star floors

![make.fun competition](https://make.fun/badge/best-maze-game-20261212-1200.svg)
![rank](https://make.fun/badge/best-maze-game-20261212-1200/kingbuno-source/lantern-deep-maze/rank.svg)
![reward](https://make.fun/badge/best-maze-game-20261212-1200/kingbuno-source/lantern-deep-maze/reward.svg)

Lantern Deep is a complete, original maze game for the
[make.fun best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200):
12 floors from 17×13 to 39×25 cells, 32 colour keys and locked doors,
43 lantern-hunting wardens with vision cones and an alert meter,
172 spike traps, 139 gems hidden in dead ends, 67 torches feeding a
lantern that gutters as its oil drains, a fog minimap that fills as
you go with explored % counted live, and a run that is timed and
counted on every frame — countdown clock, elapsed, steps, score,
gems, keys, lives. Tools change the route: compass hints, wall
picks, a breadcrumb trail and a noisy stamina dash. Wrong turns
cost clock and raise alert; par times and 3-star floor cards reward
the clean line.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with
any static server). No network, no build step, no assets: every
wall, warden and flame is canvas code, every sound is WebAudio.

- WASD / arrows move; click a corridor to walk a routed path there.
- Shift dashes (drains stamina, wardens hear you sooner).
- C compass hint · X pick the wall you face · B breadcrumbs.
- P pause · R restart floor · Enter advances menus and floor cards.
- Reach the green EXIT gate before the clock dies; keys open their
  colour door by walking into it; torches and oil keep the light wide.

## Layout

- `game/` — the playable game: `index.html`, `style.css`, and `src/`
  modules with one job each (floor table, maze generation,
  pathfinding, fog map, traps and pickups, sentries, tools, player
  movement, maze/actor rendering, HUD panels, overlays, audio, main).
- `screenshots/` — four real renders of the game in a browser.
- `main.ts` — the Node 22 hand-in program; copies `game/` and
  `screenshots/` to the output and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit library, unchanged.

Built for make.fun: https://make.fun/?ref=tj9qhgkg
