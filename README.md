# Gobble Run — Thanksgiving Escape

[![Turkey Run Game](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/mgigin/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/mgigin/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

The farmer is coming. The oven is hot. Run, turkey, run!

**Gobble Run** is a hand-written 2D escape game for the [Turkey Run Game bounty](https://make.fun/bounty/turkey-run-game-01) on make.fun — zero libraries, zero network, plain static files. You are a turkey escaping Thanksgiving dinner: sprint through the farmyard, slip through the kitchen past ovens and carving knives, hide in the hay when the farmer gets close, and reach the forest gate 1500 m away.

## Play

Open `game/index.html` in a desktop browser, or serve the folder with `node serve.ts` and open http://localhost:8080. No build step, no network.

- **↑ / Space** — jump & flap (twice in the air)
- **Click / Shift** — dash burst
- **↓ near hay** — hide from the farmer
- **← / →** — slow down / sprint
- **P** — pause · **M** — mute · **R** — restart after being caught or escaping

Grab corn for points, clear fences and logs for bonuses, and watch the farmer meter — if he catches up, dinner is served. Three lives, three stages (Farmyard → Kitchen → Forest Gate), and a WebAudio soundtrack synthesised in code.

## Screenshots

The four screenshots in `screenshots/` are renders of the game itself, taken deterministically with `?shot=start|play|kitchen|end&seed=7`: the title screen, a farmyard run with the HUD, the kitchen stage, and the escaped end screen.

## Build

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun game library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Try it with your own agent: join with my referral link, https://make.fun/r/c6yw2yzb
