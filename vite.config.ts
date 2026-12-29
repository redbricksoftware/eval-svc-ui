import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as { version: string; peerDependencies?: Record<string, string> };
const pkgVersion: string = pkg.version;
// Externalize every declared peer dep (their individual @codemirror/* and
// @radix-ui/* packages included), so the externals list can never drift from
// peerDependencies. The regexes below additionally externalize SUBPATH imports.
const peerExternals: string[] = Object.keys(pkg.peerDependencies ?? {});

export default defineConfig({
  define: { __EVAL_SVC_UI_VERSION__: JSON.stringify(pkgVersion) },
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
        index: resolve(import.meta.dirname, 'src/index.ts'),
        hooks: resolve(import.meta.dirname, 'src/hooks.ts'),
        provider: resolve(import.meta.dirname, 'src/provider/index.ts'),
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rollupOptions: {
      external: [
        ...peerExternals,
        'react-dom/client',
        'react/jsx-runtime',
        /^@codemirror\/.+/,
        /^@hookform\/resolvers/,
        /^@radix-ui\/.+/,
      ],
    },
    sourcemap: true,
    target: 'es2022',
    minify: false,
    emptyOutDir: true,
  },
});
