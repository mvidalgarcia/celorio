import { isTyping } from './typing.ts';
import { drawCell, TILE } from '../art/tiles.ts';
import type { Actor } from '../core/actor.ts';
import type { Fleet } from '../core/fleet.ts';
import type { WorldMap } from '../core/map.ts';

const PIXELS_PER_TILE = 4;
const BLOCK = 16;

/** Debug mode: the whole map on screen; tap a point to appear there; if it is sea, in a boat. */
export class DebugMap {
  private readonly panel = document.getElementById('debug-map')!;
  private readonly sheet = document.getElementById('debug-sheet')!;
  private readonly marker = document.getElementById('debug-marker')!;
  private readonly close = document.getElementById('debug-close')!;
  private readonly world: WorldMap;
  private readonly player: Actor;
  private readonly fleet: Fleet;
  private drawn = false;

  constructor(world: WorldMap, player: Actor, fleet: Fleet) {
    this.world = world;
    this.player = player;
    this.fleet = fleet;
    this.sheet.style.setProperty('--ratio', String(world.data.width / world.data.outdoors));

    this.close.addEventListener('click', () => this.toggle());
    window.addEventListener('keydown', (e) => {
      if (isTyping(e) || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'KeyM' || (e.code === 'Escape' && this.isOpen)) this.toggle();
    });
    this.sheet.addEventListener('click', (e) => {
      const box = this.sheet.getBoundingClientRect();
      const { width, outdoors: height } = this.world.data;
      const x = Math.floor(((e.clientX - box.left) / box.width) * width);
      const y = Math.floor(((e.clientY - box.top) / box.height) * height);
      const { travel } = this.player;
      this.fleet.place(this.player, x, y, travel !== 'surf' && this.world.allows(x, y, 'boat') ? 'boat' : travel === 'boat' ? 'foot' : travel);
      this.toggle();
    });
  }

  get isOpen(): boolean {
    return !this.panel.hidden;
  }

  toggle() {
    this.panel.hidden = !this.panel.hidden;
    if (!this.isOpen) return;
    const { width, outdoors: height } = this.world.data;
    this.marker.style.left = `${((this.player.x + 0.5) / width) * 100}%`;
    this.marker.style.top = `${((this.player.y + 0.5) / height) * 100}%`;
    if (!this.drawn) void this.draw();
  }

  /** Drawn only once, in reduced blocks: at full size it would not fit in a phone's memory. */
  private async draw() {
    this.drawn = true;
    const { width, outdoors: height } = this.world.data;
    const canvas = document.createElement('canvas');
    canvas.width = width * PIXELS_PER_TILE;
    canvas.height = height * PIXELS_PER_TILE;
    this.sheet.prepend(canvas);
    const target = canvas.getContext('2d')!;
    target.imageSmoothingQuality = 'high';

    const block = document.createElement('canvas');
    block.width = block.height = BLOCK * TILE;
    const c = block.getContext('2d')!;
    const size = BLOCK * PIXELS_PER_TILE;
    for (let by = 0; by < height; by += BLOCK) {
      for (let bx = 0; bx < width; bx += BLOCK) {
        c.clearRect(0, 0, block.width, block.height);
        for (let y = 0; y < BLOCK; y++)
          for (let x = 0; x < BLOCK; x++)
            if (this.world.inside(bx + x, by + y)) drawCell(c, this.world, bx + x, by + y, x * TILE, y * TILE, 0);
        target.drawImage(block, bx * PIXELS_PER_TILE, by * PIXELS_PER_TILE, size, size);
      }
      await new Promise((next) => setTimeout(next)); // let the browser breathe between rows
    }
  }
}
