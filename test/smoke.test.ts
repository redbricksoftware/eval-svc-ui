import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { evalSvcUiVersion } from '../src/index';

describe('eval-svc-ui scaffold', () => {
  it('exports a semver version string matching package.json', () => {
    // The jsdom test env sets `import.meta.url` to an http:// origin, so
    // `new URL('../package.json', import.meta.url)` is not a file: URL.
    // Vitest runs with cwd at the package root, so resolve from there.
    const pkgVersion = JSON.parse(
      readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'),
    ).version as string;
    expect(evalSvcUiVersion).toMatch(/^\d+\.\d+\.\d+/);
    expect(evalSvcUiVersion).toBe(pkgVersion);
  });

  it('offers the provider without the admin console, for the first page of a host (eval-svc-ui-005-03)', async () => {
    const { exports } = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as { exports: Record<string, { default: string }> };
    expect(exports['./provider']!.default).toBe('./dist/provider.js');
    const entry = await import('../src/provider');
    expect(Object.keys(entry).sort()).toEqual(['EVAL_SVC_I18N_NS', 'EvalSvcProvider', 'evalSvcEnResources', 'registerEvalSvcI18n', 'useEvalSvc']);
  });
});
