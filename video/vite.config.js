import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [tailwindcss()],
  build: {
    rollupOptions: {
      input: ['index.html', 'work/velora/index.html', 'work/muse-line/index.html', 'work/tilweo/index.html']
        .map(page => fileURLToPath(new URL(page, import.meta.url)))
    }
  },
  server: {
    watch: {
      ignored: ['**/.chrome-*/**', '**/screenshot*.png']
    }
  }
});
