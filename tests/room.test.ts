import { describe, expect, it } from 'vitest';
import { Actor, type Direction } from '../src/core/actor.ts';
import { Fleet } from '../src/core/fleet.ts';
import { WorldMap } from '../src/core/map.ts';
import { cleanName, HEARING, HEARING_MARGIN, MAX_PLAYERS, parseClientMessage, SAY_LENGTH, type State, VERSION, within } from '../src/core/protocol.ts';
import { RemoteActor } from '../src/core/remote.ts';
import { Room } from '../src/core/room.ts';

const world = new WorldMap({
  width: 40, height: 6, metersPerTile: 1, origin: { lat: 0, lon: 0 }, spawn: { x: 0, y: 3 },
  terrain: ['~', '~', '.', 'A', 'A', 'A'].map((t) => t.repeat(40)),
  buildings: [], islands: [], gardens: { ways: [], bushes: [], trees: [] }, outdoors: 1e4, interiors: [], courts: [], crossings: [], drives: [], strolls: [], sunbathers: [], bathers: [], gulls: [], herds: [], places: [],
  vehicles: [{ kind: 'bike', x: 1, y: 3 }, { kind: 'boat', x: 5, y: 1 }],
});
const foot = (x: number, y = 3): State =>
  ({ x, y, facing: 'down', want: null, travel: 'foot', ride: null, boost: 1, ghost: false, wave: false });
const bike = (x: number): State => ({ ...foot(x), travel: 'bike', ride: 0 });

describe('room', () => {
  it('a bike belongs to whoever takes it first, and stays where they leave it', () => {
    const room = new Room(world);
    room.join('ana', 'Ana', 0, foot(0));
    room.join('leo', 'Leo', 0, foot(2));
    expect(room.update('ana', bike(1))).toBe(true);
    expect(room.update('leo', bike(1))).toBe(true);
    expect(room.vehicles[0].by).toBe('ana');
    expect(room.players.get('leo')!.state).toMatchObject({ travel: 'foot', ride: null });
    room.update('ana', foot(9), { x: 8, y: 3 });
    expect(room.vehicles[0]).toMatchObject({ by: null, x: 8, y: 3 });
    room.update('leo', bike(8));
    expect(room.vehicles[0].by).toBe('leo');
  });

  it('several share a boat, and it passes on when the one rowing gets off', () => {
    const inBoat = (x: number, y: number): State => ({ ...foot(x, y), travel: 'boat', ride: 1 });
    const room = new Room(world);
    room.join('ana', 'Ana', 0, inBoat(5, 1));
    room.join('leo', 'Leo', 0, inBoat(5, 1));
    expect(room.players.get('leo')!.state.travel).toBe('boat');
    room.update('ana', inBoat(8, 0));
    expect(room.players.get('leo')!.state).toMatchObject({ x: 8, y: 0 });
    room.leave('ana');
    expect(room.vehicles[1].by).toBe('leo');
    room.leave('leo');
    expect(room.vehicles[1].by).toBe(null);
  });

  it('when someone leaves, their boat stays at sea', () => {
    const room = new Room(world);
    room.join('ana', 'Ana', 0, { ...foot(5, 1), travel: 'boat', ride: 1 });
    room.update('ana', { ...foot(9, 0), travel: 'boat', ride: 1 });
    expect(room.leave('ana')).toBe(true);
    expect(room.vehicles[1]).toMatchObject({ by: null, x: 9, y: 0 });
    room.reset();
    expect(room.vehicles).toEqual(world.vehicles());
  });

  it('after a restart, a returning player gets their boat back', () => {
    const vehicles = world.vehicles().map((v) => ({ ...v, by: v.kind === 'boat' ? 'antes' : null }));
    const room = new Room(world, vehicles);
    room.releaseAbsent();
    room.join('ahora', 'Ana', 0, { ...foot(9, 0), travel: 'boat', ride: 1 });
    expect(room.vehicles[1].by).toBe('ahora');
  });

  it('only those nearby might hear what someone says', () => {
    const room = new Room(world);
    room.join('ana', 'Ana', 0, foot(0));
    room.join('leo', 'Leo', 0, foot(HEARING));
    room.join('eva', 'Eva', 0, foot(HEARING + HEARING_MARGIN + 1));
    expect([...room.near('ana')]).toEqual(['leo']);
    expect([...room.near('nadie')]).toEqual([]);
    expect(within(HEARING, foot(0), foot(HEARING))).toBe(true);
    expect(within(HEARING, foot(0), foot(HEARING + 1))).toBe(false);
  });

  it('has a maximum and lets everyone be who they chose, even if repeated', () => {
    const room = new Room(world);
    const looks = Array.from({ length: MAX_PLAYERS }, (_, i) => room.join(`j${i}`, 'x', i % 3, foot(0))!.look);
    expect(looks).toEqual(looks.map((_, i) => i % 3));
    expect(room.join('otro', 'x', 0, foot(0))).toBeNull();
  });
});

