/** Cloudflare server: serves the game and keeps one room per code. */
import { DurableObject } from 'cloudflare:workers';
import { WorldMap, type MapData } from '../src/core/map.ts';
import type { Kick } from '../src/core/football.ts';
import type { Vehicle } from '../src/core/fleet.ts';
import {
  CLOSE, MAX_PLAYERS, parseClientMessage, ROOM_CODE, SAY_EVERY_MS, VERSION, type Player, type ServerMessage,
} from '../src/core/protocol.ts';
import { Room } from '../src/core/room.ts';
import { readWeather, WEATHER_URL } from '../src/core/weather.ts';
import { tideLevel } from '../src/core/tide.ts';
import mapData from '../src/map.json';

interface Env {
  ROOMS: DurableObjectNamespace<RoomServer>;
  ASSETS: Fetcher;
}

const world = new WorldMap(mapData as unknown as MapData);

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/status') return Response.json({ celorio: VERSION });
    if (url.pathname === '/api/weather') return weather(url, ctx);
    const code = url.pathname.match(/^\/api\/room\/([^/]+)$/)?.[1];
    if (!code) return url.pathname.startsWith('/api/') ? new Response(null, { status: 404 }) : env.ASSETS.fetch(request);
    if (!ROOM_CODE.test(code)) return new Response('Invalid room', { status: 400 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response(null, { status: 426 });
    // Only from the game's own site: no other page can use the rooms.
    const origin = request.headers.get('Origin');
    if (!origin || !URL.canParse(origin) || new URL(origin).host !== url.host) return new Response(null, { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  },
} satisfies ExportedHandler<Env>;

/** The weather is asked for at most this often, and if there is no answer the last one is good for a while. */
const FRESH_MS = 10 * 60_000;
const KEPT_S = 3 * 3600;

async function weather(url: URL, ctx: ExecutionContext): Promise<Response> {
  const key = new Request(`${url.origin}/api/weather`);
  const kept = await caches.default.match(key);
  const answer = (body: string) => new Response(body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  if (kept && Date.now() - Number(kept.headers.get('X-Asked')) < FRESH_MS) return answer(await kept.text());
  let found = null;
  try {
    const reply = await fetch(WEATHER_URL, { signal: AbortSignal.timeout(5000) });
    if (reply.ok) found = readWeather(await reply.json());
    else console.error('weather', reply.status);
  } catch (e) {
    console.error('weather', e);
  }
  if (!found) return kept ? answer(await kept.text()) : new Response(null, { status: 503 });
  const body = JSON.stringify(found);
  const copy = new Response(body, { headers: { 'Cache-Control': `max-age=${KEPT_S}`, 'X-Asked': String(Date.now()) } });
  ctx.waitUntil(caches.default.put(key, copy));
  return answer(body);
}

/** Stored with each connection to restore the room if the object hibernates. */
type Seat = { token: string; player: Player };

const MESSAGES_PER_SECOND = 40;

export class RoomServer extends DurableObject<Env> {
  private room = new Room(world);
  /** The last one the ball was given. */
  private kick: Kick | null = null;
  private readonly saidAt = new WeakMap<WebSocket, number>();
  private readonly rate = new WeakMap<WebSocket, { second: number; count: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    void ctx.blockConcurrencyWhile(async () => {
      this.room = new Room(world, await ctx.storage.get<Vehicle[]>('vehicles'));
      for (const { player } of this.seats()) this.room.players.set(player.id, player);
      this.room.releaseAbsent();
    });
  }

  async fetch(): Promise<Response> {
    if (this.ctx.getWebSockets().length >= MAX_PLAYERS * 2) return new Response(null, { status: 503 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(socket: WebSocket, data: string | ArrayBuffer) {
    if (this.flooding(socket)) {
      await this.leave(socket);
      return socket.close(CLOSE.abuse, 'Too many messages');
    }
    const message = typeof data === 'string' ? parseClientMessage(data) : null;
    if (!message) return;
    const seat = this.seat(socket);
    // So that whatever is left on the shore ends up where its player sees it
    world.rise(tideLevel(Date.now()));

    if (message.t === 'hello') {
      if (seat) return;
      if (message.v !== VERSION) return socket.close(CLOSE.version, 'Version mismatch');
      // The same tab coming back after a drop takes over its previous seat.
      for (const old of this.ctx.getWebSockets())
        if (old !== socket && this.seat(old)?.token === message.token) {
          await this.leave(old);
          old.close(CLOSE.replaced, 'Joined from elsewhere');
        }
      const player = this.room.join(crypto.randomUUID().slice(0, 8), message.name, message.look, message.state);
      if (!player) return socket.close(CLOSE.full, 'Room full');
      this.save(socket, { token: message.token, player });
      const others = [...this.room.players.values()].filter((p) => p !== player);
      this.send(socket, { t: 'welcome', id: player.id, players: others, vehicles: this.room.vehicles, now: Date.now(), kick: this.kick });
      this.broadcast({ t: 'join', player }, socket);
      await this.vehiclesChanged();
      return;
    }
    if (!seat) return;
    if (message.t === 'reset') {
      this.room.reset();
      return this.vehiclesChanged();
    }
    if (message.t === 'kick') {
      // To its author too: if two kick it at once, everyone is left with the same one
      this.kick = { ...message.kick, at: Date.now() };
      return this.broadcast({ t: 'kick', kick: this.kick });
    }
    if (message.t === 'say') {
      // Some slack: the network can bunch up messages that were sent apart.
      if (Date.now() - (this.saidAt.get(socket) ?? 0) < SAY_EVERY_MS / 2) return;
      this.saidAt.set(socket, Date.now());
      const near = this.room.near(seat.player.id);
      for (const other of this.ctx.getWebSockets())
        if (near.has(this.seat(other)?.player.id ?? '')) this.send(other, { t: 'say', id: seat.player.id, text: message.text });
      return;
    }
    const changed = this.room.update(seat.player.id, message.state, message.drop);
    const player = this.room.players.get(seat.player.id)!;
    this.save(socket, { ...seat, player });
    this.broadcast({ t: 'state', id: player.id, state: player.state }, socket);
    if (changed) await this.vehiclesChanged();
  }

  async webSocketClose(socket: WebSocket) {
    await this.leave(socket);
  }

  async webSocketError(socket: WebSocket) {
    await this.leave(socket);
  }

  private async leave(socket: WebSocket) {
    const seat = this.seat(socket);
    if (!seat) return;
    socket.serializeAttachment(null);
    const changed = this.room.leave(seat.player.id);
    this.broadcast({ t: 'leave', id: seat.player.id }, socket);
    if (this.room.players.size) return changed ? this.vehiclesChanged() : undefined;
    // Empty room: nothing is kept.
    this.room = new Room(world);
    this.kick = null;
    await this.ctx.storage.deleteAll();
  }

  private async vehiclesChanged() {
    this.broadcast({ t: 'vehicles', vehicles: this.room.vehicles });
    await this.ctx.storage.put('vehicles', this.room.vehicles);
  }

  private flooding(socket: WebSocket): boolean {
    const second = Math.floor(Date.now() / 1000);
    const rate = this.rate.get(socket);
    if (rate?.second === second) return ++rate.count > MESSAGES_PER_SECOND;
    this.rate.set(socket, { second, count: 1 });
    return false;
  }

  private seat(socket: WebSocket): Seat | null {
    return socket.deserializeAttachment() as Seat | null;
  }

  private seats(): Seat[] {
    return this.ctx.getWebSockets().map((s) => this.seat(s)).filter((s) => s !== null);
  }

  private save(socket: WebSocket, seat: Seat) {
    socket.serializeAttachment(seat);
  }

  private send(socket: WebSocket, message: ServerMessage) {
    try {
      socket.send(JSON.stringify(message));
    } catch {
      // Already closed: its close event will take it out of the room.
    }
  }

  private broadcast(message: ServerMessage, except?: WebSocket) {
    for (const socket of this.ctx.getWebSockets()) if (socket !== except && this.seat(socket)) this.send(socket, message);
  }
}
