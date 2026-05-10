import { evalSvcUiVersion } from '../src/index.js';
describe('eval-svc-ui smoke', () => {
  it('module loads', () => {
    expect(typeof evalSvcUiVersion).toBe('string');
  });
});
