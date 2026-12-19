import { resolve } from 'node:path';
import { defineConfig } from 'vite';

/**
 * The example app: plain HTML pages, one per component group, using the library the way a page
 * with no framework would. `yarn examples` serves it on :5180, `yarn build-examples` builds it.
 */
const root = __dirname;
const PAGES = ['index', 'forms', 'navigation', 'overlays', 'data', 'feedback', 'layout', 'prompt', 'decoration', 'app'];

export default defineConfig({
  root,
  server: { port: 5180, fs: { allow: [resolve(root, '../../../..')] } },
  preview: { port: 5180 },
  build: {
    outDir: resolve(root, 'dist'),
    emptyOutDir: true,
    rollupOptions: { input: Object.fromEntries(PAGES.map((p) => [p, resolve(root, `${p}.html`)])) },
  },
});
