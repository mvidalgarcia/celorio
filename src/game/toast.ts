const box = document.getElementById('toast')!;
let timer = 0;

/** Short message at the bottom of the screen; a new one replaces the previous. */
export function toast(text: string, ms: number) {
  box.textContent = text;
  box.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => (box.hidden = true), ms);
}
