/** Speech bubbles, above whoever is talking. */

/** Bubbles one player can have at once: with more, the oldest one goes. */
const STACKED = 4;

/** Time to type the next message before the previous one goes. */
const LINGER_MS = 7000;
const MS_PER_LETTER = 70;

const leaving = new WeakMap<Element, { at: number; timer: number }>();

function leaveAt(bubble: Element, at: number) {
  clearTimeout(leaving.get(bubble)?.timer);
  leaving.set(bubble, { at, timer: window.setTimeout(() => bubble.remove(), at - performance.now()) });
}

/**
 * Shows what was said on that label, below what is still there from before. Whoever keeps talking keeps their earlier
 * bubbles; once they stop, the oldest ones go first.
 */
export function say(label: HTMLElement, text: string) {
  const now = performance.now();
  let last = now + LINGER_MS + text.length * MS_PER_LETTER;
  const earlier = [...label.querySelectorAll('p')];
  if (earlier.length >= STACKED) earlier.shift()!.remove();
  for (const bubble of earlier) {
    const at = Math.max(leaving.get(bubble)!.at, now + LINGER_MS);
    leaveAt(bubble, at);
    last = Math.max(last, at);
  }
  const bubble = document.createElement('p');
  bubble.textContent = text;
  label.insertBefore(bubble, label.querySelector('span')); // the name, if any, stays at the bottom
  leaveAt(bubble, last);
}

/** Places the middle of the bottom edge of the label there. If it is talking, near the edge it moves in to be read whole. */
export function stayOnScreen(label: HTMLElement, x: number, y: number) {
  if (label.querySelector('p')) {
    const half = label.offsetWidth / 2 + 6;
    x = Math.round(Math.min(Math.max(x, half), Math.max(half, innerWidth - half)));
    y = Math.max(y, label.offsetHeight + 6);
  }
  label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
}
