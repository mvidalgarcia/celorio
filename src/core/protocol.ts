/** What the browser and the server say to each other. Anything from outside is always checked. */
import type { Direction } from './actor.ts';
import { type Kick, MAX_KICK } from './football.ts';
import type { Travel, Vehicle } from './fleet.ts';

/** Bump it when messages change: anyone with an old version open is told to reload. */
export const VERSION = 8;
export const MAX_PLAYERS = 16;
export const NAME_LENGTH = 16;
export const SAY_LENGTH = 100;
/** Shortest time between two things said by the same player. */
export const SAY_EVERY_MS = 600;
/** How far a voice carries, in tiles. */
export const HEARING = 10;
/**
 * The server passes on what is said a bit further than that: it only knows where someone who keeps walking was
 * a moment ago. Each browser then leaves out what is really too far away.
 */
export const HEARING_MARGIN = 20;
export const ROOM_CODE = /^[a-z0-9]{8,24}$/;

/** Reasons for the server to close the connection for which there is no point in retrying. */
export const CLOSE = { replaced: 4001, full: 4002, version: 4003, abuse: 4004 } as const;

/**
 * How a player is and where they want to go. Sent only when something changes: from it, the other
 * browsers simulate the same walk, since the rules and the map are the same.
 */
export type State = {
  x: number;
  y: number;
  facing: Direction;
  want: Direction | null;
  travel: Travel;
  /** Id of the bike, boat or surfboard in use. */
  ride: number | null;
  boost: number;
  ghost: boolean;
  /** Being carried by a wave. */
  wave: boolean;
};

export type Player = { id: string; name: string; look: number; state: State };

export type ClientMessage =
  | { t: 'hello'; v: number; name: string; look: number; token: string; state: State }
  /** `drop`: where the player left what they were using, if they just got off. */
  | { t: 'state'; state: State; drop?: { x: number; y: number } }
  | { t: 'reset' }
  | { t: 'kick'; kick: Omit<Kick, 'at'> }
  | { t: 'say'; text: string };

export type ServerMessage =
  /** `now`: the server's clock, so that everyone sees the same waves. */
  | { t: 'welcome'; id: string; players: Player[]; vehicles: Vehicle[]; now: number; kick: Kick | null }
  | { t: 'kick'; kick: Kick }
  | { t: 'join'; player: Player }
  | { t: 'state'; id: string; state: State }
  | { t: 'leave'; id: string }
  | { t: 'say'; id: string; text: string }
  | { t: 'vehicles'; vehicles: Vehicle[] };

const DIRECTIONS: unknown[] = ['up', 'down', 'left', 'right'];
const TRAVELS: unknown[] = ['foot', 'bike', 'boat', 'surf'];
const BOOSTS: unknown[] = [1, 2, 4];

type Loose = Record<string, unknown>;
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null;
const isCell = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 10_000;

function parseState(s: unknown): State | null {
  if (!isObject(s) || !isCell(s.x) || !isCell(s.y)) return null;
  if (!DIRECTIONS.includes(s.facing) || !(s.want === null || DIRECTIONS.includes(s.want))) return null;
  if (!TRAVELS.includes(s.travel) || !BOOSTS.includes(s.boost) || typeof s.ghost !== 'boolean') return null;
  if (s.travel === 'foot' ? s.ride !== null : !isCell(s.ride)) return null;
  const { x, y, facing, want, travel, ride, boost, ghost } = s as State;
  return { x, y, facing, want, travel, ride, boost, ghost, wave: travel === 'surf' && s.wave === true };
}

/** In a straight line, whatever is in between. */
export const within = (reach: number, a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y) <= reach;

function clean(text: string, length: number): string {
  const visible = text.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim();
  return [...visible].slice(0, length).join('').trim();
}
export const cleanName = (name: string) => clean(name, NAME_LENGTH);
export const cleanSaid = (text: string) => clean(text, SAY_LENGTH);

/** Message from a browser, or null if it is not valid. */
export function parseClientMessage(text: string): ClientMessage | null {
  if (text.length > 1000) return null;
  let m: unknown;
  try {
    m = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(m)) return null;
  if (m.t === 'reset') return { t: 'reset' };
  if (m.t === 'kick') {
    const k = m.kick;
    if (!isObject(k) || ![k.x, k.y, k.vx, k.vy].every((n) => Number.isFinite(n))) return null;
    const { x, y, vx, vy } = k as Kick;
    return x >= 0 && y >= 0 && x < 10_000 && y < 10_000 && Math.hypot(vx, vy) <= MAX_KICK ? { t: 'kick', kick: { x, y, vx, vy } } : null;
  }
  if (m.t === 'say') {
    const text = typeof m.text === 'string' ? cleanSaid(m.text) : '';
    return text ? { t: 'say', text } : null;
  }
  const state = parseState(m.state);
  if (!state) return null;
  if (m.t === 'state') {
    if (m.drop === undefined) return { t: 'state', state };
    const { drop } = m;
    return isObject(drop) && isCell(drop.x) && isCell(drop.y)
      ? { t: 'state', state, drop: { x: drop.x, y: drop.y } }
      : null;
  }
  if (m.t !== 'hello' || typeof m.v !== 'number' || typeof m.name !== 'string' || typeof m.token !== 'string') return null;
  if (m.token.length < 16 || m.token.length > 64) return null;
  if (m.v === VERSION && !isCell(m.look)) return null;
  return { t: 'hello', v: m.v, name: cleanName(m.name) || 'Sin nombre', look: isCell(m.look) ? m.look : 0, token: m.token, state };
}
