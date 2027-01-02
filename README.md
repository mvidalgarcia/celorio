# Celorio

> 🚧 **Work in progress.** This is an early version: the map is incomplete and things change often.

A small top-down web game with a retro look, set in Celorio, a seaside village in Llanes (Asturias, Spain).
The map is generated from real OpenStreetMap data and aerial imagery, with the streets straightened so you can walk
around without zigzagging.

**[Play it in your browser](https://celorio.mvidalgarcia.workers.dev/)** (desktop or phone; the game is in Spanish)

![A character walks past the Palombina beach bar, across the church square at sunset and along the street in the rain with an umbrella, goes into the Chiki Bar, meets the cows, shops in the supermarket, rows a boat past an islet, surfs a wave and rides a bike at night among street lamps](docs/celorio.gif)

## What you can do

- Choose one of six characters: neighbours, a surfer, a kid, a grandmother or a visitor from Madrid. The game remembers your last choice.
- Walk the streets and beaches around Palombina and the convent, an area of about 480 × 835 m.
- Come across real places: the church and its hoguera, La Rotonda kiosk, El Tábanu, the Palombina beach bar, the Peñamesada supermarket, the sports court, the Chiki Bar, a house in ruins, the old tower on the beach…
- Go down the road to the port, with its slipway and its boats.
- Meet the neighbours out for a walk, some with their dog: they stop and say hello.
- Go into the church: walk up to its door. Inside are the painted vault, the altarpieces and the pulpit. The Chiki Bar and the supermarket can be entered too.
- Walk among the cows and sheep that graze in the meadows.
- Cross the lawns and meadows too, and go into the grounds of the convent: their gate, on the square, opens when you walk up to it.
- Join the children at the sports court: run into the ball to dribble, and shoot with the action button. They play there and in the playground by day, when it does not rain.
- Mind the traffic: cars cross the village, stop if you stand in front of them, and lose their patience.
- Go for a swim: walk into the sea from the sand. In a boat, far from land, you can jump in.
- Ride a bike or row a boat. When you are next to one, a button appears to take it or leave it.
- Take a surfboard from the beach, paddle out and turn towards the shore when a wave comes: it carries you. Steer sideways to run along it, or up to let it go.

| Action | Keyboard | Phone |
|---|---|---|
| Move | Arrow keys or WASD | On-screen D-pad |
| Take or leave a bike, boat or surfboard | E, Space or Enter | Yellow button |
| Talk to those nearby (in a room) | T | «Hablar» button |
| Sound on or off | N | Loudspeaker button |
| Debug panel | P | «Debug» button |
| Whole map | M | Inside the debug panel |

## Status

- [x] Map generated from real data, with trees and roofs detected in aerial photos
- [x] Walking, bikes, boats and touch controls
- [x] Multiplayer: rooms with an invite link
- [x] Proximity chat
- [x] Inside of the church, the Chiki Bar and the supermarket
- [x] Waves and surfing
- [ ] More of the village

## Development

Requires Node 22.18 or later.

```sh
npm install
npm run dev      # local server (also on your network, to try it on a phone)
npm test
npm run build    # static site in dist/
```

Every push to the default branch is tested, built and deployed to Cloudflare (`.github/workflows/deploy.yml`). The
workflow uses the `CLOUDFLARE_API_TOKEN` secret, made from Cloudflare's «Edit Cloudflare Workers» template.

### Multiplayer

The server is a Cloudflare Worker with one Durable Object per room (`server/worker.ts`), and it also serves the game.
To try it locally, run `npm run build && npm run server` and open http://localhost:8787. The «Amigos» (friends) button
creates a room for up to 16 players and gives you a link to share; without a server, it stays hidden.
There are no accounts, and nothing is kept once a room is empty.

What a player says appears in a bubble above them, and only those within 10 tiles (`HEARING`) see it. The server passes it
on without storing it.

To deploy it by hand, run `npm run deploy`.

Each browser only sends a message when its player starts, turns, stops or changes vehicle, plus an occasional refresh
while moving; the others simulate the walk with the same rules. If you change the messages in `src/core/protocol.ts`,
bump `VERSION`. The waves (`src/core/swell.ts`) depend only on the server's clock, so everyone in a room sees the same ones.

### Sun and weather

The light follows the real sun (`src/core/daylight.ts`), and the clouds, rain, snow, fog, storms and wind are those of
Celorio at that moment. The server asks Open-Meteo at most once every ten minutes and passes it on at `/api/weather`, so
players never contact it. Without a server the sky is clear; the debug panel lets you try out any weather and light.

### Tide

The sea covers and uncovers the beaches with the real tide of Celorio (`src/core/tide.ts`), worked out from the clock with
the cycles of the moon and the sun. They were fitted to a year of sea levels from Open-Meteo, and high and low water come
within minutes of the official tables. It is a game: do not rely on it to go out to sea.

### Sound

The sea, the rain, the wind, the gulls, the cowbells, the cars and their horns and the church bells are synthesised in the browser (`src/game/sounds.ts`), with no
recordings. The sea gets louder towards the shore, and the bells strike the hours and half hours of the real clock.

### Debug panel

It shows your position (press C to copy it) and lets you switch between walking, cycling, rowing and surfing, change the speed,
go through everything, see where you can walk and jump to known places. On the whole map, tap any point to appear there.
Known places, parking spots for bikes, boats and surfboards, buildings pinned to an exact spot, landmarks missing from OpenStreetMap, terraces, garden hedges, railings, stairs to the beach, grass verges, car parks, the sports court and the playground, rocks with seagulls, streets forced to be straight and houses moved along with them are set in `tools/config.ts`.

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
- Weather by [Open-Meteo.com](https://open-meteo.com/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

These attributions must stay visible in the game. All graphics are original.
