import Phaser from 'phaser';
import { TILE } from '../art/tiles.ts';
import { Actor } from '../core/actor.ts';
import { WorldMap, type MapData } from '../core/map.ts';
import mapData from '../map.json';
import { Fleet } from '../core/fleet.ts';
import { Football } from '../core/football.ts';
import { type Beast, Herds } from '../core/herds.ts';
import { Neighbours } from '../core/neighbours.ts';
import { Swell } from '../core/swell.ts';
import { Traffic } from '../core/traffic.ts';
import { ActionButton } from './action-button.ts';
import { ActorView, FleetView } from './actor-view.ts';
import { BeachView } from './beach-view.ts';
import { Chat } from './chat.ts';
import { DebugMap } from './debug-map.ts';
import { DebugPanel } from './debug-panel.ts';
import { FriendsPanel } from './friends-panel.ts';
import { FumesView } from './fumes-view.ts';
import { Ground } from './ground.ts';
import { GullsView } from './gulls-view.ts';
import { HerdsView } from './herds-view.ts';
import { HogueraView } from './hoguera-view.ts';
import type { Input } from './input.ts';
import { NeighboursView } from './neighbours-view.ts';
import { addLamps } from './lamps-view.ts';
import { Sky } from './sky.ts';
import { Sounds } from './sounds.ts';
import { WeatherView } from './weather-view.ts';
import { NightView } from './night-view.ts';
import { GateView } from './gate-view.ts';
import { KidsView } from './kids-view.ts';
import { InteriorView } from './interior-view.ts';
import { Net } from './net.ts';
import { Others } from './others.ts';
import { StartScreen } from './start-screen.ts';
import { Tide } from './tide.ts';
import { SurfHint } from './surf-hint.ts';
import { TallTreesView } from './tall-trees-view.ts';
import { toast } from './toast.ts';
import { TrafficView } from './traffic-view.ts';
import { WavesView } from './waves-view.ts';

const data = mapData as unknown as MapData;

/** Tiles to aim for on the short side of the screen (slightly fewer on phones). */
const VIEW_TILES = 16;
const CARS = 16;
const NEIGHBOURS = 45;

export class WorldScene extends Phaser.Scene {
  private readonly controls: Input;
  private ground!: Ground;
  private beach!: BeachView;
  private interior!: InteriorView;
  private gates!: GateView;
  private fleet!: Fleet;
  private fumes!: FumesView;
  private gulls!: GullsView;
  private herds!: Herds;
  private football!: Football;
  private kidsView!: KidsView;
  private cows!: Beast[];
  private herdsView!: HerdsView;
  private hoguera!: HogueraView;
  private tallTrees!: TallTreesView;
  private sky!: Sky;
  private night!: NightView;
  private weather!: WeatherView;
  private sounds!: Sounds;
  private tide!: Tide;
  private readonly swell = new Swell();
  private readonly surfHint = new SurfHint();
  private waves!: WavesView;
  private traffic!: Traffic;
  private trafficView!: TrafficView;
  private neighbours!: Neighbours;
  private neighboursView!: NeighboursView;
  private player!: Actor;
  private playerView!: ActorView;
  private fleetView!: FleetView;
  private action!: ActionButton;
  private net!: Net;
  private others!: Others;
  private chat!: Chat;
  private debugMap!: DebugMap;
  private debugPanel!: DebugPanel;

  constructor(controls: Input) {
    super('world');
    this.controls = controls;
  }

  create() {
    const world = new WorldMap(data);
    const { spawn } = data;
    this.ground = new Ground(this, world);
    this.waves = new WavesView(this, world, this.swell);
    this.interior = new InteriorView(this, world);
    this.gates = new GateView(this, world);
    this.beach = new BeachView(this, world);
    this.tide = new Tide((level) => {
      this.ground.redraw(world.rise(level));
      this.beach.tideChanged();
    });
    this.fumes = new FumesView(this, world);
    this.gulls = new GullsView(this, world);
    this.herds = new Herds(world);
    this.cows = this.herds.beasts.filter((b) => b.kind === 'cow');
    this.herdsView = new HerdsView(this, this.herds);
    this.hoguera = new HogueraView(this, world);
    addLamps(this, world);
    this.tallTrees = new TallTreesView(this, world);
    this.player = new Actor(world, spawn.x, spawn.y);
    this.playerView = new ActorView(this, this.player);
    this.traffic = new Traffic(world, CARS);
    this.trafficView = new TrafficView(this, this.traffic, (car, twice) => this.sounds.horn(car.id, twice, Math.hypot(car.x - this.player.x, car.y - this.player.y)));
    this.sky = new Sky();
    this.night = new NightView(this, world, this.traffic);
    this.weather = new WeatherView(this, world);
    this.sounds = new Sounds(world);
    this.neighbours = new Neighbours(world, NEIGHBOURS);
    this.neighboursView = new NeighboursView(this, this.neighbours, world);
    this.player.obstacle = (x, y) => this.traffic.covers(x, y) || this.herds.covers(x, y);
    const fleet = new Fleet(world);
    this.fleet = fleet;
    this.fleetView = new FleetView(this, fleet);
    this.action = new ActionButton(fleet, this.player, () => this.football.action(this.player));
    this.net = new Net(this.player, fleet);
    this.football = new Football(world);
    this.kidsView = new KidsView(this, world, this.football);
    this.net.onKick = (kick) => this.football.receive(kick);
    this.football.onKick = (kick, hard) => {
      this.net.kick(kick);
      this.sounds.kick(hard);
    };
    this.football.onGoal = () => {
      const { ball } = this.football;
      const away = Math.hypot(ball.x - this.player.x, ball.y - this.player.y);
      if (this.football.playing) this.kidsView.cheer();
      else if (away < 16) toast('¡GOOOL!', 2000);
      if (this.football.playing) this.sounds.cheer(away);
    };
    this.others = new Others(this, world);
    fleet.mates = () =>
      [...this.net.others.values()].flatMap(({ id, state }) => {
        const actor = this.others.get(id)?.actor;
        return actor ? [{ id, actor, ride: state.travel === 'boat' ? state.ride : null }] : [];
      });
    this.chat = new Chat(this.net, this.player, this.others);
    this.debugMap = new DebugMap(world, this.player, fleet);
    this.debugPanel = new DebugPanel(this, world, this.player, fleet, this.debugMap, this.net);
    const friends = new FriendsPanel(this.net, (id) => {
      const friend = this.others.get(id)?.actor;
      if (friend) fleet.place(this.player, friend.x, friend.y, friend.travel === 'boat' ? 'boat' : 'foot');
    });
    this.net.onChange = (moved) => {
      if (moved) return this.others.get(moved.id)?.apply(moved.state);
      this.others.sync(this.net.others);
      friends.render();
    };
    new StartScreen((look) => {
      this.sounds.start();
      this.net.look = look;
      this.playerView.wear(look);
      void friends.start();
    });
    this.scale.on('resize', this.fitZoom, this);
    this.fitZoom();
    this.follow();
  }

