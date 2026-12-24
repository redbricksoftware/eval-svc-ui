// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { UserConfig } from 'vite';
import config from '../vite.config';

const { exports } = JSON.parse(readFileSync('package.json', 'utf8')) as {
  exports: Record<string, string | { types: string; default: string }>;
};

it.each(Object.entries(exports))('the build makes what %s names (eval-svc-ui-005-03)', (_path, target) => {
  if (typeof target === 'string') {
    expect(existsSync(target)).toBe(true);
    return;
  }
  const { types, default: file } = target;
  const { entry } = (config as UserConfig).build!.lib as { entry: Record<string, string> };
  const source = entry[file.replace(/^\.\/dist\/(.+)\.js$/, '$1')];
  expect(source).toBeDefined();
  expect(existsSync(source!)).toBe(true);
  // The types of a file are where the file is in src.
  expect(source!.endsWith(types.replace(/^\.\/dist\//, 'src/').replace(/\.d\.ts$/, '.ts'))).toBe(true);
});
