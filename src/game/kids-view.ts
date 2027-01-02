import type Phaser from 'phaser';
import { CHARACTER, CROWD, drawCharacter, KIDS } from '../art/character.ts';
import { BALL, drawBall } from '../art/football.ts';
import { TILE } from '../art/tiles.ts';
import type { Direction } from '../core/actor.ts';
import type { Football } from '../core/football.ts';
import type { WorldMap } from '../core/map.ts';
import { say, stayOnScreen } from './bubble.ts';
import { sheet } from './neighbours-view.ts';

const CHEERS = ['¡GOOOOL!', '¡Goool de Celorio!', '¡Golaaazo!', '¡Toma, ho!'];
const SHOUTS = ['¡Pásala!', '¡Aquí, aquí!', '¡Chuta, ho!', '¡A min, a min!', '¡Equí solu!', '¡Falta!', '¡Que nun fue, ne!'];
const PLAYS = ['¡Mírame, mama!', '¡Tobogán va!', '¡Agora tócame a min!', '¡Más alto!', '¡Nun m’alcances!'];

/** Seconds, pixels from the corner of the climbing frame, and which way they look. */
type Stop = [seconds: number, x: number, y: number, facing: Direction, still?: boolean];
/** Up the steps, along to a tower, down its slide and back again running. */
const WAYS: Stop[][] = [
  [[0, 60, 60, 'up'], [1, 60, 40, 'left'], [2, 40, 30, 'left'], [3, 38, 30, 'left', true], [4, 2, 50, 'left', true], [5, -2, 58, 'down'], [7.5, 44, 72, 'right'], [8.5, 60, 60, 'up']],
  [[0, 62, 62, 'up'], [1, 62, 42, 'right'], [2.2, 78, 27, 'right'], [3.4, 84, 26, 'right', true], [4.2, 106, 46, 'right', true], [5, 108, 56, 'down'], [7.5, 74, 72, 'left'], [8.5, 62, 62, 'up']],
  [[0, -14, 74, 'right'], [4, 112, 74, 'up'], [5, 118, 20, 'left'], [6, 112, 4, 'left'], [10, -12, 2, 'down'], [12, -14, 74, 'right']],
];

/** The children of the sports court, with their ball, and those of the playground. */
export class KidsView {
  private readonly football: Football;
  private readonly players: { image: Phaser.GameObjects.Image; label: HTMLElement }[];
  private readonly climbers: { image: Phaser.GameObjects.Image; label: HTMLElement }[];
  private readonly rider: Phaser.GameObjects.Image;
  private readonly parent: Phaser.GameObjects.Image;
  private readonly ball: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly frame: { x: number; y: number };
  private readonly springer: { x: number; y: number };
  private turned = 0;
  private sayAt = 0;
  private last = { x: 0, y: 0 };

  constructor(scene: Phaser.Scene, world: WorldMap, football: Football) {
    this.football = football;
    KIDS.forEach((look, i) => sheet(scene, `kid-${i}`, CHARACTER, (c, x, y, dir, f) => drawCharacter(c, x, y, dir, f, look)));
    sheet(scene, 'parent', CHARACTER, (c, x, y, dir, f) => drawCharacter(c, x, y, dir, f, CROWD[5]));
    const texture = scene.textures.createCanvas('ball', BALL.size * BALL.frames, BALL.size)!;
    for (let i = 0; i < BALL.frames; i++) {
      drawBall(texture.context, i * BALL.size, i);
      texture.add(i, 0, i * BALL.size, 0, BALL.size, BALL.size);
    }
    texture.refresh();
    const layer = document.getElementById('names')!;
    const child = (look: number) => {
      const label = document.createElement('div');
      layer.append(label);
      return { image: scene.add.image(0, 0, `kid-${look}`).setOrigin(0), label };
    };
    this.players = football.kids.map(({ id }) => child(id));
    this.climbers = WAYS.map((_, i) => child(8 + i));
    this.rider = scene.add.image(0, 0, 'kid-7', 'down-0').setOrigin(0);
    this.parent = scene.add.image(0, 0, 'parent', 'down-0').setOrigin(0);
    this.ball = scene.add.image(0, 0, 'ball', 0);
    this.shadow = scene.add.ellipse(0, 0, 6, 3, 0x202040, 0.3).setDepth(0.6);
    this.frame = world.data.buildings.find((b) => b.kind === 'playground')!;
    this.springer = world.data.buildings.find((b) => b.kind === 'springer')!;
    const bench = world.data.buildings.find((b) => b.kind === 'bench')!;
    this.parent.setPosition(bench.x * TILE + 9, bench.y * TILE - 7).setDepth(1 + bench.y);
  }

