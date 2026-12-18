import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

/** The library's unit tests (`tests/unit`): the elements in happy-dom, and how React renders them on the server. */
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    css: false,
  },
});
