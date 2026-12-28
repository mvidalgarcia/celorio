# Celorio

Minijuego web en 2D, visto desde arriba y con estética retro, ambientado en Celorio (Llanes, Asturias).
El mapa se genera a partir de datos reales de OpenStreetMap, con las calles enderezadas a horizontal y vertical
para caminar sin zigzag.

**Versión actual:** un personaje que camina por las calles y la playa, alrededor de la playa de Palombina y el convento
(unos 480 × 450 m). Flechas o WASD; en móvil, la cruceta de la pantalla.

## Uso

Necesita Node 22.18 o superior.

```sh
npm install
npm run dev      # abre el juego en local (y en la red, para probar con el móvil)
npm test
npm run build    # web estática en dist/
```

## Modo debug

El botón «Mapa» (o la tecla M) muestra el mapa entero. Al pulsar un punto, el personaje aparece en la calle
más cercana. Escape o M lo cierran.

## Ampliar el mapa

1. Cambia `bounds` en `tools/config.ts`.
2. `npm run map:fetch` descarga la zona a `data/osm.json`. Detrás de un proxy: `NODE_USE_ENV_PROXY=1`.
3. `npm run map:scan` busca árboles, arbustos y tejados en la ortofoto del IGN y los guarda en `data/ortho.json`.
4. `npm run map:build` endereza las calles (`tools/straighten.ts`) y genera `src/map.json`. No se edita a mano: se sobrescribe.

## Estructura

- `tools/`: de OpenStreetMap a cuadrícula de tiles (1 tile = 1,5 m).
- `src/core/`: mapa y movimiento, sin motor gráfico ni navegador. Un servidor podría reutilizarlo.
- `src/art/`: pixel art original, dibujado por código.
- `src/game/`: escena de Phaser, cámara y controles.

## Créditos

Datos del mapa © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licencia ODbL.
Árboles y tejados detectados sobre la ortofoto PNOA, [CC BY 4.0 scne.es](https://www.scne.es).
Las atribuciones deben seguir visibles en el juego. Los gráficos son propios; no se usan recursos de Pokémon.
