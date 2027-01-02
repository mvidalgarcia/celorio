import type Phaser from 'phaser';
import { TILE } from '../art/tiles.ts';
import type { Actor } from '../core/actor.ts';
import type { Fleet, Travel } from '../core/fleet.ts';
import type { WorldMap } from '../core/map.ts';
import { copy } from './copy.ts';
import type { DebugMap } from './debug-map.ts';
import type { Net } from './net.ts';
import { toast } from './toast.ts';
import { isTyping } from './typing.ts';

type View = { x: number; y: number; width: number; height: number };

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Panel for trying things out without having to go and find them. */
export class DebugPanel {
  private readonly panel = find('debug-panel');
  private readonly button = find<HTMLButtonElement>('debug-button');
  private readonly info = find('debug-info');
  private readonly travels = [...document.querySelectorAll<HTMLInputElement>('input[name=travel]')];
  private readonly overlay: Phaser.GameObjects.Graphics;
  private showCells = false;
  private readonly scene: Phaser.Scene;
  private readonly world: WorldMap;
  private readonly player: Actor;

  constructor(scene: Phaser.Scene, world: WorldMap, player: Actor, fleet: Fleet, map: DebugMap, net: Net) {
    this.scene = scene;
    this.world = world;
    this.player = player;
    this.overlay = scene.add.graphics().setDepth(1e6);

    this.button.addEventListener('click', () => this.toggle());
    window.addEventListener('keydown', (e) => {
      if (isTyping(e) || e.repeat || e.ctrlKey || e.metaKey || e.altKey || map.isOpen) return;
      if (e.code === 'KeyP') this.toggle();
      if (e.code === 'KeyC') void this.copyPosition();
    });
    find('debug-open-map').addEventListener('click', () => map.toggle());
    find('debug-copy').addEventListener('click', () => void this.copyPosition());
    find('debug-reset').addEventListener('click', () => net.resetVehicles());
    for (const input of this.travels)
      input.addEventListener('change', () => fleet.place(player, player.x, player.y, input.value as Travel));
    for (const input of document.querySelectorAll<HTMLInputElement>('input[name=boost]'))
      input.addEventListener('change', () => (player.boost = Number(input.value)));
    find<HTMLInputElement>('debug-ghost').addEventListener('change', (e) => {
      player.ghost = (e.target as HTMLInputElement).checked;
      // When it is turned off inside a house or the sea, go back to the nearest valid spot.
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
    // The keyboard goes back to the game after touching any control. A click on a list is the one that opens it, so a
    // list only lets go once something has been chosen.
    this.panel.addEventListener('click', (e) => {
      if (!(e.target instanceof HTMLSelectElement)) (e.target as HTMLElement).blur();
    });
    this.panel.addEventListener('change', (e) => (e.target as HTMLElement).blur());
    this.button.addEventListener('click', () => this.button.blur());
  }

  update(view: View, tide: string) {
    if (this.showCells) this.drawCells(view);
    if (this.panel.hidden) return;
    for (const input of this.travels) input.checked = input.value === this.player.travel;
    const { tile, terrain, real } = this.position();
    const text = `Tile ${tile} · terreno «${terrain}»\n≈ ${real}\n${tide}\n${Math.round(this.scene.game.loop.actualFps)} fps`;
    if (this.info.textContent !== text) this.info.textContent = text;
  }

  private position() {
    const { x, y } = this.player;
    const { origin, metersPerTile } = this.world.data;
    const lat = origin.lat - ((y + 0.5) * metersPerTile) / 111_132;
    const lon = origin.lon + ((x + 0.5) * metersPerTile) / (111_320 * Math.cos((origin.lat * Math.PI) / 180));
    return { tile: `${x}, ${y}`, terrain: this.world.terrain(x, y), real: `${lat.toFixed(5)}, ${lon.toFixed(5)}` };
  }

  /** Text for pointing at a place when talking about the map. */
  private async copyPosition() {
    const { tile, terrain, real } = this.position();
    const text = `Celorio · tile ${tile} · terreno ${terrain} · ≈ ${real}`;
    const copied = await copy(text);
    // If copying failed, the text stays on screen longer so it can be copied by hand.
    toast(copied ? `Copiado: ${text}` : text, copied ? 2500 : 15000, !copied);
  }

  private toggle() {
    this.panel.hidden = !this.panel.hidden;
    this.button.setAttribute('aria-expanded', String(!this.panel.hidden));
  }

  /** Green: walkable. Blue: navigable. Red: blocked. */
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
