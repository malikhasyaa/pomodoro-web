import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    minify: 'esbuild',
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
