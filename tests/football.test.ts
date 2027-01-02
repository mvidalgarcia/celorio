import { describe, expect, it } from 'vitest';
import { Football, type Kick } from '../src/core/football.ts';
import { WorldMap, type MapData } from '../src/core/map.ts';
import { parseClientMessage } from '../src/core/protocol.ts';
import json from '../src/map.json';

const world = new WorldMap(json as unknown as MapData);
const court = world.data.courts[0];
const middle = { x: court.x + court.wide / 2, y: court.y + court.high / 2 };
const on = (p: { x: number; y: number }) => p.x >= court.x && p.x <= court.x + court.wide && p.y >= court.y && p.y <= court.y + court.high;

describe('Football', () => {
  it('is played by the children on their court, and the same for everyone', () => {
    const [a, b] = [new Football(world), new Football(world)];
    a.playing = b.playing = true;
    let goals = 0;
    a.onGoal = () => goals++;
    for (let now = 1e12; now < 1e12 + 60_000; now += 50) {
      a.update(now, 0.05);
      expect(on(a.ball)).toBe(true);
      for (const k of a.kids) expect(on(k)).toBe(true);
    }
    b.update(1e12 + 59_950, 0.05);
    expect(b.ball).toEqual(a.ball);
    expect(goals).toBeGreaterThan(1);
  });

  it('can be joined: a shot at the goal goes in, and then the children take the ball back', () => {
    const game = new Football(world);
    let [goals, kicks] = [0, [] as Kick[]];
    game.onGoal = () => goals++;
    game.onKick = (k) => kicks.push(k);
    game.update(1000, 0.05);
    expect(game.ball).toMatchObject(middle);
    const player = { position: { x: middle.x - 0.5, y: middle.y }, facing: 'up' as const, travel: 'foot', swimming: false, moving: true };
    game.action(player)!.run();
    expect(kicks).toHaveLength(1);
    for (let now = 1000; now < 9000; now += 50) game.update(now, 0.05);
    expect(goals).toBe(1);
    expect(game.ball.y).toBeLessThan(court.y + 2);
    const resting = { ...game.ball };
    game.update(1e6, 0.05);
    expect(game.ball).toEqual(resting); // nobody there to take it
    game.playing = true;
    game.update(1e6, 0.05);
    expect(game.ball).not.toEqual(resting);
  });

  it('follows whoever walks into the ball, and ends up in the same place for the others', () => {
    const [mine, theirs] = [new Football(world), new Football(world)];
    mine.onKick = (k) => theirs.receive({ ...k });
    mine.update(1000, 0.05);
    mine.touch({ position: { x: middle.x - 1, y: middle.y - 0.75 }, facing: 'right', moving: true, travel: 'foot', swimming: false });
    for (const g of [mine, theirs]) g.update(9000, 0.05);
    expect(mine.ball.x).toBeGreaterThan(middle.x + 1);
    expect(theirs.ball).toEqual(mine.ball);
  });

  it('never leaves the ball inside anything', () => {
    for (let i = 0; i < 72; i++) {
      const game = new Football(world);
      const turn = (i / 72) * Math.PI * 2;
      game.receive({ ...middle, vx: Math.cos(turn) * 20, vy: Math.sin(turn) * 20, at: 0 });
      game.update(60_000, 0.05);
      const { x, y } = game.ball;
      expect(world.isWalkable(Math.floor(x), Math.floor(y)) || on(game.ball), `${x},${y}`).toBe(true);
    }
  });

  it('only takes possible kicks from the network', () => {
    const kick = (k: unknown) => parseClientMessage(JSON.stringify({ t: 'kick', kick: k }));
    expect(kick({ x: 90.5, y: 500, vx: 3, vy: -4 })).toEqual({ t: 'kick', kick: { x: 90.5, y: 500, vx: 3, vy: -4 } });
    for (const bad of [null, {}, { x: 1, y: 1, vx: 300, vy: 0 }, { x: -1, y: 1, vx: 0, vy: 0 }, { x: '1', y: 1, vx: 0, vy: 0 }]) expect(kick(bad)).toBeNull();
  });
});
