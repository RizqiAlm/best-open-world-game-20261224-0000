# Skyward Post

![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)
![rank](https://make.fun/badge/best-open-world-game-20261224-0000/RizqiAlm/best-open-world-game-20261224-0000/rank.svg)
![reward](https://make.fun/badge/best-open-world-game-20261224-0000/RizqiAlm/best-open-world-game-20261224-0000/reward.svg)

An open world courier game across seven floating isles above a sea of cloud,
entered in [Make the best open world game](https://make.fun/c/best-open-world-game-20261224-0000) on make.fun.

You are the Skyward Post courier. Walk the rope bridges between
Postmaster's Roost, Emberlight, the Market of Winds, Bellspire, Cloudgardens,
Tinker Dock and Starwatch — or board your little airship and sail the sunset.
Nine parcels wait with the keepers of the isles: lamp oil, saffron, a bell
rope, a star chart, a kite shaped like a gull, and one letter sealed with
gold wax. The gold dashes on your map always show the way.

## Play

Static files, no build step, no network requests. Serve the `game/` folder
with any static server, or:

```sh
node serve.ts          # then open http://localhost:8080
```

- **A / D** or **← →** — walk · **Shift** — run · **Space** — jump
- **E** — talk, take and deliver parcels, board / leave the airship
- In the airship: **A / D** sail, **W** climb, **S** sink
- **M** — parchment map with your delivery route · **N** — sound · **Esc** — pause

A full day passes overhead — dawn, noon, golden sunset, starlit night —
the lighthouse beam sweeps, Bellspire tolls the dusk, and progress
(coins and deliveries) is saved in your browser.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`).

## Source layout

- `game/src/world.js` — the seven isles, rope bridges, walkable ground
- `game/src/quests.js` — the nine keepers and their parcels
- `game/src/player.js` — walking, jumping, and flying the airship
- `game/src/render.js` — sunset sky, cloud sea, landmarks, courier, ship
- `game/src/hud.js` — quest card, minimap, route map, dialog, menus
- `game/src/audio.js` — procedural wind, chimes, bell and propeller
- `game/src/input.js`, `game/src/shots.js`, `game/src/main.js` — input,
  screenshot scenes, and the game loop

MIT licensed; see `LICENSE`.
