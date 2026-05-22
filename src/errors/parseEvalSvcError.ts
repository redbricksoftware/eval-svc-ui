import { AxiosError } from 'axios';

export interface EvalSvcError {
  status: number | null;
  code: string;
  field: string | null;
  message: string;
}

export function parseEvalSvcError(err: unknown): EvalSvcError {
  if (err instanceof AxiosError) {
    const status = err.response?.status ?? null;
    const data = err.response?.data;
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      const d = data as Record<string, unknown>;
      return {
        status,
        code: typeof d.code === 'string' ? d.code : 'UNKNOWN',
        field: typeof d.field === 'string' ? d.field : null,
        message: typeof d.message === 'string' ? d.message : err.message,
      };
    }
    return { status, code: 'UNKNOWN', field: null, message: err.message };
  }
  if (err instanceof Error) {
    return { status: null, code: 'UNKNOWN', field: null, message: err.message };
  }
  return { status: null, code: 'UNKNOWN', field: null, message: 'Unknown error' };
}
