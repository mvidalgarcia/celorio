import Phaser from 'phaser';
import { TILE } from '../art/tiles.ts';
import { Actor } from '../core/actor.ts';
import { WorldMap, type MapData } from '../core/map.ts';
import mapData from '../map.json';
import { Fleet } from '../core/fleet.ts';
import { ActionButton } from './action-button.ts';
import { ActorView, createActorTextures, FleetView } from './actor-view.ts';
import { DebugMap } from './debug-map.ts';
import { DebugPanel } from './debug-panel.ts';
import { Ground } from './ground.ts';
import type { Input } from './input.ts';

const data = mapData as unknown as MapData;

/** Tiles que se intenta mostrar en el lado corto de la pantalla (en móvil, algunos menos). */
const VIEW_TILES = 16;

export class WorldScene extends Phaser.Scene {
  private readonly controls: Input;
  private ground!: Ground;
  private player!: Actor;
  private playerView!: ActorView;
  private fleetView!: FleetView;
  private action!: ActionButton;
  private debugMap!: DebugMap;
  private debugPanel!: DebugPanel;

  constructor(controls: Input) {
    super('world');
    this.controls = controls;
  }

  create() {
    const world = new WorldMap(data);
    const { spawn } = data;
    createActorTextures(this);
    this.ground = new Ground(this, world);
    this.player = new Actor(world, spawn.x, spawn.y);
    this.playerView = new ActorView(this, this.player);
    const fleet = new Fleet(world);
    this.fleetView = new FleetView(this, fleet.parked);
    this.action = new ActionButton(fleet, this.player);
    this.debugMap = new DebugMap(world, this.player, fleet);
    this.debugPanel = new DebugPanel(this, world, this.player, fleet, this.debugMap);
    this.scale.on('resize', this.fitZoom, this);
    this.fitZoom();
    this.follow();
  }

  update(time: number, delta: number) {
    // Tras una pausa larga (pestaña oculta) no se recupera el tiempo perdido.
    const direction = this.debugMap.isOpen ? null : this.controls.direction;
    this.player.update(Math.min(delta, 100) / 1000, direction);
    this.playerView.update();
    this.fleetView.update();
    this.action.update(!this.debugMap.isOpen);
    this.follow();
    const view = this.view();
    this.ground.update(view, time);
    this.debugPanel.update(view);
  }

  private fitZoom() {
    const { width, height } = this.scale;
    // Zoom entero, para que los píxeles salgan todos iguales.
    this.cameras.main.setZoom(Math.max(2, Math.floor(Math.min(width, height) / (VIEW_TILES * TILE))));
  }

  /** Zona visible en píxeles del mundo, centrada en el jugador y sin salirse del mapa. */
  private view() {
    const zoom = this.cameras.main.zoom;
    const width = this.scale.width / zoom;
    const height = this.scale.height / zoom;
    const center = (player: number, visible: number, total: number) =>
      visible >= total ? (total - visible) / 2 : Math.min(Math.max(player - visible / 2, 0), total - visible);
    const player = this.playerView.center;
    return {
      x: center(player.x, width, data.width * TILE),
      y: center(player.y, height, data.height * TILE),
      width,
      height,
    };
  }

  private follow() {
    const v = this.view();
    const zoom = this.cameras.main.zoom;
    const snap = (n: number) => Math.round(n * zoom) / zoom;
    this.cameras.main.centerOn(snap(v.x + v.width / 2), snap(v.y + v.height / 2));
  }
}
