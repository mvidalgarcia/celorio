import { isRising, nextTurn, tideLevel } from '../core/tide.ts';

/** Tides to try out from the debug panel. */
const TRIALS: Record<string, number> = { low: 0.05, half: 0.5, high: 0.95 };
/** How often the level is worked out again. */
const EVERY_MS = 5000;
const clock = new Intl.DateTimeFormat('es', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' });

/** The tide of the real Celorio, or the one chosen in the debug panel. */
export class Tide {
  level = 0;
  rising = false;
  /** How it is, in words. */
  text = '';
  private trial: number | null = null;
  private due = 0;
  private readonly onChange: (level: number) => void;

  constructor(onChange: (level: number) => void) {
    this.onChange = onChange;
    const select = document.getElementById('debug-tide') as HTMLSelectElement;
    select.addEventListener('change', () => {
      this.trial = TRIALS[select.value] ?? null;
      this.due = 0;
    });
  }

  update(now: number, time: number) {
    if (time < this.due) return;
    this.due = time + EVERY_MS;
    this.rising = isRising(now);
    this.text = `Marea ${this.rising ? 'subiendo · pleamar' : 'bajando · bajamar'} a las ${clock.format(nextTurn(now))}`;
    const level = this.trial ?? tideLevel(now);
    if (level === this.level) return;
    this.level = level;
    this.onChange(level);
  }
}
