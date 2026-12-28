import type Phaser from 'phaser';
import type { WorldMap } from '../core/map.ts';
import type { Player } from '../core/protocol.ts';
import { RemoteActor } from '../core/remote.ts';
import { ActorView } from './actor-view.ts';

type Seen = { remote: RemoteActor; view: ActorView; label: HTMLElement };
type View = { x: number; y: number };

/** Los demás jugadores en pantalla, con su nombre encima. */
export class Others {
  private readonly seen = new Map<string, Seen>();
  private readonly layer = document.getElementById('names')!;
  private readonly scene: Phaser.Scene;
  private readonly world: WorldMap;

  constructor(scene: Phaser.Scene, world: WorldMap) {
    this.scene = scene;
    this.world = world;
  }

  get(id: string) {
    return this.seen.get(id)?.remote;
  }

  /** Añade a los nuevos y quita a los que se han ido. */
  sync(players: Map<string, Player>) {
    for (const [id, { view, label }] of this.seen) {
      if (players.has(id)) continue;
      view.destroy();
      label.remove();
      this.seen.delete(id);
    }
    for (const p of players.values()) {
      if (this.seen.has(p.id)) continue;
      const remote = new RemoteActor(this.world, p.state);
      const label = document.createElement('div');
      label.textContent = p.name;
      this.layer.append(label);
      this.seen.set(p.id, { remote, label, view: new ActorView(this.scene, remote.actor, p.look) });
    }
  }

  update(seconds: number) {
    for (const { remote, view } of this.seen.values()) {
      remote.update(seconds);
      view.update();
    }
  }

  placeNames(camera: View, zoom: number) {
    for (const { remote, view, label } of this.seen.values()) {
      const above = remote.actor.travel === 'bike' ? 20 : 15;
      const { x, y } = view.center;
      label.style.transform = `translate(${Math.round((x - camera.x) * zoom)}px, ${Math.round((y - above - camera.y) * zoom)}px) translate(-50%, -100%)`;
    }
  }
}
