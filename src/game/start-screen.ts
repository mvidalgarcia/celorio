import { CHARACTER, drawCharacter, LOOKS } from '../art/character.ts';

const STEP_MS = 160;
const WALK = [0, 1, 0, 2];

/** Shown over the map until the player chooses a character. The last choice is remembered. */
export class StartScreen {
  private readonly form = document.getElementById('start') as HTMLFormElement;
  private readonly options: { input: HTMLInputElement; draw: (frame: number) => void }[];

  constructor(play: (look: number) => void) {
    const saved = Number(localStorage.getItem('character'));
    const first = LOOKS[saved] ? saved : 0;
    this.options = LOOKS.map((look, i) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'look';
      input.value = String(i);
      input.checked = i === first;
      const canvas = Object.assign(document.createElement('canvas'), CHARACTER);
      const context = canvas.getContext('2d')!;
      const card = document.createElement('span');
      card.append(canvas, look.name);
      label.append(input, card);
      document.getElementById('start-looks')!.append(label);
      const draw = (frame: number) => {
        context.clearRect(0, 0, CHARACTER.width, CHARACTER.height);
        drawCharacter(context, 0, 0, 'down', frame, look);
      };
      draw(0);
      return { input, draw };
    });
    const { input } = this.options[first];
    input.focus();

    // The chosen one walks on the spot
    let step = 0;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const timer = setInterval(() => {
      step++;
      for (const o of this.options) o.draw(o.input.checked && !still.matches ? WALK[step % WALK.length] : 0);
    }, STEP_MS);

    // Keys belong to this screen, not to the game behind it.
    const keys = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (!this.form.contains(document.activeElement)) this.chosen.focus();
    };
    window.addEventListener('keydown', keys, { capture: true });

    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearInterval(timer);
      window.removeEventListener('keydown', keys, { capture: true });
      const look = Number(this.chosen.value);
      localStorage.setItem('character', String(look));
      (document.activeElement as HTMLElement | null)?.blur();
      this.form.hidden = true;
      play(look);
    }, { once: true });
  }

  private get chosen() {
    return this.options.find((o) => o.input.checked)!.input;
  }
}
