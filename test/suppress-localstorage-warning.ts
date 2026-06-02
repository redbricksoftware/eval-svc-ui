// Suppress the one-time node-25 process warning:
//   `--localstorage-file` was provided without a valid path
//
// Origin (confirmed via --trace-warnings): node 25 ships a built-in
// `globalThis.localStorage` (node:internal/webstorage). msw/node's CookieStore
// reads `globalThis.localStorage` at module-eval time, and on first access
// node's webstorage getter emits this warning because vitest's worker runs
// without a real `--localstorage-file` path. It is environmental noise, not a
// code defect.
//
// This module is imported FIRST from test/setup.ts so the filter is installed
// before msw/node loads (ESM evaluates imports depth-first in source order).
// We mirror vitest's own suppress-warnings.cjs: patch process.emit and drop
// ONLY this exact warning — every other process warning still surfaces.
const originalProcessEmit = process.emit.bind(process);

process.emit = function emit(
  this: NodeJS.Process,
  event: string | symbol,
  ...args: unknown[]
): boolean {
  if (event === 'warning') {
    const warning = args[0] as { message?: unknown } | undefined;
    if (
      typeof warning?.message === 'string' &&
      warning.message.includes('--localstorage-file')
    ) {
      return false;
    }
  }
  return (
    originalProcessEmit as (
      event: string | symbol,
      ...a: unknown[]
    ) => boolean
  )(event, ...args);
} as typeof process.emit;
