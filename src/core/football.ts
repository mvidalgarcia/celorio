import type { Direction } from './actor.ts';
import { DELTA } from './actor.ts';
import type { Court, WorldMap } from './map.ts';
import { hash } from './route.ts';

/** The last time somebody kicked the ball: from where, in tiles, how fast, in tiles a second, and when by the server's clock. */
export type Kick = { x: number; y: number; vx: number; vy: number; at: number };
export type Kid = { id: number; x: number; y: number; facing: Direction; moving: boolean; walked: number };
type Point = { x: number; y: number };
type Flight = { path: Point[]; seconds: number; goal: number | null };

/** Fastest a ball can go. */
export const MAX_KICK = 20;
const TOUCH = 7;
const SHOT = 16;
/** Tiles from which the ball is touched on walking into it, and from which it can be shot. */
const CONTACT = 0.8;
const REACH = 1.5;
/** From one touch of the same player to the next. */
const TOUCH_MS = 260;
/** Steps a second in which the ball is worked out. */
const RATE = 60;
const AIR = 0.75;
const GRIP = 2.2;
const BOUNCE = 0.6;
/** Milliseconds between passes, and the part of them the ball is on its way. */
const BEAT = 1900;
const PASS = 0.55;
/** One goal at each end in so many passes. */
const ROUND = 14;
/** Milliseconds a ball lies still before the children take it back: near them, and far away. */
const SOON = 3200;
const LATER = 30_000;
const RETURN = 900;
const FIELD = 6;
const RUN = 5;

const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const towards = (dx: number, dy: number): Direction => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');

/**
 * The ball of the sports court and the children who play with it. Their game depends only on the clock, and the ball, once
 * a player has kicked it, only on that kick: with that, everyone in a room sees the same.
 */
export class Football {
  readonly ball = { x: 0, y: 0, high: 0, rolling: false };
  readonly kids: Kid[] = [];
  /** Are the children playing? They go home when it rains, and at night. */
  playing = false;
  /** Called when the ball goes in. */
  onGoal: () => void = () => {};
  /** Called when this browser's player kicks it. */
  onKick: (kick: Kick, hard: boolean) => void = () => {};
  private kicked: { kick: Kick; flight: Flight; cheered: boolean } | null = null;
  private now = 0;
  private touchedAt = 0;
  private scored = 0;
  private readonly court: Court;
  private readonly world: WorldMap;

  constructor(world: WorldMap) {
    this.world = world;
    this.court = world.data.courts[0];
    this.kids = Array.from({ length: FIELD + 2 }, (_, id) => ({ id, ...this.spot(id, 0), facing: 'down', moving: false, walked: 0 }));
    Object.assign(this.ball, this.centre);
  }

  private get centre(): Point {
    return { x: this.court.x + this.court.wide / 2, y: this.court.y + this.court.high / 2 };
  }

  get kick(): Kick | null {
    return this.kicked?.kick ?? null;
  }

  /** Somebody has kicked the ball, here or in another browser. */
  receive(kick: Kick | null) {
    const mine = this.kicked?.kick;
    // The server sends back to each one their own kicks: they are already on their way
    if (kick && mine && mine.x === kick.x && mine.y === kick.y && mine.vx === kick.vx && mine.vy === kick.vy) return;
    this.kicked = kick && { kick, flight: this.fly(kick), cheered: false };
  }

  update(now: number, seconds: number) {
    this.now = now;
    Object.assign(this.ball, this.ballAt(now));
    const live = this.isLive(now);
    const { ball } = this;
    if (this.kicked && !this.kicked.cheered && this.kicked.flight.goal !== null && now >= this.kicked.kick.at + this.kicked.flight.goal * 1000) {
      this.kicked.cheered = true;
      // Not for what happened before getting here
      if (now < this.kicked.kick.at + 6000) this.onGoal();
    }
    const beat = Math.floor(now / BEAT);
    if (!live && this.playing && beat !== this.scored && now / BEAT - beat > PASS) {
      this.scored = beat;
      if (this.isShot(beat)) this.onGoal();
    }
    const first = live && this.near(ball) ? this.kids.slice(0, FIELD).reduce((a, b) => (Math.hypot(a.x - ball.x, a.y - ball.y) <= Math.hypot(b.x - ball.x, b.y - ball.y) ? a : b)) : null;
    for (const kid of this.kids) {
      let to = this.kidAt(kid.id, now);
      if (live && kid.id < FIELD && this.near(ball)) to = mix(to, ball, 0.3);
      if (kid === first) to = { x: ball.x + (kid.x < ball.x ? -0.7 : 0.7), y: ball.y };
      const [dx, dy] = [to.x - kid.x, to.y - kid.y];
      const away = Math.hypot(dx, dy);
      const step = Math.min(away, RUN * seconds);
      kid.moving = away > 0.08;
      if (away > 12) Object.assign(kid, to);
      else if (kid.moving) {
        kid.x += (dx / away) * step;
        kid.y += (dy / away) * step;
        kid.walked += step;
        kid.facing = towards(dx, dy);
      } else kid.facing = towards(ball.x - kid.x, ball.y - kid.y);
    }
  }

