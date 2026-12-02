# arcade-game-01

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/terravexa/arcade-game-01/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/terravexa/arcade-game-01/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

EMBERWISP — steer a glowing ember-wisp through a dark cavern. Gather
ember-orbs, chain combos, dodge falling ash-stones, weaving cinder-bats and
darting spark-serpents, and survive escalating waves with a dash that buys a
heartbeat of invulnerability. Near misses pay, flare-orbs pay more, and the
wind itself shoves everything sideways.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and play in a desktop browser. No network
requests, no build step — every sound is synthesized in the browser.

- **WASD / Arrows / Mouse** — steer · **Space / Click** — dash
- **P** — pause · **M** — sound on/off · **Enter** — start / restart

## The loop

Collecting orbs fills the wave quota; fast chains build a combo up to x5.
Dashing past a hazard scores a CLOSE! near-miss bonus. Each cleared wave
pays a bonus and raises the stakes: faster stones, more bats, serpents from
wave 4, stronger gusts. Three lives — a heart or a shield can save one.

## Files

- `game/` — the game: `index.html` plus `src/` (one clear job per file:
  `main.js` the state machine, `world.js` the cavern and waves,
  `entities.js`, `input.js`, `render.js`, `audio.js`, `config.js`,
  `random.js`, `shots.js` the staged screenshot scenes)
- `screenshots/` — real renders of the game, taken in a headless browser
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=njdtc32d&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
