import { describe, expect, it } from 'vitest';
import { validateEvalSvcConfig } from '../../src/provider/config';

describe('validateEvalSvcConfig', () => {
  it('accepts absolute http(s) URLs and root-relative paths', () => {
    expect(() => validateEvalSvcConfig({ baseURL: 'https://eval.example.com', auth: { mode: 'cookie' } })).not.toThrow();
    expect(() => validateEvalSvcConfig({ baseURL: 'http://localhost:3002/api', auth: { mode: 'cookie' } })).not.toThrow();
    expect(() => validateEvalSvcConfig({ baseURL: '/admin/eval-svc', auth: { mode: 'header', getHeaders: () => ({}) } })).not.toThrow();
  });

  it('rejects protocol-relative URLs, non-http schemes, malformed URLs, and missing getHeaders', () => {
    for (const badUrl of ['//evil.example', '/\\evil.example', 'javascript:alert(1)', 'ftp://host', 'http:host', '']) {
      expect(() => validateEvalSvcConfig({ baseURL: badUrl, auth: { mode: 'cookie' } })).toThrow(/baseURL/);
    }
    expect(() =>
      validateEvalSvcConfig({ baseURL: '/api', auth: { mode: 'header', getHeaders: null as never } }),
    ).toThrow(/getHeaders/);
    expect(() => validateEvalSvcConfig(null as never)).toThrow(/required/);
  });
});
