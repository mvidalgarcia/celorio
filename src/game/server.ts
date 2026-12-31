/** Where the rooms are: the site the game comes from, unless it was built for a server somewhere else (as on GitHub Pages). */
export const SERVER = new URL(import.meta.env.VITE_SERVER || location.origin).origin;
