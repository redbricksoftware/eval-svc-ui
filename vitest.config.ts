import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

const pkgVersion: string = (
  JSON.parse(
    readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
  ) as { version: string }
).version;

export default defineConfig({
  define: { __EVAL_SVC_UI_VERSION__: JSON.stringify(pkgVersion) },
  plugins: [react()],
  test: {
    environment: 'jsdom',
    // Same origin as the mocked API: msw 3 lets jsdom send real CORS preflights.
    environmentOptions: { jsdom: { url: 'http://test.local/' } },
    globals: true,
    setupFiles: ['./test/setup.ts'],
    css: false,
    include: ['test/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.d.ts', 'src/**/types.ts', 'src/**/types/**', 'src/index.ts', 'src/hooks.ts'],
      reporter: ['text', 'text-summary'],
    },
  },
});
