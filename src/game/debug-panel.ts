import type Phaser from 'phaser';
import { TILE } from '../art/tiles.ts';
import type { Actor } from '../core/actor.ts';
import type { Fleet, Travel } from '../core/fleet.ts';
import type { WorldMap } from '../core/map.ts';
import type { DebugMap } from './debug-map.ts';

type View = { x: number; y: number; width: number; height: number };

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Copia al portapapeles. Dentro de un marco el navegador puede negarse: entonces se prueba a la antigua. */
async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.readOnly = true;
    area.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px';
    document.body.append(area);
    area.select();
    const done = document.execCommand('copy');
    area.remove();
    return done;
  }
}

/** Panel para probar cosas sin tener que ir a buscarlas. */
export class DebugPanel {
  private readonly panel = find('debug-panel');
  private readonly button = find<HTMLButtonElement>('debug-button');
  private readonly info = find('debug-info');
  private readonly travels = [...document.querySelectorAll<HTMLInputElement>('input[name=travel]')];
  private readonly overlay: Phaser.GameObjects.Graphics;
  private readonly toast = find('toast');
  private toastTimer = 0;
  private showCells = false;
  private readonly scene: Phaser.Scene;
  private readonly world: WorldMap;
  private readonly player: Actor;

  constructor(scene: Phaser.Scene, world: WorldMap, player: Actor, fleet: Fleet, map: DebugMap) {
    this.scene = scene;
    this.world = world;
    this.player = player;
    this.overlay = scene.add.graphics().setDepth(1e6);

    this.button.addEventListener('click', () => this.toggle());
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || map.isOpen) return;
      if (e.code === 'KeyP') this.toggle();
      if (e.code === 'KeyC') void this.copyPosition();
    });
    find('debug-open-map').addEventListener('click', () => map.toggle());
    find('debug-copy').addEventListener('click', () => void this.copyPosition());
    find('debug-reset').addEventListener('click', () => fleet.reset(player));
    for (const input of this.travels)
      input.addEventListener('change', () => fleet.place(player, player.x, player.y, input.value as Travel));
    for (const input of document.querySelectorAll<HTMLInputElement>('input[name=boost]'))
      input.addEventListener('change', () => (player.boost = Number(input.value)));
    find<HTMLInputElement>('debug-ghost').addEventListener('change', (e) => {
      player.ghost = (e.target as HTMLInputElement).checked;
      // Al apagarlo dentro de una casa o del mar, se vuelve al sitio válido más cercano.
      if (!player.ghost) fleet.place(player, player.x, player.y, player.travel);
    });
    find<HTMLInputElement>('debug-cells').addEventListener('change', (e) => {
      this.showCells = (e.target as HTMLInputElement).checked;
      if (!this.showCells) this.overlay.clear();
    });

    const places = find('debug-places');
    for (const place of world.data.places) {
      const go = document.createElement('button');
      go.type = 'button';
      go.textContent = place.name;
      go.addEventListener('click', () => fleet.place(player, place.x, place.y, player.travel === 'boat' ? 'foot' : player.travel));
      places.append(go);
    }
    // El teclado vuelve al juego después de tocar cualquier control.
    for (const event of ['click', 'change'])
      this.panel.addEventListener(event, (e) => (e.target as HTMLElement).blur());
    this.button.addEventListener('click', () => this.button.blur());
  }

  update(view: View) {
    if (this.showCells) this.drawCells(view);
    if (this.panel.hidden) return;
    for (const input of this.travels) input.checked = input.value === this.player.travel;
    const { tile, terrain, real } = this.position();
    const text = `Tile ${tile} · terreno «${terrain}»\n≈ ${real}\n${Math.round(this.scene.game.loop.actualFps)} fps`;
    if (this.info.textContent !== text) this.info.textContent = text;
  }

  private position() {
    const { x, y } = this.player;
    const { origin, metersPerTile } = this.world.data;
    const lat = origin.lat - ((y + 0.5) * metersPerTile) / 111_132;
    const lon = origin.lon + ((x + 0.5) * metersPerTile) / (111_320 * Math.cos((origin.lat * Math.PI) / 180));
    return { tile: `${x}, ${y}`, terrain: this.world.terrain(x, y), real: `${lat.toFixed(5)}, ${lon.toFixed(5)}` };
  }

  /** Texto para señalar un sitio al hablar del mapa. */
  private async copyPosition() {
    const { tile, terrain, real } = this.position();
    const text = `Celorio · tile ${tile} · terreno ${terrain} · ≈ ${real}`;
    const copied = await copy(text);
    // Si no se ha podido, el texto queda a la vista más tiempo para copiarlo a mano.
    this.toast.textContent = copied ? `Copiado: ${text}` : text;
    this.toast.hidden = false;
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (this.toast.hidden = true), copied ? 2500 : 15000);
  }

  private toggle() {
    this.panel.hidden = !this.panel.hidden;
    this.button.setAttribute('aria-expanded', String(!this.panel.hidden));
  }

  /** Verde: se puede pasar. Azul: navegable. Rojo: bloqueado. */
  private drawCells(view: View) {
    this.overlay.clear();
    for (let y = Math.floor(view.y / TILE); y * TILE < view.y + view.height; y++)
      for (let x = Math.floor(view.x / TILE); x * TILE < view.x + view.width; x++) {
        if (!this.world.inside(x, y)) continue;
        const color = this.world.allows(x, y, 'foot') ? 0x20e040 : this.world.allows(x, y, 'boat') ? 0x2040ff : 0xe02020;
        this.overlay.fillStyle(color, 0.35).fillRect(x * TILE, y * TILE, TILE - 1, TILE - 1);
      }
  }
}