  /** Somebody has scored: those who are nearby hear it from one of the children. */
  cheer() {
    const { ball } = this.football;
    const near = this.football.kids.map((k, i) => ({ i, away: Math.hypot(k.x - ball.x, k.y - ball.y) })).sort((a, b) => a.away - b.away);
    for (const { i } of near.slice(1, 3)) say(this.players[i].label, CHEERS[Math.floor(Math.random() * CHEERS.length)]);
  }

  update(view: { x: number; y: number; width: number; height: number }, zoom: number, now: number, time: number) {
    const { ball, kids, playing } = this.football;
    const seen = (x: number, y: number) => x > view.x - 30 && x < view.x + view.width + 30 && y > view.y - 30 && y < view.y + view.height + 40;
    const place = ({ image, label }: (typeof this.players)[number], x: number, y: number, pose: string, depth: number) => {
      const near = playing && seen(x, y);
      image.setVisible(near);
      label.hidden = !near;
      if (!near) return;
      image.setFrame(pose).setPosition(x, y).setDepth(depth);
      stayOnScreen(label, Math.round((x + 8 - view.x) * zoom), Math.round((y - 1 - view.y) * zoom));
    };
    kids.forEach((kid, i) => {
      const step = Math.floor(kid.walked * 2);
      const pose = `${kid.facing}-${!kid.moving || step % 2 === 0 ? 0 : 1 + ((step >> 1) % 2)}`;
      place(this.players[i], Math.round(kid.x * TILE) - 8, Math.round(kid.y * TILE) - 19, pose, kid.y);
    });

    WAYS.forEach((way, i) => {
      const at = (now / 1000 + i * 3.1) % way[way.length - 1][0];
      const n = way.findIndex((s, k) => at >= s[0] && at < way[k + 1][0]);
      const [from, to] = [way[n], way[n + 1]];
      const t = (at - from[0]) / (to[0] - from[0]);
      const pose = `${from[3]}-${from[4] ? 0 : Math.floor(time / 130) % 2 ? 1 + (Math.floor(time / 260) % 2) : 0}`;
      const [x, y] = [from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t];
      place(this.climbers[i], Math.round(this.frame.x * TILE + x), Math.round(this.frame.y * TILE + y), pose, this.frame.y + 6);
    });
    const [sx, sy] = [this.springer.x * TILE, this.springer.y * TILE];
    const lean = Math.sin(time / 230);
    this.rider.setVisible(playing && seen(sx, sy)).setPosition(sx + Math.round(lean * 2), sy - 12 + Math.round(Math.abs(lean))).setDepth(this.springer.y + 1);
    this.parent.setVisible(playing && seen(this.parent.x, this.parent.y));

    const [bx, by] = [ball.x * TILE, ball.y * TILE];
    const near = seen(bx, by);
    this.ball.setVisible(near);
    this.shadow.setVisible(near);
    if (near) {
      this.turned += Math.hypot(ball.x - this.last.x, ball.y - this.last.y) * 3;
      this.ball.setFrame(Math.floor(this.turned) % BALL.frames).setPosition(Math.round(bx), Math.round(by - 3 - ball.high * TILE)).setDepth(ball.y);
      this.shadow.setPosition(Math.round(bx), Math.round(by));
    }
    this.last = { x: ball.x, y: ball.y };

    if (!playing || time < this.sayAt) return;
    this.sayAt = time + 3500 + Math.random() * 5000;
    const talkers = [...this.players.slice(0, 6).map((p) => [p, SHOUTS] as const), ...this.climbers.map((p) => [p, PLAYS] as const)].filter(([p]) => p.image.visible);
    const one = talkers[Math.floor(Math.random() * talkers.length)];
    if (one) say(one[0].label, one[1][Math.floor(Math.random() * one[1].length)]);
  }
}
