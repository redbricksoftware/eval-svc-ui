import { describe, it, expect } from 'vitest';
import { parseTestCaseSnapshot } from '../../../../../src/components/admin/TestCaseDetail/ResultsTab/runResultsView.helpers';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';

// quality (E17): run.testCaseSnapshot is `unknown` in shared-dto. It must be
// validated at the boundary, not consumed via an unchecked `as` cast — a
// malformed/legacy snapshot should degrade to safe defaults.
describe('parseTestCaseSnapshot', () => {
  it('extracts expectedJson and evalType from a well-formed snapshot', () => {
    const out = parseTestCaseSnapshot({
      expectedJson: { a: 1 },
      evalType: EvalTypeENUM.RUBRIC,
      // extra fields are preserved/ignored, not rejected
      name: 'Invoice',
      systemPrompt: 's',
    });
    expect(out.expectedJson).toEqual({ a: 1 });
    expect(out.evalType).toBe(EvalTypeENUM.RUBRIC);
  });

  it('falls back to safe defaults when the snapshot is null/undefined', () => {
    for (const raw of [null, undefined]) {
      const out = parseTestCaseSnapshot(raw);
      expect(out.expectedJson).toBeNull();
      expect(out.evalType).toBe(EvalTypeENUM.JSON_EXACT);
    }
  });

  it('falls back to safe defaults when the snapshot is not an object', () => {
    for (const raw of ['a string', 42, true, []]) {
      const out = parseTestCaseSnapshot(raw);
      expect(out.expectedJson).toBeNull();
      expect(out.evalType).toBe(EvalTypeENUM.JSON_EXACT);
    }
  });

  it('coerces an unknown/legacy evalType value to the default', () => {
    const out = parseTestCaseSnapshot({
      expectedJson: { ok: true },
      evalType: 'LEGACY_MODE_THAT_NO_LONGER_EXISTS',
    });
    // expectedJson still extracted; evalType degrades to default rather than
    // propagating a bogus enum value into the UI.
    expect(out.expectedJson).toEqual({ ok: true });
    expect(out.evalType).toBe(EvalTypeENUM.JSON_EXACT);
  });

  it('defaults expectedJson to null when absent', () => {
    const out = parseTestCaseSnapshot({ evalType: EvalTypeENUM.JSON_SCHEMA_ONLY });
    expect(out.expectedJson).toBeNull();
    expect(out.evalType).toBe(EvalTypeENUM.JSON_SCHEMA_ONLY);
  });
});
