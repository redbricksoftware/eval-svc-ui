import { describe, it, expect, vi, afterEach } from 'vitest';

// Guards the WEB-PERF-002 host-compat bug: EvalSvcProvider.tsx used to call
// registerEvalSvcI18n() at MODULE TOP LEVEL (import-time side effect), which
// calls i18next.addResourceBundle(...) on the host's shared i18next instance.
// On a real i18next instance that hasn't had .init() called yet,
// addResourceBundle doesn't exist as a method — the call throws
// `TypeError: i18next.addResourceBundle is not a function` (verified against
// the pinned i18next@26.3.0: init() is what attaches it) — so importing this
// package before the host finishes initializing i18next crashed the whole app
// at boot. That's exactly what web/'s move to ASYNC i18next init (WEB-PERF-002)
// does: its module graph evaluates before i18next.init() resolves.
//
// test/setup.ts (a global setupFile) already calls i18next.init() on the real
// shared singleton before any test in this file runs, so we can't observe a
// "genuinely uninitialized" real i18next here. Instead we substitute a mock
// for the 'i18next' module — shaped like the real pre-init instance (no
// addResourceBundle) — and force the local module graph to re-evaluate fresh
// via vi.resetModules(), so importing the barrel exercises whatever code
// actually runs at import time against that mock.
describe('package import — no top-level i18n side effect', () => {
  afterEach(() => {
    vi.doUnmock('i18next');
    vi.resetModules();
  });

  it('does not throw when importing the barrel against an uninitialized i18next', async () => {
    vi.resetModules();
    vi.doMock('i18next', () => ({
      default: {
        // Deliberately no addResourceBundle — matches real i18next's shape
        // before .init() runs. Any top-level call would throw here exactly
        // as it does against the real package.
        t: vi.fn((key: string) => key),
      },
    }));

    await expect(import('../../src/index')).resolves.toBeDefined();
  });
});