  /** Walking into the ball takes it along with small touches. */
  touch(player: { position: Point; facing: Direction; moving: boolean; travel: string; swimming: boolean }) {
    if (player.travel !== 'foot' || !player.moving || player.swimming || this.now - this.touchedAt < TOUCH_MS) return;
    const d = DELTA[player.facing];
    const feet = { x: player.position.x + 0.5, y: player.position.y + 0.75 };
    const [dx, dy] = [this.ball.x - feet.x, this.ball.y - feet.y];
    if (Math.hypot(dx, dy) > CONTACT || dx * d.x + dy * d.y < -0.2) return;
    this.hit(d.x, d.y, TOUCH, false);
  }

  /** What the player can do with the ball, or null if it is out of reach. */
  action(player: { position: Point; facing: Direction; travel: string; swimming: boolean }): { label: string; run: () => void } | null {
    if (player.travel !== 'foot' || player.swimming) return null;
    if (Math.hypot(this.ball.x - player.position.x - 0.5, this.ball.y - player.position.y - 0.75) > REACH) return null;
    return { label: 'Chutar', run: () => this.shoot(player.facing) };
  }

  /** As far as it goes the way the player is looking, or at the goal if there is one that way. */
  private shoot(facing: Direction) {
    const d = DELTA[facing];
    let [dx, dy] = [d.x, d.y];
    if (d.y && this.near(this.ball)) {
      const goal = { x: this.centre.x + (Math.random() - 0.5) * 3, y: d.y < 0 ? this.court.y + 1 : this.court.y + this.court.high - 1 };
      const [gx, gy] = [goal.x - this.ball.x, goal.y - this.ball.y];
      if (gy * d.y > 1 && Math.abs(gx) < Math.abs(gy) * 1.5) [dx, dy] = [gx / Math.hypot(gx, gy), gy / Math.hypot(gx, gy)];
    }
    this.hit(dx, dy, SHOT, true);
  }

  private hit(dx: number, dy: number, speed: number, hard: boolean) {
    const round = (n: number) => Math.round(n * 100) / 100;
    const kick = { x: round(this.ball.x), y: round(this.ball.y), vx: round(dx * speed), vy: round(dy * speed), at: this.now };
    this.touchedAt = this.now;
    this.kicked = { kick, flight: this.fly(kick), cheered: false };
    this.onKick(kick, hard);
  }

  private near({ x, y }: Point) {
    const { court: c } = this;
    return x > c.x - 2 && x < c.x + c.wide + 2 && y > c.y - 2 && y < c.y + c.high + 2;
  }

  /** When the children take the ball back. */
  private backAt(): number {
    if (!this.kicked) return -Infinity;
    const { kick, flight } = this.kicked;
    return kick.at + flight.seconds * 1000 + (this.near(flight.path[flight.path.length - 1]) ? SOON : LATER);
  }

  private isLive(now: number) {
    return !!this.kicked && (!this.playing || now < this.backAt());
  }

  private ballAt(now: number): { x: number; y: number; high: number; rolling: boolean } {
    if (this.kicked) {
      const { kick, flight } = this.kicked;
      const since = Math.max(0, now - kick.at) / 1000;
      const { path } = flight;
      if (this.isLive(now)) {
        const at = path[Math.min(path.length - 1, Math.floor(since * RATE))];
        const hard = Math.hypot(kick.vx, kick.vy) > TOUCH + 2;
        return { ...at, high: hard && since < 0.7 ? Math.sin((since / 0.7) * Math.PI) * 0.6 : 0, rolling: since < flight.seconds };
      }
      const back = (now - this.backAt()) / RETURN;
      if (this.playing && back < 1) {
        const game = this.game(now);
        return { ...mix(path[path.length - 1], game, smooth(Math.max(0, back))), high: 0, rolling: true };
      }
    }
    return this.playing ? this.game(now) : { ...this.centre, high: 0, rolling: false };
  }

