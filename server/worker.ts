/** Servidor en Cloudflare: sirve el juego y mantiene una sala por código. */
import { DurableObject } from 'cloudflare:workers';
import { WorldMap, type MapData } from '../src/core/map.ts';
import type { Vehicle } from '../src/core/fleet.ts';
import {
  CLOSE, MAX_PLAYERS, parseClientMessage, ROOM_CODE, VERSION, type Player, type ServerMessage,
} from '../src/core/protocol.ts';
import { Room } from '../src/core/room.ts';
import mapData from '../src/map.json';

interface Env {
  ROOMS: DurableObjectNamespace<RoomServer>;
  ASSETS: Fetcher;
}

const world = new WorldMap(mapData as unknown as MapData);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/estado') return Response.json({ celorio: VERSION });
    const code = url.pathname.match(/^\/api\/sala\/([^/]+)$/)?.[1];
    if (!code) return url.pathname.startsWith('/api/') ? new Response(null, { status: 404 }) : env.ASSETS.fetch(request);
    if (!ROOM_CODE.test(code)) return new Response('Sala no válida', { status: 400 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response(null, { status: 426 });
    // Solo desde la propia web: otra página no puede usar las salas.
    const origin = request.headers.get('Origin');
    if (!origin || !URL.canParse(origin) || new URL(origin).host !== url.host) return new Response(null, { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  },
} satisfies ExportedHandler<Env>;

/** Lo que se guarda en cada conexión para recuperar la sala si el objeto se duerme. */
type Seat = { token: string; player: Player };

const MESSAGES_PER_SECOND = 40;

export class RoomServer extends DurableObject<Env> {
  private room = new Room(world);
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
      return socket.close(CLOSE.abuse, 'Demasiados mensajes');
    }
    const message = typeof data === 'string' ? parseClientMessage(data) : null;
    if (!message) return;
    const seat = this.seat(socket);

    if (message.t === 'hello') {
      if (seat) return;
      if (message.v !== VERSION) return socket.close(CLOSE.version, 'Versión distinta');
      // La misma pestaña que vuelve tras un corte ocupa el sitio de antes.
      for (const old of this.ctx.getWebSockets())
        if (old !== socket && this.seat(old)?.token === message.token) {
          await this.leave(old);
          old.close(CLOSE.replaced, 'Has entrado desde otro sitio');
        }
      const player = this.room.join(crypto.randomUUID().slice(0, 8), message.name, message.state);
      if (!player) return socket.close(CLOSE.full, 'Sala llena');
      this.save(socket, { token: message.token, player });
      const others = [...this.room.players.values()].filter((p) => p !== player);
      this.send(socket, { t: 'welcome', id: player.id, look: player.look, players: others, vehicles: this.room.vehicles });
      this.broadcast({ t: 'join', player }, socket);
      await this.vehiclesChanged();
      return;
    }
    if (!seat) return;
    if (message.t === 'reset') {
      this.room.reset();
      return this.vehiclesChanged();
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
    // Sala vacía: no se guarda nada.
    this.room = new Room(world);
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
      // Ya cerrada: su aviso de cierre la quitará de la sala.
    }
  }

  private broadcast(message: ServerMessage, except?: WebSocket) {
    for (const socket of this.ctx.getWebSockets()) if (socket !== except && this.seat(socket)) this.send(socket, message);
  }
}
