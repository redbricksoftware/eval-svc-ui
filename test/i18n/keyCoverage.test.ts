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
function leafKeys(bundle: unknown, prefix = ''): string[] {
  if (!bundle || typeof bundle !== 'object') return [prefix];
  return Object.entries(bundle as Record<string, unknown>).flatMap(([k, v]) =>
    leafKeys(v, prefix ? `${prefix}.${k}` : k),
  );
}

// Key families composed at runtime as t(`prefix.${enumValue}`) — never a literal
// in src, so the reverse "no dead keys" check skips their leaves (the forward
// EvalTypeENUM case + the enum exhaustiveness in the picker cover them instead).
const DYNAMIC_KEY_PREFIXES = [
  'modelResult.statusLabels.',
  'modelResult.providerLabels.',
  'modelsPicker.providerLabels.',
  'evalTypePicker.labels.',
  'evalTypePicker.descriptions.',
  'results.runStatus.',
  'results.providerLabels.',
  'history.statusLabels.',
];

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

  it('every key defined in the en bundle is referenced somewhere in src (no dead keys)', () => {
    const srcText = walk(SRC)
      .map((f) => readFileSync(f, 'utf8'))
      .join('\n');
    const dead = leafKeys(en).filter(
      (key) => !DYNAMIC_KEY_PREFIXES.some((p) => key.startsWith(p)) && !srcText.includes(key),
    );
    expect(dead).toEqual([]);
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
