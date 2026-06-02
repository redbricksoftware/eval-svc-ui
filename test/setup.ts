// MUST be first: installs a process-warning filter before msw/node (below)
// touches node-25's built-in localStorage, which emits the one-time
// `--localstorage-file` warning. See the file for the full rationale.
import './suppress-localstorage-warning';
import '@testing-library/jest-dom/vitest';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { setupServer } from 'msw/node';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { defaultHandlers } from './msw-handlers';
import { EVAL_SVC_I18N_NS, evalSvcEnResources } from '../src/i18n';

// The host app (web/) owns the i18next instance in production; tests stand up a
// minimal one so useTranslation('evalSvc') resolves to real English copy (the
// same bundle EvalSvcProvider registers at runtime). This lets the existing
// text-based assertions keep working after the STRINGS→i18n migration.
void i18next.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  ns: [EVAL_SVC_I18N_NS],
  defaultNS: EVAL_SVC_I18N_NS,
  resources: { en: { [EVAL_SVC_I18N_NS]: evalSvcEnResources } },
  interpolation: { escapeValue: false },
});

export const server = setupServer(...defaultHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