  // ---------- The children's own game ----------

  private isShot(beat: number) {
    return beat % ROUND === ROUND - 1 || beat % ROUND === ROUND / 2 - 1;
  }

  private game(now: number): { x: number; y: number; high: number; rolling: boolean } {
    const beat = Math.floor(now / BEAT);
    const part = now / BEAT - beat;
    const to = this.holds(beat);
    if (part >= PASS) return { ...to, high: 0, rolling: false };
    const t = part / PASS;
    return { ...mix(this.holds(beat - 1), to, 1 - (1 - t) ** 2), high: this.isShot(beat) ? Math.sin(t * Math.PI) * 0.5 : 0, rolling: true };
  }

  /** Where the ball is at the end of a pass: at somebody's feet, or in the net. */
  private holds(beat: number): Point {
    const { court: c } = this;
    if (this.isShot(beat)) return { x: this.centre.x + (hash(beat, 8) - 0.5) * 1.8, y: beat % ROUND === ROUND - 1 ? c.y + 1.6 : c.y + c.high - 1.4 };
    // Each team has the even or the odd ones: it never goes back to the same one
    const who = 2 * Math.floor(hash(beat, 7) * (FIELD / 2)) + (beat % 2);
    const spot = this.spot(who, beat);
    return { x: spot.x + (hash(beat, 9) < 0.5 ? -0.45 : 0.45), y: spot.y + 0.1 };
  }

  /** Where each one goes in each pass. The last two keep the goals. Feet, in tiles. */
  private spot(id: number, beat: number): Point {
    const { court: c } = this;
    const [a, b] = [hash(beat, id * 2 + 20), hash(beat, id * 2 + 21)];
    if (id >= FIELD) return { x: this.centre.x + (a - 0.5) * 2, y: id === FIELD ? c.y + 2.7 : c.y + c.high - 2.6 };
    const row = Math.floor(id / 2);
    return { x: c.x + 3 + ((id % 2) * 0.5 + a * 0.5) * (c.wide - 6), y: c.y + 4.5 + ((row + b) / (FIELD / 2)) * (c.high - 9) };
  }

  private kidAt(id: number, now: number): Point {
    const beat = Math.floor(now / BEAT);
    return mix(this.spot(id, beat - 1), this.spot(id, beat), smooth(Math.min(1, (now / BEAT - beat) / 0.5)));
  }

  // ---------- The ball on its own ----------

  /** The whole way of the ball after a kick, until it stops. It bounces off whatever cannot be walked on. */
  private fly({ x, y, vx, vy }: Kick): Flight {
    const { court: c } = this;
    const path = [{ x, y }];
    let goal: number | null = null;
    /** -1 in the north goal, 1 in the south one. */
    const net = (px: number, py: number) =>
      Math.abs(px - this.centre.x) > 1.4 ? 0 : py < c.y + 2 && py > c.y + 0.8 ? -1 : py > c.y + c.high - 2 && py < c.y + c.high - 0.5 ? 1 : 0;
    const free = (px: number, py: number) => this.world.isWalkable(Math.floor(px), Math.floor(py)) || net(px, py) !== 0;
    // Something may have been built, or flooded, where it was
    if (!free(x, y)) return { path, seconds: 0, goal };
    for (let i = 1; i < RATE * 8; i++) {
      const speed = Math.hypot(vx, vy);
      if (speed < 0.25) break;
      const slower = Math.max(0, speed - (speed * AIR + GRIP) / RATE) / speed;
      vx *= slower;
      vy *= slower;
      if (free(x + vx / RATE, y)) x += vx / RATE;
      else vx *= -BOUNCE;
      if (free(x, y + vy / RATE)) y += vy / RATE;
      else vy *= goal === null ? -BOUNCE : 0;
      const into = net(x, y);
      if (goal === null && into && vy * into > 0) goal = i / RATE;
      if (goal !== null) {
        vx *= 0.9;
        vy *= 0.94;
      }
      path.push({ x, y });
    }
    return { path, seconds: (path.length - 1) / RATE, goal };
  }
}
