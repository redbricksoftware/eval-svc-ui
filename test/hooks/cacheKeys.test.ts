import { describe, it, expect } from 'vitest';
import { cacheKeys } from '../../src/hooks/cacheKeys';

describe('cacheKeys', () => {
  it('testCases.all is namespaced with evalSvc prefix', () => {
    expect(cacheKeys.testCases.all).toEqual(['evalSvc', 'testCases']);
  });

  it('testCases.list includes namespace + query object', () => {
    const key = cacheKeys.testCases.list({ search: 'foo' });
    expect(key[0]).toBe('evalSvc');
    expect(key[1]).toBe('testCases');
    expect(key[2]).toBe('list');
    expect(key[3]).toEqual({ search: 'foo' });
  });

  it('testCases.one includes namespace + id', () => {
    expect(cacheKeys.testCases.one('abc')).toEqual(['evalSvc', 'testCases', 'abc']);
  });

  it('testCases.latestRun includes namespace + id + run path', () => {
    expect(cacheKeys.testCases.latestRun('abc')).toEqual(['evalSvc', 'testCases', 'abc', 'runs', 'latest']);
  });

  it('testCases.history includes namespace + id + runs', () => {
    expect(cacheKeys.testCases.history('abc')).toEqual(['evalSvc', 'testCases', 'abc', 'runs']);
  });

  it('runs.one includes namespace + id', () => {
    expect(cacheKeys.runs.one('r1')).toEqual(['evalSvc', 'runs', 'r1']);
  });

  it('runs.cells includes namespace + id + cells', () => {
    expect(cacheKeys.runs.cells('r1')).toEqual(['evalSvc', 'runs', 'r1', 'cells']);
  });

  it('catalog.models is namespaced and stable', () => {
    expect(cacheKeys.catalog.models).toEqual(['evalSvc', 'catalog', 'models']);
  });

  it('testCases.latestRunsBatch stays nested under the testCases prefix', () => {
    // The batch key MUST live under ['evalSvc','testCases',...] so invalidating
    // testCases.all also refreshes the batched latest-runs (LastResultBadge) after
    // a save/run. A refactor that moved it out from under that prefix would
    // silently break list-page badge invalidation (finding 04-F3).
    const key = cacheKeys.testCases.latestRunsBatch(['a', 'b']);
    expect(key).toEqual(['evalSvc', 'testCases', 'runs', 'latest', 'batch', ['a', 'b']]);
    // Sharing the testCases.all prefix is the invariant that makes invalidation work.
    expect(key.slice(0, 2)).toEqual(cacheKeys.testCases.all);
  });

  it('settings.one is namespaced and stable', () => {
    expect(cacheKeys.settings.one).toEqual(['evalSvc', 'settings']);
  });

  it('aiStatus is namespaced and stable', () => {
    expect(cacheKeys.aiStatus()).toEqual(['evalSvc', 'ai-status']);
  });
});
