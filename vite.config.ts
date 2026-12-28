import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // With `npm run server` running, rooms work in development too.
  server: { proxy: { '/api': { target: 'http://localhost:8787', changeOrigin: true, ws: true, rewriteWsOrigin: true } } },
  build: { chunkSizeWarningLimit: 2000 },
});
