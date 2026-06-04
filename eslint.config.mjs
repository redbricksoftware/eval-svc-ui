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
          ],
        },
      ],
    },
  },
  { ignores: ['dist/**', 'node_modules/**'] },
];
