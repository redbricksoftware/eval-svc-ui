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
});
