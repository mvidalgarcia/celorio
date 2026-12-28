import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // Con `npm run server` en marcha, las salas también funcionan en desarrollo.
  server: { proxy: { '/api': { target: 'http://localhost:8787', changeOrigin: true, ws: true, rewriteWsOrigin: true } } },
  build: { chunkSizeWarningLimit: 2000 },
});
