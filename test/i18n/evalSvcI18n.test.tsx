import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { useTranslation } from 'react-i18next';
import i18next from 'i18next';
import {
  EVAL_SVC_I18N_NS,
  evalSvcEnResources,
  registerEvalSvcI18n,
} from '../../src/i18n';

// These guard the i18n migration: every component now reads copy through
// useTranslation('evalSvc'), so the namespace must (a) be resolvable and (b)
// carry real English — not the bare key — or the whole console renders key
// strings. test/setup.ts initializes i18next with the evalSvc bundle.

function Probe() {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  return (
    <div>
      <span data-testid="page-title">{t('list.pageTitle')}</span>
      <span data-testid="interp">{t('table.openAria', { name: 'My TC' })}</span>
      <span data-testid="nested">{t('evalTypePicker.labels.JSON_EXACT')}</span>
    </div>
  );
}

describe('evalSvc i18n namespace', () => {
  it('resolves keys (flat, interpolated, and nested) to real English', () => {
    render(<Probe />);
    expect(screen.getByTestId('page-title').textContent).toBe('Test Cases');
    expect(screen.getByTestId('interp').textContent).toBe('Open My TC');
    expect(screen.getByTestId('nested').textContent).toBe('JSON Exact');
  });

  it('registerEvalSvcI18n attaches the English bundle to a host instance idempotently', () => {
    const host = i18next.createInstance();
    void host.init({ lng: 'en', fallbackLng: 'en', resources: {} });

    registerEvalSvcI18n(host);
    // Calling twice must not throw or clobber.
    registerEvalSvcI18n(host);

    expect(host.getResource('en', EVAL_SVC_I18N_NS, 'list.pageTitle')).toBe('Test Cases');
    // A host-provided override survives a re-register (overwrite=false).
    host.addResourceBundle('en', EVAL_SVC_I18N_NS, { list: { pageTitle: 'Cas de test' } }, true, true);
    registerEvalSvcI18n(host);
    expect(host.getResource('en', EVAL_SVC_I18N_NS, 'list.pageTitle')).toBe('Cas de test');
  });

  it('the shipped English bundle is the same object exported for host registration', () => {
    expect(evalSvcEnResources).toBeTypeOf('object');
    expect((evalSvcEnResources as { list: { pageTitle: string } }).list.pageTitle).toBe(
      'Test Cases',
    );
  });
});
