import fs from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const { version } = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// منفذ الخادم المحلي من backend/.env (PORT)، وإلا 3000
function backendPort() {
  if (process.env.BACKEND_PORT) return process.env.BACKEND_PORT;
  try {
    const env = fs.readFileSync(new URL('../backend/.env', import.meta.url), 'utf8');
    return env.match(/^PORT=(\d+)/m)?.[1] ?? '3000';
  } catch {
    return '3000';
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/api': `http://localhost:${backendPort()}` },
  },
  build: { outDir: 'dist', emptyOutDir: true, sourcemap: false },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
    include: ['tests/**/*.test.{js,jsx}'],
    css: false,
    fsModuleCache: false,
  },
});
