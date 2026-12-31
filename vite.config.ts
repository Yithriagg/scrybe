import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [svelte()],
  // Keep Rust errors visible when running through `tauri dev`.
  clearScreen: false,
  server: {
    // Must match `devUrl` in src-tauri/tauri.conf.json.
    port: 1420,
    strictPort: true,
    watch: { ignored: ['**/src-tauri/**'] },
  },
  build: { target: 'esnext' },
  test: { include: ['src/**/*.test.ts', 'dev/docs.test.ts'] },
});
