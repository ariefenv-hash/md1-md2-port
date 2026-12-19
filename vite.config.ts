import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath, URL} from 'node:url';
import {defineConfig} from 'vite';

/**
 * 默认相对路径：产物在任意子路径（GitHub Pages 项目站 /md1-md2-port/、
 * 内网目录、file://）下都能解析 assets，不再依赖构建时设置 VITE_BASE_PATH。
 * 第 55 轮曾因默认 '/' 且构建漏设环境变量，index.html 引用 /assets/* 指向域名根，
 * 在 ariefenv-hash.github.io/md1-md2-port/ 下全部 404 导致白屏。
 * 如需固定绝对路径部署，仍可用 VITE_BASE_PATH=/md1-md2-port/ npm run build 覆盖。
 * 已移除 AI Studio 模板残留（DISABLE_HMR / copy-unbundled-src-assets / __dirname）。
 */
export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('.', import.meta.url)),
    },
  },
  build: {outDir: 'dist'},
  server: {host: true},
});
