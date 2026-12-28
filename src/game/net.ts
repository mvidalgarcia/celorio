import type { Actor, Direction } from '../core/actor.ts';
import type { Fleet } from '../core/fleet.ts';
import { CLOSE, VERSION, type ClientMessage, type Player, type ServerMessage, type State } from '../core/protocol.ts';

export type Status = 'solo' | 'connecting' | 'online' | 'lost';

const PING_MS = 25_000;
const SILENCE_MS = 45_000;
/** En marcha, un repaso de vez en cuando corrige cualquier desajuste. */
const REFRESH_MS = 3_000;

const REASONS: Record<number, string> = {
  [CLOSE.replaced]: 'Has entrado en esta sala desde otra pestaña.',
  [CLOSE.full]: 'La sala está llena.',
  [CLOSE.version]: 'Hay una versión nueva del juego: recarga la página.',
  [CLOSE.abuse]: 'El servidor ha cortado la conexión.',
};

/** Identifica a esta pestaña si se corta y vuelve. No se enseña a nadie. */
function token(): string {
  let value = sessionStorage.getItem('token');
  if (!value) sessionStorage.setItem('token', (value = crypto.randomUUID()));
  return value;
}

/** Conexión con la sala. Reintenta sola si se corta. */
export class Net {
  status: Status = 'solo';
  /** Por qué se ha salido, si no ha sido a propósito. */
  problem = '';
  id = '';
  look = 0;
  readonly others = new Map<string, Player>();
  /** Avisa de cualquier cambio en la sala. `state` solo si es un movimiento. */
  onChange: (moved?: { id: string; state: State }) => void = () => {};

  private socket: WebSocket | null = null;
  private room = '';
  private name = '';
  private retries = 0;
  private retryTimer = 0;
  private heardAt = 0;
  private want: Direction | null = null;
  private sent = '';
  private sentAt = 0;
  private readonly player: Actor;
  private readonly fleet: Fleet;

  constructor(player: Actor, fleet: Fleet) {
    this.player = player;
    this.fleet = fleet;
    setInterval(() => this.beat(), PING_MS);
    // Con la pestaña oculta el juego se para: que los demás no lo vean andar solo.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.track(null);
      else if (this.status === 'lost') this.open();
      else this.beat();
    });
    window.addEventListener('online', () => this.status === 'lost' && this.open());
  }

  join(room: string, name: string) {
    this.leave();
    this.room = room;
    this.name = name;
    this.retries = 0;
    this.open();
  }

  leave() {
    if (this.status === 'solo') return;
    this.disconnect();
    this.status = 'solo';
    this.problem = '';
    this.look = 0;
    this.others.clear();
    this.fleet.exit(this.player);
    this.onChange();
  }

  /** Llamar en cada fotograma antes de mover al personaje: así los demás repiten justo lo mismo. */
  track(want: Direction | null) {
    this.want = want;
    if (this.status !== 'online') return;
    const state = this.state();
    const { x: _x, y: _y, facing: _f, ...rest } = state;
    const key = JSON.stringify([rest, this.player.jumps]);
    if (key === this.sent && !(want && performance.now() - this.sentAt > REFRESH_MS)) return;
    this.sent = key;
    this.sentAt = performance.now();
    this.send({ t: 'state', state, drop: this.fleet.takeDrop() });
  }

  resetVehicles() {
    this.fleet.reset(this.player);
    this.track(this.want); // primero, lo que se acaba de soltar
    this.send({ t: 'reset' });
  }

  private state(): State {
    const { x, y, facing, boost, ghost } = this.player;
    const { riding } = this.fleet;
    return { x, y, facing, want: this.want, travel: riding?.kind ?? 'foot', ride: riding?.id ?? null, boost, ghost };
  }

  private open() {
    this.disconnect();
    this.status = this.retries ? 'lost' : 'connecting';
    this.problem = '';
    const socket = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/sala/${this.room}`);
    this.socket = socket;
    this.heardAt = performance.now();
    socket.onopen = () => this.send({ t: 'hello', v: VERSION, name: this.name, token: token(), state: this.state() });
    socket.onmessage = (e) => {
      this.heardAt = performance.now();
      if (e.data !== 'pong') this.receive(JSON.parse(e.data as string) as ServerMessage);
    };
    socket.onclose = (e) => {
      if (this.socket !== socket) return;
      if (REASONS[e.code]) {
        const problem = REASONS[e.code];
        this.leave();
        this.problem = problem;
        this.onChange();
      } else this.retry();
    };
    this.onChange();
  }

  private retry() {
    this.disconnect();
    this.status = 'lost';
    this.others.clear();
    this.retryTimer = window.setTimeout(() => this.open(), Math.min(1000 * 2 ** this.retries++, 15_000));
    this.onChange();
  }

  private disconnect() {
    clearTimeout(this.retryTimer);
    const { socket } = this;
    this.socket = null;
    socket?.close();
  }

  private beat() {
    if (this.status !== 'online' && this.status !== 'connecting') return;
    if (performance.now() - this.heardAt > SILENCE_MS) this.retry();
    else if (this.socket?.readyState === WebSocket.OPEN) this.socket.send('ping');
  }

  private send(message: ClientMessage) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }

  private receive(m: ServerMessage) {
    switch (m.t) {
      case 'welcome':
        this.status = 'online';
        this.retries = 0;
        this.id = m.id;
        this.look = m.look;
        this.others.clear();
        for (const p of m.players) this.others.set(p.id, p);
        this.fleet.enter(m.id);
        this.fleet.sync(m.vehicles, this.player);
        this.sent = '';
        break;
      case 'join':
        this.others.set(m.player.id, m.player);
        break;
      case 'leave':
        this.others.delete(m.id);
        break;
      case 'vehicles':
        this.fleet.sync(m.vehicles, this.player);
        return;
      case 'state': {
        const other = this.others.get(m.id);
        if (other) {
          other.state = m.state;
          this.onChange(m);
        }
        return;
      }
    }
    this.onChange();
  }
}
