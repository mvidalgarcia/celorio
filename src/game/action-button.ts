import type { Actor } from '../core/actor.ts';
import type { Action, Fleet } from '../core/fleet.ts';

const KEYS = new Set(['KeyE', 'Space', 'Enter']);

/** Button shown when there is something to take or leave. Also E, Space or Enter. */
export class ActionButton {
  private readonly button = document.getElementById('action') as HTMLButtonElement;
  private readonly label = document.getElementById('action-label')!;
  private readonly fleet: Fleet;
  private readonly actor: Actor;
  private enabled = true;

  /** What else can be done there, if there is nothing to take. */
  private readonly other: () => Action | null;

  constructor(fleet: Fleet, actor: Actor, other: () => Action | null) {
    this.other = other;
    this.fleet = fleet;
    this.actor = actor;
    this.button.addEventListener('click', () => {
      this.button.blur();
      this.run();
    });
    window.addEventListener('keydown', (e) => {
      if (!KEYS.has(e.code) || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      // When a panel control has focus, the key belongs to that control.
      if (e.target instanceof Element && e.target.closest('button, input, select, a')) return;
      e.preventDefault();
      this.run();
    });
  }

  update(enabled: boolean) {
    this.enabled = enabled;
    const label = enabled ? (this.action()?.label ?? '') : '';
    if (this.label.textContent !== label) this.label.textContent = label;
    if (this.button.hidden !== !label) this.button.hidden = !label;
  }

  private action() {
    return this.fleet.action(this.actor) ?? this.other();
  }

  private run() {
    if (this.enabled) this.action()?.run();
  }
}
