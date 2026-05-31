import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    dts({
      tsconfigPath: 'tsconfig.json',
      rollupTypes: false,
      include: ['src/**/*'],
    }),
  ],
  build: {
    lib: {
      entry: {
        index: resolve(__dirname, 'src/index.ts'),
        hooks: resolve(__dirname, 'src/hooks.ts'),
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rollupOptions: {
      external: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react-router',
        '@tanstack/react-query',
        'react-hook-form',
        'axios',
        'recharts',
        'zod',
        'i18next',
        'react-i18next',
        '@microsoft/fetch-event-source',
        '@uiw/react-codemirror',
        /^@codemirror\/.+/,
        /^@radix-ui\/.+/,
      ],
    },
    sourcemap: true,
    target: 'es2022',
    minify: false,
    emptyOutDir: true,
  },
});