describe('surfboards in a room', () => {
  const surfing = (x: number, y: number): State => ({ ...foot(x, y), travel: 'surf', ride: 2, wave: true });
  const beach = new WorldMap({ ...world.data, vehicles: [...world.data.vehicles, { kind: 'surf', x: 7, y: 2 }] });

  it('when a surfer leaves, the board washes ashore', () => {
    const room = new Room(beach);
    room.join('ana', 'Ana', 0, surfing(9, 0));
    expect(room.vehicles[2].by).toBe('ana');
    room.leave('ana');
    expect(room.vehicles[2]).toMatchObject({ by: null, x: 9, y: 2 });
  });

  it('a room saved before there were surfboards gets them', () => {
    const saved = world.vehicles().map((v) => ({ ...v, x: v.x + 1 }));
    expect(new Room(beach, saved).vehicles).toEqual([...saved, beach.vehicles()[2]]);
  });

  it('others see the surfer go with the wave, and only on a surfboard', () => {
    const remote = new RemoteActor(beach, surfing(9, 0));
    for (let i = 0; i < 60; i++) remote.update(1 / 60);
    expect([remote.actor.x, remote.actor.y, remote.actor.wave]).toEqual([9, 1, false]);
    const sent = (state: object) => parseClientMessage(JSON.stringify({ t: 'state', state })) as { state: State };
    expect(sent(surfing(9, 0)).state.wave).toBe(true);
    expect(sent({ ...foot(1), wave: true }).state.wave).toBe(false);
  });
});

describe('messages', () => {
  const hello = { t: 'hello', v: VERSION, name: ' Ana\n\u202e  ', look: 2, token: 'x'.repeat(20), state: foot(1) };
  it('accepts good ones and cleans the name', () => {
    expect(parseClientMessage(JSON.stringify(hello))).toMatchObject({ t: 'hello', name: 'Ana', look: 2 });
    expect(parseClientMessage(JSON.stringify({ t: 'state', state: bike(1), drop: { x: 1, y: 2 } }))).not.toBeNull();
    expect(cleanName('🏖️'.repeat(30)).length).toBeLessThan(60);
  });
  it('still understands the greeting of older versions, to ask them to reload', () => {
    expect(parseClientMessage(JSON.stringify({ ...hello, v: 1, look: undefined }))).toMatchObject({ t: 'hello', v: 1 });
  });
  it('cleans and shortens what is said, and drops it if nothing is left', () => {
    const said = (text: unknown) => parseClientMessage(JSON.stringify({ t: 'say', text }));
    expect(said(' hola\n  Leo\u202e ')).toEqual({ t: 'say', text: 'hola Leo' });
    expect(said('a'.repeat(300))).toEqual({ t: 'say', text: 'a'.repeat(SAY_LENGTH) });
    for (const nothing of ['', ' \n ', 7, null, undefined]) expect(said(nothing)).toBeNull();
  });
  it('rejects bad ones', () => {
    const bad: unknown[] = [
      null, 3, 'hola', { t: 'nada' }, { ...hello, token: 'corto' }, { ...hello, name: 7 }, { ...hello, look: undefined }, { ...hello, look: -1 }, { ...hello, look: 'a' }, { ...hello, state: null },
      ...[{ x: 1.5 }, { x: -1 }, { y: '3' }, { facing: 'norte' }, { travel: 'avion' }, { ride: 3 }, { boost: 100 }, { ghost: 1 }]
        .map((wrong) => ({ t: 'state', state: { ...foot(1), ...wrong } })),
      { t: 'state', state: foot(1), drop: { x: 'a', y: 1 } },
    ];
    for (const m of bad) expect(parseClientMessage(JSON.stringify(m)), JSON.stringify(m)).toBeNull();
    expect(parseClientMessage('{')).toBeNull();
    expect(parseClientMessage(JSON.stringify({ ...hello, name: 'a'.repeat(2000) }))).toBeNull();
  });
});

describe('seeing others', () => {
  it('with one message per change, the other player ends up in the same place even on a jittery network', () => {
    const here = new Actor(world, 0, 3);
    const there = new RemoteActor(world, foot(0));
    const mail: { at: number; state: State }[] = [];
    // Right, quick tap down (turn only), right, down, left and stop
    const plan: [number, Direction | null][] = [[0, 'right'], [70, null], [80, 'down'], [83, null], [100, 'right'], [160, 'down'], [175, 'left'], [230, null]];
    let want: Direction | null = null;
    let worst = 0;
    let sent = 0;
    for (let f = 0; f < 330; f++) {
      const next = plan.find(([at]) => at === f);
      if (next) {
        want = next[1];
        mail.push({ at: f + 4 + (sent++ % 3) * 3, state: { ...foot(here.x, here.y), facing: here.facing, want } });
      }
      here.update(1 / 60, want);
      while (mail.length && mail[0].at <= f) there.apply(mail.shift()!.state);
      there.update(1 / 60);
      worst = Math.max(worst, Math.abs(here.position.x - there.actor.position.x) + Math.abs(here.position.y - there.actor.position.y));
    }
    expect(sent).toBe(8);
    expect(there.actor.position).toEqual(here.position);
    expect(there.actor.facing).toBe(here.facing);
    expect(worst).toBeLessThan(3);
  });
});

describe('bikes and boats in a room', () => {
  it('keeps what was just taken or left, and gets off if someone else was faster', () => {
    const fleet = new Fleet(world);
    const actor = new Actor(world, 0, 3);
    fleet.enter('ana');
    fleet.action(actor)!.run();
    fleet.sync(world.vehicles(), actor); // stale list: still parked
    expect(fleet.riding?.id).toBe(0);
    actor.teleport(20, 3);
    fleet.action(actor)!.run();
    expect(fleet.takeDrop()).toEqual({ x: 20, y: 3 });
    fleet.sync(world.vehicles().map((v) => (v.id ? v : { ...v, by: 'ana' })), actor); // still in use
    expect(fleet.riding).toBeNull();
    expect(fleet.parked[0]).toMatchObject({ x: 20, y: 3 });
    fleet.action(actor)!.run();
    fleet.sync(world.vehicles().map((v) => (v.id ? v : { ...v, by: 'leo' })), actor);
    expect([actor.travel, fleet.riding]).toEqual(['foot', null]);
  });
});
