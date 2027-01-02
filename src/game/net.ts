import type { Actor, Direction } from '../core/actor.ts';
import type { Kick } from '../core/football.ts';
import type { Fleet } from '../core/fleet.ts';
import { CLOSE, VERSION, type ClientMessage, type Player, type ServerMessage, type State } from '../core/protocol.ts';

export type Status = 'solo' | 'connecting' | 'online' | 'lost';

const PING_MS = 25_000;
const SILENCE_MS = 45_000;
/** While moving, an occasional refresh corrects any drift. */
const REFRESH_MS = 3_000;

const REASONS: Record<number, string> = {
  [CLOSE.replaced]: 'Has entrado en esta sala desde otra pestaña.',
  [CLOSE.full]: 'La sala está llena.',
  [CLOSE.version]: 'Hay una versión nueva del juego: recarga la página.',
  [CLOSE.abuse]: 'El servidor ha cortado la conexión.',
};

/** Identifies this tab if it drops and comes back. Never shown to anyone. */
function token(): string {
  let value = sessionStorage.getItem('token');
  if (!value) {
    // Not randomUUID: it is missing without HTTPS, as when trying the game on a phone over the local network.
    value = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem('token', value);
  }
  return value;
}

/** Connection to the room. Retries on its own if it drops. */
export class Net {
  status: Status = 'solo';
  /** Why the player was taken out, when it was not on purpose. */
  problem = '';
  id = '';
  /** The character chosen by the player. */
  look = 0;
  /** Milliseconds the server's clock is ahead of this one. */
  clock = 0;
  readonly others = new Map<string, Player>();
  /** Reports any change in the room. `state` only for movements. */
  onChange: (moved?: { id: string; state: State }) => void = () => {};

  /** Something said by another player, near or not so near. */
  onSay: (id: string, text: string) => void = () => {};

  /** The ball of the court has been kicked; null if nobody has since the room began. */
  onKick: (kick: Kick | null) => void = () => {};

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
    // The game stops while the tab is hidden: do not let others see the player walking on their own.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.player.wave = false;
        this.track(null);
      }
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
    this.others.clear();
    this.fleet.exit(this.player);
    this.onChange();
  }

  /** Call every frame before moving the character: that way others replay exactly the same. */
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

  say(text: string) {
    this.sent = '';
    this.track(this.want); // first, where it is said from
    this.send({ t: 'say', text });
  }

  kick({ x, y, vx, vy }: Kick) {
    if (this.status === 'online') this.send({ t: 'kick', kick: { x, y, vx, vy } });
  }

  resetVehicles() {
    this.fleet.reset(this.player);
    this.track(this.want); // first, what was just dropped
    this.send({ t: 'reset' });
  }

  private state(): State {
    const { x, y, facing, boost, ghost, wave } = this.player;
    const riding = this.fleet.riding ?? this.fleet.aboard;
    return { x, y, facing, want: this.want, travel: riding?.kind ?? 'foot', ride: riding?.id ?? null, boost, ghost, wave };
  }

  private open() {
    this.disconnect();
    this.status = this.retries ? 'lost' : 'connecting';
    this.problem = '';
    const socket = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/room/${this.room}`);
    this.socket = socket;
    this.heardAt = performance.now();
    socket.onopen = () => this.send({ t: 'hello', v: VERSION, name: this.name, look: this.look, token: token(), state: this.state() });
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
        this.clock = m.now - Date.now();
        this.others.clear();
        for (const p of m.players) this.others.set(p.id, p);
        this.fleet.enter(m.id);
        this.fleet.sync(m.vehicles, this.player);
        this.onKick(m.kick);
        this.sent = '';
        break;
      case 'join':
        this.others.set(m.player.id, m.player);
        break;
      case 'leave':
        this.others.delete(m.id);
        break;
      case 'say':
        if (this.others.has(m.id)) this.onSay(m.id, m.text);
        return;
      case 'kick':
        this.onKick(m.kick);
        return;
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
