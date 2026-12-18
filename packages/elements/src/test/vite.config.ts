import { resolve } from 'node:path';
import { defineConfig } from 'vite';

/**
 * Serves the component library's folder for the Playwright specs beside each component: each
 * `test/<tag>.e2e.html` fixture loads its element from source (`../<tag>.ts`), as a page would.
 */
const root = resolve(__dirname, '..');

export default defineConfig({
  root,
  logLevel: 'warn',
  server: { port: 5181, strictPort: true, fs: { allow: [resolve(root, '../../..')] } },
});
