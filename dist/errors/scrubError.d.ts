/**
 * Return a structural clone of an error whose credential-bearing fields
 * (injected request headers, request body, HTTP basic-auth) are redacted, so it
 * is safe to hand to a host `onError` sink that may serialize it to logs or
 * telemetry (Sentry, Datadog, console). Non-axios rejections are returned
 * unchanged — they never carry credentials this library injected.
 *
 * The original error is NOT mutated: call sites still reject and read the raw
 * error via parseEvalSvcError; only the copy handed to `onError` is scrubbed.
 */
export declare function scrubError(err: unknown): unknown;
//# sourceMappingURL=scrubError.d.ts.map