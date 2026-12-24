import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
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

// Match a t() call whose first argument is a single-quoted, double-quoted, or
// (static, no-interpolation) backtick literal. Broadened from single-quote-only
// so a `t("key")` or `t(\`key\`)` call is still validated (finding 04-F2).
const T_CALL_RE = /\bt\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;

const KEY_CONTINUATION = /[A-Za-z0-9_.]/;

/**
 * Does `key` appear in `text` delimited by a non-key character on BOTH sides?
 * A raw `text.includes(key)` would count a key as "used" when it is a strict
 * prefix of a longer live key (e.g. `editor.buttons.save` inside
 * `editor.buttons.saveAndRun`), masking a genuinely dead prefix key (04-F1).
 * Requiring a boundary after the match closes that hole while still finding keys
 * referenced outside a literal `t()` call (zod messages, `:ns`-prefixed lookups).
 */
function appearsAsWholeKey(text: string, key: string): boolean {
  let from = 0;
  for (;;) {
    const idx = text.indexOf(key, from);
    if (idx === -1) return false;
    const after = text[idx + key.length];
    // The char before the start is allowed to be `.` (namespace/prefix join) or a
    // quote/colon — only the trailing char must not extend the key into a longer one.
    if (after === undefined || !KEY_CONTINUATION.test(after)) return true;
    from = idx + 1;
  }
}

describe('i18n key coverage', () => {
  it('every static t("literal") key referenced in src exists in the en bundle', () => {
    const missing: string[] = [];
    for (const f of walk(SRC)) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(T_CALL_RE)) {
        const key = m[2];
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
      (key) => !DYNAMIC_KEY_PREFIXES.some((p) => key.startsWith(p)) && !appearsAsWholeKey(srcText, key),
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
