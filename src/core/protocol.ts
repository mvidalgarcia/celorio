/** Lo que se dicen el navegador y el servidor. Lo que llega de fuera se comprueba siempre. */
import type { Direction } from './actor.ts';
import type { Travel, Vehicle } from './fleet.ts';

/** Súbelo si cambian los mensajes: quien tenga una versión vieja abierta verá que debe recargar. */
export const VERSION = 1;
export const MAX_PLAYERS = 16;
export const NAME_LENGTH = 16;
export const ROOM_CODE = /^[a-z0-9]{8,24}$/;

/** Motivos por los que el servidor cierra la conexión y no hay que reintentar. */
export const CLOSE = { replaced: 4001, full: 4002, version: 4003, abuse: 4004 } as const;

/**
 * Cómo está un jugador y hacia dónde quiere ir. Se envía solo al cambiar algo: con esto, los demás
 * navegadores simulan el mismo camino, porque las reglas y el mapa son los mismos.
 */
export type State = {
  x: number;
  y: number;
  facing: Direction;
  want: Direction | null;
  travel: Travel;
  /** Id de la bici o barca que lleva. */
  ride: number | null;
  boost: number;
  ghost: boolean;
};

export type Player = { id: string; name: string; look: number; state: State };

export type ClientMessage =
  | { t: 'hello'; v: number; name: string; token: string; state: State }
  /** `drop`: dónde ha dejado lo que llevaba, si acaba de bajarse. */
  | { t: 'state'; state: State; drop?: { x: number; y: number } }
  | { t: 'reset' };

export type ServerMessage =
  | { t: 'welcome'; id: string; look: number; players: Player[]; vehicles: Vehicle[] }
  | { t: 'join'; player: Player }
  | { t: 'state'; id: string; state: State }
  | { t: 'leave'; id: string }
  | { t: 'vehicles'; vehicles: Vehicle[] };

const DIRECTIONS: unknown[] = ['up', 'down', 'left', 'right'];
const TRAVELS: unknown[] = ['foot', 'bike', 'boat'];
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
  return { x, y, facing, want, travel, ride, boost, ghost };
}

export function cleanName(name: string): string {
  const visible = name.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim();
  return [...visible].slice(0, NAME_LENGTH).join('').trim();
}

/** Mensaje de un navegador, o null si no es válido. */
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
  return { t: 'hello', v: m.v, name: cleanName(m.name) || 'Sin nombre', token: m.token, state };
}
