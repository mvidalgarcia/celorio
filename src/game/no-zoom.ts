/** Two taps closer than this are a double tap, which on an iPhone zooms in. */
const DOUBLE_MS = 400;

/** Keeps the page at its size. The iPhone does not always take notice of the styles and the viewport that ask for it. */
export function preventZoom() {
  const stop = (e: Event) => e.cancelable && e.preventDefault();
  for (const gesture of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(gesture, stop, { passive: false });
  document.addEventListener('touchmove', (e) => e.touches.length > 1 && stop(e), { passive: false });
  let last = 0;
  document.addEventListener('touchend', (e) => {
    // Stopping it on a control would also take away its click
    const control = e.target instanceof Element && e.target.closest('button, a, input, select, label');
    if (!control && e.timeStamp - last < DOUBLE_MS) stop(e);
    last = e.timeStamp;
  }, { passive: false });
}
