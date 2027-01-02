import type { Actor } from '../core/actor.ts';
import { cleanSaid, HEARING, SAY_EVERY_MS, within } from '../core/protocol.ts';
import { OVERHEAD } from './umbrella.ts';
import { say, stayOnScreen } from './bubble.ts';
import type { Net } from './net.ts';
import type { Others } from './others.ts';
import { isTyping } from './typing.ts';

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const LOG_LINES = 20;

/** Talking to those nearby: only players a few steps away hear it. */
export class Chat {
  private readonly button = find<HTMLButtonElement>('chat-button');
  private readonly form = find<HTMLFormElement>('chat');
  private readonly text = find<HTMLInputElement>('chat-text');
  private readonly near = find('chat-near');
  private readonly log = find('chat-log');
  /** Where the player's own bubble goes. */
  private readonly own = document.createElement('div');
  private saidAt = -Infinity;
  private readonly net: Net;
  private readonly player: Actor;
  private readonly others: Others;

  constructor(net: Net, player: Actor, others: Others) {
    this.net = net;
    this.player = player;
    this.others = others;
    find('names').append(this.own);
    net.onSay = (id, text) => {
      if (!this.hears(id)) return;
      others.say(id, text);
      this.note(net.others.get(id)!.name, text);
    };
    this.button.addEventListener('click', () => this.toggle(!!this.form.hidden));
    for (const id of ['friends-button', 'debug-button']) find(id).addEventListener('click', () => this.toggle(false));
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.send();
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && !this.form.hidden) return this.toggle(false);
      if (e.code !== 'KeyT' || this.button.hidden || isTyping(e) || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      this.toggle(true);
    });
  }

  /** `free`: nothing covers the game. `covered`: the player holds an umbrella. */
  update(camera: { x: number; y: number }, zoom: number, me: { x: number; y: number }, free: boolean, covered: boolean) {
    const online = this.net.status === 'online';
    this.button.hidden = !online || !free;
    if (this.button.hidden && !this.form.hidden) this.toggle(false);
    if (this.own.firstChild) {
      const above = this.player.travel === 'bike' ? 20 : covered ? 15 + OVERHEAD : 15;
      stayOnScreen(this.own, Math.round((me.x - camera.x) * zoom), Math.round((me.y - above - camera.y) * zoom));
    }
    if (this.form.hidden) return;
    const names = [...this.net.others.values()].filter((p) => this.hears(p.id)).map((p) => p.name);
    const near = names.length ? `Te oyen: ${names.join(', ')}` : 'No hay nadie cerca que te oiga';
    if (this.near.textContent !== near) this.near.textContent = near;
  }

  private hears(id: string): boolean {
    const other = this.others.get(id)?.actor;
    return !!other && within(HEARING, other, this.player);
  }

  private toggle(open: boolean) {
    this.form.hidden = !open;
    this.button.setAttribute('aria-expanded', String(open));
    if (!open) {
      this.text.blur();
      return this.button.blur();
    }
    find('friends-panel').hidden = true;
    find('friends-button').setAttribute('aria-expanded', 'false');
    find('debug-panel').hidden = true;
    this.text.focus();
  }

  private send() {
    const text = cleanSaid(this.text.value);
    if (!text) return this.toggle(false);
    if (performance.now() - this.saidAt < SAY_EVERY_MS) return;
    this.saidAt = performance.now();
    this.net.say(text);
    say(this.own, text);
    this.text.value = '';
    this.toggle(false);
  }

  /** For screen readers: the bubbles are only seen. */
  private note(name: string, text: string) {
    const line = document.createElement('p');
    line.textContent = `${name}: ${text}`;
    this.log.append(line);
    while (this.log.childElementCount > LOG_LINES) this.log.firstChild!.remove();
  }
}
