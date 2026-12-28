import { describe, expect, it } from 'vitest';
import { Actor, type Direction } from '../src/core/actor.ts';
import { Fleet } from '../src/core/fleet.ts';
import { WorldMap } from '../src/core/map.ts';
import { cleanName, MAX_PLAYERS, parseClientMessage, type State } from '../src/core/protocol.ts';
import { RemoteActor } from '../src/core/remote.ts';
import { Room } from '../src/core/room.ts';

const world = new WorldMap({
  width: 40, height: 6, metersPerTile: 1, origin: { lat: 0, lon: 0 }, spawn: { x: 0, y: 3 },
  terrain: ['~', '~', '.', 'A', 'A', 'A'].map((t) => t.repeat(40)),
  buildings: [], islands: [], places: [],
  vehicles: [{ kind: 'bike', x: 1, y: 3 }, { kind: 'boat', x: 5, y: 1 }],
});
const foot = (x: number, y = 3): State =>
  ({ x, y, facing: 'down', want: null, travel: 'foot', ride: null, boost: 1, ghost: false });
const bike = (x: number): State => ({ ...foot(x), travel: 'bike', ride: 0 });

describe('sala', () => {
  it('una bici es de quien la coge primero, y queda donde la deja', () => {
    const room = new Room(world);
    room.join('ana', 'Ana', foot(0));
    room.join('leo', 'Leo', foot(2));
    expect(room.update('ana', bike(1))).toBe(true);
    expect(room.update('leo', bike(1))).toBe(true);
    expect(room.vehicles[0].by).toBe('ana');
    expect(room.players.get('leo')!.state).toMatchObject({ travel: 'foot', ride: null });
    room.update('ana', foot(9), { x: 8, y: 3 });
    expect(room.vehicles[0]).toMatchObject({ by: null, x: 8, y: 3 });
    room.update('leo', bike(8));
    expect(room.vehicles[0].by).toBe('leo');
  });

  it('al irse alguien, su barca queda en el mar', () => {
    const room = new Room(world);
    room.join('ana', 'Ana', { ...foot(5, 1), travel: 'boat', ride: 1 });
    room.update('ana', { ...foot(9, 0), travel: 'boat', ride: 1 });
    expect(room.leave('ana')).toBe(true);
    expect(room.vehicles[1]).toMatchObject({ by: null, x: 9, y: 0 });
    room.reset();
    expect(room.vehicles).toEqual(world.vehicles());
  });

  it('tras un reinicio, quien vuelve recupera su barca', () => {
    const vehicles = world.vehicles().map((v) => ({ ...v, by: v.kind === 'boat' ? 'antes' : null }));
    const room = new Room(world, vehicles);
    room.releaseAbsent();
    room.join('ahora', 'Ana', { ...foot(9, 0), travel: 'boat', ride: 1 });
    expect(room.vehicles[1].by).toBe('ahora');
  });

  it('tiene un máximo y da un aspecto distinto a cada uno', () => {
    const room = new Room(world);
    const looks = Array.from({ length: MAX_PLAYERS }, (_, i) => room.join(`j${i}`, 'x', foot(0))!.look);
    expect(new Set(looks).size).toBe(MAX_PLAYERS);
    expect(room.join('otro', 'x', foot(0))).toBeNull();
  });
});

describe('mensajes', () => {
  const hello = { t: 'hello', v: 1, name: ' Ana\n\u202e  ', token: 'x'.repeat(20), state: foot(1) };
  it('acepta los buenos y limpia el nombre', () => {
    expect(parseClientMessage(JSON.stringify(hello))).toMatchObject({ t: 'hello', name: 'Ana' });
    expect(parseClientMessage(JSON.stringify({ t: 'state', state: bike(1), drop: { x: 1, y: 2 } }))).not.toBeNull();
    expect(cleanName('🏖️'.repeat(30)).length).toBeLessThan(60);
  });
  it('rechaza los malos', () => {
    const bad: unknown[] = [
      null, 3, 'hola', { t: 'nada' }, { ...hello, token: 'corto' }, { ...hello, name: 7 }, { ...hello, state: null },
      ...[{ x: 1.5 }, { x: -1 }, { y: '3' }, { facing: 'norte' }, { travel: 'avion' }, { ride: 3 }, { boost: 100 }, { ghost: 1 }]
        .map((wrong) => ({ t: 'state', state: { ...foot(1), ...wrong } })),
      { t: 'state', state: foot(1), drop: { x: 'a', y: 1 } },
    ];
    for (const m of bad) expect(parseClientMessage(JSON.stringify(m)), JSON.stringify(m)).toBeNull();
    expect(parseClientMessage('{')).toBeNull();
    expect(parseClientMessage(JSON.stringify({ ...hello, name: 'a'.repeat(2000) }))).toBeNull();
  });
});

describe('ver a los demás', () => {
  it('con un aviso por cambio, el otro acaba en el mismo sitio aunque la red vaya a tirones', () => {
    const here = new Actor(world, 0, 3);
    const there = new RemoteActor(world, foot(0));
    const mail: { at: number; state: State }[] = [];
    // Derecha, toque corto abajo (solo gira), derecha, abajo, izquierda y quieto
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

describe('bicis y barcas en una sala', () => {
  it('respeta lo que se acaba de coger o dejar, y se baja si otro se adelantó', () => {
    const fleet = new Fleet(world);
    const actor = new Actor(world, 0, 3);
    fleet.enter('ana');
    fleet.action(actor)!.run();
    fleet.sync(world.vehicles(), actor); // lista antigua: aún aparcada
    expect(fleet.riding?.id).toBe(0);
    actor.teleport(20, 3);
    fleet.action(actor)!.run();
    expect(fleet.takeDrop()).toEqual({ x: 20, y: 3 });
    fleet.sync(world.vehicles().map((v) => (v.id ? v : { ...v, by: 'ana' })), actor); // aún la lleva
    expect(fleet.riding).toBeNull();
    expect(fleet.parked[0]).toMatchObject({ x: 20, y: 3 });
    fleet.action(actor)!.run();
    fleet.sync(world.vehicles().map((v) => (v.id ? v : { ...v, by: 'leo' })), actor);
    expect([actor.travel, fleet.riding]).toEqual(['foot', null]);
  });
});
