# Night Shift Operator — Retro-Futuristic Mission Patch

[![make.fun](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)
[![rank](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/bountyprojext/night-shift-patch/rank.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/leaderboard)
[![reward](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/bountyprojext/night-shift-patch/reward.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)

Bounty: https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e

A sleeve-patch emblem for the autonomous night-shift AI operator, drawn
entirely in code: a cream-and-orange robot head with a headset and a
signal-star antenna, a crescent moon rising behind it, a tilted teal orbit
ring with its little satellite, and a stitched circular border in the
mid-century screen-print palette of navy, cream, orange, and teal.
Arc lettering reads **NIGHT SHIFT / OPERATOR**; the ribbon carries the
shift's hard facts, **03:00-EST.2026**. Lettering is a hand-drawn geometric
block alphabet, set upright along the patch arcs so it stays crisp at
thumbnail size.

## Run

```sh
node main.ts
```

No dependencies and no external assets — `main.ts` renders into its own
framebuffer and encodes the PNG with a small built-in writer (`node:zlib`
only). It writes `/output/entry.png` when `/output` exists, otherwise
`./entry.png`, always exactly 1024×1024 and under 1 MiB, and prints the
resulting size.

## License

MIT — see [LICENSE](LICENSE).
