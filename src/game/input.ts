import type { Direction } from '../core/actor.ts';
import { isTyping } from './typing.ts';

const KEYS: Record<string, Direction> = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

/** Teclado y cruceta táctil. Manda la última dirección pulsada que siga activa. */
export class Input {
  private readonly held: { source: string; direction: Direction }[] = [];

  constructor(pad: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      const direction = KEYS[e.code];
      if (!direction || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (!e.repeat) this.press(e.code, direction);
    });
    window.addEventListener('keyup', (e) => this.release(e.code));
    window.addEventListener('blur', () => (this.held.length = 0));
    document.addEventListener('visibilitychange', () => (this.held.length = 0));

    // Se puede deslizar el dedo de una flecha a otra sin levantarlo.
    const track = (e: PointerEvent) => {
      const box = pad.getBoundingClientRect();
      const dx = e.clientX - box.left - box.width / 2;
      const dy = e.clientY - box.top - box.height / 2;
      const source = `pointer${e.pointerId}`;
      if (Math.hypot(dx, dy) < box.width * 0.1) return this.show(pad);
      const direction = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      if (!this.held.some((h) => h.source === source && h.direction === direction)) this.press(source, direction);
      this.show(pad);
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pad.setPointerCapture(e.pointerId);
      track(e);
    });
    pad.addEventListener('pointermove', (e) => pad.hasPointerCapture(e.pointerId) && track(e));
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      pad.addEventListener(end, (e) => {
        this.release(`pointer${e.pointerId}`);
        this.show(pad);
      });
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  get direction(): Direction | null {
    return this.held.at(-1)?.direction ?? null;
  }

  private press(source: string, direction: Direction) {
    this.release(source);
    this.held.push({ source, direction });
  }

  private release(source: string) {
    const i = this.held.findIndex((h) => h.source === source);
    if (i >= 0) this.held.splice(i, 1);
  }

  private show(pad: HTMLElement) {
    pad.dataset.direction = this.held.some((h) => h.source.startsWith('pointer')) ? (this.direction ?? '') : '';
  }
}
