import { createContext, useContext } from "react";
import axios from "axios";
// src/errors/scrubError.ts
var REDACTED = "[redacted]";
/**
* Header names whose values may carry the caller's credentials. In `header` auth
* mode the request interceptor (provider/http.ts) injects the host-supplied auth
* header onto every request, and cookies / API keys can ride along too. Matched
* case-insensitively.
*/
var SENSITIVE_HEADERS = /* @__PURE__ */ new Set([
	"authorization",
	"proxy-authorization",
	"cookie",
	"set-cookie",
	"x-access-token",
	"x-admin-key",
	"x-api-key",
	"x-auth-token"
]);
var SECRET_TEXT_PATTERNS = [
	{
		pattern: /\bBearer\s+\S+/gi,
		replacement: `Bearer ${REDACTED}`
	},
	{
		pattern: /\btok_admin_[A-Za-z0-9_-]+/g,
		replacement: REDACTED
	},
	{
		pattern: /\btok_live_[A-Za-z0-9_-]+/g,
		replacement: REDACTED
	},
	{
		pattern: /\beval_mcp_[A-Za-z0-9_-]+/g,
		replacement: REDACTED
	},
	{
		pattern: /\bsk-[A-Za-z0-9_-]{8,}/g,
		replacement: REDACTED
	},
	{
		pattern: /([?&](?:api_?key|token|secret|auth|signature|password)=)[^&\s#]+/gi,
		replacement: `$1${REDACTED}`
	}
];
function scrubText(value) {
	let out = value;
	for (const { pattern, replacement } of SECRET_TEXT_PATTERNS) {
		pattern.lastIndex = 0;
		out = out.replace(pattern, replacement);
	}
	return out;
}
function stripQueryString(url) {
	if (typeof url !== "string") return url;
	const q = url.indexOf("?");
	return scrubText(q === -1 ? url : `${url.slice(0, q)}?${REDACTED}`);
}
function redactHeaders(headers) {
	if (!headers || typeof headers !== "object") return headers;
	const maybeHeaders = headers;
	const source = typeof maybeHeaders.toJSON === "function" ? maybeHeaders.toJSON() : headers;
	const out = {};
	for (const key of Object.keys(source)) out[key] = SENSITIVE_HEADERS.has(key.toLowerCase()) ? REDACTED : source[key];
	return out;
}
function redactConfig(config) {
	if (!config || typeof config !== "object") return config;
	const c = config;
	return {
		...c,
		baseURL: stripQueryString(c.baseURL),
		url: stripQueryString(c.url),
		params: c.params === void 0 ? void 0 : REDACTED,
		headers: redactHeaders(c.headers),
		data: c.data === void 0 ? void 0 : REDACTED,
		auth: c.auth === void 0 ? void 0 : REDACTED
	};
}
/**
* Return a structural clone of an error whose credential-bearing fields
* (injected request headers, request body, query params, HTTP basic-auth,
* and token patterns in message/stack) are redacted, so it is safe to hand
* to a host `onError` sink that may serialize it to logs or telemetry.
*
* The original error is NOT mutated: call sites still reject and read the raw
* error via parseEvalSvcError; only the copy handed to `onError` is scrubbed.
*/
function scrubError(err) {
	if (typeof err === "string") return scrubText(err);
	if (!axios.isAxiosError(err)) {
		if (err instanceof Error) {
			const nextMsg = scrubText(err.message);
			const nextStack = typeof err.stack === "string" ? scrubText(err.stack) : err.stack;
			if (nextMsg === err.message && nextStack === err.stack) return err;
			const cloned = Object.assign(Object.create(Object.getPrototypeOf(err)), err);
			cloned.message = nextMsg;
			if (typeof nextStack === "string") cloned.stack = nextStack;
			return cloned;
		}
		return err;
	}
	const scrubbed = Object.assign(Object.create(Object.getPrototypeOf(err)), err);
	scrubbed.message = scrubText(err.message);
	if (typeof err.stack === "string") scrubbed.stack = scrubText(err.stack);
	scrubbed.config = redactConfig(err.config);
	if (err.response) scrubbed.response = {
		...err.response,
		headers: redactHeaders(err.response.headers),
		config: redactConfig(err.response.config),
		request: void 0
	};
	scrubbed.request = void 0;
	return scrubbed;
}
// src/provider/evalSvcContext.ts
var EvalSvcContext = createContext(null);
function useEvalSvc() {
	const ctx = useContext(EvalSvcContext);
	if (!ctx) throw new Error("useEvalSvc must be used inside <EvalSvcProvider>");
	return ctx;
}
export { useEvalSvc as n, scrubError as r, EvalSvcContext as t };

//# sourceMappingURL=evalSvcContext-CuQXlDHQ.js.map