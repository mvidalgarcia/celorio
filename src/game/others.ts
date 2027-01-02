import type Phaser from 'phaser';
import type { WorldMap } from '../core/map.ts';
import type { Player } from '../core/protocol.ts';
import { RemoteActor } from '../core/remote.ts';
import { ActorView } from './actor-view.ts';
import { say, stayOnScreen } from './bubble.ts';
import { OVERHEAD } from './umbrella.ts';

type Seen = { remote: RemoteActor; view: ActorView; label: HTMLElement };
type View = { x: number; y: number };

/** The other players on screen, with their name above them. */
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

  get actors() {
    return [...this.seen.values()].map(({ remote }) => remote.actor);
  }

  /** Adds newcomers and removes those who left. */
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
      const name = document.createElement('span');
      name.textContent = p.name;
      label.append(name);
      this.layer.append(label);
      this.seen.set(p.id, { remote, label, view: new ActorView(this.scene, remote.actor, p.look) });
    }
  }

  say(id: string, text: string) {
    const seen = this.seen.get(id);
    if (seen) say(seen.label, text);
  }

  move(seconds: number) {
    for (const { remote } of this.seen.values()) remote.update(seconds);
  }

  draw(raining: boolean) {
    for (const { remote, view } of this.seen.values()) {
      view.update(raining && remote.actor.y < this.world.data.outdoors);
    }
  }

  placeNames(camera: View, zoom: number) {
    for (const { remote, view, label } of this.seen.values()) {
      const above = remote.actor.travel === 'bike' ? 20 : view.covered ? 15 + OVERHEAD : 15 + remote.actor.seat * 9; // those sharing a boat, one name over another
      const { x, y } = view.center;
      stayOnScreen(label, Math.round((x - camera.x) * zoom), Math.round((y - above - camera.y) * zoom));
    }
  }
}
