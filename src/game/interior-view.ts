import type Phaser from 'phaser';
import { drawLamp, LAMP } from '../art/churchinside.ts';
import { TILE } from '../art/tiles.ts';
import type { Actor } from '../core/actor.ts';
import { type Interior, TALKERS } from '../core/interiors.ts';
import type { WorldMap } from '../core/map.ts';
import { say, stayOnScreen } from './bubble.ts';
import { toast } from './toast.ts';

/** Tiles from which someone inside says something, and the milliseconds before they speak again. */
const EARSHOT = 3.5;
const AGAIN_MS = 14_000;
/** Time between what one says and what the next one does. */
const TURN_MS = 2500;

type Talker = { x: number; y: number; says: string[]; room: Interior; label: HTMLElement; next: number; readyAt: number };

/** What is above people's heads inside a building, what those in there say, and its name on going in. */
export class InteriorView {
  private readonly world: WorldMap;
  private readonly talkers: Talker[];
  private current: Interior | undefined;
  private quietUntil = 0;

  constructor(scene: Phaser.Scene, world: WorldMap) {
    this.world = world;
    const texture = scene.textures.createCanvas('church-lamp', LAMP.width, LAMP.height)!;
    drawLamp(texture.context);
    texture.refresh();
    for (const room of world.data.interiors)
      if (room.kind === 'church')
        scene.add.image((room.x + room.wide / 2) * TILE, (room.y + 9) * TILE, 'church-lamp').setOrigin(0.5, 0).setDepth(1e5).setAlpha(0.92);
    const layer = document.getElementById('names')!;
    this.talkers = world.data.interiors.flatMap((room) =>
      TALKERS[room.kind].map(({ x, y, says }) => {
        const label = document.createElement('div');
        label.hidden = true;
        layer.append(label);
        return { x: room.x + x, y: room.y + y, says, room, label, next: Math.floor(Math.random() * says.length), readyAt: 0 };
      }));
  }

  update(player: Actor, view: { x: number; y: number }, zoom: number, time: number) {
    const room = this.world.interiorAt(player.x, player.y);
    if (room !== this.current) {
      this.current = room;
      for (const t of this.talkers) t.label.hidden = t.room !== room;
      if (room) toast(room.name, 3500);
      this.quietUntil = time + 600;
    }
    if (!room) return;
    const here = this.talkers.filter((t) => t.room === room);
    const away = (t: Talker) => Math.hypot(t.x - player.x, t.y - player.y);
    const next = time < this.quietUntil ? undefined : here.filter((t) => time >= t.readyAt && away(t) < EARSHOT).sort((a, b) => away(a) - away(b))[0];
    if (next) {
      say(next.label, next.says[next.next++ % next.says.length]);
      next.readyAt = time + AGAIN_MS;
      this.quietUntil = time + TURN_MS;
    }
    for (const { x, y, label } of here) stayOnScreen(label, Math.round(((x + 0.5) * TILE - view.x) * zoom), Math.round((y * TILE - 9 - view.y) * zoom));
  }
}
