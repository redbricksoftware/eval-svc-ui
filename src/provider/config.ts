export type EvalSvcAuthMode =
  | { mode: 'cookie' }
  | { mode: 'header'; getHeaders: () => Record<string, string> | Promise<Record<string, string>> };

export interface EvalSvcConfig {
  baseUrl: string;
  auth: EvalSvcAuthMode;
  onError?: (err: unknown) => void;
}
