import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { EvalTypeENUM } from '@kineticflux/shared-dto/enums/eval-type.enum';
import en from '../../src/i18n/evalSvc.en.json';

const SRC = resolve(process.cwd(), 'src');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((e) => {
    const p = join(dir, e);
    return statSync(p).isDirectory() ? walk(p) : (p.endsWith('.ts') || p.endsWith('.tsx')) ? [p] : [];
  });
}
function has(bundle: unknown, dotted: string): boolean {
  return dotted.split('.').reduce<unknown>(
    (o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined),
    bundle,
  ) !== undefined;
}

describe('i18n key coverage', () => {
  it('every static t("literal") key referenced in src exists in the en bundle', () => {
    const missing: string[] = [];
    for (const f of walk(SRC)) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/\bt\(\s*'([^']+)'/g)) {
        const key = m[1];
        if (key.includes('${') || key.includes('.${')) continue; // dynamic — skip
        if (!has(en, key)) missing.push(`${key}  (${f.replace(SRC, 'src')})`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('every EvalTypeENUM member has a picker label + description', () => {
    const missing: string[] = [];
    for (const v of Object.values(EvalTypeENUM)) {
      if (!has(en, `evalTypePicker.labels.${v}`)) missing.push(`evalTypePicker.labels.${v}`);
      if (!has(en, `evalTypePicker.descriptions.${v}`)) missing.push(`evalTypePicker.descriptions.${v}`);
    }
    expect(missing).toEqual([]);
  });
});