  update(time: number, delta: number) {
    // After a long pause (hidden tab) lost time is not caught up.
    const direction = this.debugMap.isOpen || this.fleet.aboard ? null : this.controls.direction;
    const seconds = Math.min(delta, 100) / 1000;
    this.swell.setTime(Date.now() + this.net.clock);
    this.swell.carry(this.player, direction);
    const now = Date.now() + this.net.clock;
    const players = [this.player, ...this.others.actors];
    const crossing = this.neighbours.people.filter((p) => p.crossing);
    this.traffic.update(now, seconds, [...players, ...crossing].map(({ x, y }) => ({ x: x + 0.5, y: y + 0.5 })));
    this.tide.update(now, time);
    this.neighbours.rising = this.tide.rising;
    this.herds.update(now);
    this.sky.update(now, seconds);
    const raining = this.sky.rain > 0.05;
    this.neighbours.raining = raining;
    this.neighbours.update(now, seconds, players, (x, y) => this.traffic.covers(x, y), (id, text) => this.neighboursView.say(id, text));
    this.fleet.push(this.player, direction);
    this.net.track(direction);
    this.player.update(seconds, direction);
    this.football.playing = !this.sky.unpleasant;
    this.football.update(now, seconds);
    this.football.touch(this.player);
    this.others.move(seconds);
    this.fleet.board(this.player);
    this.others.draw(this.sky.pouring);
    this.surfHint.update(this.player);
    this.gates.update(players);
    this.playerView.update(this.sky.pouring && this.player.y < data.outdoors);
    this.fleetView.update();
    this.action.update(!this.debugMap.isOpen);
    this.follow();
    const view = this.view();
    this.ground.update(view, time);
    this.interior.update(this.player, view, this.cameras.main.zoom, time);
    this.waves.update(view, time);
    this.neighboursView.update(view, this.cameras.main.zoom, this.sky.pouring);
    this.trafficView.update(view, this.cameras.main.zoom);
    this.beach.update(time, this.sky.unpleasant);
    this.fumes.update(view, time);
    this.gulls.update(view, time);
    this.herdsView.update(view, time);
    this.kidsView.update(view, this.cameras.main.zoom, now, time);
    this.hoguera.update(time);
    this.tallTrees.update(this.playerView.center, delta);
    this.night.update(this.sky, view, this.playerView.center);
    this.weather.update(this.sky, now, time, seconds, view);
    this.sounds.drive(this.traffic.cars, this.player);
    this.sounds.outboard([this.player, ...this.others.actors], this.player);
    this.sounds.update(this.sky, now, time, this.player, this.cows);
    this.debugPanel.update(view, this.tide.text);
    this.others.placeNames(view, this.cameras.main.zoom);
    this.chat.update(view, this.cameras.main.zoom, this.playerView.center, !this.debugMap.isOpen, this.playerView.covered);
  }

  private fitZoom() {
    const { width, height } = this.scale;
    // Integer zoom, so all pixels come out the same size.
    this.cameras.main.setZoom(Math.max(2, Math.floor(Math.min(width, height) / (VIEW_TILES * TILE))));
  }

  /** Visible area in world pixels, centred on the player and kept inside the map. */
  private view() {
    const zoom = this.cameras.main.zoom;
    const width = this.scale.width / zoom;
    const height = this.scale.height / zoom;
    const center = (player: number, visible: number, total: number) =>
      visible >= total ? (total - visible) / 2 : Math.min(Math.max(player - visible / 2, 0), total - visible);
    const player = this.playerView.center;
    const room = data.interiors.find((r) => player.x >= r.x * TILE && player.x < (r.x + r.wide) * TILE && player.y >= r.y * TILE && player.y < (r.y + r.high) * TILE);
    if (room)
      return {
        x: room.x * TILE + center(player.x - room.x * TILE, width, room.wide * TILE),
        y: room.y * TILE + center(player.y - room.y * TILE, height, room.high * TILE),
        width,
        height,
      };
    return {
      x: center(player.x, width, data.width * TILE),
      y: center(player.y, height, data.outdoors * TILE),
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
