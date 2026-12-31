# Celorio

> 🚧 **Work in progress.** This is an early version: the map is incomplete and things change often.

A small top-down web game with a retro look, set in Celorio, a seaside village in Llanes (Asturias, Spain).
The map is generated from real OpenStreetMap data and aerial imagery, with the streets straightened so you can walk
around without zigzagging.

**[Play it in your browser](https://mvidalgarcia.github.io/celorio/)** (desktop or phone; the game is in Spanish)

![A character walks past the kiosk, down to the beach, through the terrace of El Tábanu, the church square, the Palombina beach bar and the supermarket, rows a boat around an islet and rides a bike](docs/celorio.gif)

## What you can do

- Choose one of three characters. The game remembers your last choice.
- Walk the streets and beaches around Palombina and the convent, an area of about 480 × 650 m.
- Come across real places: the church and its hoguera, La Rotonda kiosk, El Tábanu, the Palombina beach bar, the Peñamesada supermarket, the sports court, the Chiki Bar, a house in ruins…
- Ride a bike or row a boat. When you are next to one, a button appears to take it or leave it.

| Action | Keyboard | Phone |
|---|---|---|
| Move | Arrow keys or WASD | On-screen D-pad |
| Take or leave a bike or boat | E, Space or Enter | Yellow button |
| Debug panel | P | «Debug» button |
| Whole map | M | Inside the debug panel |

## Status

- [x] Map generated from real data, with trees and roofs detected in aerial photos
- [x] Walking, bikes, boats and touch controls
- [ ] Multiplayer: rooms with an invite link work locally, but the server is not deployed yet
- [ ] Proximity chat
- [ ] More of the village

## Development

Requires Node 22.18 or later.

```sh
npm install
npm run dev      # local server (also on your network, to try it on a phone)
npm test
npm run build    # static site in dist/
```

Every push to the default branch is tested, built and deployed to GitHub Pages (`.github/workflows/pages.yml`).

### Multiplayer

The server is a Cloudflare Worker with one Durable Object per room (`server/worker.ts`), and it also serves the game.
To try it locally, run `npm run build && npm run server` and open http://localhost:8787. The «Amigos» (friends) button
creates a room for up to 16 players and gives you a link to share; without a server, it stays hidden.
There are no accounts, and nothing is kept once a room is empty.

To deploy it, run `npm run deploy`, or import this repository as a Worker in the Cloudflare dashboard with
`npm run build` as the build command and `npx wrangler deploy` as the deploy command.

The game on GitHub Pages uses that same server: its address goes in the `SERVER_URL` variable of the repository, which
the build receives as `VITE_SERVER`. The server only accepts players from its own site and from those in `SITES`
(`wrangler.jsonc`). It is not deployed by a push: if you change `server/`, `src/core/` or the map, deploy it again.

Each browser only sends a message when its player starts, turns, stops or changes vehicle, plus an occasional refresh
while moving; the others simulate the walk with the same rules. If you change the messages in `src/core/protocol.ts`,
bump `VERSION`.

### Debug panel

It shows your position (press C to copy it) and lets you switch between walking, cycling and rowing, change the speed,
go through everything, see where you can walk and jump to known places. On the whole map, tap any point to appear there.
Known places, parking spots for bikes and boats, buildings pinned to an exact spot, landmarks missing from OpenStreetMap, terraces, garden hedges, railings, stairs to the beach, grass verges, car parks, the sports court and the playground, rocks with seagulls, streets forced to be straight and houses moved along with them are set in `tools/config.ts`.

### Growing the map

1. Change `bounds` in `tools/config.ts`.
2. `npm run map:fetch` downloads the area to `data/osm.json`. Behind a proxy, set `NODE_USE_ENV_PROXY=1`.
3. `npm run map:scan` looks for trees, bushes and roofs in the aerial orthophoto and saves them to `data/ortho.json`.
4. `npm run map:build` straightens the streets and writes `src/map.json`. Do not edit that file by hand: it is overwritten.

### Structure

- `tools/`: from OpenStreetMap to a grid of tiles (1 tile = 1.5 m).
- `src/core/`: map, movement and room rules, with no graphics engine or browser. Shared with the server.
- `src/art/`: original pixel art, drawn by code.
- `src/game/`: Phaser scene, camera, controls and connection to the room.
- `server/`: multiplayer server.

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the ODbL.
- Trees and roofs detected in the PNOA orthophoto, [CC BY 4.0 scne.es](https://www.scne.es).

These attributions must stay visible in the game. All graphics are original.
