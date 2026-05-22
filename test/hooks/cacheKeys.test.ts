import { describe, it, expect } from 'vitest';
import { cacheKeys } from '../../src/hooks/cacheKeys';

describe('cacheKeys', () => {
  it('testCases.all is a stable array', () => {
    expect(cacheKeys.testCases.all).toEqual(['testCases']);
  });

  it('testCases.list includes query object', () => {
    const key = cacheKeys.testCases.list({ search: 'foo' });
    expect(key[0]).toBe('testCases');
    expect(key[1]).toBe('list');
    expect(key[2]).toEqual({ search: 'foo' });
  });

  it('testCases.one includes id', () => {
    expect(cacheKeys.testCases.one('abc')).toEqual(['testCases', 'abc']);
  });

  it('testCases.latestRun includes id + run path', () => {
    expect(cacheKeys.testCases.latestRun('abc')).toEqual(['testCases', 'abc', 'runs', 'latest']);
  });

  it('testCases.history includes id + runs', () => {
    expect(cacheKeys.testCases.history('abc')).toEqual(['testCases', 'abc', 'runs']);
  });

  it('runs.one includes id', () => {
    expect(cacheKeys.runs.one('r1')).toEqual(['runs', 'r1']);
  });

  it('runs.cells includes id + cells', () => {
    expect(cacheKeys.runs.cells('r1')).toEqual(['runs', 'r1', 'cells']);
  });

  it('catalog.models is stable', () => {
    expect(cacheKeys.catalog.models).toEqual(['catalog', 'models']);
  });
});
