import react from '@kineticflux/eslint-config/react';
import globals from 'globals';

export default [
  ...react,
  {
    files: ['src/**/*.{ts,tsx}', 'test/**/*.{ts,tsx}'],
    languageOptions: {
      // Component lib + vitest tests run in jsdom but also touch Node APIs.
      globals: { ...globals.node },
    },
    rules: {
      // Package-LOCAL guard (not part of the shared preset).
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@kineticflux/shared-dto$',
              message:
                'Import from @kineticflux/shared-dto/eval/<file> or @kineticflux/shared-dto/enums/<name>.enum directly; never the root barrel.',
            },
            {
              // The /dist form is stale post-ESM and rejected by shared-dto's
              // closed exports map; guard it here (matching web/) so a stray
              // deep import fails with a clear lint message, not a confusing
              // Vite/tsc resolve error (EVALUI-ARCH-003).
              regex: '^@kineticflux/shared-dto/dist',
              message:
                'Import from the public exports subpaths (@kineticflux/shared-dto/eval/<file> or /enums/<name>.enum); never /dist/… — the exports field is a closed list.',
            },
          ],
        },
      ],
    },
  },
  { ignores: ['dist/**', 'node_modules/**'] },
];
