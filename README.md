# Celorio

Minijuego web en 2D, visto desde arriba y con estética retro, ambientado en Celorio (Llanes, Asturias).
El mapa se genera a partir de datos reales de OpenStreetMap, con las calles enderezadas a horizontal y vertical
para caminar sin zigzag.

**Versión actual:** un personaje que va por las calles y la playa, a pie o en bici, y navega en barca, alrededor de la playa de Palombina y el convento
(unos 480 × 450 m). Flechas o WASD; en móvil, la cruceta de la pantalla.
Junto a una bici o una barca aparece un botón para cogerla o dejarla (también con E, Espacio o Intro).

## Uso

Necesita Node 22.18 o superior.

```sh
npm install
npm run dev      # abre el juego en local (y en la red, para probar con el móvil)
npm test
npm run build    # web estática en dist/
```

## Publicación

Cada cambio en la rama principal se compila y se sube a GitHub Pages (`.github/workflows/pages.yml`):
https://mvidalgarcia.github.io/celorio/. Ahí no hay servidor, así que el botón «Amigos» no aparece.

## Jugar con amigos

El botón «Amigos» crea una sala y da un enlace; entra quien lo tenga (16 como mucho). Se ven los movimientos de los
demás y se comparten bicis y barcas. No hay cuentas, y al vaciarse la sala no queda nada guardado.

El servidor es un Worker de Cloudflare con un Durable Object por sala (`server/worker.ts`) y sirve también la web.
Para probarlo en local: `npm run build && npm run server` y abrir http://localhost:8787.

Para subirlo desde GitHub: en el panel de Cloudflare, crear un Worker importando este repositorio, con nombre `celorio`,
comando de compilación `npm run build` y de despliegue `npx wrangler deploy`. Desde un ordenador: `npm run deploy`.

Cada navegador avisa solo al arrancar, girar, parar o cambiar de vehículo; los demás simulan el paseo con las mismas
reglas. Si cambian los mensajes de `src/core/protocol.ts`, hay que subir `VERSION`.

## Panel de debug

Botón «Debug» o tecla P: posición (con botón para copiarla, o la tecla C), cambiar entre pie, bici y barca, velocidad, atravesar todo, ver por dónde se puede
pasar y saltar a sitios conocidos. «Ver mapa» (o la tecla M) muestra el mapa entero: al pulsar un punto, el personaje
aparece ahí; si es mar, en barca. Los sitios y dónde se aparcan las bicis y barcas están en `tools/config.ts`.

## Ampliar el mapa

1. Cambia `bounds` en `tools/config.ts`.
2. `npm run map:fetch` descarga la zona a `data/osm.json`. Detrás de un proxy: `NODE_USE_ENV_PROXY=1`.
3. `npm run map:scan` busca árboles, arbustos y tejados en la ortofoto del IGN y los guarda en `data/ortho.json`.
4. `npm run map:build` endereza las calles (`tools/straighten.ts`) y genera `src/map.json`. No se edita a mano: se sobrescribe.

## Estructura

- `tools/`: de OpenStreetMap a cuadrícula de tiles (1 tile = 1,5 m).
- `src/core/`: mapa y movimiento, sin motor gráfico ni navegador. Un servidor podría reutilizarlo.
- `src/art/`: pixel art original, dibujado por código.
- `src/game/`: escena de Phaser, cámara, controles y conexión con la sala.
- `server/`: servidor de las salas.

## Créditos

Datos del mapa © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licencia ODbL.
Árboles y tejados detectados sobre la ortofoto PNOA, [CC BY 4.0 scne.es](https://www.scne.es).
Las atribuciones deben seguir visibles en el juego. Los gráficos son propios; no se usan recursos de Pokémon.
