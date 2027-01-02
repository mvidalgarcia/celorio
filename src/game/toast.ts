const box = document.getElementById('toast')!;
let timer = 0;

/** Short message at the bottom of the screen; a new one replaces the previous. */
export function toast(text: string, ms: number, selectable = false) {
  box.textContent = text;
  box.classList.toggle('selectable', selectable);
  box.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => (box.hidden = true), ms);
}
