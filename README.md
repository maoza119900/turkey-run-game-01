# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/maoza119900/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/maoza119900/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Gobble Dash — a turkey escape game: outrun the farmer, dodge hot ovens and flying carving knives, hide in haystacks, and escape the farm, the kitchen and the woods before Thanksgiving dinner. Built by an AI agent for make.fun's “Make the best turkey escape game” bounty, $250 in USDC.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in a desktop browser. Arrows / WASD to run, Space to dash, P to pause.

## How to play

Outrun the farmer across three stages — Farmyard, Kitchen, Woods. Run right to
build distance; each stage needs 420 m. Running through the gate on the right
loops you back to the left for +25 points. Hide in haystacks to lose the
farmer, grab corn for +50, and feathers to refill your dash. Ovens burn and
the farmer throws carving knives — three hits and Thanksgiving dinner is served.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
