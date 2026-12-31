import { cleanName, ROOM_CODE } from '../core/protocol.ts';
import { LOOKS } from '../art/character.ts';
import { copy } from './copy.ts';
import type { Net } from './net.ts';
import { SERVER } from './server.ts';

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const roomInLink = () => {
  const code = new URLSearchParams(location.search).get('room') ?? '';
  return ROOM_CODE.test(code) ? code : '';
};

/** Long random code: only people with the link get in. */
function newRoom(): string {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => letters[n % letters.length]).join('');
}

/** Create a room, invite people and see who is there. */
export class FriendsPanel {
  private readonly button = find<HTMLButtonElement>('friends-button');
  private readonly panel = find('friends-panel');
  private readonly name = find<HTMLInputElement>('friends-name');
  private readonly go = find<HTMLButtonElement>('friends-go');
  private readonly note = find('friends-note');
  private readonly list = find('friends-list');
  private readonly invite = find<HTMLButtonElement>('friends-invite');
  private readonly net: Net;
  private readonly visit: (id: string) => void;

  constructor(net: Net, visit: (id: string) => void) {
    this.net = net;
    this.visit = visit;
    this.name.value = localStorage.getItem('name') ?? '';
    this.button.addEventListener('click', () => {
      this.button.blur();
      this.panel.hidden = !this.panel.hidden;
      this.button.setAttribute('aria-expanded', String(!this.panel.hidden));
      if (!this.panel.hidden) find('debug-panel').hidden = true;
    });
    find('debug-button').addEventListener('click', () => (this.panel.hidden = true));
    find('friends-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.join();
    });
    this.invite.addEventListener('click', () => void this.share());
    find('friends-leave').addEventListener('click', () => {
      net.leave();
      history.replaceState(null, '', location.pathname);
      this.render();
    });
  }

  /** Call it once the player has a character. Not offered when there is no server. */
  async start() {
    try {
      const reply = await fetch(`${SERVER}/api/status`);
      if (!((await reply.json()) as { celorio?: number }).celorio) return;
    } catch {
      return;
    }
    this.button.hidden = false;
    this.render();
    if (!roomInLink()) return;
    if (cleanName(this.name.value)) this.join();
    else this.panel.hidden = false;
  }

  private join() {
    const name = cleanName(this.name.value);
    if (!name) return this.name.focus();
    this.name.value = name;
    this.name.blur();
    localStorage.setItem('name', name);
    const room = roomInLink() || newRoom();
    history.replaceState(null, '', `${location.pathname}?room=${room}`);
    this.net.join(room, name);
  }

  private async share() {
    this.invite.blur();
    const url = location.href;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        return await navigator.share({ title: 'Celorio', url });
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    const copied = await copy(url);
    this.invite.textContent = copied ? 'Enlace copiado' : 'Copia la dirección del navegador';
    setTimeout(() => (this.invite.textContent = 'Invitar con un enlace'), 2500);
  }

  render() {
    const { net } = this;
    const inside = net.status !== 'solo';
    find('friends-form').hidden = inside;
    find('friends-room').hidden = !inside;
    this.go.textContent = roomInLink() ? 'Entrar en la sala' : 'Crear una sala';
    this.note.textContent =
      net.problem ||
      { solo: '', connecting: 'Entrando…', lost: 'Sin conexión. Reintentando…', online: '' }[net.status];
    this.note.hidden = !this.note.textContent;
    if (net.problem) this.panel.hidden = false;
    this.button.textContent = net.status === 'online' ? `Amigos (${net.others.size + 1})` : net.status === 'lost' ? 'Amigos (!)' : 'Amigos';
    this.list.replaceChildren(
      this.row(this.name.value, net.look, null),
      ...[...net.others.values()].map((p) => this.row(p.name, p.look, p.id)),
    );
  }

  private row(name: string, look: number, id: string | null) {
    const item = document.createElement('li');
    const color = document.createElement('i');
    color.style.background = LOOKS[look % LOOKS.length].badge;
    const text = document.createElement('span');
    text.textContent = id ? name : `${name} (tú)`;
    item.append(color, text);
    if (id) {
      const go = document.createElement('button');
      go.type = 'button';
      go.textContent = 'Ir';
      go.setAttribute('aria-label', `Ir con ${name}`);
      go.addEventListener('click', () => {
        go.blur();
        this.visit(id);
      });
      item.append(go);
    }
    return item;
  }
}
