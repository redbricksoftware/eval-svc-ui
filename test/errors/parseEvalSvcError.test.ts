import { describe, it, expect } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { parseEvalSvcError } from '../../src/errors/parseEvalSvcError';

function makeAxiosError(status: number, data: unknown): AxiosError {
  const err = new AxiosError('Request failed', 'ERR_BAD_RESPONSE');
  err.response = {
    status,
    data,
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
    statusText: String(status),
  };
  return err;
}

describe('parseEvalSvcError', () => {
  it('parses a structured 400 body', () => {
    const result = parseEvalSvcError(
      makeAxiosError(400, { code: 'INVALID_FIELD', message: 'bad value', field: 'evalType' }),
    );
    expect(result).toEqual({ status: 400, code: 'INVALID_FIELD', field: 'evalType', message: 'bad value' });
  });

  it('handles missing code/field in 400 body', () => {
    const result = parseEvalSvcError(makeAxiosError(400, { message: 'oops' }));
    expect(result.code).toBe('UNKNOWN');
    expect(result.field).toBeNull();
    expect(result.message).toBe('oops');
  });

  it('falls back gracefully when response has no body', () => {
    const result = parseEvalSvcError(makeAxiosError(500, null));
    expect(result.status).toBe(500);
    expect(result.code).toBe('UNKNOWN');
  });

  it('handles a plain Error', () => {
    const result = parseEvalSvcError(new Error('network error'));
    expect(result).toEqual({ status: null, code: 'UNKNOWN', field: null, message: 'network error' });
  });

  it('handles an unknown thrown value', () => {
    const result = parseEvalSvcError('something went wrong');
    expect(result).toEqual({ status: null, code: 'UNKNOWN', field: null, message: 'Unknown error' });
  });

  // axios is a peerDep: the host app may bundle a DIFFERENT axios instance, so
  // the error's constructor is a different AxiosError than ours and
  // `instanceof` is false. axios.isAxiosError() duck-types on isAxiosError,
  // so it recognizes the foreign-realm error and we keep parsing the body.
  it('parses an axios-shaped error from a different realm (peerDep)', () => {
    const foreign = {
      isAxiosError: true,
      message: 'Request failed',
      response: {
        status: 400,
        data: { code: 'BAD', message: 'x', field: 'name' },
      },
    };
    const parsed = parseEvalSvcError(foreign as unknown);
    expect(parsed.status).toBe(400);
    expect(parsed.code).toBe('BAD');
    expect(parsed.field).toBe('name');
    expect(parsed.message).toBe('x');
  });
});
