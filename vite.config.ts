import { defineConfig } from 'vite';

// Relative base so the built game works from any folder on any static host.
export default defineConfig({
  base: './',
  // Shown on the title screen, so it is plain which version a device is running.
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC') },
});
