# Celorio

Top-down pixel-art game (Phaser 4, TypeScript, Vite) of a real village in Asturias, with a multiplayer server (Cloudflare Worker, `server/`). Live at https://celorio.mvidalgarcia.workers.dev. Talk to the user in Spanish; code, comments and commits in English.

## Saving tokens (the user asked for it)

Every step rereads the whole conversation, so the number of steps is what costs most.

- Group edits, build, tests and picture in as few calls as possible. Never print whole files or `src/map.json`: `grep -n`, `sed -n`, or a few lines of Python.
- One picture per piece to check it, as small as it can be read (under 900 px wide). No progress messages to the user, but the final summary always shows what changed in 1 to 3 pictures (Markdown image with its absolute path, zoom 2, one line of text each): without them the user cannot follow the changes.
- Street View only if the look of a building is not known; at most 4 views per batch.
- One commit and one push per batch.

## Realism comes first (the user asked for it)

- Add only what is really there: seen in the aerial photo, in Street View, in OpenStreetMap, or told by the user. Do not fill empty space with made-up things, and do not repeat an object everywhere because it looks nice.
- What cannot be seen stays plain. If something has to be guessed (the colour of a wall), keep it discreet and say so in the summary.
- Aerial photo: `node tools/preview/ortho.mjs WEST SOUTH EAST NORTH WIDTH /abs/out.jpg`, in degrees. It shows pavements, hedges, walls, trees and pools.

## Map

- 1 tile = 1.5 m = 16 px. `src/map.json` is generated: never edit it. Change `tools/config.ts` or `tools/build-map.ts` and run `npm run map:build`. If it fails the old map stays and the tests still pass, so always look for `rror:` in its output.
- Real place of a tile: `lat = 43.4350172 - (y + .5) * 1.5 / 111132`, `lon = -4.8104 + (x + .5) * 1.5 / 80838.7`. Streets were straightened, so near them it can be some metres off.
- Buildings keep their OpenStreetMap id; 0 or negative ids are ours. Things placed by us must not cover streets, and the tests check that places can be reached.

## Drawing

- `src/art/tiles.ts` draws each cell and sends each `BuildingKind` to its file. Terraced rows: `terraced.ts`, whose `LOOKS` table gives the real colours by id. Detached houses: `villagehouse.ts` (`kind: house`), `chalet.ts`. Streets: `street.ts`. Walls: `gardenwall.ts`.
- A new `Terrain` needs its entry in `LAYER` in `tiles.ts`. A new house kind, in `HOMES` in `src/game/night-view.ts`, so its windows light up.
- Photos and Street View are only a reference: never put their images in the game.

## Checking

- `sh tools/preview/show.sh /abs/out.png x,y,wide,high,zoom WxH` draws a piece of the map with the dev server that is running. The user often has one on port 5173: never stop it. If there is none it starts its own on 5199; stop that one at the end with `pkill -f "vite --port 5199"`.
- Street View: `preview_open` with `reuseExistingTab: false` and `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=LAT,LON&heading=H&fov=80&pitch=0`, wait 9 s, `preview_snapshot` with `includeImage: true`, then `t3_preview_close`.
- Before publishing: `npx vitest run`, `npx tsc --noEmit`, `npx tsc --noEmit -p server`, `npm run build`.
- Publishing is pushing to `claude/funny-cori-tedccn` (the default branch): CI deploys it. Check with `gh run list -L 1`.
- In a worktree: run `npm ci` first. `show.sh` starts a server of its own there and prints its port; at the end stop only that one. To publish: commit, `git fetch`, `git rebase origin/claude/funny-cori-tedccn`, and if `src/map.json` conflicts solve the other files by hand, run `npm run map:build` again and add it. Then repeat the tests and `git push origin HEAD:claude/funny-cori-tedccn`; if it is rejected, start again from the fetch. Never force.
- Session usage: `(cd /private/tmp; claude -p "/usage" </dev/null | grep session:)`.
