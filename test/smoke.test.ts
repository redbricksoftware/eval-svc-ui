import { describe, it, expect } from 'vitest';
import { evalSvcUiVersion } from '../src/index';

describe('eval-svc-ui scaffold', () => {
  it('exports a version string', () => {
    expect(evalSvcUiVersion).toBe('0.1.0');
  });
});
