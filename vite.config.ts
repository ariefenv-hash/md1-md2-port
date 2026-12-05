import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath, URL} from 'node:url';
import {defineConfig} from 'vite';

/**
 * GitHub Pages 子路径部署：VITE_BASE_PATH=/md1-md2-port/ npm run build
 * 已移除 AI Studio 模板残留（DISABLE_HMR / copy-unbundled-src-assets / __dirname）。
 */
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('.', import.meta.url)),
    },
  },
  build: {outDir: 'dist'},
  server: {host: true},
});
