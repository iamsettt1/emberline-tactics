# emberline-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/iamsettt1/emberline-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/iamsettt1/emberline-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Emberline Tactics** — a complete turn-based tactics game in the browser. Five lantern-keepers (Warden, Longbow, Pyre Mage, Scout, Mender) defend the ember terraces from Ashen wraiths (Husks, Stingers, Brutes, Hexers) across three maps that end. Units act in interleaved speed order shown in the turn-order bar; terrain changes the plan (forest cover −20 hit, hills extend ranged reach, shrines heal, ember vents burn, ashwater forces the bridge chokepoint); abilities combine (Scout marks prey for +3 damage focus fire, Warden guard aura, Pyre splash that ignites cinderwood, Mender heal + shield, Longbow piercing shot). Every attack shows a damage forecast first — damage, hit, crit, counterattack, and each modifier spelled out — and the combat log explains every miss. Keyboard + mouse, synthesized sound, an AUTO mode where the AI plays your squad, seeded RNG (`?seed=`), fully offline static files, no libraries.

Controls: click blue tiles to move, click an enemy in the red ring for the forecast, Enter/click again to strike, Q ability, Space wait, Tab next keeper, Esc cancel/undo move, H help, M mute.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand-in check (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=9j3w1sg2&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
