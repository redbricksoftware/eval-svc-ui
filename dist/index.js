import { _ as useTestCase, a as useAddCellAndRun, b as EvalSvcContext, c as useLatestRunsForTestCases, d as useRunCells, f as useRun, g as useCreateTestCase, h as useUpdateTestCase, i as useCatalogModels, l as useLatestRunForTestCase, m as useDeleteTestCase, n as useUpdateEvalSettings, o as useRerunRun, p as useCloneTestCase, r as useRunEventsSse, s as useRerunCell, t as useEvalSettings, u as useRunHistory, v as useTestCases, x as useEvalSvc, y as cacheKeys } from "./hooks-Do9CrGTV.js";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import i18next from "i18next";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import CodeMirror from "@uiw/react-codemirror";
import { json, jsonParseLinter } from "@codemirror/lang-json";
import { linter } from "@codemirror/lint";
import { useTranslation } from "react-i18next";
import { Link, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { Controller, appendErrors, get, set, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
//#region src/provider/config.ts
/**
* Validate an EvalSvcConfig at provider mount so a malformed config fails
* loudly up-front instead of lazily on the first request. Throws an Error with
* a descriptive message; returns nothing on success.
*/
function validateEvalSvcConfig(config) {
	if (!config || typeof config !== "object") throw new Error("EvalSvcConfig is required");
	if (typeof config.baseURL !== "string") throw new Error(`EvalSvcConfig.baseURL must be an absolute http(s) URL, got: ${String(config.baseURL)}`);
	if (!config.baseURL.startsWith("http://") && !config.baseURL.startsWith("https://")) throw new Error(`EvalSvcConfig.baseURL must be an absolute http(s) URL, got: ${String(config.baseURL)}`);
	let parsed;
	try {
		parsed = new URL(config.baseURL);
	} catch {
		throw new Error(`EvalSvcConfig.baseURL must be an absolute http(s) URL, got: ${String(config.baseURL)}`);
	}
	if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error(`EvalSvcConfig.baseURL must use http or https, got protocol: ${parsed.protocol}`);
	if (config.auth?.mode === "header" && typeof config.auth.getHeaders !== "function") throw new Error("EvalSvcConfig.auth.mode 'header' requires a getHeaders function");
}
//#endregion
//#region src/errors/scrubError.ts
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
	"x-api-key",
	"x-auth-token"
]);
function redactHeaders(headers) {
	if (!headers || typeof headers !== "object") return headers;
	const source = headers;
	const out = {};
	for (const key of Object.keys(source)) out[key] = SENSITIVE_HEADERS.has(key.toLowerCase()) ? REDACTED : source[key];
	return out;
}
function redactConfig(config) {
	if (!config || typeof config !== "object") return config;
	const c = config;
	return {
		...c,
		headers: redactHeaders(c.headers),
		data: c.data === void 0 ? void 0 : REDACTED,
		auth: c.auth === void 0 ? void 0 : REDACTED
	};
}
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
function scrubError(err) {
	if (!axios.isAxiosError(err)) return err;
	const scrubbed = Object.assign(Object.create(Object.getPrototypeOf(err)), err);
	scrubbed.config = redactConfig(err.config);
	if (err.response) scrubbed.response = {
		...err.response,
		config: redactConfig(err.response.config),
		request: void 0
	};
	scrubbed.request = void 0;
	return scrubbed;
}
//#endregion
//#region src/provider/http.ts
function createHttpClient(getConfig) {
	const initial = getConfig();
	const client = axios.create({
		baseURL: initial.baseURL,
		withCredentials: initial.auth.mode === "cookie",
		timeout: 15e3
	});
	client.interceptors.request.use(async (req) => {
		const auth = getConfig().auth;
		if (auth.mode === "header") {
			const headers = await auth.getHeaders();
			for (const [k, v] of Object.entries(headers)) req.headers.set(k, v);
		}
		return req;
	});
	client.interceptors.response.use((res) => res, (err) => {
		const status = err?.response?.status;
		if (status === void 0 || status >= 500) getConfig().onError?.(scrubError(err));
		return Promise.reject(err);
	});
	return client;
}
var evalSvc_en_default = {
	console: {
		"tabs": {
			"testCases": "Test Cases",
			"settings": "Settings"
		},
		"navAriaLabel": "Eval admin navigation"
	},
	list: {
		"pageTitle": "Test Cases",
		"newButton": "+ New Test Case",
		"filters": {
			"searchPlaceholder": "Search by name…",
			"evalTypeAll": "All eval types",
			"tagsPlaceholder": "Tags (comma-separated)",
			"enabledOnly": "Enabled only"
		},
		"loadMore": "Load more",
		"empty": {
			"heading": "No test cases yet.",
			"cta": "Create your first."
		},
		"loading": "Loading…",
		"error": "Failed to load test cases."
	},
	table: {
		"columns": {
			"name": "Name",
			"evalType": "Eval Type",
			"models": "Models",
			"tags": "Tags",
			"lastResult": "Last Result",
			"enabled": "Status",
			"actions": "Actions"
		},
		"actions": {
			"open": "Open",
			"run": "Run"
		},
		"openAria": "Open {{name}}",
		"runAria": "Run {{name}}",
		"enabled": "Enabled",
		"disabled": "Disabled"
	},
	modelsChips: { "overflowLabel": "+{{n}}" },
	lastResult: {
		"loading": "…",
		"noRuns": "—",
		"noRunsAria": "no runs",
		"running": "running…",
		"pending": "pending…",
		"failed": "FAILED",
		"runStatusAria": "run {{status}}",
		"runFailedAria": "run failed",
		"passedAria": "{{passed}} of {{total}} passed"
	},
	detail: {
		"tabs": {
			"editor": "Editor",
			"results": "Results",
			"history": "History"
		},
		"backToList": "← Back to list",
		"backToListAria": "Back to test cases list",
		"liveLabel": "live",
		"tablistAria": "Test case detail tabs"
	},
	editor: {
		"labels": {
			"name": "Name",
			"description": "Description",
			"systemPrompt": "System Prompt",
			"userPrompt": "User Prompt",
			"evalType": "Eval Type",
			"tags": "Tags",
			"enabled": "Enabled"
		},
		"placeholders": {
			"name": "e.g. billing-invoice-extraction-v1",
			"description": "Optional description of what this test case evaluates",
			"systemPrompt": "Instructions for the model under test…",
			"userPrompt": "The user message the model will receive…",
			"tags": "comma-separated tags, e.g. billing, invoice"
		},
		"buttons": {
			"cancel": "Cancel",
			"clone": "Clone",
			"save": "Save",
			"saveAndRun": "Save & Run"
		},
		"errors": {
			"saveFailed": "Save failed. Please try again.",
			"saveAndRunFailed": "Save & Run failed. Please try again.",
			"cloneFailed": "Clone failed. Please enter a name for the copy.",
			"savedButRunFailed": "Test case saved, but the run failed to start. Use Save & Run to retry.",
			"loadFailed": "Couldn't load this test case."
		},
		"status": {
			"unsaved": "Unsaved changes",
			"saving": "Saving…",
			"saved": "Saved"
		},
		"beforeUnloadPrompt": "You have unsaved changes. Leave anyway?",
		"loading": "Loading…",
		"retry": "Retry"
	},
	evalTypePicker: {
		"evalTypeLabel": "Eval type",
		"optionAria": "{{label}}: {{description}}",
		"labels": {
			"JSON_EXACT": "JSON Exact",
			"JSON_SCHEMA_ONLY": "Schema Only",
			"JSON_REQUIRED_EXACT": "Required Exact",
			"JSON_REQUIRED_CLOSE": "Required Close",
			"JSON_EXACT_SHAPE_CLOSE": "Exact Shape Close",
			"RUBRIC": "Rubric",
			"TEXT_CLOSE": "Text Close"
		},
		"descriptions": {
			"JSON_EXACT": "Deep-equal comparison, no extras or missing",
			"JSON_SCHEMA_ONLY": "Key-set equality (recursive), no extras",
			"JSON_REQUIRED_EXACT": "Required keys with exact values, extras allowed",
			"JSON_REQUIRED_CLOSE": "Required keys present + judge compares values",
			"JSON_EXACT_SHAPE_CLOSE": "Shape matches + judge compares values",
			"RUBRIC": "Judge grades text output against the eval prompt's requirements",
			"TEXT_CLOSE": "Judge compares text output to a gold reference"
		}
	},
	expectedJson: {
		"label": "Expected JSON",
		"optional": "(not used for text eval modes)",
		"agentHelper": "Expected JSON does not apply to Rubric or Text Close evals. Leave this empty."
	},
	evalPrompt: {
		"label": "Eval Prompt",
		"optional": "(optional)",
		"placeholder": "Describe how the judge should compare the expected and actual output. E.g. \"Consider minor date formatting differences as equivalent.\"",
		"optionalPlaceholder": "Optional extra criteria for the judge, on top of the gold reference. E.g. \"The greeting must address the customer by name.\""
	},
	expectedText: {
		"label": "Gold Reference",
		"helper": "Used only for Text Close evals. The judge compares the model's text output to this expected answer.",
		"placeholder": "The expected answer the output is judged against — e.g. \"Smith, Jane\", or a sample welcome email."
	},
	inputData: {
		"label": "Input Data",
		"toggleText": "Text",
		"toggleJson": "JSON",
		"placeholder": "Enter the input payload the model will receive…",
		"formatGroupAria": "Input data format"
	},
	modelsPicker: {
		"label": "Models",
		"required": "*",
		"addModel": "+ Add model",
		"removeModelAria": "Remove {{provider}}/{{modelId}}",
		"noModels": "No models available",
		"unconfigured": "API key not configured",
		"loading": "Loading models…",
		"catalogError": "Couldn't load model catalog",
		"retry": "Retry",
		"selectModelAria": "Select model",
		"addedTag": "✓ added",
		"providerLabels": {
			"ANTHROPIC": "Anthropic",
			"OPENAI": "OpenAI",
			"GEMINI": "Gemini",
			"OLLAMA": "Ollama"
		}
	},
	cloneDialog: {
		"title": "Clone test case",
		"description": "Enter a name for the copy.",
		"nameLabel": "New name",
		"copyOfPrefix": "Copy of {{name}}",
		"cancel": "Cancel",
		"confirm": "Clone"
	},
	discardDialog: {
		"title": "Discard unsaved changes?",
		"description": "This test case has edits that haven't been saved. Leaving now discards them.",
		"cancel": "Keep editing",
		"confirm": "Discard changes"
	},
	results: {
		"rerunAll": "↻ Re-run all",
		"runAll": "▶ Run all",
		"runRow": "↻ Run",
		"passedOf": "passed",
		"failedCount": "{{n}} failed",
		"erroredCount": "{{n}} errored",
		"totalCost": "Total cost:",
		"triggeredBy": "Triggered by:",
		"startedAt": "Started:",
		"loading": "Loading results…",
		"waitingForCells": "Waiting for cells…",
		"modelListAria": "Model results",
		"notYetTested": "Not yet tested",
		"notYetTestedHistoricalHint": "Add this model and re-run to test it.",
		"retry": "Retry",
		"errorLoadingRun": "Failed to load this run.",
		"errorLoadingCells": "Failed to load the results for this run.",
		"errorModelNotInConfig": "Save the model first, then Run.",
		"errorDuplicateCell": "That model already has a cell on this run.",
		"errorCellNotTerminal": "That model is still running — wait for it to finish, then re-run.",
		"errorGeneric": "Could not start the run. Try again.",
		"providerLabels": {
			"ANTHROPIC": "Anthropic",
			"OPENAI": "OpenAI",
			"GEMINI": "Gemini",
			"OLLAMA": "Ollama"
		},
		"runStatus": {
			"PENDING": "Pending",
			"RUNNING": "Running",
			"COMPLETED": "Completed",
			"ABORTED": "Aborted",
			"FAILED": "Failed"
		}
	},
	modelResult: {
		"rerun": "↻ Re-run",
		"expand": "Expand",
		"collapse": "Collapse",
		"statusLabels": {
			"PENDING": "Pending",
			"RUNNING": "Running",
			"PASSED": "Passed",
			"FAILED": "Failed",
			"ERRORED": "Error",
			"SKIPPED": "Skipped"
		},
		"unknownStatus": "Unknown",
		"providerLabels": {
			"ANTHROPIC": "Anthropic",
			"OPENAI": "OpenAI",
			"GEMINI": "Gemini",
			"OLLAMA": "Ollama"
		},
		"rawOutput": "Raw model output",
		"noRawOutput": "(no output captured)",
		"metrics": "Metrics",
		"statusAria": "Status: {{label}}",
		"expandToggleAria": "{{model}} {{action}}",
		"rerunAria": "{{rerun}} {{model}}",
		"latencyAria": "{{label}} {{value}}",
		"tokensAria": "tokens in: {{in}}, out: {{out}}",
		"costAria": "cost: {{cost}}",
		"defaultFailureCode": "FAILED",
		"unknownErrorCode": "UNKNOWN_ERROR"
	},
	judgeVerdict: {
		"equivalent": "Equivalent",
		"notEquivalent": "Not Equivalent",
		"judgeLabel": "Judge:",
		"defaultJudge": "default",
		"nullVerdict": "Judge has not run yet",
		"judgeUnavailable": "Judge unavailable"
	},
	diff: {
		"expected": "Expected",
		"captured": "Actual",
		"missingKeys": "Missing keys:",
		"extraKeys": "Extra keys:",
		"diffPaths": "Value differences:",
		"noDiff": "No differences detected"
	},
	history: {
		"columns": {
			"startedAt": "Started",
			"status": "Status",
			"passedOf": "Passed",
			"erroredCells": "Errors",
			"totalCost": "Cost",
			"triggeredBy": "Triggered by"
		},
		"empty": "No runs yet.",
		"loadMore": "Load more",
		"loading": "Loading…",
		"tableAria": "Run history",
		"rowAria": "Run started {{absolute}}",
		"statusLabels": {
			"PENDING": "Pending",
			"RUNNING": "Running",
			"COMPLETED": "Completed",
			"FAILED": "Failed"
		}
	},
	settings: {
		"title": "Settings",
		"judgeSection": "Judge model",
		"apiKeysSection": "Provider API keys",
		"ollamaSection": "Ollama",
		"judgeProviderLabel": "Provider",
		"judgeModelLabel": "Model ID",
		"judgeModelRequired": "A judge model ID is required.",
		"judgeModelPlaceholder": "claude-sonnet-4-6",
		"ollamaUrlLabel": "Base URL",
		"ollamaUrlPlaceholder": "http://localhost:11434",
		"anthropicKeyLabel": "Anthropic API key",
		"openaiKeyLabel": "OpenAI API key",
		"geminiKeyLabel": "Gemini API key",
		"saveButton": "Save changes",
		"saving": "Saving…",
		"saved": "Saved",
		"loading": "Loading settings…",
		"loadError": "Couldn't load settings.",
		"retry": "Retry",
		"keyStored": "•••••••• (stored)",
		"keyEditing": "Enter new key",
		"keyClear": "Clear stored key",
		"keyClearAria": "{{action}}: {{label}}",
		"keyMarkedForClear": "Will be cleared on Save",
		"keyWillClearOnSave": "The stored key will be removed when you click Save.",
		"replace": "Replace",
		"set": "Set",
		"cancel": "Cancel",
		"undo": "Undo",
		"keyHintEmpty": "Not set. Enter a key here to enable this provider.",
		"providerHint": "The judge LLM that scores JSON_REQUIRED_CLOSE / JSON_EXACT_SHAPE_CLOSE / RUBRIC / TEXT_CLOSE cells. Switching providers takes effect immediately on the next run — no restart required.",
		"providers": {
			"anthropic": "Anthropic",
			"openai": "OpenAI",
			"gemini": "Gemini",
			"ollamaLocal": "Ollama (local)"
		},
		"dash": "—"
	},
	validation: {
		"nameRequired": "Name is required",
		"systemPromptRequired": "System prompt is required",
		"userPromptRequired": "User prompt is required",
		"modelsRequired": "At least one model is required",
		"expectedJsonRequiredAgent": "Expected JSON must be empty for text eval modes",
		"evalPromptRequiredAgent": "Eval Prompt is required for Rubric mode",
		"expectedJsonRequired": "Expected JSON is required for this eval type",
		"expectedTextRequired": "A gold reference is required for Text Close mode",
		"evalPromptRequired": "Eval Prompt is required for this eval mode",
		"invalidJson": "Invalid JSON — fix before saving"
	},
	notAuthorized: {
		"heading": "You do not have access to this page.",
		"missingPermission": "Missing permission: {{permission}}"
	},
	runHeader: { "triggeredBySystem": "System" },
	errorBoundary: {
		"heading": "Eval admin failed to render — refresh to try again.",
		"reset": "Reset"
	}
};
//#endregion
//#region src/i18n/index.ts
/**
* The i18next namespace this component library registers its strings under.
* Components call `useTranslation(EVAL_SVC_I18N_NS)` and key into this bundle.
*/
var EVAL_SVC_I18N_NS = "evalSvc";
/**
* English (default/fallback) resource bundle for the evalSvc namespace. Exported
* so the host app (`web/`) can pre-register it at i18next init time if it
* prefers eager registration over the provider-driven path below — and so tests
* can seed a bare i18next instance with it.
*/
var evalSvcEnResources = evalSvc_en_default;
/**
* Register the evalSvc namespace bundle on the host's i18next instance.
*
* eval-svc-ui is a COMPONENT LIBRARY: it does NOT own / initialize an i18next
* instance (`react-i18next` is a peerDependency). The host (`web/`) initializes
* the singleton i18next via `initReactI18next` before first render; we attach
* our namespace to whatever instance is passed (defaulting to the shared
* `i18next` singleton that `react-i18next`'s `useTranslation` reads from).
*
* Idempotent + non-destructive: `addResourceBundle(lng, ns, res, deep=true,
* overwrite=false)` deep-merges and never clobbers host-provided overrides, so
* calling this on every provider mount is safe. Only the English bundle is
* shipped here; the host supplies any additional locales for the `evalSvc`
* namespace (mirroring how `web/` adds per-locale bundles for its own
* namespaces).
*/
function registerEvalSvcI18n(instance = i18next) {
	instance.addResourceBundle("en", EVAL_SVC_I18N_NS, evalSvcEnResources, true, false);
}
//#endregion
//#region src/provider/EvalSvcProvider.tsx
function createDefaultQueryClient() {
	return new QueryClient({ defaultOptions: {
		queries: {
			retry: 1,
			staleTime: 3e4
		},
		mutations: { retry: 0 }
	} });
}
function EvalSvcProvider({ config, queryClient, children }) {
	registerEvalSvcI18n();
	validateEvalSvcConfig(config);
	const configRef = useRef(config);
	useLayoutEffect(() => {
		configRef.current = config;
	});
	const http = useMemo(() => createHttpClient(() => configRef.current), [config.baseURL, config.auth.mode]);
	const value = useMemo(() => ({
		config,
		http
	}), [config, http]);
	const [ownQueryClient] = useState(() => queryClient ?? createDefaultQueryClient());
	return /* @__PURE__ */ jsx(QueryClientProvider, {
		client: queryClient ?? ownQueryClient,
		children: /* @__PURE__ */ jsx(EvalSvcContext.Provider, {
			value,
			children
		})
	});
}
//#endregion
//#region src/errors/parseEvalSvcError.ts
function parseEvalSvcError(err) {
	if (axios.isAxiosError(err)) {
		const status = err.response?.status ?? null;
		const data = err.response?.data;
		if (data && typeof data === "object" && !Array.isArray(data)) {
			const d = data;
			return {
				status,
				code: typeof d.code === "string" ? d.code : "UNKNOWN",
				field: typeof d.field === "string" ? d.field : null,
				message: typeof d.message === "string" ? d.message : err.message
			};
		}
		return {
			status,
			code: "UNKNOWN",
			field: null,
			message: err.message
		};
	}
	if (err instanceof Error) return {
		status: null,
		code: "UNKNOWN",
		field: null,
		message: err.message
	};
	return {
		status: null,
		code: "UNKNOWN",
		field: null,
		message: "Unknown error"
	};
}
//#endregion
//#region src/components/shared/JsonEditor.tsx
var extensions = [json(), linter(jsonParseLinter())];
var MAX_EAGER_PARSE_BYTES = 256 * 1024;
/**
* A CodeMirror-based JSON editor with syntax highlighting and live lint diagnostics.
* `onValidJsonChange` is called only when the current value is valid JSON.
*/
function JsonEditor({ value, onChange, onValidJsonChange, height = "200px", readOnly = false, className }) {
	return /* @__PURE__ */ jsx(CodeMirror, {
		value,
		height,
		extensions,
		onChange: useCallback((v) => {
			onChange(v);
			if (onValidJsonChange) {
				if (v.length > MAX_EAGER_PARSE_BYTES) return;
				try {
					onValidJsonChange(JSON.parse(v));
				} catch {}
			}
		}, [onChange, onValidJsonChange]),
		readOnly,
		className,
		basicSetup: {
			lineNumbers: true,
			foldGutter: true,
			bracketMatching: true,
			autocompletion: true
		}
	});
}
//#endregion
//#region src/components/shared/EvalSvcErrorBoundary.tsx
var DEFAULT_STRINGS = {
	heading: "Eval admin failed to render — refresh to try again.",
	reset: "Reset"
};
var EvalSvcErrorBoundary = class extends React.Component {
	state = { error: null };
	static getDerivedStateFromError(error) {
		return { error };
	}
	componentDidCatch(error, info) {
		try {
			this.props.onError?.(error, info);
		} catch {}
	}
	reset = () => this.setState({ error: null });
	render() {
		if (this.state.error) {
			if (this.props.fallback) return this.props.fallback(this.state.error, this.reset);
			const strings = {
				heading: i18next.t(`${EVAL_SVC_I18N_NS}:errorBoundary.heading`, { defaultValue: DEFAULT_STRINGS.heading }),
				reset: i18next.t(`${EVAL_SVC_I18N_NS}:errorBoundary.reset`, { defaultValue: DEFAULT_STRINGS.reset }),
				...this.props.strings
			};
			return /* @__PURE__ */ jsxs("div", {
				role: "alert",
				className: "p-4 text-red-700",
				children: [
					/* @__PURE__ */ jsx("p", { children: strings.heading }),
					/* @__PURE__ */ jsx("p", {
						className: "mt-1 text-xs text-gray-500",
						children: this.state.error.message
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: this.reset,
						className: "mt-3 cursor-pointer rounded px-3 py-1 text-sm border border-gray-300 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500",
						children: strings.reset
					})
				]
			});
		}
		return this.props.children;
	}
};
//#endregion
//#region src/components/shared/NotAuthorized.tsx
/**
* Rendered when the user lacks the required PLATFORM_ADMIN permission to view the eval admin console.
*/
function NotAuthorized({ missingPermission, className }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	return /* @__PURE__ */ jsxs("div", {
		role: "alert",
		className: ["p-4", className].filter(Boolean).join(" "),
		children: [/* @__PURE__ */ jsx("p", { children: t("notAuthorized.heading") }), missingPermission && /* @__PURE__ */ jsx("p", {
			className: "mt-1 text-xs text-gray-500",
			children: t("notAuthorized.missingPermission", { permission: missingPermission })
		})]
	});
}
//#endregion
//#region src/components/shared/ConfirmDiscardDialog.tsx
/**
* "You have unsaved changes" confirmation for IN-APP navigation, which
* `beforeunload` never sees (it only fires on a real document unload).
*
* Built on the same @radix-ui/react-dialog peer as CloneDialog rather than
* `window.confirm` — the native prompt is blocking, untranslatable and
* unstylable, the same reasons the clone flow moved off `window.prompt`.
*/
function ConfirmDiscardDialog({ open, onOpenChange, onConfirm }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	return /* @__PURE__ */ jsx(Dialog.Root, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ jsxs(Dialog.Portal, { children: [/* @__PURE__ */ jsx(Dialog.Overlay, { className: "fixed inset-0 bg-black/40" }), /* @__PURE__ */ jsxs(Dialog.Content, {
			className: "fixed left-1/2 top-1/2 w-[28rem] max-w-[90vw] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6 shadow-xl focus:outline-none",
			children: [
				/* @__PURE__ */ jsx(Dialog.Title, {
					className: "text-lg font-semibold text-gray-900",
					children: t("discardDialog.title")
				}),
				/* @__PURE__ */ jsx(Dialog.Description, {
					className: "mt-1 text-sm text-gray-500",
					children: t("discardDialog.description")
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mt-6 flex justify-end gap-3",
					children: [/* @__PURE__ */ jsx(Dialog.Close, {
						asChild: true,
						children: /* @__PURE__ */ jsx("button", {
							type: "button",
							"data-testid": "discard-cancel",
							autoFocus: true,
							className: "rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500",
							children: t("discardDialog.cancel")
						})
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						"data-testid": "discard-confirm",
						onClick: onConfirm,
						className: "rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-blue-500",
						children: t("discardDialog.confirm")
					})]
				})
			]
		})] })
	});
}
//#endregion
//#region node_modules/@kineticflux/shared-dto/dist/shared/enums/eval-type.enum.js
var EvalTypeENUM;
(function(EvalTypeENUM) {
	EvalTypeENUM["JSON_EXACT"] = "JSON_EXACT";
	EvalTypeENUM["JSON_SCHEMA_ONLY"] = "JSON_SCHEMA_ONLY";
	EvalTypeENUM["JSON_REQUIRED_EXACT"] = "JSON_REQUIRED_EXACT";
	EvalTypeENUM["JSON_REQUIRED_CLOSE"] = "JSON_REQUIRED_CLOSE";
	EvalTypeENUM["JSON_EXACT_SHAPE_CLOSE"] = "JSON_EXACT_SHAPE_CLOSE";
	EvalTypeENUM["RUBRIC"] = "RUBRIC";
	EvalTypeENUM["TEXT_CLOSE"] = "TEXT_CLOSE";
})(EvalTypeENUM || (EvalTypeENUM = {}));
//#endregion
//#region src/hooks/useDebounce.ts
/**
* Returns a debounced version of `value` that only updates after `delay` ms
* have elapsed without `value` changing. Useful for deferring filter queries
* until the user pauses typing.
*/
function useDebounce(value, delay) {
	const [debounced, setDebounced] = useState(value);
	useEffect(() => {
		const t = setTimeout(() => setDebounced(value), delay);
		return () => clearTimeout(t);
	}, [value, delay]);
	return debounced;
}
//#endregion
//#region src/components/admin/TestCases/ModelsChips.tsx
function ModelsChips({ models, maxVisible = 2 }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const visible = models.slice(0, maxVisible);
	const overflow = models.length - visible.length;
	return /* @__PURE__ */ jsxs("span", {
		className: "flex flex-wrap gap-1 items-center",
		children: [visible.map((m, i) => /* @__PURE__ */ jsxs("span", {
			className: "inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700",
			title: `${m.provider} / ${m.modelId}`,
			children: [
				m.provider.toLowerCase(),
				" / ",
				m.modelId
			]
		}, `${m.provider}:${m.modelId}:${i}`)), overflow > 0 && /* @__PURE__ */ jsx("span", {
			className: "inline-flex items-center rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600",
			children: t("modelsChips.overflowLabel", { n: overflow })
		})]
	});
}
//#endregion
//#region node_modules/@kineticflux/shared-dto/dist/shared/enums/eval-run-status.enum.js
/**
* Lifecycle of an eval run. PENDING → RUNNING → (COMPLETED | ABORTED | FAILED).
* FAILED is reached at runtime when erroredCells == totalCells (e.g. all auth-failed).
*/
var EvalRunStatusENUM;
(function(EvalRunStatusENUM) {
	EvalRunStatusENUM["PENDING"] = "PENDING";
	EvalRunStatusENUM["RUNNING"] = "RUNNING";
	EvalRunStatusENUM["COMPLETED"] = "COMPLETED";
	EvalRunStatusENUM["ABORTED"] = "ABORTED";
	EvalRunStatusENUM["FAILED"] = "FAILED";
})(EvalRunStatusENUM || (EvalRunStatusENUM = {}));
//#endregion
//#region src/components/admin/TestCases/LastResultBadge.tsx
function LastResultBadge({ run, isLoading }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	if (isLoading) return /* @__PURE__ */ jsx("span", {
		className: "inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-400",
		children: t("lastResult.loading")
	});
	if (!run) return /* @__PURE__ */ jsx("span", {
		"aria-label": t("lastResult.noRunsAria"),
		className: "inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-400",
		children: t("lastResult.noRuns")
	});
	if (run.status === EvalRunStatusENUM.RUNNING || run.status === EvalRunStatusENUM.PENDING) return /* @__PURE__ */ jsx("span", {
		"aria-label": t("lastResult.runStatusAria", { status: run.status.toLowerCase() }),
		className: "inline-flex items-center rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-800",
		children: run.status === EvalRunStatusENUM.RUNNING ? t("lastResult.running") : t("lastResult.pending")
	});
	if (run.status === EvalRunStatusENUM.FAILED) return /* @__PURE__ */ jsx("span", {
		"aria-label": t("lastResult.runFailedAria"),
		className: "inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700",
		children: t("lastResult.failed")
	});
	const colorClass = run.failedCells === 0 && run.erroredCells === 0 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700";
	return /* @__PURE__ */ jsxs("span", {
		"aria-label": t("lastResult.passedAria", {
			passed: run.passedCells,
			total: run.totalCells
		}),
		className: `inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${colorClass}`,
		children: [
			run.passedCells,
			"/",
			run.totalCells
		]
	});
}
//#endregion
//#region src/components/admin/TestCases/TestCasesTable.tsx
function TestCasesTable({ items, onRowClick, onRunClick }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const { byTestCaseId, isLoading: lastRunsLoading } = useLatestRunsForTestCases(items.map((item) => item.id));
	return /* @__PURE__ */ jsx("div", {
		className: "overflow-x-auto rounded-lg border border-gray-200",
		children: /* @__PURE__ */ jsxs("table", {
			className: "min-w-full divide-y divide-gray-200 text-sm",
			children: [/* @__PURE__ */ jsx("thead", {
				className: "bg-gray-50",
				children: /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("th", {
						scope: "col",
						className: "px-4 py-3 text-left font-medium text-gray-600",
						children: t("table.columns.name")
					}),
					/* @__PURE__ */ jsx("th", {
						scope: "col",
						className: "px-4 py-3 text-left font-medium text-gray-600",
						children: t("table.columns.evalType")
					}),
					/* @__PURE__ */ jsx("th", {
						scope: "col",
						className: "px-4 py-3 text-left font-medium text-gray-600",
						children: t("table.columns.models")
					}),
					/* @__PURE__ */ jsx("th", {
						scope: "col",
						className: "px-4 py-3 text-left font-medium text-gray-600",
						children: t("table.columns.tags")
					}),
					/* @__PURE__ */ jsx("th", {
						scope: "col",
						className: "px-4 py-3 text-left font-medium text-gray-600",
						children: t("table.columns.lastResult")
					}),
					/* @__PURE__ */ jsx("th", {
						scope: "col",
						className: "px-4 py-3 text-left font-medium text-gray-600",
						children: t("table.columns.enabled")
					}),
					/* @__PURE__ */ jsx("th", {
						scope: "col",
						className: "px-4 py-3 text-left font-medium text-gray-600",
						children: t("table.columns.actions")
					})
				] })
			}), /* @__PURE__ */ jsx("tbody", {
				className: "divide-y divide-gray-100 bg-white",
				children: items.map((item) => /* @__PURE__ */ jsxs("tr", {
					className: "hover:bg-gray-50 transition-colors",
					children: [
						/* @__PURE__ */ jsx("td", {
							className: "px-4 py-3",
							children: /* @__PURE__ */ jsx("button", {
								type: "button",
								onClick: () => onRowClick(item.id),
								className: "font-medium text-blue-600 hover:underline text-left",
								children: item.name
							})
						}),
						/* @__PURE__ */ jsx("td", {
							className: "px-4 py-3",
							children: /* @__PURE__ */ jsx("span", {
								className: "inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-200",
								children: t(`evalTypePicker.labels.${item.evalType}`, { defaultValue: item.evalType })
							})
						}),
						/* @__PURE__ */ jsx("td", {
							className: "px-4 py-3",
							children: /* @__PURE__ */ jsx(ModelsChips, { models: item.models })
						}),
						/* @__PURE__ */ jsx("td", {
							className: "px-4 py-3",
							children: /* @__PURE__ */ jsx("span", {
								className: "flex flex-wrap gap-1",
								children: item.tags.map((tag) => /* @__PURE__ */ jsx("span", {
									className: "inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600",
									children: tag
								}, tag))
							})
						}),
						/* @__PURE__ */ jsx("td", {
							className: "px-4 py-3",
							children: /* @__PURE__ */ jsx(LastResultBadge, {
								run: byTestCaseId.get(item.id) ?? null,
								isLoading: lastRunsLoading
							})
						}),
						/* @__PURE__ */ jsx("td", {
							className: "px-4 py-3",
							children: /* @__PURE__ */ jsx("span", {
								className: `inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${item.enabled ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`,
								children: item.enabled ? t("table.enabled") : t("table.disabled")
							})
						}),
						/* @__PURE__ */ jsx("td", {
							className: "px-4 py-3",
							children: /* @__PURE__ */ jsxs("span", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ jsx("button", {
									type: "button",
									"aria-label": t("table.openAria", { name: item.name }),
									onClick: () => onRowClick(item.id),
									className: "rounded px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors",
									children: t("table.actions.open")
								}), /* @__PURE__ */ jsx("button", {
									type: "button",
									"aria-label": t("table.runAria", { name: item.name }),
									onClick: () => onRunClick(item.id),
									className: "rounded px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 hover:text-blue-700 transition-colors",
									children: t("table.actions.run")
								})]
							})
						})
					]
				}, item.id))
			})]
		})
	});
}
//#endregion
//#region src/components/admin/TestCases/TestCasesListPage.tsx
var EVAL_TYPE_OPTIONS = Object.values(EvalTypeENUM);
function paginationReducer(state, action) {
	switch (action.type) {
		case "FILTER_CHANGED":
			if (state.filterKey === action.filterKey) return state;
			return {
				cursor: void 0,
				allItems: [],
				filterKey: action.filterKey
			};
		case "PAGE_RECEIVED": {
			if (state.filterKey !== action.filterKey) return state;
			const existingIds = new Set(state.allItems.map((i) => i.id));
			const incoming = action.items.filter((i) => !existingIds.has(i.id));
			if (!incoming.length) return state;
			return {
				...state,
				allItems: [...state.allItems, ...incoming]
			};
		}
		case "LOAD_MORE": return {
			...state,
			cursor: action.nextCursor
		};
		default: return state;
	}
}
function TestCasesListPage({ onCreateNew }) {
	const navigate = useNavigate();
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const [search, setSearch] = useState("");
	const [evalType, setEvalType] = useState("");
	const [tagsInput, setTagsInput] = useState("");
	const [enabledOnly, setEnabledOnly] = useState(false);
	const debouncedSearch = useDebounce(search, 300);
	const tags = tagsInput.split(",").map((tag) => tag.trim()).filter(Boolean);
	const filterKey = `${debouncedSearch}|${evalType}|${tags.join(",")}|${enabledOnly}`;
	const [pagination, dispatch] = useReducer(paginationReducer, {
		cursor: void 0,
		allItems: [],
		filterKey
	});
	useEffect(() => {
		dispatch({
			type: "FILTER_CHANGED",
			filterKey
		});
	}, [filterKey]);
	const { data, isLoading, isError } = useTestCases({
		search: debouncedSearch || void 0,
		evalType: evalType || void 0,
		tags: tags.length ? tags : void 0,
		enabledOnly: enabledOnly || void 0,
		limit: 20,
		cursor: pagination.cursor
	});
	useEffect(() => {
		if (data?.items) dispatch({
			type: "PAGE_RECEIVED",
			items: data.items,
			filterKey
		});
	}, [data?.items, filterKey]);
	function handleRowClick(id) {
		navigate(id);
	}
	function handleRunClick(id) {
		navigate(`${id}?tab=results`);
	}
	function handleCreateNew() {
		if (onCreateNew) onCreateNew();
		else navigate("new");
	}
	function handleLoadMore() {
		if (data?.nextCursor) dispatch({
			type: "LOAD_MORE",
			nextCursor: data.nextCursor
		});
	}
	const allItems = pagination.allItems;
	return /* @__PURE__ */ jsxs("div", {
		className: "flex flex-col gap-6 p-6",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "flex items-center justify-between",
				children: [/* @__PURE__ */ jsx("h1", {
					className: "text-2xl font-semibold text-gray-900",
					children: t("list.pageTitle")
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: handleCreateNew,
					className: "inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors",
					children: t("list.newButton")
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "flex flex-wrap gap-3 items-center",
				children: [
					/* @__PURE__ */ jsx("input", {
						type: "search",
						value: search,
						onChange: (e) => setSearch(e.target.value),
						placeholder: t("list.filters.searchPlaceholder"),
						"aria-label": t("list.filters.searchPlaceholder"),
						className: "rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[200px]"
					}),
					/* @__PURE__ */ jsxs("select", {
						value: evalType,
						onChange: (e) => setEvalType(e.target.value),
						"aria-label": t("list.filters.evalTypeAll"),
						className: "rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500",
						children: [/* @__PURE__ */ jsx("option", {
							value: "",
							children: t("list.filters.evalTypeAll")
						}), EVAL_TYPE_OPTIONS.map((type) => /* @__PURE__ */ jsx("option", {
							value: type,
							children: t(`evalTypePicker.labels.${type}`, { defaultValue: type })
						}, type))]
					}),
					/* @__PURE__ */ jsx("input", {
						type: "text",
						value: tagsInput,
						onChange: (e) => setTagsInput(e.target.value),
						placeholder: t("list.filters.tagsPlaceholder"),
						"aria-label": t("list.filters.tagsPlaceholder"),
						className: "rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[180px]"
					}),
					/* @__PURE__ */ jsxs("label", {
						className: "flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none",
						children: [/* @__PURE__ */ jsx("input", {
							type: "checkbox",
							checked: enabledOnly,
							onChange: (e) => setEnabledOnly(e.target.checked),
							className: "rounded border-gray-300 text-blue-600 focus:ring-blue-500"
						}), t("list.filters.enabledOnly")]
					})
				]
			}),
			isError && /* @__PURE__ */ jsx("p", {
				role: "alert",
				className: "text-sm text-red-600",
				children: t("list.error")
			}),
			isLoading && allItems.length === 0 ? /* @__PURE__ */ jsx("p", {
				className: "text-sm text-gray-500",
				children: t("list.loading")
			}) : allItems.length === 0 ? /* @__PURE__ */ jsxs("div", {
				className: "flex flex-col items-center justify-center py-16 text-center",
				children: [/* @__PURE__ */ jsx("p", {
					className: "text-gray-500 text-sm",
					children: t("list.empty.heading")
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: handleCreateNew,
					className: "mt-2 text-sm text-blue-600 hover:underline",
					children: t("list.empty.cta")
				})]
			}) : /* @__PURE__ */ jsx(TestCasesTable, {
				items: allItems,
				onRowClick: handleRowClick,
				onRunClick: handleRunClick
			}),
			data?.nextCursor && /* @__PURE__ */ jsx("div", {
				className: "flex justify-center",
				children: /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: handleLoadMore,
					disabled: isLoading,
					className: "rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors",
					children: t("list.loadMore")
				})
			})
		]
	});
}
//#endregion
//#region node_modules/@hookform/resolvers/dist/resolvers.mjs
var r = (t, r, o) => {
	if (t && "reportValidity" in t) {
		const s = get(o, r);
		t.setCustomValidity(s && s.message || ""), t.reportValidity();
	}
};
var o = (e, t) => {
	for (const o in t.fields) {
		const s = t.fields[o];
		s && s.ref && "reportValidity" in s.ref ? r(s.ref, o, e) : s && s.refs && s.refs.forEach((t) => r(t, o, e));
	}
};
var s$1 = (r, s) => {
	s.shouldUseNativeValidation && o(r, s);
	const n = {};
	for (const o in r) {
		const c = get(s.fields, o), f = Object.assign(r[o] || {}, { ref: c && c.ref });
		if (i$1(s.names || Object.keys(r), o)) {
			const r = Object.assign({}, get(n, o));
			set(r, "root", f), set(n, o, r);
		} else set(n, o, f);
	}
	return n;
};
var i$1 = (e, t) => {
	const r = n(t).replace(/[.*+?^${}()|\\]/g, "\\$&");
	return e.some((e) => n(e).match(`^${r}\\.\\d+`));
};
function n(e) {
	return e.replace(/[\[\]]/g, "");
}
//#endregion
//#region node_modules/zod/v4/core/core.js
var _a;
function $constructor(name, initializer, params) {
	function init(inst, def) {
		if (!inst._zod) Object.defineProperty(inst, "_zod", {
			value: {
				def,
				constr: _,
				traits: /* @__PURE__ */ new Set()
			},
			enumerable: false
		});
		if (inst._zod.traits.has(name)) return;
		inst._zod.traits.add(name);
		initializer(inst, def);
		const proto = _.prototype;
		const keys = Object.keys(proto);
		for (let i = 0; i < keys.length; i++) {
			const k = keys[i];
			if (!(k in inst)) inst[k] = proto[k].bind(inst);
		}
	}
	const Parent = params?.Parent ?? Object;
	class Definition extends Parent {}
	Object.defineProperty(Definition, "name", { value: name });
	function _(def) {
		var _a;
		const inst = params?.Parent ? new Definition() : this;
		init(inst, def);
		(_a = inst._zod).deferred ?? (_a.deferred = []);
		for (const fn of inst._zod.deferred) fn();
		return inst;
	}
	Object.defineProperty(_, "init", { value: init });
	Object.defineProperty(_, Symbol.hasInstance, { value: (inst) => {
		if (params?.Parent && inst instanceof params.Parent) return true;
		return inst?._zod?.traits?.has(name);
	} });
	Object.defineProperty(_, "name", { value: name });
	return _;
}
var $ZodAsyncError = class extends Error {
	constructor() {
		super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
	}
};
(_a = globalThis).__zod_globalConfig ?? (_a.__zod_globalConfig = {});
var globalConfig = globalThis.__zod_globalConfig;
function config(newConfig) {
	if (newConfig) Object.assign(globalConfig, newConfig);
	return globalConfig;
}
//#endregion
//#region node_modules/zod/v4/core/util.js
function jsonStringifyReplacer(_, value) {
	if (typeof value === "bigint") return value.toString();
	return value;
}
var captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {};
Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, -Number.MAX_VALUE, Number.MAX_VALUE;
function unwrapMessage(message) {
	return typeof message === "string" ? message : message?.message;
}
function finalizeIssue(iss, ctx, config) {
	const message = iss.message ? iss.message : unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config.customError?.(iss)) ?? unwrapMessage(config.localeError?.(iss)) ?? "Invalid input";
	const { inst: _inst, continue: _continue, input: _input, ...rest } = iss;
	rest.path ?? (rest.path = []);
	rest.message = message;
	if (ctx?.reportInput) rest.input = _input;
	return rest;
}
//#endregion
//#region node_modules/zod/v4/core/errors.js
var initializer = (inst, def) => {
	inst.name = "$ZodError";
	Object.defineProperty(inst, "_zod", {
		value: inst._zod,
		enumerable: false
	});
	Object.defineProperty(inst, "issues", {
		value: def,
		enumerable: false
	});
	inst.message = JSON.stringify(def, jsonStringifyReplacer, 2);
	Object.defineProperty(inst, "toString", {
		value: () => inst.message,
		enumerable: false
	});
};
var $ZodError = $constructor("$ZodError", initializer);
var $ZodRealError = $constructor("$ZodError", initializer, { Parent: Error });
//#endregion
//#region node_modules/zod/v4/core/parse.js
var _parse = (_Err) => (schema, value, _ctx, _params) => {
	const ctx = _ctx ? {
		..._ctx,
		async: false
	} : { async: false };
	const result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) throw new $ZodAsyncError();
	if (result.issues.length) {
		const e = new ((_params?.Err) ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
		captureStackTrace(e, _params?.callee);
		throw e;
	}
	return result.value;
};
var parse = /* @__PURE__*/ _parse($ZodRealError);
var _parseAsync = (_Err) => async (schema, value, _ctx, params) => {
	const ctx = _ctx ? {
		..._ctx,
		async: true
	} : { async: true };
	let result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) result = await result;
	if (result.issues.length) {
		const e = new ((params?.Err) ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
		captureStackTrace(e, params?.callee);
		throw e;
	}
	return result.value;
};
var parseAsync = /* @__PURE__*/ _parseAsync($ZodRealError);
//#endregion
//#region node_modules/@hookform/resolvers/zod/dist/zod.mjs
function t() {
	return t = Object.assign ? Object.assign.bind() : function(r) {
		for (var e = 1; e < arguments.length; e++) {
			var n = arguments[e];
			for (var o in n) ({}).hasOwnProperty.call(n, o) && (r[o] = n[o]);
		}
		return r;
	}, t.apply(null, arguments);
}
function s(r, e) {
	try {
		var n = r();
	} catch (r) {
		return e(r);
	}
	return n && n.then ? n.then(void 0, e) : n;
}
function i(r, e) {
	for (var o = {}; r.length;) {
		var t = r[0], s = t.code, i = t.message, a = t.path.join(".");
		if (!o[a]) if ("unionErrors" in t) {
			var u = t.unionErrors[0].errors[0];
			o[a] = {
				message: u.message,
				type: u.code
			};
		} else o[a] = {
			message: i,
			type: s
		};
		if ("unionErrors" in t && t.unionErrors.forEach(function(e) {
			return e.errors.forEach(function(e) {
				return r.push(e);
			});
		}), e) {
			var c = o[a].types, f = c && c[t.code];
			o[a] = appendErrors(a, e, o, s, f ? [].concat(f, t.message) : t.message);
		}
		r.shift();
	}
	return o;
}
function a(r, e) {
	for (var o = {}, s = function() {
		var s = r[0], i = s.code, a = s.message, u = s.path.join(".");
		if (!o[u]) if ("invalid_union" === s.code && s.errors.length > 0) {
			var c = s.errors[0][0];
			o[u] = {
				message: c.message,
				type: c.code
			};
		} else o[u] = {
			message: a,
			type: i
		};
		if ("invalid_union" === s.code && s.errors.forEach(function(e) {
			return e.forEach(function(e) {
				return r.push(t({}, e, { path: [].concat(s.path, e.path) }));
			});
		}), e) {
			var f = o[u].types, l = f && f[s.code];
			o[u] = appendErrors(u, e, o, i, l ? [].concat(l, s.message) : s.message);
		}
		r.shift();
	}; r.length;) s();
	return o;
}
function u(n, t, u) {
	if (void 0 === u && (u = {}), function(r) {
		return "_def" in r && "object" == typeof r._def && "typeName" in r._def;
	}(n)) return function(o$1, a, c) {
		try {
			return Promise.resolve(s(function() {
				return Promise.resolve(n["sync" === u.mode ? "parse" : "parseAsync"](o$1, t)).then(function(e) {
					return c.shouldUseNativeValidation && o({}, c), {
						errors: {},
						values: u.raw ? Object.assign({}, o$1) : e
					};
				});
			}, function(r) {
				if (function(r) {
					return Array.isArray(null == r ? void 0 : r.issues);
				}(r)) return {
					values: {},
					errors: s$1(i(r.errors, !c.shouldUseNativeValidation && "all" === c.criteriaMode), c)
				};
				throw r;
			}));
		} catch (r) {
			return Promise.reject(r);
		}
	};
	if (function(r) {
		return "_zod" in r && "object" == typeof r._zod;
	}(n)) return function(i, c, f) {
		try {
			return Promise.resolve(s(function() {
				return Promise.resolve(("sync" === u.mode ? parse : parseAsync)(n, i, t)).then(function(e) {
					return f.shouldUseNativeValidation && o({}, f), {
						errors: {},
						values: u.raw ? Object.assign({}, i) : e
					};
				});
			}, function(r) {
				if (function(r) {
					return r instanceof $ZodError;
				}(r)) return {
					values: {},
					errors: s$1(a(r.issues, !f.shouldUseNativeValidation && "all" === f.criteriaMode), f)
				};
				throw r;
			}));
		} catch (r) {
			return Promise.reject(r);
		}
	};
	throw new Error("Invalid input: not a Zod schema");
}
//#endregion
//#region src/components/admin/TestCaseDetail/EditorTab/CloneDialog.tsx
/**
* Inline rename dialog for cloning a test case. Replaces the blocking,
* untranslatable, unstylable `window.prompt()` previously used. Built on the
* existing @radix-ui/react-dialog peer dependency for focus trapping + a11y.
*/
function CloneDialog({ open, onOpenChange, defaultName, pending, onConfirm }) {
	return /* @__PURE__ */ jsx(Dialog.Root, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ jsxs(Dialog.Portal, { children: [/* @__PURE__ */ jsx(Dialog.Overlay, { className: "fixed inset-0 bg-black/40" }), open && /* @__PURE__ */ jsx(CloneDialogBody, {
			defaultName,
			pending,
			onConfirm
		}, defaultName)] })
	});
}
function CloneDialogBody({ defaultName, pending, onConfirm }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const [name, setName] = React.useState(defaultName);
	const trimmed = name.trim();
	const canConfirm = trimmed.length > 0 && !pending;
	const handleConfirm = () => {
		if (canConfirm) onConfirm(trimmed);
	};
	return /* @__PURE__ */ jsxs(Dialog.Content, {
		className: "fixed left-1/2 top-1/2 w-[28rem] max-w-[90vw] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6 shadow-xl focus:outline-none",
		onKeyDown: (e) => {
			if (e.key === "Enter") {
				e.preventDefault();
				handleConfirm();
			}
		},
		children: [
			/* @__PURE__ */ jsx(Dialog.Title, {
				className: "text-lg font-semibold text-gray-900",
				children: t("cloneDialog.title")
			}),
			/* @__PURE__ */ jsx(Dialog.Description, {
				className: "mt-1 text-sm text-gray-500",
				children: t("cloneDialog.description")
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mt-4 space-y-1",
				children: [/* @__PURE__ */ jsx("label", {
					htmlFor: "clone-name",
					className: "block text-sm font-medium text-gray-700",
					children: t("cloneDialog.nameLabel")
				}), /* @__PURE__ */ jsx("input", {
					id: "clone-name",
					"data-testid": "clone-name-input",
					type: "text",
					autoFocus: true,
					value: name,
					onChange: (e) => setName(e.target.value),
					disabled: pending,
					className: "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mt-6 flex justify-end gap-3",
				children: [/* @__PURE__ */ jsx(Dialog.Close, {
					asChild: true,
					children: /* @__PURE__ */ jsx("button", {
						type: "button",
						"data-testid": "clone-cancel",
						disabled: pending,
						className: "rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50",
						children: t("cloneDialog.cancel")
					})
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					"data-testid": "clone-confirm",
					onClick: handleConfirm,
					disabled: !canConfirm,
					className: "rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50",
					children: t("cloneDialog.confirm")
				})]
			})
		]
	});
}
//#endregion
//#region node_modules/@kineticflux/shared-dto/dist/shared/enums/eval-provider.enum.js
/**
* LLM providers eval-svc supports for v1. Distinct from AssistProviderENUM
* (which lists Assist-specific providers) and any token-svc provider tracking.
*/
var EvalProviderENUM;
(function(EvalProviderENUM) {
	EvalProviderENUM["ANTHROPIC"] = "ANTHROPIC";
	EvalProviderENUM["OPENAI"] = "OPENAI";
	EvalProviderENUM["GEMINI"] = "GEMINI";
	EvalProviderENUM["OLLAMA"] = "OLLAMA";
})(EvalProviderENUM || (EvalProviderENUM = {}));
//#endregion
//#region src/components/admin/TestCaseDetail/EditorTab/test-case-zod-schema.ts
var modelSelection = z.object({
	provider: z.enum(EvalProviderENUM),
	modelId: z.string().min(1).max(200)
});
/** Eval types that use only programmatic comparison — no judge required. */
var PROGRAMMATIC_ONLY = /* @__PURE__ */ new Set([
	EvalTypeENUM.JSON_EXACT,
	EvalTypeENUM.JSON_SCHEMA_ONLY,
	EvalTypeENUM.JSON_REQUIRED_EXACT
]);
/**
* Text eval types (H15) — output is free-form text judged by an LLM, not JSON.
* These never show the Expected JSON editor. RUBRIC grades against the eval
* prompt's requirements; TEXT_CLOSE grades against a gold expectedText (the
* dedicated gold-text editor is a follow-up).
*/
var TEXT_EVAL_TYPES = /* @__PURE__ */ new Set([EvalTypeENUM.RUBRIC, EvalTypeENUM.TEXT_CLOSE]);
/** Eval types that require a judge (evalPrompt is required). */
var REQUIRES_JUDGE = /* @__PURE__ */ new Set([
	EvalTypeENUM.JSON_REQUIRED_CLOSE,
	EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE,
	EvalTypeENUM.RUBRIC
]);
var testCaseEditObject = z.object({
	name: z.string().min(1, "validation.nameRequired").max(200),
	description: z.string().max(2e3).nullable().default(null),
	systemPrompt: z.string().min(1, "validation.systemPromptRequired").max(2e4),
	userPrompt: z.string().min(1, "validation.userPromptRequired").max(2e4),
	inputData: z.string().max(5e4).default(""),
	evalType: z.enum(EvalTypeENUM),
	expectedJson: z.unknown().nullable().default(null),
	expectedText: z.string().max(5e4).nullable().default(null),
	evalPrompt: z.string().max(2e4).nullable().default(null),
	models: z.array(modelSelection).min(1, "validation.modelsRequired"),
	tags: z.array(z.string()).default([]),
	enabled: z.boolean().default(true)
});
new Set(Object.keys(testCaseEditObject.shape));
var testCaseEditSchema = testCaseEditObject.superRefine((data, ctx) => {
	if (TEXT_EVAL_TYPES.has(data.evalType)) {
		if (data.expectedJson !== null && data.expectedJson !== void 0) ctx.addIssue({
			code: "custom",
			path: ["expectedJson"],
			message: "validation.expectedJsonRequiredAgent"
		});
		if (data.evalType === EvalTypeENUM.TEXT_CLOSE && (!data.expectedText || !data.expectedText.trim())) ctx.addIssue({
			code: "custom",
			path: ["expectedText"],
			message: "validation.expectedTextRequired"
		});
		if (REQUIRES_JUDGE.has(data.evalType) && (!data.evalPrompt || !data.evalPrompt.trim())) ctx.addIssue({
			code: "custom",
			path: ["evalPrompt"],
			message: "validation.evalPromptRequiredAgent"
		});
		return;
	}
	if (data.expectedJson === null || data.expectedJson === void 0) ctx.addIssue({
		code: "custom",
		path: ["expectedJson"],
		message: "validation.expectedJsonRequired"
	});
	if (REQUIRES_JUDGE.has(data.evalType) && (!data.evalPrompt || !data.evalPrompt.trim())) ctx.addIssue({
		code: "custom",
		path: ["evalPrompt"],
		message: "validation.evalPromptRequired"
	});
});
/** Eval types where the EvalPrompt field is REQUIRED (judge-required modes). */
function evalTypeRequiresJudge(evalType) {
	return REQUIRES_JUDGE.has(evalType);
}
/**
* Eval types that SHOW the EvalPrompt field — the judge-required modes (where it
* is required) plus TEXT_CLOSE (where it is OPTIONAL extra criteria layered on top
* of the gold expectedText reference, H15). Distinct from evalTypeRequiresJudge,
* which gates the required marker + validation.
*/
function evalTypeShowsEvalPrompt(evalType) {
	return REQUIRES_JUDGE.has(evalType) || evalType === EvalTypeENUM.TEXT_CLOSE;
}
/** Eval types that should show the ExpectedJson field (all JSON modes). */
function evalTypeRequiresExpectedJson(evalType) {
	return !TEXT_EVAL_TYPES.has(evalType);
}
/** Text eval types (H15) whose output is judged as free-form text, not JSON. */
function evalTypeIsTextEval(evalType) {
	return TEXT_EVAL_TYPES.has(evalType);
}
/**
* Eval types that judge against a gold expectedText reference (TEXT_CLOSE only,
* H15). RUBRIC is a text eval but has no gold reference.
*/
function evalTypeRequiresExpectedText(evalType) {
	return evalType === EvalTypeENUM.TEXT_CLOSE;
}
/** Eval types that use only programmatic comparison (no judge). */
function evalTypeIsProgrammaticOnly(evalType) {
	return PROGRAMMATIC_ONLY.has(evalType);
}
//#endregion
//#region src/components/admin/TestCaseDetail/EditorTab/EvalTypePicker.tsx
var EVAL_TYPES = [
	EvalTypeENUM.JSON_EXACT,
	EvalTypeENUM.JSON_SCHEMA_ONLY,
	EvalTypeENUM.JSON_REQUIRED_EXACT,
	EvalTypeENUM.JSON_REQUIRED_CLOSE,
	EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE,
	EvalTypeENUM.RUBRIC,
	EvalTypeENUM.TEXT_CLOSE
];
function EvalTypePicker({ value, onChange, disabled = false }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const radioRefs = useRef({});
	const selectedIdx = EVAL_TYPES.indexOf(value);
	const tabStopIdx = selectedIdx === -1 ? 0 : selectedIdx;
	function handleKeyDown(e) {
		if (disabled) return;
		const currentIdx = selectedIdx === -1 ? 0 : selectedIdx;
		let nextIdx = null;
		if (e.key === "ArrowRight" || e.key === "ArrowDown") nextIdx = currentIdx < EVAL_TYPES.length - 1 ? currentIdx + 1 : 0;
		else if (e.key === "ArrowLeft" || e.key === "ArrowUp") nextIdx = currentIdx > 0 ? currentIdx - 1 : EVAL_TYPES.length - 1;
		else if (e.key === "Home") nextIdx = 0;
		else if (e.key === "End") nextIdx = EVAL_TYPES.length - 1;
		if (nextIdx !== null) {
			e.preventDefault();
			const nextType = EVAL_TYPES[nextIdx];
			onChange(nextType);
			radioRefs.current[nextType]?.focus();
		}
	}
	return /* @__PURE__ */ jsx("div", {
		role: "radiogroup",
		"aria-label": t("evalTypePicker.evalTypeLabel"),
		className: "flex flex-wrap gap-2",
		onKeyDown: handleKeyDown,
		children: EVAL_TYPES.map((type, idx) => {
			const isSelected = value === type;
			const label = t(`evalTypePicker.labels.${type}`);
			const description = t(`evalTypePicker.descriptions.${type}`);
			return /* @__PURE__ */ jsx("button", {
				ref: (el) => {
					radioRefs.current[type] = el;
				},
				type: "button",
				role: "radio",
				"aria-checked": isSelected,
				"aria-label": t("evalTypePicker.optionAria", {
					label,
					description
				}),
				tabIndex: idx === tabStopIdx ? 0 : -1,
				disabled,
				onClick: () => onChange(type),
				className: [
					"px-3 py-1.5 rounded-full text-sm font-medium border transition-colors",
					"focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500",
					isSelected ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-700 border-gray-300 hover:border-blue-400 hover:text-blue-600",
					disabled && "opacity-50 cursor-not-allowed"
				].filter(Boolean).join(" "),
				children: label
			}, type);
		})
	});
}
//#endregion
//#region src/components/shared/FieldError.tsx
/** Inline field error. Renders nothing when message is empty, so call sites
*  can stop casting `errors.x?.message as string` and stop hand-rolling the
*  conditional + role="alert" markup. */
function FieldError({ message, id }) {
	if (!message) return null;
	return /* @__PURE__ */ jsx("p", {
		id,
		className: "text-xs text-red-600",
		role: "alert",
		children: message
	});
}
//#endregion
//#region src/components/shared/translateFieldError.ts
/** Translate an RHF error message (which may be an i18n key OR a raw server
*  string) for display; returns undefined when there's no message. Lives in its
*  own module (not FieldError.tsx) so the react-refresh component-file rule
*  stays happy — that file may only export components. */
function translateFieldError(t, message) {
	return message ? t(message, { defaultValue: message }) : void 0;
}
//#endregion
//#region src/components/admin/TestCaseDetail/EditorTab/ExpectedJsonField.tsx
function ExpectedJsonField({ control, errors, evalType, disabled, setError, clearErrors }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const isTextEval = evalTypeIsTextEval(evalType);
	return /* @__PURE__ */ jsxs("div", {
		className: "space-y-1",
		children: [
			/* @__PURE__ */ jsxs("label", {
				className: "block text-sm font-medium text-gray-700",
				children: [
					t("expectedJson.label"),
					" ",
					isTextEval ? /* @__PURE__ */ jsx("span", {
						className: "text-gray-400 font-normal text-xs",
						children: t("expectedJson.optional")
					}) : /* @__PURE__ */ jsx("span", {
						className: "text-red-500",
						"aria-hidden": "true",
						children: "*"
					})
				]
			}),
			isTextEval ? /* @__PURE__ */ jsx("div", {
				className: "rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-400 select-none",
				children: t("expectedJson.agentHelper")
			}) : /* @__PURE__ */ jsx("div", {
				role: "group",
				"aria-label": t("expectedJson.label"),
				children: /* @__PURE__ */ jsx(Controller, {
					name: "expectedJson",
					control,
					render: ({ field }) => /* @__PURE__ */ jsx(ExpectedJsonEditor, {
						value: field.value,
						onChange: field.onChange,
						disabled,
						setError,
						clearErrors
					})
				})
			}),
			/* @__PURE__ */ jsx(FieldError, { message: translateFieldError(t, errors.expectedJson?.message) })
		]
	});
}
/**
* JSON editor that keeps the user's RAW typed text locally and projects
* parsed-or-error into the form, instead of re-stringifying the parsed form
* value on every render. The old inline version recomputed
* `JSON.stringify(field.value, null, 2)` each render, so the moment the typed
* JSON became valid it was replaced with a pretty-printed copy — disturbing the
* cursor and whitespace mid-typing (L3). Here the editor text is re-synced only
* when the form value changes from OUTSIDE (hydration / eval-type switch); after
* the user types, `lastSync` is set to the same value pushed into the form, so
* the external-sync branch stays false and the text is never re-formatted.
*/
function ExpectedJsonEditor({ value, onChange, disabled, setError, clearErrors }) {
	const toEditorString = (v) => v === null || v === void 0 ? "" : typeof v === "string" ? v : JSON.stringify(v, null, 2);
	const toSignature = (v) => v === null || v === void 0 ? "" : typeof v === "string" ? `s:${v}` : `j:${JSON.stringify(v)}`;
	const [rawText, setRawText] = useState(() => toEditorString(value));
	const [lastSyncSig, setLastSyncSig] = useState(() => toSignature(value));
	const incomingSig = toSignature(value);
	if (incomingSig !== lastSyncSig) {
		setLastSyncSig(incomingSig);
		setRawText(toEditorString(value));
	}
	return /* @__PURE__ */ jsx(JsonEditor, {
		value: rawText,
		onChange: (v) => {
			setRawText(v);
			if (!v.trim()) {
				setLastSyncSig(toSignature(null));
				onChange(null);
				clearErrors("expectedJson");
				return;
			}
			try {
				const parsed = JSON.parse(v);
				setLastSyncSig(toSignature(parsed));
				onChange(parsed);
				clearErrors("expectedJson");
			} catch {
				setLastSyncSig(toSignature(v));
				onChange(v);
				setError("expectedJson", {
					type: "invalidJson",
					message: "validation.invalidJson"
				});
			}
		},
		height: "200px",
		readOnly: disabled
	});
}
//#endregion
//#region src/components/admin/TestCaseDetail/EditorTab/ExpectedTextField.tsx
/**
* Gold-reference editor for TEXT_CLOSE (H15). The judge compares the model's
* free-form text output against this expected answer. Shown ONLY for TEXT_CLOSE:
* RUBRIC grades against the eval prompt (no gold) and JSON modes use the Expected
* JSON editor.
*/
function ExpectedTextField({ register, errors, evalType, disabled }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	if (!evalTypeRequiresExpectedText(evalType)) return null;
	return /* @__PURE__ */ jsxs("div", {
		className: "space-y-1",
		children: [
			/* @__PURE__ */ jsxs("label", {
				htmlFor: "expectedText",
				className: "block text-sm font-medium text-gray-700",
				children: [
					t("expectedText.label"),
					" ",
					/* @__PURE__ */ jsx("span", {
						className: "text-red-500",
						"aria-hidden": "true",
						children: "*"
					})
				]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "text-xs text-gray-500",
				children: t("expectedText.helper")
			}),
			/* @__PURE__ */ jsx("textarea", {
				id: "expectedText",
				rows: 6,
				disabled,
				placeholder: t("expectedText.placeholder"),
				className: [
					"w-full rounded-md border px-3 py-2 text-sm",
					"focus:outline-none focus:ring-2 focus:ring-blue-500",
					errors.expectedText ? "border-red-500" : "border-gray-300",
					disabled && "bg-gray-50 opacity-60 cursor-not-allowed"
				].filter(Boolean).join(" "),
				"aria-required": "true",
				"aria-invalid": Boolean(errors.expectedText),
				"aria-describedby": errors.expectedText ? "expectedText-error" : void 0,
				...register("expectedText")
			}),
			/* @__PURE__ */ jsx(FieldError, {
				id: "expectedText-error",
				message: translateFieldError(t, errors.expectedText?.message)
			})
		]
	});
}
//#endregion
//#region src/components/admin/TestCaseDetail/EditorTab/EvalPromptField.tsx
function EvalPromptField({ register, errors, evalType, disabled }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const isVisible = evalTypeShowsEvalPrompt(evalType);
	const isRequired = evalTypeRequiresJudge(evalType);
	if (!isVisible) return null;
	return /* @__PURE__ */ jsxs("div", {
		className: "space-y-1",
		children: [
			/* @__PURE__ */ jsxs("label", {
				htmlFor: "evalPrompt",
				className: "block text-sm font-medium text-gray-700",
				children: [
					t("evalPrompt.label"),
					" ",
					isRequired ? /* @__PURE__ */ jsx("span", {
						className: "text-red-500",
						"aria-hidden": "true",
						children: "*"
					}) : /* @__PURE__ */ jsx("span", {
						className: "text-gray-400 font-normal text-xs",
						children: t("evalPrompt.optional")
					})
				]
			}),
			/* @__PURE__ */ jsx("textarea", {
				id: "evalPrompt",
				rows: 10,
				disabled,
				placeholder: t(isRequired ? "evalPrompt.placeholder" : "evalPrompt.optionalPlaceholder"),
				className: [
					"w-full rounded-md border px-3 py-2 font-mono text-sm",
					"focus:outline-none focus:ring-2 focus:ring-blue-500",
					errors.evalPrompt ? "border-red-500" : "border-gray-300",
					disabled && "bg-gray-50 opacity-60 cursor-not-allowed"
				].filter(Boolean).join(" "),
				"aria-required": isRequired,
				"aria-invalid": Boolean(errors.evalPrompt),
				"aria-describedby": errors.evalPrompt ? "evalPrompt-error" : void 0,
				...register("evalPrompt")
			}),
			/* @__PURE__ */ jsx(FieldError, {
				id: "evalPrompt-error",
				message: translateFieldError(t, errors.evalPrompt?.message)
			})
		]
	});
}
//#endregion
//#region src/components/admin/TestCaseDetail/EditorTab/ModelsPicker.tsx
function isModelSelected(models, provider, modelId) {
	return models.some((m) => m.provider === provider && m.modelId === modelId);
}
function ModelsPicker({ value, onChange, error, disabled }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const { data: catalog, isLoading, isError, refetch } = useCatalogModels();
	const [open, setOpen] = useState(false);
	const dropdownRef = useRef(null);
	const triggerRef = useRef(null);
	const providerLabelOf = (provider) => t(`modelsPicker.providerLabels.${provider}`, { defaultValue: provider });
	useEffect(() => {
		if (!open) return;
		const handler = (e) => {
			if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setOpen(false);
		};
		document.addEventListener("mousedown", handler);
		return () => document.removeEventListener("mousedown", handler);
	}, [open]);
	const handleDropdownKeyDown = (e) => {
		if (open && e.key === "Escape") {
			e.preventDefault();
			setOpen(false);
			triggerRef.current?.focus();
		}
	};
	const handleRemove = (provider, modelId) => {
		onChange(value.filter((m) => !(m.provider === provider && m.modelId === modelId)));
	};
	const handleAdd = (provider, modelId) => {
		if (!isModelSelected(value, provider, modelId)) onChange([...value, {
			provider,
			modelId
		}]);
		setOpen(false);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "space-y-2",
		children: [
			/* @__PURE__ */ jsxs("label", {
				className: "block text-sm font-medium text-gray-700",
				children: [
					t("modelsPicker.label"),
					" ",
					/* @__PURE__ */ jsx("span", {
						className: "text-red-500",
						"aria-hidden": "true",
						children: t("modelsPicker.required")
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "flex flex-wrap gap-2 min-h-[2rem]",
				children: value.map(({ provider, modelId }) => /* @__PURE__ */ jsxs("span", {
					className: "inline-flex items-center gap-1.5 rounded-full bg-blue-100 text-blue-800 text-xs font-medium px-3 py-1",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "text-blue-500 text-xs",
							children: providerLabelOf(provider)
						}),
						/* @__PURE__ */ jsx("span", { children: "/" }),
						/* @__PURE__ */ jsx("span", { children: modelId }),
						!disabled && /* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: () => handleRemove(provider, modelId),
							"aria-label": t("modelsPicker.removeModelAria", {
								provider,
								modelId
							}),
							className: "ml-0.5 text-blue-400 hover:text-blue-700 focus-visible:outline-1 focus-visible:outline-blue-500 rounded-full",
							children: "×"
						})
					]
				}, `${provider}/${modelId}`))
			}),
			!disabled && /* @__PURE__ */ jsxs("div", {
				className: "relative inline-block",
				ref: dropdownRef,
				onKeyDown: handleDropdownKeyDown,
				children: [/* @__PURE__ */ jsx("button", {
					ref: triggerRef,
					type: "button",
					onClick: () => setOpen((o) => !o),
					"aria-haspopup": "listbox",
					"aria-expanded": open,
					className: "inline-flex items-center gap-1 rounded-md border border-dashed border-gray-400 px-3 py-1.5 text-sm text-gray-600 hover:border-blue-400 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-500",
					children: t("modelsPicker.addModel")
				}), open && /* @__PURE__ */ jsxs("div", {
					role: "listbox",
					"aria-label": t("modelsPicker.selectModelAria"),
					className: "absolute left-0 top-full mt-1 z-50 w-72 max-h-80 overflow-y-auto rounded-md border border-gray-200 bg-white shadow-lg",
					children: [
						isLoading && /* @__PURE__ */ jsx("div", {
							className: "px-3 py-2 text-sm text-gray-400",
							children: t("modelsPicker.loading")
						}),
						!isLoading && isError && /* @__PURE__ */ jsxs("div", {
							className: "flex items-center justify-between gap-2 px-3 py-2",
							role: "alert",
							children: [/* @__PURE__ */ jsx("span", {
								className: "text-sm text-red-600",
								children: t("modelsPicker.catalogError")
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								onClick: () => refetch(),
								className: "flex-shrink-0 rounded border border-red-300 px-2 py-0.5 text-xs text-red-600 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-500",
								children: t("modelsPicker.retry")
							})]
						}),
						!isLoading && !isError && !catalog?.providers?.length && /* @__PURE__ */ jsx("div", {
							className: "px-3 py-2 text-sm text-gray-400",
							children: t("modelsPicker.noModels")
						}),
						catalog?.providers?.map((providerEntry) => {
							const providerLabel = providerLabelOf(providerEntry.provider);
							const isConfigured = providerEntry.configured;
							return /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("div", {
								className: ["px-3 py-1.5 text-xs font-semibold uppercase tracking-wider", isConfigured ? "text-gray-500 bg-gray-50" : "text-gray-300 bg-gray-50"].join(" "),
								children: [providerLabel, !isConfigured && /* @__PURE__ */ jsxs("span", {
									className: "ml-1 normal-case font-normal tracking-normal text-gray-300",
									children: ["— ", t("modelsPicker.unconfigured")]
								})]
							}), providerEntry.models.map((model) => {
								const alreadySelected = isModelSelected(value, providerEntry.provider, model.modelId);
								const isDisabled = !isConfigured || alreadySelected;
								return /* @__PURE__ */ jsxs("button", {
									type: "button",
									role: "option",
									"aria-selected": alreadySelected,
									"aria-disabled": isDisabled,
									disabled: isDisabled,
									onClick: () => handleAdd(providerEntry.provider, model.modelId),
									title: !isConfigured ? t("modelsPicker.unconfigured") : void 0,
									className: ["w-full text-left px-4 py-2 text-sm", isDisabled ? "text-gray-300 cursor-not-allowed" : "text-gray-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"].join(" "),
									children: [model.label || model.modelId, alreadySelected && /* @__PURE__ */ jsx("span", {
										className: "ml-2 text-blue-400 text-xs",
										children: t("modelsPicker.addedTag")
									})]
								}, model.modelId);
							})] }, providerEntry.provider);
						})
					]
				})]
			}),
			isError && !open && /* @__PURE__ */ jsxs("p", {
				className: "text-xs text-red-500",
				role: "alert",
				children: [
					t("modelsPicker.catalogError"),
					" ",
					/* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: () => refetch(),
						className: "underline hover:no-underline focus-visible:outline-1 focus-visible:outline-red-500",
						children: t("modelsPicker.retry")
					})
				]
			}),
			error && /* @__PURE__ */ jsx("p", {
				className: "text-xs text-red-600",
				role: "alert",
				children: error
			})
		]
	});
}
//#endregion
//#region src/components/admin/TestCaseDetail/EditorTab/InputDataField.tsx
function InputDataField({ value, onChange, disabled }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const [mode, setMode] = useState("text");
	return /* @__PURE__ */ jsxs("div", {
		className: "space-y-1",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "flex items-center justify-between",
			children: [/* @__PURE__ */ jsx("label", {
				htmlFor: "inputData",
				className: "block text-sm font-medium text-gray-700",
				children: t("inputData.label")
			}), /* @__PURE__ */ jsxs("div", {
				role: "group",
				"aria-label": t("inputData.formatGroupAria"),
				className: "inline-flex rounded-md border border-gray-300 overflow-hidden text-xs",
				children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					"aria-pressed": mode === "text",
					onClick: () => setMode("text"),
					className: ["px-2 py-0.5 font-medium transition-colors", mode === "text" ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"].join(" "),
					children: t("inputData.toggleText")
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					"aria-pressed": mode === "json",
					onClick: () => setMode("json"),
					className: ["px-2 py-0.5 font-medium transition-colors", mode === "json" ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"].join(" "),
					children: t("inputData.toggleJson")
				})]
			})]
		}), mode === "json" ? /* @__PURE__ */ jsx("div", {
			role: "group",
			"aria-label": t("inputData.label"),
			children: /* @__PURE__ */ jsx(JsonEditor, {
				value,
				onChange,
				height: "160px",
				readOnly: disabled
			})
		}) : /* @__PURE__ */ jsx("textarea", {
			id: "inputData",
			rows: 6,
			disabled,
			placeholder: t("inputData.placeholder"),
			value,
			onChange: (e) => onChange(e.target.value),
			className: [
				"w-full rounded-md border border-gray-300 px-3 py-2 text-sm",
				"focus:outline-none focus:ring-2 focus:ring-blue-500",
				disabled && "bg-gray-50 opacity-60 cursor-not-allowed"
			].filter(Boolean).join(" ")
		})]
	});
}
//#endregion
//#region src/components/admin/TestCaseDetail/EditorTab/TestCaseEditor.tsx
var DEFAULT_VALUES = {
	name: "",
	description: null,
	systemPrompt: "",
	userPrompt: "",
	inputData: "",
	evalType: EvalTypeENUM.JSON_REQUIRED_CLOSE,
	expectedJson: null,
	expectedText: null,
	evalPrompt: null,
	models: [],
	tags: [],
	enabled: true
};
/**
* The form fields that render an inline error (a <FieldError>, or ModelsPicker's
* inline error) — the ONLY paths a server field-error can visibly land on via
* setError(). A server error naming anything else (description / inputData /
* tags / enabled / evalType, or an unknown/nested key) has no inline surface, so
* applyApiError routes it to the global banner instead of setError()-ing it into
* a field nobody displays. Keep this in sync with the FieldError/error props
* rendered in the form below.
*/
var FIELD_ERROR_RENDERED = /* @__PURE__ */ new Set([
	"name",
	"systemPrompt",
	"userPrompt",
	"expectedJson",
	"expectedText",
	"evalPrompt",
	"models"
]);
function TestCaseEditor({ testCaseId, mode, onSaveAndRun, onCancel, onCloneSuccess, onDirtyChange }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const [createdId, setCreatedId] = useState(null);
	const effectiveId = testCaseId ?? createdId ?? void 0;
	const isEdit = mode === "edit" && Boolean(testCaseId) || Boolean(createdId);
	const { data: existing, isLoading, isError: existingLoadFailed, refetch: refetchExisting } = useTestCase(testCaseId ?? "");
	const { register, control, handleSubmit, watch, reset, setValue, setError, clearErrors, formState: { errors, isSubmitting, isDirty } } = useForm({
		resolver: u(testCaseEditSchema),
		defaultValues: DEFAULT_VALUES
	});
	const hasHydratedRef = useRef(false);
	useEffect(() => {
		if (existing && !hasHydratedRef.current) {
			hasHydratedRef.current = true;
			reset({
				name: existing.name,
				description: existing.description ?? null,
				systemPrompt: existing.systemPrompt,
				userPrompt: existing.userPrompt,
				inputData: existing.inputData,
				evalType: existing.evalType,
				expectedJson: existing.expectedJson ?? null,
				expectedText: existing.expectedText ?? null,
				evalPrompt: existing.evalPrompt ?? null,
				models: existing.models ?? [],
				tags: existing.tags ?? [],
				enabled: existing.enabled
			});
			setTagsText((existing.tags ?? []).join(", "));
		}
	}, [existing, reset]);
	const saveResetTimerRef = useRef(null);
	useEffect(() => () => {
		if (saveResetTimerRef.current) clearTimeout(saveResetTimerRef.current);
	}, []);
	const evalType = useWatch({
		control,
		name: "evalType"
	});
	const inputDataValue = watch("inputData");
	const nameValue = useWatch({
		control,
		name: "name"
	});
	useEffect(() => {
		if (evalTypeIsTextEval(evalType)) {
			setValue("expectedJson", null, { shouldValidate: false });
			clearErrors("expectedJson");
		}
	}, [
		evalType,
		setValue,
		clearErrors
	]);
	const createMutation = useCreateTestCase();
	const updateMutation = useUpdateTestCase();
	const cloneMutation = useCloneTestCase();
	const runMutation = useRerunRun();
	const [tagsText, setTagsText] = useState("");
	const [cloneDialogOpen, setCloneDialogOpen] = useState(false);
	const [saveState, setSaveState] = useState("idle");
	const [globalError, setGlobalError] = useState(null);
	useEffect(() => {
		if (!isDirty) return;
		const handler = (e) => {
			e.preventDefault();
			e.returnValue = t("editor.beforeUnloadPrompt");
			return t("editor.beforeUnloadPrompt");
		};
		window.addEventListener("beforeunload", handler);
		return () => window.removeEventListener("beforeunload", handler);
	}, [isDirty, t]);
	const onDirtyChangeRef = useRef(onDirtyChange);
	useEffect(() => {
		onDirtyChangeRef.current = onDirtyChange;
	});
	useEffect(() => {
		onDirtyChangeRef.current?.(isDirty);
	}, [isDirty]);
	useEffect(() => () => onDirtyChangeRef.current?.(false), []);
	const applyApiError = (err, fallbackMsg) => {
		const parsed = parseEvalSvcError(err);
		if (parsed.field && FIELD_ERROR_RENDERED.has(parsed.field)) setError(parsed.field, { message: parsed.message });
		else setGlobalError(parsed.message || fallbackMsg);
	};
	/** Convert form values (null for empty optionals) to DTO shape (undefined for empty optionals). */
	const toDto = (data) => ({
		...data,
		description: data.description ?? void 0,
		evalPrompt: evalTypeShowsEvalPrompt(data.evalType) ? data.evalPrompt ?? void 0 : void 0,
		expectedJson: data.expectedJson ?? void 0,
		expectedText: data.evalType === EvalTypeENUM.TEXT_CLOSE ? data.expectedText ?? void 0 : void 0
	});
	const onSave = handleSubmit(async (data) => {
		setGlobalError(null);
		setSaveState("saving");
		try {
			if (isEdit && effectiveId) await updateMutation.mutateAsync({
				id: effectiveId,
				dto: toDto(data)
			});
			else {
				const created = await createMutation.mutateAsync(toDto(data));
				setCreatedId(created.id);
			}
			reset(data);
			setSaveState("saved");
			if (saveResetTimerRef.current) clearTimeout(saveResetTimerRef.current);
			saveResetTimerRef.current = setTimeout(() => {
				saveResetTimerRef.current = null;
				setSaveState("idle");
			}, 2e3);
		} catch (err) {
			setSaveState("idle");
			applyApiError(err, t("editor.errors.saveFailed"));
		}
	});
	const onSaveAndRunClick = handleSubmit(async (data) => {
		setGlobalError(null);
		setSaveState("saving");
		if (isEdit && effectiveId) {
			try {
				await updateMutation.mutateAsync({
					id: effectiveId,
					dto: toDto(data)
				});
			} catch (err) {
				setSaveState("idle");
				applyApiError(err, t("editor.errors.saveAndRunFailed"));
				return;
			}
			reset(data);
			try {
				const runResult = await runMutation.mutateAsync({ testCaseId: effectiveId });
				setSaveState("idle");
				onSaveAndRun(runResult.runId, effectiveId);
			} catch {
				setSaveState("idle");
				setGlobalError(t("editor.errors.savedButRunFailed"));
			}
			return;
		}
		let created;
		try {
			created = await createMutation.mutateAsync(toDto(data));
			setCreatedId(created.id);
			reset(data);
		} catch (err) {
			setSaveState("idle");
			applyApiError(err, t("editor.errors.saveAndRunFailed"));
			return;
		}
		try {
			const runResult = await runMutation.mutateAsync({ testCaseId: created.id });
			setSaveState("idle");
			onSaveAndRun(runResult.runId, created.id);
		} catch {
			setSaveState("idle");
			setGlobalError(t("editor.errors.savedButRunFailed"));
		}
	});
	const onCloneConfirm = async (clonedName) => {
		if (!effectiveId) return;
		try {
			const cloned = await cloneMutation.mutateAsync({
				id: effectiveId,
				name: clonedName
			});
			setCloneDialogOpen(false);
			onCloneSuccess?.(cloned.id);
		} catch {
			setGlobalError(t("editor.errors.cloneFailed"));
		}
	};
	if (isLoading && isEdit) return /* @__PURE__ */ jsx("div", {
		"data-testid": "editor-tab",
		className: "flex items-center justify-center py-12 text-gray-400 text-sm",
		children: t("editor.loading")
	});
	if (testCaseId && existingLoadFailed && !existing) return /* @__PURE__ */ jsxs("div", {
		"data-testid": "editor-tab",
		role: "alert",
		className: "m-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700",
		children: [t("editor.errors.loadFailed"), /* @__PURE__ */ jsx("button", {
			type: "button",
			onClick: () => void refetchExisting(),
			className: "ml-3 cursor-pointer text-red-800 underline focus-visible:outline-2 focus-visible:outline-blue-500",
			children: t("editor.retry")
		})]
	});
	const isBusy = isSubmitting || createMutation.isPending || updateMutation.isPending || cloneMutation.isPending || runMutation.isPending;
	const hasBlockingFieldError = Boolean(errors.expectedJson);
	return /* @__PURE__ */ jsxs("form", {
		"data-testid": "editor-tab",
		onSubmit: onSave,
		noValidate: true,
		className: "space-y-6 max-w-4xl",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "space-y-1",
				children: [
					/* @__PURE__ */ jsxs("label", {
						htmlFor: "name",
						className: "block text-sm font-medium text-gray-700",
						children: [
							t("editor.labels.name"),
							" ",
							/* @__PURE__ */ jsx("span", {
								className: "text-red-500",
								"aria-hidden": "true",
								children: "*"
							})
						]
					}),
					/* @__PURE__ */ jsx("input", {
						id: "name",
						type: "text",
						placeholder: t("editor.placeholders.name"),
						disabled: isBusy,
						"aria-required": "true",
						"aria-invalid": Boolean(errors.name),
						className: ["w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", errors.name ? "border-red-500" : "border-gray-300"].join(" "),
						...register("name")
					}),
					/* @__PURE__ */ jsx(FieldError, { message: translateFieldError(t, errors.name?.message) })
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "space-y-1",
				children: [/* @__PURE__ */ jsx("label", {
					htmlFor: "description",
					className: "block text-sm font-medium text-gray-700",
					children: t("editor.labels.description")
				}), /* @__PURE__ */ jsx("textarea", {
					id: "description",
					rows: 2,
					disabled: isBusy,
					placeholder: t("editor.placeholders.description"),
					className: "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500",
					...register("description")
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "space-y-1",
				children: [
					/* @__PURE__ */ jsxs("label", {
						htmlFor: "systemPrompt",
						className: "block text-sm font-medium text-gray-700",
						children: [
							t("editor.labels.systemPrompt"),
							" ",
							/* @__PURE__ */ jsx("span", {
								className: "text-red-500",
								"aria-hidden": "true",
								children: "*"
							})
						]
					}),
					/* @__PURE__ */ jsx("textarea", {
						id: "systemPrompt",
						rows: 5,
						disabled: isBusy,
						placeholder: t("editor.placeholders.systemPrompt"),
						"aria-required": "true",
						"aria-invalid": Boolean(errors.systemPrompt),
						className: ["w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", errors.systemPrompt ? "border-red-500" : "border-gray-300"].join(" "),
						...register("systemPrompt")
					}),
					/* @__PURE__ */ jsx(FieldError, { message: translateFieldError(t, errors.systemPrompt?.message) })
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "space-y-1",
				children: [
					/* @__PURE__ */ jsxs("label", {
						htmlFor: "userPrompt",
						className: "block text-sm font-medium text-gray-700",
						children: [
							t("editor.labels.userPrompt"),
							" ",
							/* @__PURE__ */ jsx("span", {
								className: "text-red-500",
								"aria-hidden": "true",
								children: "*"
							})
						]
					}),
					/* @__PURE__ */ jsx("textarea", {
						id: "userPrompt",
						rows: 5,
						disabled: isBusy,
						placeholder: t("editor.placeholders.userPrompt"),
						"aria-required": "true",
						"aria-invalid": Boolean(errors.userPrompt),
						className: ["w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", errors.userPrompt ? "border-red-500" : "border-gray-300"].join(" "),
						...register("userPrompt")
					}),
					/* @__PURE__ */ jsx(FieldError, { message: translateFieldError(t, errors.userPrompt?.message) })
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "space-y-2",
				children: [/* @__PURE__ */ jsxs("label", {
					className: "block text-sm font-medium text-gray-700",
					children: [
						t("editor.labels.evalType"),
						" ",
						/* @__PURE__ */ jsx("span", {
							className: "text-red-500",
							"aria-hidden": "true",
							children: "*"
						})
					]
				}), /* @__PURE__ */ jsx(Controller, {
					name: "evalType",
					control,
					render: ({ field }) => /* @__PURE__ */ jsx(EvalTypePicker, {
						value: field.value,
						onChange: field.onChange,
						disabled: isBusy
					})
				})]
			}),
			/* @__PURE__ */ jsx(InputDataField, {
				value: inputDataValue,
				onChange: (v) => setValue("inputData", v, { shouldValidate: true }),
				disabled: isBusy
			}),
			/* @__PURE__ */ jsx(ExpectedJsonField, {
				control,
				errors,
				evalType,
				disabled: isBusy,
				setError,
				clearErrors
			}),
			/* @__PURE__ */ jsx(ExpectedTextField, {
				register,
				errors,
				evalType,
				disabled: isBusy
			}),
			/* @__PURE__ */ jsx(EvalPromptField, {
				register,
				errors,
				evalType,
				disabled: isBusy
			}),
			/* @__PURE__ */ jsx(Controller, {
				name: "models",
				control,
				render: ({ field, fieldState }) => /* @__PURE__ */ jsx(ModelsPicker, {
					value: field.value,
					onChange: field.onChange,
					error: translateFieldError(t, fieldState.error?.message),
					disabled: isBusy
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "space-y-1",
				children: [/* @__PURE__ */ jsx("label", {
					htmlFor: "tags",
					className: "block text-sm font-medium text-gray-700",
					children: t("editor.labels.tags")
				}), /* @__PURE__ */ jsx("input", {
					id: "tags",
					type: "text",
					disabled: isBusy,
					placeholder: t("editor.placeholders.tags"),
					className: "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500",
					value: tagsText,
					onChange: (e) => {
						setTagsText(e.target.value);
						const tags = e.target.value.split(",").map((tag) => tag.trim()).filter(Boolean);
						setValue("tags", tags, {
							shouldValidate: true,
							shouldDirty: true
						});
					}
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ jsx(Controller, {
					name: "enabled",
					control,
					render: ({ field }) => /* @__PURE__ */ jsx("input", {
						id: "enabled",
						type: "checkbox",
						checked: field.value,
						onChange: field.onChange,
						disabled: isBusy,
						className: "h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
					})
				}), /* @__PURE__ */ jsx("label", {
					htmlFor: "enabled",
					className: "text-sm text-gray-700",
					children: t("editor.labels.enabled")
				})]
			}),
			globalError && /* @__PURE__ */ jsx("div", {
				"data-testid": "global-error",
				className: "rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700",
				role: "alert",
				children: globalError
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "flex items-center gap-3 pt-2",
				children: [
					onCancel && /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: onCancel,
						disabled: isBusy,
						className: "rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50",
						children: t("editor.buttons.cancel")
					}),
					isEdit && effectiveId && /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: () => setCloneDialogOpen(true),
						disabled: isBusy || cloneMutation.isPending,
						className: "rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50",
						children: t("editor.buttons.clone")
					}),
					/* @__PURE__ */ jsx("button", {
						type: "submit",
						disabled: isBusy || hasBlockingFieldError,
						className: "rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50",
						children: t("editor.buttons.save")
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: onSaveAndRunClick,
						disabled: isBusy || hasBlockingFieldError,
						className: "rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50",
						children: t("editor.buttons.saveAndRun")
					}),
					/* @__PURE__ */ jsx(SaveStatusPill, {
						saveState,
						isDirty
					})
				]
			}),
			/* @__PURE__ */ jsx(CloneDialog, {
				open: cloneDialogOpen,
				onOpenChange: setCloneDialogOpen,
				defaultName: t("cloneDialog.copyOfPrefix", { name: nameValue?.trim() || existing?.name || "" }).trim(),
				pending: cloneMutation.isPending,
				onConfirm: onCloneConfirm
			})
		]
	});
}
function SaveStatusPill({ saveState, isDirty }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	let text = null;
	let className = "";
	if (saveState === "saving") {
		text = t("editor.status.saving");
		className = "text-gray-500";
	} else if (saveState === "saved") {
		text = t("editor.status.saved");
		className = "text-green-600";
	} else if (isDirty) {
		text = t("editor.status.unsaved");
		className = "text-amber-600";
	}
	if (!text) return null;
	return /* @__PURE__ */ jsx("span", {
		role: "status",
		"aria-live": "polite",
		className: ["text-xs font-medium", className].join(" "),
		"data-testid": "save-status",
		children: text
	});
}
//#endregion
//#region node_modules/@kineticflux/shared-dto/dist/shared/enums/eval-run-cell-status.enum.js
/**
* Per-cell outcome. PASSED/FAILED are validation outcomes; ERRORED is a real
* error in the provider/judge call; SKIPPED means CostGuard drained this cell.
*/
var EvalRunCellStatusENUM;
(function(EvalRunCellStatusENUM) {
	EvalRunCellStatusENUM["PENDING"] = "PENDING";
	EvalRunCellStatusENUM["RUNNING"] = "RUNNING";
	EvalRunCellStatusENUM["PASSED"] = "PASSED";
	EvalRunCellStatusENUM["FAILED"] = "FAILED";
	EvalRunCellStatusENUM["ERRORED"] = "ERRORED";
	EvalRunCellStatusENUM["SKIPPED"] = "SKIPPED";
})(EvalRunCellStatusENUM || (EvalRunCellStatusENUM = {}));
//#endregion
//#region src/components/admin/TestCaseDetail/ResultsTab/ProgrammaticDiffView.tsx
function prettyPrint(value) {
	if (value === null || value === void 0) return "(empty)";
	try {
		return JSON.stringify(value, null, 2);
	} catch {
		return String(value);
	}
}
/**
* Compute the dotted JSON path of the property declared on each line of
* `JSON.stringify(value, null, 2)`. Lines that don't open a property (closing
* braces, bare array scalars, etc.) get `null`. Indentation depth (2 spaces per
* level) drives a path stack so we always know the full path, not just the leaf
* key — this lets us distinguish `zip` from `address.zip`.
*/
function buildLinePaths(json) {
	const lines = json.split("\n");
	const stack = [];
	const arrayIndex = [];
	return lines.map((line) => {
		const indent = line.length - line.trimStart().length;
		const depth = Math.floor(indent / 2);
		stack.length = depth;
		const trimmed = line.trim();
		const keyMatch = /^"((?:[^"\\]|\\.)*)"\s*:/.exec(trimmed);
		if (keyMatch) {
			const key = keyMatch[1].replace(/\\"/g, "\"");
			const parent = stack.slice(0, depth).filter(Boolean).join(".");
			const path = parent ? `${parent}.${key}` : key;
			stack[depth] = key;
			arrayIndex[depth + 1] = 0;
			return path;
		}
		if (trimmed && !/^[[\]{},]+$/.test(trimmed)) {
			const idx = arrayIndex[depth] ?? 0;
			arrayIndex[depth] = idx + 1;
			const parent = stack.slice(0, depth).filter(Boolean).join(".");
			return parent ? `${parent}.${idx}` : `${idx}`;
		}
		return null;
	});
}
function lineMatchesDiff(linePath, diffPaths) {
	if (!linePath) return false;
	return diffPaths.some((p) => linePath === p || linePath.startsWith(`${p}.`) || p.startsWith(`${linePath}.`));
}
function highlightDiffPaths(json, diffPaths) {
	if (!diffPaths.length) return /* @__PURE__ */ jsx(Fragment, { children: json });
	const lines = json.split("\n");
	const linePaths = buildLinePaths(json);
	return /* @__PURE__ */ jsx(Fragment, { children: lines.map((line, i) => {
		return /* @__PURE__ */ jsxs("span", { children: [lineMatchesDiff(linePaths[i], diffPaths) ? /* @__PURE__ */ jsx("span", {
			className: "bg-red-100 text-red-800",
			children: line
		}) : line, i < lines.length - 1 ? "\n" : ""] }, i);
	}) });
}
function ProgrammaticDiffView({ expectedJson, capturedJson, diffSummary }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const expectedStr = prettyPrint(expectedJson);
	const capturedStr = prettyPrint(capturedJson);
	const paths = diffSummary?.diffPaths ?? [];
	return /* @__PURE__ */ jsxs("div", {
		className: "space-y-3",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "grid grid-cols-2 gap-3",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "space-y-1",
				children: [/* @__PURE__ */ jsx("div", {
					className: "text-xs font-semibold text-gray-500 uppercase tracking-wide",
					children: t("diff.expected")
				}), /* @__PURE__ */ jsx("pre", {
					className: "overflow-auto max-h-64 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-mono whitespace-pre",
					tabIndex: 0,
					"aria-label": t("diff.expected"),
					children: highlightDiffPaths(expectedStr, paths)
				})]
			}), /* @__PURE__ */ jsxs("div", {
				className: "space-y-1",
				children: [/* @__PURE__ */ jsx("div", {
					className: "text-xs font-semibold text-gray-500 uppercase tracking-wide",
					children: t("diff.captured")
				}), /* @__PURE__ */ jsx("pre", {
					className: "overflow-auto max-h-64 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-mono whitespace-pre",
					tabIndex: 0,
					"aria-label": t("diff.captured"),
					children: highlightDiffPaths(capturedStr, paths)
				})]
			})]
		}), diffSummary ? /* @__PURE__ */ jsxs("div", {
			className: "space-y-2 text-xs",
			children: [
				diffSummary.missingKeys.length > 0 && /* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("span", {
						className: "font-semibold text-red-700",
						children: t("diff.missingKeys")
					}),
					" ",
					/* @__PURE__ */ jsx("span", {
						className: "text-red-600",
						children: diffSummary.missingKeys.join(", ")
					})
				] }),
				diffSummary.extraKeys.length > 0 && /* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("span", {
						className: "font-semibold text-yellow-700",
						children: t("diff.extraKeys")
					}),
					" ",
					/* @__PURE__ */ jsx("span", {
						className: "text-yellow-600",
						children: diffSummary.extraKeys.join(", ")
					})
				] }),
				diffSummary.diffPaths.length > 0 && /* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("span", {
						className: "font-semibold text-orange-700",
						children: t("diff.diffPaths")
					}),
					" ",
					/* @__PURE__ */ jsx("span", {
						className: "text-orange-600",
						children: diffSummary.diffPaths.join(", ")
					})
				] }),
				!diffSummary.missingKeys.length && !diffSummary.extraKeys.length && !diffSummary.diffPaths.length && /* @__PURE__ */ jsx("div", {
					className: "text-green-600",
					children: t("diff.noDiff")
				})
			]
		}) : null]
	});
}
//#endregion
//#region node_modules/@kineticflux/shared-dto/dist/eval/evalErrorCode.enum.js
/**
* Structured error codes the eval-svc cell worker stamps onto a run cell when an
* evaluation could not be completed for a reason OTHER than a normal pass/fail
* verdict. Consumers (eval-svc backend, eval-svc-ui) branch on these instead of
* sniffing free-text reasoning strings.
*
* SYNC: producers live in `eval-svc/src/evaluator/evaluator.service.ts` and
* `eval-svc/src/judge/judge.service.ts`; the UI consumer is
* `eval-svc-ui/.../ResultsTab/JudgeVerdictView.tsx`.
*/
var EvalErrorCodeENUM;
(function(EvalErrorCodeENUM) {
	/**
	* The judge model itself could not be reached or returned an unusable result
	* (no API key, provider 5xx/down, malformed record_verdict tool args). This is
	* NOT a verdict — the cell has no equivalent/not-equivalent answer.
	*/
	EvalErrorCodeENUM["JUDGE_UNAVAILABLE"] = "JUDGE_UNAVAILABLE";
})(EvalErrorCodeENUM || (EvalErrorCodeENUM = {}));
//#endregion
//#region src/components/admin/TestCaseDetail/ResultsTab/JudgeVerdictView.tsx
function JudgeVerdictView({ verdict, judgeModel, errorCode }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	if (verdict === null || verdict === void 0) return /* @__PURE__ */ jsx("div", {
		className: "rounded-md border border-gray-200 bg-gray-50 px-4 py-3",
		children: /* @__PURE__ */ jsx("p", {
			className: "text-sm text-gray-400",
			children: errorCode === EvalErrorCodeENUM.JUDGE_UNAVAILABLE ? t("judgeVerdict.judgeUnavailable") : t("judgeVerdict.nullVerdict")
		})
	});
	return /* @__PURE__ */ jsxs("div", {
		className: ["rounded-md border px-4 py-3 space-y-2", verdict.equivalent ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"].join(" "),
		role: "region",
		"aria-label": verdict.equivalent ? t("judgeVerdict.equivalent") : t("judgeVerdict.notEquivalent"),
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "flex items-center gap-2",
				children: /* @__PURE__ */ jsx("span", {
					className: ["text-sm font-semibold", verdict.equivalent ? "text-green-700" : "text-red-700"].join(" "),
					"aria-live": "polite",
					children: verdict.equivalent ? `✓ ${t("judgeVerdict.equivalent")}` : `✗ ${t("judgeVerdict.notEquivalent")}`
				})
			}),
			verdict.reasoning && /* @__PURE__ */ jsx("p", {
				className: ["text-sm", verdict.equivalent ? "text-green-800" : "text-red-800"].join(" "),
				children: verdict.reasoning
			}),
			/* @__PURE__ */ jsxs("p", {
				className: "text-xs text-gray-400",
				children: [
					t("judgeVerdict.judgeLabel"),
					" ",
					judgeModel ?? t("judgeVerdict.defaultJudge")
				]
			})
		]
	});
}
//#endregion
//#region src/components/admin/TestCaseDetail/ResultsTab/runResultsView.helpers.ts
var snapshotSchema = z.object({
	expectedJson: z.unknown().nullish(),
	evalType: z.enum(EvalTypeENUM).catch(EvalTypeENUM.JSON_EXACT)
}).partial().loose();
function parseTestCaseSnapshot(raw) {
	const result = snapshotSchema.safeParse(raw);
	if (!result.success) return {
		expectedJson: null,
		evalType: EvalTypeENUM.JSON_EXACT
	};
	return {
		expectedJson: result.data.expectedJson ?? null,
		evalType: result.data.evalType ?? EvalTypeENUM.JSON_EXACT
	};
}
var diffSummarySchema = z.object({
	missingKeys: z.array(z.string()).default([]),
	extraKeys: z.array(z.string()).default([]),
	diffPaths: z.array(z.string()).default([])
});
var judgeVerdictSchema = z.object({
	equivalent: z.boolean(),
	reasoning: z.string().default("")
});
/**
* Build the union of (a) every model currently configured on the test case
* and (b) every cell produced by the displayed run. Order:
*   1. configured models in their declared order (placeholder if no cell yet)
*   2. cells from the run whose model isn't in the current config (orphans
*      from a model that was removed after the run kicked off)
*/
function buildMergedRows(configuredModels, cells) {
	const cellByKey = /* @__PURE__ */ new Map();
	for (const c of cells) cellByKey.set(`${c.provider}::${c.modelId}`, c);
	const consumed = /* @__PURE__ */ new Set();
	const rows = [];
	if (configuredModels) for (const m of configuredModels) {
		const key = `${m.provider}::${m.modelId}`;
		const cell = cellByKey.get(key);
		if (cell) {
			rows.push({
				kind: "cell",
				cell
			});
			consumed.add(key);
		} else rows.push({
			kind: "placeholder",
			provider: m.provider,
			modelId: m.modelId
		});
	}
	for (const c of cells) {
		const key = `${c.provider}::${c.modelId}`;
		if (consumed.has(key)) continue;
		rows.push({
			kind: "cell",
			cell: c
		});
	}
	return rows;
}
//#endregion
//#region src/format.ts
var costFormatters = /* @__PURE__ */ new Map();
function getCostFormatter(intlLocale) {
	const key = intlLocale ?? "";
	let fmt = costFormatters.get(key);
	if (!fmt) {
		fmt = new Intl.NumberFormat(intlLocale, {
			style: "currency",
			currency: "USD",
			minimumFractionDigits: 4,
			maximumFractionDigits: 4
		});
		costFormatters.set(key, fmt);
	}
	return fmt;
}
function formatCostUsd(cost, intlLocale) {
	if (cost === null || cost === void 0) return "—";
	try {
		return getCostFormatter(intlLocale).format(Number(cost));
	} catch {
		return `$${Number(cost).toFixed(4)}`;
	}
}
function formatAbsoluteDate(dateStr, intlLocale) {
	if (!dateStr) return "—";
	const date = new Date(dateStr);
	if (Number.isNaN(date.getTime())) return dateStr;
	try {
		return date.toLocaleString(intlLocale);
	} catch {
		return dateStr;
	}
}
//#endregion
//#region src/components/admin/TestCaseDetail/ResultsTab/ModelResultRow.tsx
var warnedUnknownStatuses = /* @__PURE__ */ new Set();
function StatusPill({ status }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const colorMap = {
		[EvalRunCellStatusENUM.PENDING]: "bg-gray-100 text-gray-600",
		[EvalRunCellStatusENUM.RUNNING]: "bg-blue-100 text-blue-700 animate-pulse",
		[EvalRunCellStatusENUM.PASSED]: "bg-green-100 text-green-700",
		[EvalRunCellStatusENUM.FAILED]: "bg-red-100 text-red-700",
		[EvalRunCellStatusENUM.ERRORED]: "bg-yellow-100 text-yellow-700",
		[EvalRunCellStatusENUM.SKIPPED]: "bg-gray-100 text-gray-400"
	};
	const isKnown = status in colorMap;
	if (!isKnown && !warnedUnknownStatuses.has(status)) {
		warnedUnknownStatuses.add(status);
		console.warn(`[eval-svc-ui] Unknown run-cell status: ${status}`);
	}
	const color = isKnown ? colorMap[status] : "bg-gray-100 text-gray-500";
	const label = isKnown ? t(`modelResult.statusLabels.${status}`, { defaultValue: status }) : t("modelResult.unknownStatus");
	return /* @__PURE__ */ jsxs("span", {
		className: `inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${color}`,
		"aria-label": t("modelResult.statusAria", { label }),
		children: [status === EvalRunCellStatusENUM.RUNNING && /* @__PURE__ */ jsx("span", {
			className: "mr-1 inline-block h-2 w-2 rounded-full bg-blue-500 animate-ping",
			"aria-hidden": "true"
		}), label]
	});
}
function FailureDetailsView({ cell }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const { config } = useEvalSvc();
	return /* @__PURE__ */ jsxs("div", {
		className: "space-y-3",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "rounded-md border border-red-200 bg-red-50 px-4 py-3",
				children: [/* @__PURE__ */ jsx("p", {
					className: "text-sm font-semibold text-red-800",
					children: cell.errorCode ?? t("modelResult.defaultFailureCode")
				}), cell.errorMessage && /* @__PURE__ */ jsx("p", {
					className: "mt-1 text-xs text-red-700",
					children: cell.errorMessage
				})]
			}),
			(cell.latencyMs > 0 || cell.tokensIn > 0 || cell.tokensOut > 0) && /* @__PURE__ */ jsxs("div", {
				className: "flex items-center gap-4 text-xs text-gray-500",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "font-medium text-gray-600",
						children: t("modelResult.metrics")
					}),
					/* @__PURE__ */ jsxs("span", { children: [cell.latencyMs, "ms"] }),
					/* @__PURE__ */ jsxs("span", { children: [
						cell.tokensIn,
						"/",
						cell.tokensOut,
						" tokens"
					] }),
					/* @__PURE__ */ jsx("span", { children: formatCostUsd(cell.costUsd, config.intlLocale) })
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "space-y-1",
				children: [/* @__PURE__ */ jsx("p", {
					className: "text-xs font-semibold text-gray-500 uppercase tracking-wide",
					children: t("modelResult.rawOutput")
				}), cell.capturedOutput ? /* @__PURE__ */ jsx("pre", {
					className: "overflow-auto max-h-64 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-mono whitespace-pre-wrap break-all",
					tabIndex: 0,
					"aria-label": t("modelResult.rawOutput"),
					children: cell.capturedOutput
				}) : /* @__PURE__ */ jsx("p", {
					className: "text-xs text-gray-400 italic",
					children: t("modelResult.noRawOutput")
				})]
			})
		]
	});
}
function ModelResultRow({ cell, expectedJson, evalType, judgeModel, onRerun, rerunPending = false, rerunError = null }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const { config } = useEvalSvc();
	const [expanded, setExpanded] = useState(false);
	const isRunning = cell.status === EvalRunCellStatusENUM.RUNNING;
	const isPending = cell.status === EvalRunCellStatusENUM.PENDING;
	const isTerminal = !isRunning && !isPending;
	const providerLabel = t(`modelResult.providerLabels.${cell.provider}`, { defaultValue: cell.provider });
	const costDisplay = formatCostUsd(cell.costUsd, config.intlLocale);
	const diffParse = diffSummarySchema.safeParse(cell.diffSummary);
	const diffSummary = diffParse.success ? diffParse.data : null;
	const judgeParse = judgeVerdictSchema.safeParse(cell.judgeVerdict);
	const judgeVerdict = judgeParse.success ? judgeParse.data : null;
	const hasProgrammaticDiff = diffSummary !== null && diffSummary !== void 0 && isTerminal;
	const hasJudge = judgeVerdict !== null && judgeVerdict !== void 0 && isTerminal;
	return /* @__PURE__ */ jsxs("div", {
		className: "rounded-md border border-gray-200 overflow-hidden",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: ["flex items-center gap-3 px-4 py-3", "hover:bg-gray-50 transition-colors"].join(" "),
				children: [/* @__PURE__ */ jsxs("button", {
					type: "button",
					"aria-expanded": expanded,
					"aria-label": t("modelResult.expandToggleAria", {
						model: `${providerLabel}/${cell.modelId}`,
						action: expanded ? t("modelResult.collapse") : t("modelResult.expand")
					}),
					onClick: () => isTerminal && setExpanded((e) => !e),
					disabled: !isTerminal,
					className: ["flex flex-1 items-center gap-3 min-w-0 text-left", !isTerminal && "cursor-default"].filter(Boolean).join(" "),
					children: [
						/* @__PURE__ */ jsxs("span", {
							className: "flex-1 min-w-0",
							children: [/* @__PURE__ */ jsx("span", {
								className: "text-xs text-gray-400 mr-1",
								children: providerLabel
							}), /* @__PURE__ */ jsx("span", {
								className: "text-sm font-medium text-gray-800 truncate",
								children: cell.modelId
							})]
						}),
						/* @__PURE__ */ jsx(StatusPill, { status: cell.status }),
						isTerminal && /* @__PURE__ */ jsxs(Fragment, { children: [
							/* @__PURE__ */ jsxs("span", {
								className: "text-xs text-gray-400 tabular-nums",
								"aria-label": t("modelResult.latencyAria", {
									label: "ms",
									value: cell.latencyMs
								}),
								children: [cell.latencyMs, "ms"]
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "text-xs text-gray-400 tabular-nums",
								"aria-label": t("modelResult.tokensAria", {
									in: cell.tokensIn,
									out: cell.tokensOut
								}),
								children: [
									cell.tokensIn,
									"/",
									cell.tokensOut,
									"t"
								]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "text-xs text-gray-500 font-medium tabular-nums",
								"aria-label": t("modelResult.costAria", { cost: costDisplay }),
								children: costDisplay
							})
						] }),
						isTerminal && /* @__PURE__ */ jsx("span", {
							className: "text-gray-400 text-xs",
							"aria-hidden": "true",
							children: expanded ? "▲" : "▼"
						})
					]
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: onRerun,
					disabled: isRunning || rerunPending,
					"aria-label": t("modelResult.rerunAria", {
						rerun: t("modelResult.rerun"),
						model: `${providerLabel}/${cell.modelId}`
					}),
					className: "ml-1 cursor-pointer rounded px-2 py-0.5 text-xs border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-blue-500",
					children: t("modelResult.rerun")
				})]
			}),
			rerunError && /* @__PURE__ */ jsx("p", {
				className: "border-t border-red-100 bg-red-50 px-4 py-2 text-xs text-red-600",
				role: "alert",
				children: rerunError
			}),
			expanded && isTerminal && /* @__PURE__ */ jsxs("div", {
				className: "border-t border-gray-200 px-4 py-4 space-y-4 bg-white",
				children: [
					cell.status === EvalRunCellStatusENUM.ERRORED && /* @__PURE__ */ jsxs("div", {
						className: "rounded-md border border-yellow-200 bg-yellow-50 px-4 py-3",
						children: [/* @__PURE__ */ jsx("p", {
							className: "text-sm font-semibold text-yellow-800",
							children: cell.errorCode ?? t("modelResult.unknownErrorCode")
						}), cell.errorMessage && /* @__PURE__ */ jsx("p", {
							className: "mt-1 text-xs text-yellow-700",
							children: cell.errorMessage
						})]
					}),
					cell.status === EvalRunCellStatusENUM.FAILED && !hasProgrammaticDiff && !hasJudge && /* @__PURE__ */ jsx(FailureDetailsView, { cell }),
					evalType === EvalTypeENUM.RUBRIC || evalType === EvalTypeENUM.TEXT_CLOSE ? /* @__PURE__ */ jsx(JudgeVerdictView, {
						verdict: judgeVerdict,
						judgeModel,
						errorCode: cell.errorCode
					}) : /* @__PURE__ */ jsxs(Fragment, { children: [hasProgrammaticDiff && /* @__PURE__ */ jsx(ProgrammaticDiffView, {
						expectedJson,
						capturedJson: cell.capturedJson,
						diffSummary
					}), hasJudge && /* @__PURE__ */ jsx(JudgeVerdictView, {
						verdict: judgeVerdict,
						judgeModel,
						errorCode: cell.errorCode
					})] })
				]
			})
		]
	});
}
//#endregion
//#region src/components/admin/TestCaseDetail/ResultsTab/RunResultsView.tsx
var STATUS_COLORS$1 = {
	PENDING: "bg-gray-100 text-gray-600",
	RUNNING: "bg-blue-100 text-blue-700",
	COMPLETED: "bg-green-100 text-green-700",
	ABORTED: "bg-orange-100 text-orange-700",
	FAILED: "bg-red-100 text-red-700"
};
function RunHeaderSkeleton() {
	return /* @__PURE__ */ jsxs("div", {
		className: "rounded-md border border-gray-200 bg-gray-50 px-4 py-4 animate-pulse",
		children: [/* @__PURE__ */ jsx("div", { className: "h-4 bg-gray-200 rounded w-1/3 mb-2" }), /* @__PURE__ */ jsx("div", { className: "h-3 bg-gray-200 rounded w-1/4" })]
	});
}
function CellSkeleton() {
	return /* @__PURE__ */ jsx("div", {
		className: "rounded-md border border-gray-200 px-4 py-3 animate-pulse",
		children: /* @__PURE__ */ jsxs("div", {
			className: "flex items-center gap-3",
			children: [/* @__PURE__ */ jsx("div", { className: "flex-1 h-4 bg-gray-200 rounded" }), /* @__PURE__ */ jsx("div", { className: "h-5 w-16 bg-gray-200 rounded-full" })]
		})
	});
}
function QueryErrorCard({ message, onRetry }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	return /* @__PURE__ */ jsxs("div", {
		role: "alert",
		className: "flex items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3",
		children: [/* @__PURE__ */ jsx("span", {
			className: "text-sm text-red-600",
			children: message
		}), /* @__PURE__ */ jsx("button", {
			type: "button",
			onClick: onRetry,
			className: "flex-shrink-0 cursor-pointer rounded border border-red-300 px-2 py-0.5 text-xs text-red-600 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-500",
			children: t("results.retry")
		})]
	});
}
function RunResultsView({ runId, testCaseId, onRerunAll }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const { config } = useEvalSvc();
	const { data: settings } = useEvalSettings();
	const { data: run, isLoading: runLoading, isError: runFailed, refetch: refetchRun } = useRun(runId);
	const { data: cellsResp, isLoading: cellsLoading, isError: cellsFailed, refetch: refetchCells } = useRunCells(runId);
	const { data: testCase } = useTestCase(testCaseId);
	useRunEventsSse(runId, runLoading || run?.status === EvalRunStatusENUM.RUNNING || run?.status === EvalRunStatusENUM.PENDING);
	const rerunRunMutation = useRerunRun();
	const { data: latestRun, isSuccess: latestRunResolved } = useLatestRunForTestCase(testCaseId);
	const latestState = !latestRunResolved ? "unknown" : latestRun?.id === runId ? "latest" : "historical";
	const cells = React.useMemo(() => cellsResp?.items ?? [], [cellsResp?.items]);
	const isFreshRun = run !== void 0 && run.completedCells === 0 && cells.length > 0 && cells.every((c) => c.status === EvalRunCellStatusENUM.PENDING);
	const { expectedJson, evalType } = React.useMemo(() => parseTestCaseSnapshot(run?.testCaseSnapshot), [run?.testCaseSnapshot]);
	const mergedRows = React.useMemo(() => buildMergedRows(testCase?.models ?? null, cells), [testCase?.models, cells]);
	const [rerunError, setRerunError] = React.useState(null);
	const handleRerunAll = () => {
		setRerunError(null);
		rerunRunMutation.mutate({ testCaseId }, {
			onSuccess: (result) => onRerunAll?.(result.runId),
			onError: (err) => setRerunError(errorToMessage(err, t, "rerunAll"))
		});
	};
	if (runLoading) return /* @__PURE__ */ jsx("div", {
		"data-testid": "results-tab",
		children: /* @__PURE__ */ jsx(RunHeaderSkeleton, {})
	});
	if (runFailed) return /* @__PURE__ */ jsx("div", {
		"data-testid": "results-tab",
		children: /* @__PURE__ */ jsx(QueryErrorCard, {
			message: t("results.errorLoadingRun"),
			onRetry: () => void refetchRun()
		})
	});
	if (!run) return /* @__PURE__ */ jsx("div", {
		"data-testid": "results-tab",
		className: "flex items-center justify-center py-12 text-gray-400 text-sm",
		children: t("results.loading")
	});
	const statusLabel = t(`results.runStatus.${run.status}`, { defaultValue: run.status });
	const statusColor = STATUS_COLORS$1[run.status] ?? "bg-gray-100 text-gray-600";
	const isRunning = run.status === EvalRunStatusENUM.RUNNING || run.status === EvalRunStatusENUM.PENDING;
	return /* @__PURE__ */ jsxs("div", {
		"data-testid": "results-tab",
		className: "space-y-4",
		children: [/* @__PURE__ */ jsx("div", {
			className: "rounded-md border border-gray-200 bg-white px-4 py-4",
			children: /* @__PURE__ */ jsxs("div", {
				className: "flex items-start justify-between gap-4",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "space-y-2",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-3",
						children: [
							/* @__PURE__ */ jsxs("span", {
								className: `inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColor}`,
								children: [isRunning && /* @__PURE__ */ jsx("span", {
									className: "mr-1 inline-block h-2 w-2 rounded-full bg-blue-500 animate-ping",
									"aria-hidden": "true"
								}), statusLabel]
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "text-sm text-gray-600",
								"aria-live": "polite",
								children: [
									/* @__PURE__ */ jsx("strong", { children: run.passedCells }),
									"/",
									run.totalCells,
									" ",
									t("results.passedOf")
								]
							}),
							run.failedCells > 0 && /* @__PURE__ */ jsx("span", {
								className: "text-xs text-red-600",
								children: t("results.failedCount", { n: run.failedCells })
							}),
							run.erroredCells > 0 && /* @__PURE__ */ jsx("span", {
								className: "text-xs text-yellow-600",
								children: t("results.erroredCount", { n: run.erroredCells })
							})
						]
					}), /* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-4 text-xs text-gray-400",
						children: [
							/* @__PURE__ */ jsxs("span", { children: [
								t("results.totalCost"),
								" ",
								/* @__PURE__ */ jsx("strong", {
									className: "text-gray-600",
									children: formatCostUsd(run.totalCostUsd, config.intlLocale)
								})
							] }),
							/* @__PURE__ */ jsxs("span", { children: [
								t("results.startedAt"),
								" ",
								formatAbsoluteDate(run.startedAt, config.intlLocale)
							] }),
							/* @__PURE__ */ jsxs("span", { children: [
								t("results.triggeredBy"),
								" ",
								run.triggeredByUserId ? /* @__PURE__ */ jsxs("abbr", {
									title: run.triggeredByUserId,
									children: [run.triggeredByUserId.slice(0, 8), "…"]
								}) : t("runHeader.triggeredBySystem")
							] })
						]
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "flex flex-shrink-0 flex-col items-end gap-1",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: handleRerunAll,
						disabled: rerunRunMutation.isPending || isRunning,
						"aria-label": isFreshRun ? t("results.runAll") : t("results.rerunAll"),
						className: "cursor-pointer rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-blue-500",
						children: isFreshRun ? t("results.runAll") : t("results.rerunAll")
					}), rerunError && /* @__PURE__ */ jsx("p", {
						className: "max-w-xs text-right text-xs text-red-600",
						role: "alert",
						children: rerunError
					})]
				})]
			})
		}), cellsLoading ? /* @__PURE__ */ jsxs("div", {
			className: "space-y-2",
			children: [/* @__PURE__ */ jsx(CellSkeleton, {}), /* @__PURE__ */ jsx(CellSkeleton, {})]
		}) : cellsFailed ? /* @__PURE__ */ jsx(QueryErrorCard, {
			message: t("results.errorLoadingCells"),
			onRetry: () => void refetchCells()
		}) : mergedRows.length === 0 ? /* @__PURE__ */ jsx("div", {
			className: "flex items-center justify-center py-8 text-gray-400 text-sm",
			children: t("results.waitingForCells")
		}) : /* @__PURE__ */ jsx("ul", {
			role: "list",
			"aria-label": t("results.modelListAria"),
			className: "space-y-2",
			children: mergedRows.map((row) => row.kind === "cell" ? /* @__PURE__ */ jsx(CellResultRow, {
				runId,
				cell: row.cell,
				expectedJson,
				evalType,
				judgeModel: settings?.judgeModelId
			}, row.cell.id) : /* @__PURE__ */ jsx(PlaceholderModelRow, {
				runId,
				provider: row.provider,
				modelId: row.modelId,
				latestState
			}, `pseudo-${row.provider}-${row.modelId}`))
		})]
	});
}
function CellResultRow({ runId, cell, expectedJson, evalType, judgeModel }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const rerunMutation = useRerunCell();
	return /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(ModelResultRow, {
		cell,
		expectedJson,
		evalType,
		judgeModel,
		onRerun: () => rerunMutation.mutate({
			runId,
			cellId: cell.id
		}),
		rerunPending: rerunMutation.isPending,
		rerunError: rerunMutation.isError ? errorToMessage(rerunMutation.error, t, "rerunCell") : null
	}) });
}
function PlaceholderModelRow({ runId, provider, modelId, latestState }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const addCellMutation = useAddCellAndRun();
	const providerLabel = t(`results.providerLabels.${provider}`, { defaultValue: provider });
	const onRun = latestState === "latest" ? () => addCellMutation.mutate({
		runId,
		provider,
		modelId
	}) : void 0;
	const isRunning = addCellMutation.isPending;
	const errorText = addCellMutation.isError ? errorToMessage(addCellMutation.error, t, "addCell") : null;
	return /* @__PURE__ */ jsxs("li", {
		className: "rounded-md border border-dashed border-gray-200 px-4 py-3 bg-gray-50",
		"aria-label": `${providerLabel}/${modelId} ${t("results.notYetTested")}`,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "flex items-center gap-3",
				children: [
					/* @__PURE__ */ jsxs("span", {
						className: "flex-1 min-w-0",
						children: [/* @__PURE__ */ jsx("span", {
							className: "text-xs text-gray-400 mr-1",
							children: providerLabel
						}), /* @__PURE__ */ jsx("span", {
							className: "text-sm font-medium text-gray-600 truncate",
							children: modelId
						})]
					}),
					/* @__PURE__ */ jsx("span", {
						className: "inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500",
						children: t("results.notYetTested")
					}),
					onRun && /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: onRun,
						disabled: isRunning,
						"aria-label": `${t("results.runRow")} ${providerLabel}/${modelId}`,
						className: "ml-1 rounded px-2 py-0.5 text-xs border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-blue-500",
						children: t("results.runRow")
					})
				]
			}),
			latestState === "historical" && /* @__PURE__ */ jsx("p", {
				className: "mt-1 text-xs text-gray-400",
				children: t("results.notYetTestedHistoricalHint")
			}),
			errorText && /* @__PURE__ */ jsx("p", {
				className: "mt-2 text-xs text-red-600",
				role: "alert",
				children: errorText
			})
		]
	});
}
function errorToMessage(error, t, context) {
	const parsed = parseEvalSvcError(error);
	if (context === "addCell") {
		if (parsed.status === 400) return t("results.errorModelNotInConfig");
		if (parsed.status === 409) return t("results.errorDuplicateCell");
	}
	if (context === "rerunCell" && parsed.status === 409) return t("results.errorCellNotTerminal");
	if (parsed.status !== null && parsed.status >= 400 && parsed.status < 500) return parsed.message || t("results.errorGeneric");
	return t("results.errorGeneric");
}
//#endregion
//#region node_modules/date-fns/constants.js
/**
* @constant
* @name daysInYear
* @summary Days in 1 year.
*
* @description
* How many days in a year.
*
* One years equals 365.2425 days according to the formula:
*
* > Leap year occurs every 4 years, except for years that are divisible by 100 and not divisible by 400.
* > 1 mean year = (365+1/4-1/100+1/400) days = 365.2425 days
*/
var daysInYear = 365.2425;
-(Math.pow(10, 8) * 24 * 60 * 60 * 1e3);
/**
* @constant
* @name minutesInMonth
* @summary Minutes in 1 month.
*/
var minutesInMonth = 43200;
/**
* @constant
* @name minutesInDay
* @summary Minutes in 1 day.
*/
var minutesInDay = 1440;
/**
* @constant
* @name secondsInDay
* @summary Seconds in 1 day.
*/
var secondsInDay = 3600 * 24;
secondsInDay * 7;
secondsInDay * daysInYear / 12 * 3;
/**
* @constant
* @name constructFromSymbol
* @summary Symbol enabling Date extensions to inherit properties from the reference date.
*
* The symbol is used to enable the `constructFrom` function to construct a date
* using a reference date and a value. It allows to transfer extra properties
* from the reference date to the new date. It's useful for extensions like
* [`TZDate`](https://github.com/date-fns/tz) that accept a time zone as
* a constructor argument.
*/
var constructFromSymbol = Symbol.for("constructDateFrom");
//#endregion
//#region node_modules/date-fns/constructFrom.js
/**
* @name constructFrom
* @category Generic Helpers
* @summary Constructs a date using the reference date and the value
*
* @description
* The function constructs a new date using the constructor from the reference
* date and the given value. It helps to build generic functions that accept
* date extensions.
*
* It defaults to `Date` if the passed reference date is a number or a string.
*
* Starting from v3.7.0, it allows to construct a date using `[Symbol.for("constructDateFrom")]`
* enabling to transfer extra properties from the reference date to the new date.
* It's useful for extensions like [`TZDate`](https://github.com/date-fns/tz)
* that accept a time zone as a constructor argument.
*
* @typeParam DateType - The `Date` type, the function operates on. Gets inferred from passed arguments. Allows to use extensions like [`UTCDate`](https://github.com/date-fns/utc).
*
* @param date - The reference date to take constructor from
* @param value - The value to create the date
*
* @returns Date initialized using the given date and value
*
* @example
* import { constructFrom } from "./constructFrom/date-fns";
*
* // A function that clones a date preserving the original type
* function cloneDate<DateType extends Date>(date: DateType): DateType {
*   return constructFrom(
*     date, // Use constructor from the given date
*     date.getTime() // Use the date value to create a new date
*   );
* }
*/
function constructFrom(date, value) {
	if (typeof date === "function") return date(value);
	if (date && typeof date === "object" && constructFromSymbol in date) return date[constructFromSymbol](value);
	if (date instanceof Date) return new date.constructor(value);
	return new Date(value);
}
//#endregion
//#region node_modules/date-fns/toDate.js
/**
* @name toDate
* @category Common Helpers
* @summary Convert the given argument to an instance of Date.
*
* @description
* Convert the given argument to an instance of Date.
*
* If the argument is an instance of Date, the function returns its clone.
*
* If the argument is a number, it is treated as a timestamp.
*
* If the argument is none of the above, the function returns Invalid Date.
*
* Starting from v3.7.0, it clones a date using `[Symbol.for("constructDateFrom")]`
* enabling to transfer extra properties from the reference date to the new date.
* It's useful for extensions like [`TZDate`](https://github.com/date-fns/tz)
* that accept a time zone as a constructor argument.
*
* **Note**: *all* Date arguments passed to any *date-fns* function is processed by `toDate`.
*
* @typeParam DateType - The `Date` type, the function operates on. Gets inferred from passed arguments. Allows to use extensions like [`UTCDate`](https://github.com/date-fns/utc).
* @typeParam ResultDate - The result `Date` type, it is the type returned from the context function if it is passed, or inferred from the arguments.
*
* @param argument - The value to convert
*
* @returns The parsed date in the local time zone
*
* @example
* // Clone the date:
* const result = toDate(new Date(2014, 1, 11, 11, 30, 30))
* //=> Tue Feb 11 2014 11:30:30
*
* @example
* // Convert the timestamp to date:
* const result = toDate(1392098430000)
* //=> Tue Feb 11 2014 11:30:30
*/
function toDate(argument, context) {
	return constructFrom(context || argument, argument);
}
//#endregion
//#region node_modules/date-fns/_lib/defaultOptions.js
var defaultOptions = {};
function getDefaultOptions() {
	return defaultOptions;
}
//#endregion
//#region node_modules/date-fns/_lib/getTimezoneOffsetInMilliseconds.js
/**
* Google Chrome as of 67.0.3396.87 introduced timezones with offset that includes seconds.
* They usually appear for dates that denote time before the timezones were introduced
* (e.g. for 'Europe/Prague' timezone the offset is GMT+00:57:44 before 1 October 1891
* and GMT+01:00:00 after that date)
*
* Date#getTimezoneOffset returns the offset in minutes and would return 57 for the example above,
* which would lead to incorrect calculations.
*
* This function returns the timezone offset in milliseconds that takes seconds in account.
*/
function getTimezoneOffsetInMilliseconds(date) {
	const _date = toDate(date);
	const utcDate = new Date(Date.UTC(_date.getFullYear(), _date.getMonth(), _date.getDate(), _date.getHours(), _date.getMinutes(), _date.getSeconds(), _date.getMilliseconds()));
	utcDate.setUTCFullYear(_date.getFullYear());
	return +date - +utcDate;
}
//#endregion
//#region node_modules/date-fns/_lib/normalizeDates.js
function normalizeDates(context, ...dates) {
	const normalize = constructFrom.bind(null, context || dates.find((date) => typeof date === "object"));
	return dates.map(normalize);
}
//#endregion
//#region node_modules/date-fns/compareAsc.js
/**
* @name compareAsc
* @category Common Helpers
* @summary Compare the two dates and return -1, 0 or 1.
*
* @description
* Compare the two dates and return 1 if the first date is after the second,
* -1 if the first date is before the second or 0 if dates are equal.
*
* @param dateLeft - The first date to compare
* @param dateRight - The second date to compare
*
* @returns The result of the comparison
*
* @example
* // Compare 11 February 1987 and 10 July 1989:
* const result = compareAsc(new Date(1987, 1, 11), new Date(1989, 6, 10))
* //=> -1
*
* @example
* // Sort the array of dates:
* const result = [
*   new Date(1995, 6, 2),
*   new Date(1987, 1, 11),
*   new Date(1989, 6, 10)
* ].sort(compareAsc)
* //=> [
* //   Wed Feb 11 1987 00:00:00,
* //   Mon Jul 10 1989 00:00:00,
* //   Sun Jul 02 1995 00:00:00
* // ]
*/
function compareAsc(dateLeft, dateRight) {
	const diff = +toDate(dateLeft) - +toDate(dateRight);
	if (diff < 0) return -1;
	else if (diff > 0) return 1;
	return diff;
}
//#endregion
//#region node_modules/date-fns/constructNow.js
/**
* @name constructNow
* @category Generic Helpers
* @summary Constructs a new current date using the passed value constructor.
* @pure false
*
* @description
* The function constructs a new current date using the constructor from
* the reference date. It helps to build generic functions that accept date
* extensions and use the current date.
*
* It defaults to `Date` if the passed reference date is a number or a string.
*
* @param date - The reference date to take constructor from
*
* @returns Current date initialized using the given date constructor
*
* @example
* import { constructNow, isSameDay } from 'date-fns'
*
* function isToday<DateType extends Date>(
*   date: DateArg<DateType>,
* ): boolean {
*   // If we were to use `new Date()` directly, the function would  behave
*   // differently in different timezones and return false for the same date.
*   return isSameDay(date, constructNow(date));
* }
*/
function constructNow(date) {
	return constructFrom(date, Date.now());
}
//#endregion
//#region node_modules/date-fns/differenceInCalendarMonths.js
/**
* The {@link differenceInCalendarMonths} function options.
*/
/**
* @name differenceInCalendarMonths
* @category Month Helpers
* @summary Get the number of calendar months between the given dates.
*
* @description
* Get the number of calendar months between the given dates.
*
* @param laterDate - The later date
* @param earlierDate - The earlier date
* @param options - An object with options
*
* @returns The number of calendar months
*
* @example
* // How many calendar months are between 31 January 2014 and 1 September 2014?
* const result = differenceInCalendarMonths(
*   new Date(2014, 8, 1),
*   new Date(2014, 0, 31)
* )
* //=> 8
*/
function differenceInCalendarMonths(laterDate, earlierDate, options) {
	const [laterDate_, earlierDate_] = normalizeDates(options?.in, laterDate, earlierDate);
	const yearsDiff = laterDate_.getFullYear() - earlierDate_.getFullYear();
	const monthsDiff = laterDate_.getMonth() - earlierDate_.getMonth();
	return yearsDiff * 12 + monthsDiff;
}
//#endregion
//#region node_modules/date-fns/_lib/getRoundingMethod.js
function getRoundingMethod(method) {
	return (number) => {
		const result = (method ? Math[method] : Math.trunc)(number);
		return result === 0 ? 0 : result;
	};
}
//#endregion
//#region node_modules/date-fns/differenceInMilliseconds.js
/**
* @name differenceInMilliseconds
* @category Millisecond Helpers
* @summary Get the number of milliseconds between the given dates.
*
* @description
* Get the number of milliseconds between the given dates.
*
* @param laterDate - The later date
* @param earlierDate - The earlier date
*
* @returns The number of milliseconds
*
* @example
* // How many milliseconds are between
* // 2 July 2014 12:30:20.600 and 2 July 2014 12:30:21.700?
* const result = differenceInMilliseconds(
*   new Date(2014, 6, 2, 12, 30, 21, 700),
*   new Date(2014, 6, 2, 12, 30, 20, 600)
* )
* //=> 1100
*/
function differenceInMilliseconds(laterDate, earlierDate) {
	return +toDate(laterDate) - +toDate(earlierDate);
}
//#endregion
//#region node_modules/date-fns/endOfDay.js
/**
* The {@link endOfDay} function options.
*/
/**
* @name endOfDay
* @category Day Helpers
* @summary Return the end of a day for the given date.
*
* @description
* Return the end of a day for the given date.
* The result will be in the local timezone.
*
* @typeParam DateType - The `Date` type, the function operates on. Gets inferred from passed arguments. Allows to use extensions like [`UTCDate`](https://github.com/date-fns/utc).
* @typeParam ResultDate - The result `Date` type, it is the type returned from the context function if it is passed, or inferred from the arguments.
*
* @param date - The original date
* @param options - An object with options
*
* @returns The end of a day
*
* @example
* // The end of a day for 2 September 2014 11:55:00:
* const result = endOfDay(new Date(2014, 8, 2, 11, 55, 0))
* //=> Tue Sep 02 2014 23:59:59.999
*/
function endOfDay(date, options) {
	const _date = toDate(date, options?.in);
	_date.setHours(23, 59, 59, 999);
	return _date;
}
//#endregion
//#region node_modules/date-fns/endOfMonth.js
/**
* The {@link endOfMonth} function options.
*/
/**
* @name endOfMonth
* @category Month Helpers
* @summary Return the end of a month for the given date.
*
* @description
* Return the end of a month for the given date.
* The result will be in the local timezone.
*
* @typeParam DateType - The `Date` type, the function operates on. Gets inferred from passed arguments. Allows to use extensions like [`UTCDate`](https://github.com/date-fns/utc).
* @typeParam ResultDate - The result `Date` type, it is the type returned from the context function if it is passed, or inferred from the arguments.
*
* @param date - The original date
* @param options - An object with options
*
* @returns The end of a month
*
* @example
* // The end of a month for 2 September 2014 11:55:00:
* const result = endOfMonth(new Date(2014, 8, 2, 11, 55, 0))
* //=> Tue Sep 30 2014 23:59:59.999
*/
function endOfMonth(date, options) {
	const _date = toDate(date, options?.in);
	const month = _date.getMonth();
	_date.setFullYear(_date.getFullYear(), month + 1, 0);
	_date.setHours(23, 59, 59, 999);
	return _date;
}
//#endregion
//#region node_modules/date-fns/isLastDayOfMonth.js
/**
* @name isLastDayOfMonth
* @category Month Helpers
* @summary Is the given date the last day of a month?
*
* @description
* Is the given date the last day of a month?
*
* @param date - The date to check
* @param options - An object with options
*
* @returns The date is the last day of a month
*
* @example
* // Is 28 February 2014 the last day of a month?
* const result = isLastDayOfMonth(new Date(2014, 1, 28))
* //=> true
*/
function isLastDayOfMonth(date, options) {
	const _date = toDate(date, options?.in);
	return +endOfDay(_date, options) === +endOfMonth(_date, options);
}
//#endregion
//#region node_modules/date-fns/differenceInMonths.js
/**
* The {@link differenceInMonths} function options.
*/
/**
* @name differenceInMonths
* @category Month Helpers
* @summary Get the number of full months between the given dates.
*
* @param laterDate - The later date
* @param earlierDate - The earlier date
* @param options - An object with options
*
* @returns The number of full months
*
* @example
* // How many full months are between 31 January 2014 and 1 September 2014?
* const result = differenceInMonths(new Date(2014, 8, 1), new Date(2014, 0, 31))
* //=> 7
*/
function differenceInMonths(laterDate, earlierDate, options) {
	const [laterDate_, workingLaterDate, earlierDate_] = normalizeDates(options?.in, laterDate, laterDate, earlierDate);
	const sign = compareAsc(workingLaterDate, earlierDate_);
	const difference = Math.abs(differenceInCalendarMonths(workingLaterDate, earlierDate_));
	if (difference < 1) return 0;
	if (workingLaterDate.getMonth() === 1 && workingLaterDate.getDate() > 27) workingLaterDate.setDate(30);
	workingLaterDate.setMonth(workingLaterDate.getMonth() - sign * difference);
	let isLastMonthNotFull = compareAsc(workingLaterDate, earlierDate_) === -sign;
	if (isLastDayOfMonth(laterDate_) && difference === 1 && compareAsc(laterDate_, earlierDate_) === 1) isLastMonthNotFull = false;
	const result = sign * (difference - +isLastMonthNotFull);
	return result === 0 ? 0 : result;
}
//#endregion
//#region node_modules/date-fns/differenceInSeconds.js
/**
* The {@link differenceInSeconds} function options.
*/
/**
* @name differenceInSeconds
* @category Second Helpers
* @summary Get the number of seconds between the given dates.
*
* @description
* Get the number of seconds between the given dates.
*
* @param laterDate - The later date
* @param earlierDate - The earlier date
* @param options - An object with options.
*
* @returns The number of seconds
*
* @example
* // How many seconds are between
* // 2 July 2014 12:30:07.999 and 2 July 2014 12:30:20.000?
* const result = differenceInSeconds(
*   new Date(2014, 6, 2, 12, 30, 20, 0),
*   new Date(2014, 6, 2, 12, 30, 7, 999)
* )
* //=> 12
*/
function differenceInSeconds(laterDate, earlierDate, options) {
	const diff = differenceInMilliseconds(laterDate, earlierDate) / 1e3;
	return getRoundingMethod(options?.roundingMethod)(diff);
}
//#endregion
//#region node_modules/date-fns/locale/en-US/_lib/formatDistance.js
var formatDistanceLocale = {
	lessThanXSeconds: {
		one: "less than a second",
		other: "less than {{count}} seconds"
	},
	xSeconds: {
		one: "1 second",
		other: "{{count}} seconds"
	},
	halfAMinute: "half a minute",
	lessThanXMinutes: {
		one: "less than a minute",
		other: "less than {{count}} minutes"
	},
	xMinutes: {
		one: "1 minute",
		other: "{{count}} minutes"
	},
	aboutXHours: {
		one: "about 1 hour",
		other: "about {{count}} hours"
	},
	xHours: {
		one: "1 hour",
		other: "{{count}} hours"
	},
	xDays: {
		one: "1 day",
		other: "{{count}} days"
	},
	aboutXWeeks: {
		one: "about 1 week",
		other: "about {{count}} weeks"
	},
	xWeeks: {
		one: "1 week",
		other: "{{count}} weeks"
	},
	aboutXMonths: {
		one: "about 1 month",
		other: "about {{count}} months"
	},
	xMonths: {
		one: "1 month",
		other: "{{count}} months"
	},
	aboutXYears: {
		one: "about 1 year",
		other: "about {{count}} years"
	},
	xYears: {
		one: "1 year",
		other: "{{count}} years"
	},
	overXYears: {
		one: "over 1 year",
		other: "over {{count}} years"
	},
	almostXYears: {
		one: "almost 1 year",
		other: "almost {{count}} years"
	}
};
var formatDistance$1 = (token, count, options) => {
	let result;
	const tokenValue = formatDistanceLocale[token];
	if (typeof tokenValue === "string") result = tokenValue;
	else if (count === 1) result = tokenValue.one;
	else result = tokenValue.other.replace("{{count}}", count.toString());
	if (options?.addSuffix) if (options.comparison && options.comparison > 0) return "in " + result;
	else return result + " ago";
	return result;
};
//#endregion
//#region node_modules/date-fns/locale/_lib/buildFormatLongFn.js
function buildFormatLongFn(args) {
	return (options = {}) => {
		const width = options.width ? String(options.width) : args.defaultWidth;
		return args.formats[width] || args.formats[args.defaultWidth];
	};
}
var formatLong = {
	date: buildFormatLongFn({
		formats: {
			full: "EEEE, MMMM do, y",
			long: "MMMM do, y",
			medium: "MMM d, y",
			short: "MM/dd/yyyy"
		},
		defaultWidth: "full"
	}),
	time: buildFormatLongFn({
		formats: {
			full: "h:mm:ss a zzzz",
			long: "h:mm:ss a z",
			medium: "h:mm:ss a",
			short: "h:mm a"
		},
		defaultWidth: "full"
	}),
	dateTime: buildFormatLongFn({
		formats: {
			full: "{{date}} 'at' {{time}}",
			long: "{{date}} 'at' {{time}}",
			medium: "{{date}}, {{time}}",
			short: "{{date}}, {{time}}"
		},
		defaultWidth: "full"
	})
};
//#endregion
//#region node_modules/date-fns/locale/en-US/_lib/formatRelative.js
var formatRelativeLocale = {
	lastWeek: "'last' eeee 'at' p",
	yesterday: "'yesterday at' p",
	today: "'today at' p",
	tomorrow: "'tomorrow at' p",
	nextWeek: "eeee 'at' p",
	other: "P"
};
var formatRelative = (token, _date, _baseDate, _options) => formatRelativeLocale[token];
//#endregion
//#region node_modules/date-fns/locale/_lib/buildLocalizeFn.js
/**
* The localize function argument callback which allows to convert raw value to
* the actual type.
*
* @param value - The value to convert
*
* @returns The converted value
*/
/**
* The map of localized values for each width.
*/
/**
* The index type of the locale unit value. It types conversion of units of
* values that don't start at 0 (i.e. quarters).
*/
/**
* Converts the unit value to the tuple of values.
*/
/**
* The tuple of localized era values. The first element represents BC,
* the second element represents AD.
*/
/**
* The tuple of localized quarter values. The first element represents Q1.
*/
/**
* The tuple of localized day values. The first element represents Sunday.
*/
/**
* The tuple of localized month values. The first element represents January.
*/
function buildLocalizeFn(args) {
	return (value, options) => {
		const context = options?.context ? String(options.context) : "standalone";
		let valuesArray;
		if (context === "formatting" && args.formattingValues) {
			const defaultWidth = args.defaultFormattingWidth || args.defaultWidth;
			const width = options?.width ? String(options.width) : defaultWidth;
			valuesArray = args.formattingValues[width] || args.formattingValues[defaultWidth];
		} else {
			const defaultWidth = args.defaultWidth;
			const width = options?.width ? String(options.width) : args.defaultWidth;
			valuesArray = args.values[width] || args.values[defaultWidth];
		}
		const index = args.argumentCallback ? args.argumentCallback(value) : value;
		return valuesArray[index];
	};
}
//#endregion
//#region node_modules/date-fns/locale/en-US/_lib/localize.js
var eraValues = {
	narrow: ["B", "A"],
	abbreviated: ["BC", "AD"],
	wide: ["Before Christ", "Anno Domini"]
};
var quarterValues = {
	narrow: [
		"1",
		"2",
		"3",
		"4"
	],
	abbreviated: [
		"Q1",
		"Q2",
		"Q3",
		"Q4"
	],
	wide: [
		"1st quarter",
		"2nd quarter",
		"3rd quarter",
		"4th quarter"
	]
};
var monthValues = {
	narrow: [
		"J",
		"F",
		"M",
		"A",
		"M",
		"J",
		"J",
		"A",
		"S",
		"O",
		"N",
		"D"
	],
	abbreviated: [
		"Jan",
		"Feb",
		"Mar",
		"Apr",
		"May",
		"Jun",
		"Jul",
		"Aug",
		"Sep",
		"Oct",
		"Nov",
		"Dec"
	],
	wide: [
		"January",
		"February",
		"March",
		"April",
		"May",
		"June",
		"July",
		"August",
		"September",
		"October",
		"November",
		"December"
	]
};
var dayValues = {
	narrow: [
		"S",
		"M",
		"T",
		"W",
		"T",
		"F",
		"S"
	],
	short: [
		"Su",
		"Mo",
		"Tu",
		"We",
		"Th",
		"Fr",
		"Sa"
	],
	abbreviated: [
		"Sun",
		"Mon",
		"Tue",
		"Wed",
		"Thu",
		"Fri",
		"Sat"
	],
	wide: [
		"Sunday",
		"Monday",
		"Tuesday",
		"Wednesday",
		"Thursday",
		"Friday",
		"Saturday"
	]
};
var dayPeriodValues = {
	narrow: {
		am: "a",
		pm: "p",
		midnight: "mi",
		noon: "n",
		morning: "morning",
		afternoon: "afternoon",
		evening: "evening",
		night: "night"
	},
	abbreviated: {
		am: "AM",
		pm: "PM",
		midnight: "midnight",
		noon: "noon",
		morning: "morning",
		afternoon: "afternoon",
		evening: "evening",
		night: "night"
	},
	wide: {
		am: "a.m.",
		pm: "p.m.",
		midnight: "midnight",
		noon: "noon",
		morning: "morning",
		afternoon: "afternoon",
		evening: "evening",
		night: "night"
	}
};
var formattingDayPeriodValues = {
	narrow: {
		am: "a",
		pm: "p",
		midnight: "mi",
		noon: "n",
		morning: "in the morning",
		afternoon: "in the afternoon",
		evening: "in the evening",
		night: "at night"
	},
	abbreviated: {
		am: "AM",
		pm: "PM",
		midnight: "midnight",
		noon: "noon",
		morning: "in the morning",
		afternoon: "in the afternoon",
		evening: "in the evening",
		night: "at night"
	},
	wide: {
		am: "a.m.",
		pm: "p.m.",
		midnight: "midnight",
		noon: "noon",
		morning: "in the morning",
		afternoon: "in the afternoon",
		evening: "in the evening",
		night: "at night"
	}
};
var ordinalNumber = (dirtyNumber, _options) => {
	const number = Number(dirtyNumber);
	const rem100 = number % 100;
	if (rem100 > 20 || rem100 < 10) switch (rem100 % 10) {
		case 1: return number + "st";
		case 2: return number + "nd";
		case 3: return number + "rd";
	}
	return number + "th";
};
var localize = {
	ordinalNumber,
	era: buildLocalizeFn({
		values: eraValues,
		defaultWidth: "wide"
	}),
	quarter: buildLocalizeFn({
		values: quarterValues,
		defaultWidth: "wide",
		argumentCallback: (quarter) => quarter - 1
	}),
	month: buildLocalizeFn({
		values: monthValues,
		defaultWidth: "wide"
	}),
	day: buildLocalizeFn({
		values: dayValues,
		defaultWidth: "wide"
	}),
	dayPeriod: buildLocalizeFn({
		values: dayPeriodValues,
		defaultWidth: "wide",
		formattingValues: formattingDayPeriodValues,
		defaultFormattingWidth: "wide"
	})
};
//#endregion
//#region node_modules/date-fns/locale/_lib/buildMatchFn.js
function buildMatchFn(args) {
	return (string, options = {}) => {
		const width = options.width;
		const matchPattern = width && args.matchPatterns[width] || args.matchPatterns[args.defaultMatchWidth];
		const matchResult = string.match(matchPattern);
		if (!matchResult) return null;
		const matchedString = matchResult[0];
		const parsePatterns = width && args.parsePatterns[width] || args.parsePatterns[args.defaultParseWidth];
		const key = Array.isArray(parsePatterns) ? findIndex(parsePatterns, (pattern) => pattern.test(matchedString)) : findKey(parsePatterns, (pattern) => pattern.test(matchedString));
		let value;
		value = args.valueCallback ? args.valueCallback(key) : key;
		value = options.valueCallback ? options.valueCallback(value) : value;
		const rest = string.slice(matchedString.length);
		return {
			value,
			rest
		};
	};
}
function findKey(object, predicate) {
	for (const key in object) if (Object.prototype.hasOwnProperty.call(object, key) && predicate(object[key])) return key;
}
function findIndex(array, predicate) {
	for (let key = 0; key < array.length; key++) if (predicate(array[key])) return key;
}
//#endregion
//#region node_modules/date-fns/locale/_lib/buildMatchPatternFn.js
function buildMatchPatternFn(args) {
	return (string, options = {}) => {
		const matchResult = string.match(args.matchPattern);
		if (!matchResult) return null;
		const matchedString = matchResult[0];
		const parseResult = string.match(args.parsePattern);
		if (!parseResult) return null;
		let value = args.valueCallback ? args.valueCallback(parseResult[0]) : parseResult[0];
		value = options.valueCallback ? options.valueCallback(value) : value;
		const rest = string.slice(matchedString.length);
		return {
			value,
			rest
		};
	};
}
//#endregion
//#region node_modules/date-fns/locale/en-US.js
/**
* @category Locales
* @summary English locale (United States).
* @language English
* @iso-639-2 eng
* @author Sasha Koss [@kossnocorp](https://github.com/kossnocorp)
* @author Lesha Koss [@leshakoss](https://github.com/leshakoss)
*/
var enUS = {
	code: "en-US",
	formatDistance: formatDistance$1,
	formatLong,
	formatRelative,
	localize,
	match: {
		ordinalNumber: buildMatchPatternFn({
			matchPattern: /^(\d+)(th|st|nd|rd)?/i,
			parsePattern: /\d+/i,
			valueCallback: (value) => parseInt(value, 10)
		}),
		era: buildMatchFn({
			matchPatterns: {
				narrow: /^(b|a)/i,
				abbreviated: /^(b\.?\s?c\.?|b\.?\s?c\.?\s?e\.?|a\.?\s?d\.?|c\.?\s?e\.?)/i,
				wide: /^(before christ|before common era|anno domini|common era)/i
			},
			defaultMatchWidth: "wide",
			parsePatterns: { any: [/^b/i, /^(a|c)/i] },
			defaultParseWidth: "any"
		}),
		quarter: buildMatchFn({
			matchPatterns: {
				narrow: /^[1234]/i,
				abbreviated: /^q[1234]/i,
				wide: /^[1234](th|st|nd|rd)? quarter/i
			},
			defaultMatchWidth: "wide",
			parsePatterns: { any: [
				/1/i,
				/2/i,
				/3/i,
				/4/i
			] },
			defaultParseWidth: "any",
			valueCallback: (index) => index + 1
		}),
		month: buildMatchFn({
			matchPatterns: {
				narrow: /^[jfmasond]/i,
				abbreviated: /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i,
				wide: /^(january|february|march|april|may|june|july|august|september|october|november|december)/i
			},
			defaultMatchWidth: "wide",
			parsePatterns: {
				narrow: [
					/^j/i,
					/^f/i,
					/^m/i,
					/^a/i,
					/^m/i,
					/^j/i,
					/^j/i,
					/^a/i,
					/^s/i,
					/^o/i,
					/^n/i,
					/^d/i
				],
				any: [
					/^ja/i,
					/^f/i,
					/^mar/i,
					/^ap/i,
					/^may/i,
					/^jun/i,
					/^jul/i,
					/^au/i,
					/^s/i,
					/^o/i,
					/^n/i,
					/^d/i
				]
			},
			defaultParseWidth: "any"
		}),
		day: buildMatchFn({
			matchPatterns: {
				narrow: /^[smtwf]/i,
				short: /^(su|mo|tu|we|th|fr|sa)/i,
				abbreviated: /^(sun|mon|tue|wed|thu|fri|sat)/i,
				wide: /^(sunday|monday|tuesday|wednesday|thursday|friday|saturday)/i
			},
			defaultMatchWidth: "wide",
			parsePatterns: {
				narrow: [
					/^s/i,
					/^m/i,
					/^t/i,
					/^w/i,
					/^t/i,
					/^f/i,
					/^s/i
				],
				any: [
					/^su/i,
					/^m/i,
					/^tu/i,
					/^w/i,
					/^th/i,
					/^f/i,
					/^sa/i
				]
			},
			defaultParseWidth: "any"
		}),
		dayPeriod: buildMatchFn({
			matchPatterns: {
				narrow: /^(a|p|mi|n|(in the|at) (morning|afternoon|evening|night))/i,
				any: /^([ap]\.?\s?m\.?|midnight|noon|(in the|at) (morning|afternoon|evening|night))/i
			},
			defaultMatchWidth: "any",
			parsePatterns: { any: {
				am: /^a/i,
				pm: /^p/i,
				midnight: /^mi/i,
				noon: /^no/i,
				morning: /morning/i,
				afternoon: /afternoon/i,
				evening: /evening/i,
				night: /night/i
			} },
			defaultParseWidth: "any"
		})
	},
	options: {
		weekStartsOn: 0,
		firstWeekContainsDate: 1
	}
};
//#endregion
//#region node_modules/date-fns/formatDistance.js
/**
* The {@link formatDistance} function options.
*/
/**
* @name formatDistance
* @category Common Helpers
* @summary Return the distance between the given dates in words.
*
* @description
* Return the distance between the given dates in words.
*
* | Distance between dates                                            | Result              |
* |-------------------------------------------------------------------|---------------------|
* | 0 ... 30 secs                                                     | less than a minute  |
* | 30 secs ... 1 min 30 secs                                         | 1 minute            |
* | 1 min 30 secs ... 44 mins 30 secs                                 | [2..44] minutes     |
* | 44 mins ... 30 secs ... 89 mins 30 secs                           | about 1 hour        |
* | 89 mins 30 secs ... 23 hrs 59 mins 30 secs                        | about [2..24] hours |
* | 23 hrs 59 mins 30 secs ... 41 hrs 59 mins 30 secs                 | 1 day               |
* | 41 hrs 59 mins 30 secs ... 29 days 23 hrs 59 mins 30 secs         | [2..30] days        |
* | 29 days 23 hrs 59 mins 30 secs ... 44 days 23 hrs 59 mins 30 secs | about 1 month       |
* | 44 days 23 hrs 59 mins 30 secs ... 59 days 23 hrs 59 mins 30 secs | about 2 months      |
* | 59 days 23 hrs 59 mins 30 secs ... 1 yr                           | [2..12] months      |
* | 1 yr ... 1 yr 3 months                                            | about 1 year        |
* | 1 yr 3 months ... 1 yr 9 month s                                  | over 1 year         |
* | 1 yr 9 months ... 2 yrs                                           | almost 2 years      |
* | N yrs ... N yrs 3 months                                          | about N years       |
* | N yrs 3 months ... N yrs 9 months                                 | over N years        |
* | N yrs 9 months ... N+1 yrs                                        | almost N+1 years    |
*
* With `options.includeSeconds == true`:
* | Distance between dates | Result               |
* |------------------------|----------------------|
* | 0 secs ... 5 secs      | less than 5 seconds  |
* | 5 secs ... 10 secs     | less than 10 seconds |
* | 10 secs ... 20 secs    | less than 20 seconds |
* | 20 secs ... 40 secs    | half a minute        |
* | 40 secs ... 60 secs    | less than a minute   |
* | 60 secs ... 90 secs    | 1 minute             |
*
* @param laterDate - The date
* @param earlierDate - The date to compare with
* @param options - An object with options
*
* @returns The distance in words
*
* @throws `date` must not be Invalid Date
* @throws `baseDate` must not be Invalid Date
* @throws `options.locale` must contain `formatDistance` property
*
* @example
* // What is the distance between 2 July 2014 and 1 January 2015?
* const result = formatDistance(new Date(2014, 6, 2), new Date(2015, 0, 1))
* //=> '6 months'
*
* @example
* // What is the distance between 1 January 2015 00:00:15
* // and 1 January 2015 00:00:00, including seconds?
* const result = formatDistance(
*   new Date(2015, 0, 1, 0, 0, 15),
*   new Date(2015, 0, 1, 0, 0, 0),
*   { includeSeconds: true }
* )
* //=> 'less than 20 seconds'
*
* @example
* // What is the distance from 1 January 2016
* // to 1 January 2015, with a suffix?
* const result = formatDistance(new Date(2015, 0, 1), new Date(2016, 0, 1), {
*   addSuffix: true
* })
* //=> 'about 1 year ago'
*
* @example
* // What is the distance between 1 August 2016 and 1 January 2015 in Esperanto?
* import { eoLocale } from 'date-fns/locale/eo'
* const result = formatDistance(new Date(2016, 7, 1), new Date(2015, 0, 1), {
*   locale: eoLocale
* })
* //=> 'pli ol 1 jaro'
*/
function formatDistance(laterDate, earlierDate, options) {
	const defaultOptions = getDefaultOptions();
	const locale = options?.locale ?? defaultOptions.locale ?? enUS;
	const minutesInAlmostTwoDays = 2520;
	const comparison = compareAsc(laterDate, earlierDate);
	if (isNaN(comparison)) throw new RangeError("Invalid time value");
	const localizeOptions = Object.assign({}, options, {
		addSuffix: options?.addSuffix,
		comparison
	});
	const [laterDate_, earlierDate_] = normalizeDates(options?.in, ...comparison > 0 ? [earlierDate, laterDate] : [laterDate, earlierDate]);
	const seconds = differenceInSeconds(earlierDate_, laterDate_);
	const offsetInSeconds = (getTimezoneOffsetInMilliseconds(earlierDate_) - getTimezoneOffsetInMilliseconds(laterDate_)) / 1e3;
	const minutes = Math.round((seconds - offsetInSeconds) / 60);
	let months;
	if (minutes < 2) if (options?.includeSeconds) if (seconds < 5) return locale.formatDistance("lessThanXSeconds", 5, localizeOptions);
	else if (seconds < 10) return locale.formatDistance("lessThanXSeconds", 10, localizeOptions);
	else if (seconds < 20) return locale.formatDistance("lessThanXSeconds", 20, localizeOptions);
	else if (seconds < 40) return locale.formatDistance("halfAMinute", 0, localizeOptions);
	else if (seconds < 60) return locale.formatDistance("lessThanXMinutes", 1, localizeOptions);
	else return locale.formatDistance("xMinutes", 1, localizeOptions);
	else if (minutes === 0) return locale.formatDistance("lessThanXMinutes", 1, localizeOptions);
	else return locale.formatDistance("xMinutes", minutes, localizeOptions);
	else if (minutes < 45) return locale.formatDistance("xMinutes", minutes, localizeOptions);
	else if (minutes < 90) return locale.formatDistance("aboutXHours", 1, localizeOptions);
	else if (minutes < 1440) {
		const hours = Math.round(minutes / 60);
		return locale.formatDistance("aboutXHours", hours, localizeOptions);
	} else if (minutes < minutesInAlmostTwoDays) return locale.formatDistance("xDays", 1, localizeOptions);
	else if (minutes < 43200) {
		const days = Math.round(minutes / minutesInDay);
		return locale.formatDistance("xDays", days, localizeOptions);
	} else if (minutes < 43200 * 2) {
		months = Math.round(minutes / minutesInMonth);
		return locale.formatDistance("aboutXMonths", months, localizeOptions);
	}
	months = differenceInMonths(earlierDate_, laterDate_);
	if (months < 12) {
		const nearestMonth = Math.round(minutes / minutesInMonth);
		return locale.formatDistance("xMonths", nearestMonth, localizeOptions);
	} else {
		const monthsSinceStartOfYear = months % 12;
		const years = Math.trunc(months / 12);
		if (monthsSinceStartOfYear < 3) return locale.formatDistance("aboutXYears", years, localizeOptions);
		else if (monthsSinceStartOfYear < 9) return locale.formatDistance("overXYears", years, localizeOptions);
		else return locale.formatDistance("almostXYears", years + 1, localizeOptions);
	}
}
//#endregion
//#region node_modules/date-fns/formatDistanceToNow.js
/**
* The {@link formatDistanceToNow} function options.
*/
/**
* @name formatDistanceToNow
* @category Common Helpers
* @summary Return the distance between the given date and now in words.
* @pure false
*
* @description
* Return the distance between the given date and now in words.
*
* | Distance to now                                                   | Result              |
* |-------------------------------------------------------------------|---------------------|
* | 0 ... 30 secs                                                     | less than a minute  |
* | 30 secs ... 1 min 30 secs                                         | 1 minute            |
* | 1 min 30 secs ... 44 mins 30 secs                                 | [2..44] minutes     |
* | 44 mins ... 30 secs ... 89 mins 30 secs                           | about 1 hour        |
* | 89 mins 30 secs ... 23 hrs 59 mins 30 secs                        | about [2..24] hours |
* | 23 hrs 59 mins 30 secs ... 41 hrs 59 mins 30 secs                 | 1 day               |
* | 41 hrs 59 mins 30 secs ... 29 days 23 hrs 59 mins 30 secs         | [2..30] days        |
* | 29 days 23 hrs 59 mins 30 secs ... 44 days 23 hrs 59 mins 30 secs | about 1 month       |
* | 44 days 23 hrs 59 mins 30 secs ... 59 days 23 hrs 59 mins 30 secs | about 2 months      |
* | 59 days 23 hrs 59 mins 30 secs ... 1 yr                           | [2..12] months      |
* | 1 yr ... 1 yr 3 months                                            | about 1 year        |
* | 1 yr 3 months ... 1 yr 9 month s                                  | over 1 year         |
* | 1 yr 9 months ... 2 yrs                                           | almost 2 years      |
* | N yrs ... N yrs 3 months                                          | about N years       |
* | N yrs 3 months ... N yrs 9 months                                 | over N years        |
* | N yrs 9 months ... N+1 yrs                                        | almost N+1 years    |
*
* With `options.includeSeconds == true`:
* | Distance to now     | Result               |
* |---------------------|----------------------|
* | 0 secs ... 5 secs   | less than 5 seconds  |
* | 5 secs ... 10 secs  | less than 10 seconds |
* | 10 secs ... 20 secs | less than 20 seconds |
* | 20 secs ... 40 secs | half a minute        |
* | 40 secs ... 60 secs | less than a minute   |
* | 60 secs ... 90 secs | 1 minute             |
*
* @param date - The given date
* @param options - The object with options
*
* @returns The distance in words
*
* @throws `date` must not be Invalid Date
* @throws `options.locale` must contain `formatDistance` property
*
* @example
* // If today is 1 January 2015, what is the distance to 2 July 2014?
* const result = formatDistanceToNow(
*   new Date(2014, 6, 2)
* )
* //=> '6 months'
*
* @example
* // If now is 1 January 2015 00:00:00,
* // what is the distance to 1 January 2015 00:00:15, including seconds?
* const result = formatDistanceToNow(
*   new Date(2015, 0, 1, 0, 0, 15),
*   {includeSeconds: true}
* )
* //=> 'less than 20 seconds'
*
* @example
* // If today is 1 January 2015,
* // what is the distance to 1 January 2016, with a suffix?
* const result = formatDistanceToNow(
*   new Date(2016, 0, 1),
*   {addSuffix: true}
* )
* //=> 'in about 1 year'
*
* @example
* // If today is 1 January 2015,
* // what is the distance to 1 August 2016 in Esperanto?
* const eoLocale = require('date-fns/locale/eo')
* const result = formatDistanceToNow(
*   new Date(2016, 7, 1),
*   {locale: eoLocale}
* )
* //=> 'pli ol 1 jaro'
*/
function formatDistanceToNow(date, options) {
	return formatDistance(date, constructNow(date), options);
}
//#endregion
//#region src/components/admin/TestCaseDetail/HistoryTab/RunHistoryTable.tsx
var STATUS_COLORS = {
	[EvalRunStatusENUM.PENDING]: "bg-gray-100 text-gray-600",
	[EvalRunStatusENUM.RUNNING]: "bg-blue-100 text-blue-700",
	[EvalRunStatusENUM.COMPLETED]: "bg-green-100 text-green-700",
	[EvalRunStatusENUM.FAILED]: "bg-red-100 text-red-700"
};
function formatRelativeTime(dateStr, opts) {
	if (!dateStr) return {
		relative: "—",
		absolute: "—"
	};
	const date = new Date(dateStr);
	if (Number.isNaN(date.getTime())) return {
		relative: "—",
		absolute: "—"
	};
	try {
		return {
			relative: formatDistanceToNow(date, {
				addSuffix: true,
				locale: opts?.dateFnsLocale
			}),
			absolute: date.toLocaleString(opts?.intlLocale)
		};
	} catch {
		return {
			relative: dateStr,
			absolute: dateStr
		};
	}
}
function RunRow({ run, onClick, dateFnsLocale, intlLocale, t }) {
	const { relative, absolute } = formatRelativeTime(run.startedAt, {
		dateFnsLocale,
		intlLocale
	});
	const statusLabel = t(`history.statusLabels.${run.status}`, { defaultValue: run.status });
	const statusColor = STATUS_COLORS[run.status] ?? "bg-gray-100 text-gray-500";
	function handleKeyDown(e) {
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault();
			onClick();
		}
	}
	return /* @__PURE__ */ jsxs("tr", {
		className: "cursor-pointer hover:bg-blue-50 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 focus-visible:outline-offset-[-2px]",
		onClick,
		onKeyDown: handleKeyDown,
		tabIndex: 0,
		"aria-label": t("history.rowAria", { absolute }),
		children: [
			/* @__PURE__ */ jsx("td", {
				className: "px-4 py-3 text-sm text-gray-700",
				title: absolute,
				children: /* @__PURE__ */ jsx("time", {
					dateTime: run.startedAt ?? "",
					title: absolute,
					children: relative
				})
			}),
			/* @__PURE__ */ jsx("td", {
				className: "px-4 py-3",
				children: /* @__PURE__ */ jsx("span", {
					className: `inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColor}`,
					children: statusLabel
				})
			}),
			/* @__PURE__ */ jsxs("td", {
				className: "px-4 py-3 text-sm tabular-nums",
				children: [/* @__PURE__ */ jsx("span", {
					className: "text-green-700 font-medium",
					children: run.passedCells
				}), /* @__PURE__ */ jsxs("span", {
					className: "text-gray-400",
					children: ["/", run.totalCells]
				})]
			}),
			/* @__PURE__ */ jsx("td", {
				className: "px-4 py-3 text-sm tabular-nums text-yellow-600",
				children: run.erroredCells > 0 ? run.erroredCells : /* @__PURE__ */ jsx("span", {
					className: "text-gray-300",
					children: "—"
				})
			}),
			/* @__PURE__ */ jsx("td", {
				className: "px-4 py-3 text-sm tabular-nums text-gray-700",
				children: formatCostUsd(run.totalCostUsd, intlLocale)
			}),
			/* @__PURE__ */ jsx("td", {
				className: "px-4 py-3 text-sm text-gray-500",
				children: run.triggeredByUserId ? /* @__PURE__ */ jsxs("abbr", {
					title: run.triggeredByUserId,
					children: [run.triggeredByUserId.slice(0, 8), "…"]
				}) : t("runHeader.triggeredBySystem")
			})
		]
	});
}
function RunHistoryTable({ testCaseId, onSelectRun }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const { config } = useEvalSvc();
	const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useRunHistory(testCaseId);
	const runs = data?.pages.flatMap((p) => p.items) ?? [];
	if (isLoading) return /* @__PURE__ */ jsx("div", {
		"data-testid": "history-tab",
		className: "flex items-center justify-center py-8 text-gray-400 text-sm",
		children: t("history.loading")
	});
	if (!runs.length) return /* @__PURE__ */ jsx("div", {
		"data-testid": "history-tab",
		className: "flex items-center justify-center py-8 text-gray-400 text-sm",
		children: t("history.empty")
	});
	return /* @__PURE__ */ jsxs("div", {
		"data-testid": "history-tab",
		className: "space-y-3",
		children: [/* @__PURE__ */ jsx("div", {
			className: "overflow-x-auto rounded-md border border-gray-200",
			children: /* @__PURE__ */ jsxs("table", {
				className: "min-w-full divide-y divide-gray-200",
				"aria-label": t("history.tableAria"),
				children: [/* @__PURE__ */ jsx("thead", {
					className: "bg-gray-50",
					children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", {
							className: "px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider",
							children: t("history.columns.startedAt")
						}),
						/* @__PURE__ */ jsx("th", {
							className: "px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider",
							children: t("history.columns.status")
						}),
						/* @__PURE__ */ jsx("th", {
							className: "px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider",
							children: t("history.columns.passedOf")
						}),
						/* @__PURE__ */ jsx("th", {
							className: "px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider",
							children: t("history.columns.erroredCells")
						}),
						/* @__PURE__ */ jsx("th", {
							className: "px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider",
							children: t("history.columns.totalCost")
						}),
						/* @__PURE__ */ jsx("th", {
							className: "px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider",
							children: t("history.columns.triggeredBy")
						})
					] })
				}), /* @__PURE__ */ jsx("tbody", {
					className: "bg-white divide-y divide-gray-100",
					children: runs.map((run) => /* @__PURE__ */ jsx(RunRow, {
						run,
						onClick: () => onSelectRun(run.id),
						dateFnsLocale: config.dateFnsLocale,
						intlLocale: config.intlLocale,
						t
					}, run.id))
				})]
			})
		}), hasNextPage && /* @__PURE__ */ jsx("div", {
			className: "flex justify-center",
			children: /* @__PURE__ */ jsx("button", {
				type: "button",
				onClick: () => fetchNextPage(),
				disabled: !hasNextPage || isFetchingNextPage,
				className: "rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-500",
				children: isFetchingNextPage ? t("history.loading") : t("history.loadMore")
			})
		})]
	});
}
//#endregion
//#region src/components/admin/TestCaseDetail/TestCaseDetailPage.tsx
var TAB_IDS = [
	"results",
	"editor",
	"history"
];
function TestCaseDetailPage({ testCaseId, mode = "edit", onDirtyChange }) {
	const resolvedMode = testCaseId ? mode : "create";
	const navigate = useNavigate();
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const [searchParams, setSearchParams] = useSearchParams();
	const tabParam = searchParams.get("tab");
	const initialDefault = resolvedMode === "edit" ? "results" : "editor";
	const [activeTab, setActiveTabState] = useState(tabParam && [
		"editor",
		"results",
		"history"
	].includes(tabParam) ? tabParam : initialDefault);
	const [activeRunId, setActiveRunId] = useState(null);
	const [editorDirty, setEditorDirty] = useState(false);
	const [discardPromptOpen, setDiscardPromptOpen] = useState(false);
	function handleEditorDirtyChange(dirty) {
		setEditorDirty(dirty);
		onDirtyChange?.(dirty);
	}
	function handleBackClick(e) {
		if (!editorDirty) return;
		e.preventDefault();
		setDiscardPromptOpen(true);
	}
	function confirmDiscardAndLeave() {
		setDiscardPromptOpen(false);
		navigate("..", { relative: "path" });
	}
	const [userPickedTab, setUserPickedTab] = useState(tabParam !== null);
	const { data: latestRun, isLoading: latestRunLoading } = useLatestRunForTestCase(testCaseId ?? "");
	const latestRunId = latestRun?.id ?? null;
	const runsQueryResolved = !latestRunLoading;
	const isLiveRun = latestRun?.status === EvalRunStatusENUM.RUNNING || latestRun?.status === EvalRunStatusENUM.PENDING;
	const { data: historyData } = useRunHistory(resolvedMode === "edit" ? testCaseId ?? "" : "");
	const hasAnyRuns = (historyData?.pages.flatMap((p) => p.items).length ?? 0) > 0;
	function setActiveTab(tab) {
		setUserPickedTab(true);
		setActiveTabState(tab);
		setSearchParams((prev) => {
			const next = new URLSearchParams(prev);
			next.set("tab", tab);
			return next;
		});
	}
	function handleSaveAndRun(runId, savedTestCaseId) {
		if (resolvedMode === "create") navigate(`../${savedTestCaseId}?tab=results`, { replace: true });
		else {
			setActiveRunId(runId);
			setActiveTab("results");
		}
	}
	function handleSelectRun(runId) {
		setActiveRunId(runId);
		setActiveTab("results");
	}
	const resultsDisabled = resolvedMode === "create" || latestRunId === null;
	const historyDisabled = resolvedMode === "create" || !hasAnyRuns;
	if (!userPickedTab && runsQueryResolved && activeTab === "results" && resultsDisabled) setActiveTabState("editor");
	const tabRefs = useRef({
		editor: null,
		results: null,
		history: null
	});
	function handleTablistKeyDown(e) {
		const enabledTabs = TAB_IDS.filter((t) => {
			if (t === "results") return !resultsDisabled;
			if (t === "history") return !historyDisabled;
			return true;
		});
		const currentIdx = enabledTabs.indexOf(activeTab);
		let nextIdx = null;
		if (e.key === "ArrowRight") nextIdx = currentIdx < enabledTabs.length - 1 ? currentIdx + 1 : 0;
		else if (e.key === "ArrowLeft") nextIdx = currentIdx > 0 ? currentIdx - 1 : enabledTabs.length - 1;
		else if (e.key === "Home") nextIdx = 0;
		else if (e.key === "End") nextIdx = enabledTabs.length - 1;
		if (nextIdx !== null) {
			e.preventDefault();
			const nextTab = enabledTabs[nextIdx];
			setActiveTab(nextTab);
			tabRefs.current[nextTab]?.focus();
		}
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "flex flex-col h-full",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "flex items-center border-b border-gray-200 px-6",
				children: [/* @__PURE__ */ jsx(Link, {
					to: "..",
					relative: "path",
					onClick: handleBackClick,
					className: "mr-4 text-sm text-gray-500 hover:text-gray-800 focus-visible:outline-2 focus-visible:outline-blue-500 shrink-0",
					"aria-label": t("detail.backToListAria"),
					children: t("detail.backToList")
				}), /* @__PURE__ */ jsxs("div", {
					role: "tablist",
					"aria-label": t("detail.tablistAria"),
					className: "flex items-center gap-0",
					onKeyDown: handleTablistKeyDown,
					children: [
						/* @__PURE__ */ jsx(TabButton, {
							id: "tab-results",
							controls: "panel-results",
							active: activeTab === "results",
							disabled: resultsDisabled,
							onClick: () => !resultsDisabled && setActiveTab("results"),
							badge: isLiveRun ? t("detail.liveLabel") : void 0,
							ref: (el) => {
								tabRefs.current.results = el;
							},
							children: t("detail.tabs.results")
						}),
						/* @__PURE__ */ jsx(TabButton, {
							id: "tab-editor",
							controls: "panel-editor",
							active: activeTab === "editor",
							onClick: () => setActiveTab("editor"),
							ref: (el) => {
								tabRefs.current.editor = el;
							},
							children: t("detail.tabs.editor")
						}),
						/* @__PURE__ */ jsx(TabButton, {
							id: "tab-history",
							controls: "panel-history",
							active: activeTab === "history",
							disabled: historyDisabled,
							onClick: () => !historyDisabled && setActiveTab("history"),
							ref: (el) => {
								tabRefs.current.history = el;
							},
							children: t("detail.tabs.history")
						})
					]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "flex-1 overflow-auto",
				children: [
					/* @__PURE__ */ jsx("div", {
						id: "panel-editor",
						role: "tabpanel",
						"aria-labelledby": "tab-editor",
						hidden: activeTab !== "editor",
						children: /* @__PURE__ */ jsx(TestCaseEditor, {
							testCaseId,
							mode: resolvedMode,
							onSaveAndRun: handleSaveAndRun,
							onDirtyChange: handleEditorDirtyChange
						})
					}),
					/* @__PURE__ */ jsx("div", {
						id: "panel-results",
						role: "tabpanel",
						"aria-labelledby": "tab-results",
						hidden: activeTab !== "results",
						children: activeTab === "results" && testCaseId && (activeRunId ?? latestRunId) && /* @__PURE__ */ jsx(RunResultsView, {
							runId: activeRunId ?? latestRunId,
							testCaseId,
							onRerunAll: setActiveRunId
						})
					}),
					/* @__PURE__ */ jsx("div", {
						id: "panel-history",
						role: "tabpanel",
						"aria-labelledby": "tab-history",
						hidden: activeTab !== "history",
						children: activeTab === "history" && testCaseId && /* @__PURE__ */ jsx(RunHistoryTable, {
							testCaseId,
							onSelectRun: handleSelectRun
						})
					})
				]
			}),
			/* @__PURE__ */ jsx(ConfirmDiscardDialog, {
				open: discardPromptOpen,
				onOpenChange: setDiscardPromptOpen,
				onConfirm: confirmDiscardAndLeave
			})
		]
	});
}
var TabButton = React.forwardRef(function TabButton({ id, controls, active, disabled, onClick, badge, children }, ref) {
	return /* @__PURE__ */ jsxs("button", {
		ref,
		id,
		role: "tab",
		type: "button",
		"aria-selected": active,
		"aria-controls": controls,
		"aria-disabled": disabled,
		tabIndex: active ? 0 : -1,
		onClick,
		className: ["relative px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors", active ? "cursor-pointer border-blue-600 text-blue-600" : disabled ? "border-transparent text-gray-300 cursor-not-allowed" : "cursor-pointer border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300"].join(" "),
		children: [children, badge && /* @__PURE__ */ jsx("span", {
			className: "ml-1.5 inline-flex items-center rounded-full bg-yellow-100 px-1.5 py-0.5 text-xs font-medium text-yellow-800",
			children: badge
		})]
	});
});
//#endregion
//#region src/components/admin/Settings/SettingsPage.tsx
var PROVIDERS = [
	{
		value: EvalProviderENUM.ANTHROPIC,
		labelKey: "settings.providers.anthropic"
	},
	{
		value: EvalProviderENUM.OPENAI,
		labelKey: "settings.providers.openai"
	},
	{
		value: EvalProviderENUM.GEMINI,
		labelKey: "settings.providers.gemini"
	},
	{
		value: EvalProviderENUM.OLLAMA,
		labelKey: "settings.providers.ollamaLocal"
	}
];
var CLEAR_SENTINEL = Symbol("clear-key");
function SettingsPage() {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const { data, isLoading, isError, refetch } = useEvalSettings();
	const mutation = useUpdateEvalSettings();
	const [judgeProvider, setJudgeProvider] = useState(EvalProviderENUM.ANTHROPIC);
	const [judgeModelId, setJudgeModelId] = useState("");
	const [ollamaBaseUrl, setOllamaBaseUrl] = useState("");
	const [anthropicKey, setAnthropicKey] = useState({ pending: null });
	const [openaiKey, setOpenaiKey] = useState({ pending: null });
	const [geminiKey, setGeminiKey] = useState({ pending: null });
	const [syncedFrom, setSyncedFrom] = useState(void 0);
	if (data && data !== syncedFrom) {
		const prev = syncedFrom;
		setSyncedFrom(data);
		if (!prev || judgeProvider === prev.judgeModelProvider) setJudgeProvider(data.judgeModelProvider);
		if (!prev || judgeModelId === prev.judgeModelId) setJudgeModelId(data.judgeModelId);
		if (!prev || ollamaBaseUrl === (prev.ollamaBaseUrl ?? "")) setOllamaBaseUrl(data.ollamaBaseUrl ?? "");
	}
	if (isLoading) return /* @__PURE__ */ jsx("div", {
		className: "flex items-center justify-center py-12 text-sm text-gray-400",
		children: t("settings.loading")
	});
	if (isError || !data) return /* @__PURE__ */ jsxs("div", {
		className: "m-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700",
		children: [t("settings.loadError"), /* @__PURE__ */ jsx("button", {
			type: "button",
			onClick: () => refetch(),
			className: "ml-3 cursor-pointer text-red-800 underline focus-visible:outline-2 focus-visible:outline-blue-500",
			children: t("settings.retry")
		})]
	});
	const judgeModelValid = judgeModelId.trim().length > 0;
	const buildPatch = () => {
		const patch = {};
		if (judgeProvider !== data.judgeModelProvider) patch.judgeModelProvider = judgeProvider;
		const trimmedJudgeModelId = judgeModelId.trim();
		if (trimmedJudgeModelId !== data.judgeModelId) patch.judgeModelId = trimmedJudgeModelId;
		const currentOllama = data.ollamaBaseUrl ?? "";
		if (ollamaBaseUrl !== currentOllama) patch.ollamaBaseUrl = ollamaBaseUrl || null;
		const keyPatchValue = (s) => {
			if (s.pending === null) return void 0;
			if (s.pending === CLEAR_SENTINEL) return null;
			const trimmed = s.pending.trim();
			return trimmed.length > 0 ? trimmed : void 0;
		};
		const anthropicPatch = keyPatchValue(anthropicKey);
		if (anthropicPatch !== void 0) patch.anthropicApiKey = anthropicPatch;
		const openaiPatch = keyPatchValue(openaiKey);
		if (openaiPatch !== void 0) patch.openaiApiKey = openaiPatch;
		const geminiPatch = keyPatchValue(geminiKey);
		if (geminiPatch !== void 0) patch.geminiApiKey = geminiPatch;
		return patch;
	};
	const patch = buildPatch();
	const isDirty = Object.keys(patch).length > 0;
	const handleSave = (e) => {
		e.preventDefault();
		if (!judgeModelValid || !isDirty) return;
		mutation.mutate(patch, { onSuccess: () => {
			setAnthropicKey({ pending: null });
			setOpenaiKey({ pending: null });
			setGeminiKey({ pending: null });
		} });
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "mx-auto max-w-3xl px-6 py-8",
		"data-testid": "settings-page",
		children: [/* @__PURE__ */ jsx("h1", {
			className: "text-2xl font-semibold text-gray-900 mb-6",
			children: t("settings.title")
		}), /* @__PURE__ */ jsxs("form", {
			onSubmit: handleSave,
			className: "space-y-8",
			children: [
				/* @__PURE__ */ jsxs("section", {
					className: "rounded-md border border-gray-200 bg-white px-5 py-4 space-y-3",
					children: [
						/* @__PURE__ */ jsx("h2", {
							className: "text-sm font-semibold text-gray-700",
							children: t("settings.judgeSection")
						}),
						/* @__PURE__ */ jsx("p", {
							className: "text-xs text-gray-500",
							children: t("settings.providerHint")
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "space-y-3",
							children: [/* @__PURE__ */ jsxs("label", {
								className: "block",
								children: [/* @__PURE__ */ jsx("span", {
									className: "block text-xs font-medium text-gray-600 mb-1",
									children: t("settings.judgeProviderLabel")
								}), /* @__PURE__ */ jsx("select", {
									value: judgeProvider,
									onChange: (e) => setJudgeProvider(e.target.value),
									className: "block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-500",
									children: PROVIDERS.map((p) => /* @__PURE__ */ jsx("option", {
										value: p.value,
										children: t(p.labelKey)
									}, p.value))
								})]
							}), /* @__PURE__ */ jsxs("label", {
								className: "block",
								children: [
									/* @__PURE__ */ jsx("span", {
										className: "block text-xs font-medium text-gray-600 mb-1",
										children: t("settings.judgeModelLabel")
									}),
									/* @__PURE__ */ jsx("input", {
										type: "text",
										value: judgeModelId,
										onChange: (e) => setJudgeModelId(e.target.value),
										placeholder: t("settings.judgeModelPlaceholder"),
										"aria-invalid": !judgeModelValid,
										"aria-describedby": !judgeModelValid ? "judge-model-error" : void 0,
										className: "block w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
									}),
									!judgeModelValid && /* @__PURE__ */ jsx("span", {
										id: "judge-model-error",
										className: "mt-1 block text-xs text-red-600",
										role: "alert",
										children: t("settings.judgeModelRequired")
									})
								]
							})]
						})
					]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rounded-md border border-gray-200 bg-white px-5 py-4 space-y-3",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "text-sm font-semibold text-gray-700",
						children: t("settings.ollamaSection")
					}), /* @__PURE__ */ jsxs("label", {
						className: "block",
						children: [/* @__PURE__ */ jsx("span", {
							className: "block text-xs font-medium text-gray-600 mb-1",
							children: t("settings.ollamaUrlLabel")
						}), /* @__PURE__ */ jsx("input", {
							type: "text",
							value: ollamaBaseUrl,
							onChange: (e) => setOllamaBaseUrl(e.target.value),
							placeholder: t("settings.ollamaUrlPlaceholder"),
							className: "block w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
						})]
					})]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rounded-md border border-gray-200 bg-white px-5 py-4 space-y-4",
					children: [
						/* @__PURE__ */ jsx("h2", {
							className: "text-sm font-semibold text-gray-700",
							children: t("settings.apiKeysSection")
						}),
						/* @__PURE__ */ jsx(ApiKeyField, {
							label: t("settings.anthropicKeyLabel"),
							isStored: data.hasAnthropicKey,
							state: anthropicKey,
							setState: setAnthropicKey,
							t
						}),
						/* @__PURE__ */ jsx(ApiKeyField, {
							label: t("settings.openaiKeyLabel"),
							isStored: data.hasOpenaiKey,
							state: openaiKey,
							setState: setOpenaiKey,
							t
						}),
						/* @__PURE__ */ jsx(ApiKeyField, {
							label: t("settings.geminiKeyLabel"),
							isStored: data.hasGeminiKey,
							state: geminiKey,
							setState: setGeminiKey,
							t
						})
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "flex items-center gap-3",
					children: [
						/* @__PURE__ */ jsx("button", {
							type: "submit",
							disabled: mutation.isPending || !judgeModelValid || !isDirty,
							className: "cursor-pointer rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-500",
							children: mutation.isPending ? t("settings.saving") : t("settings.saveButton")
						}),
						mutation.isSuccess && !mutation.isPending && !isDirty && /* @__PURE__ */ jsx("span", {
							className: "text-sm text-green-600",
							children: t("settings.saved")
						}),
						mutation.isError && /* @__PURE__ */ jsx("span", {
							className: "text-sm text-red-600",
							children: parseEvalSvcError(mutation.error).message
						})
					]
				})
			]
		})]
	});
}
function ApiKeyField({ label, isStored, state, setState, t }) {
	const willClear = state.pending === CLEAR_SENTINEL;
	const editing = state.pending !== null && !willClear;
	return /* @__PURE__ */ jsxs("div", {
		className: "space-y-1",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "block text-xs font-medium text-gray-600",
				children: label
			}),
			editing ? /* @__PURE__ */ jsxs("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ jsx("input", {
					type: "password",
					value: typeof state.pending === "string" ? state.pending : "",
					onChange: (e) => setState({ pending: e.target.value }),
					placeholder: t("settings.keyEditing"),
					"aria-label": label,
					autoComplete: "off",
					spellCheck: false,
					className: "block flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: () => setState({ pending: null }),
					className: "cursor-pointer rounded px-2 py-1 text-xs text-gray-600 hover:bg-gray-100",
					children: t("settings.cancel")
				})]
			}) : willClear ? /* @__PURE__ */ jsxs("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ jsx("span", {
					className: "flex-1 text-sm text-red-600 font-mono",
					children: t("settings.keyMarkedForClear")
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: () => setState({ pending: null }),
					className: "cursor-pointer rounded px-2 py-1 text-xs text-gray-600 hover:bg-gray-100",
					children: t("settings.undo")
				})]
			}) : /* @__PURE__ */ jsxs("div", {
				className: "flex items-center gap-2",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "flex-1 text-sm text-gray-500 font-mono",
						children: isStored ? t("settings.keyStored") : t("settings.dash")
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: () => setState({ pending: "" }),
						className: "cursor-pointer rounded px-2 py-1 text-xs border border-gray-300 text-gray-700 hover:bg-gray-100",
						children: isStored ? t("settings.replace") : t("settings.set")
					}),
					isStored && /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: () => setState({ pending: CLEAR_SENTINEL }),
						className: "cursor-pointer rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50",
						"aria-label": t("settings.keyClearAria", {
							label,
							action: t("settings.keyClear")
						}),
						children: t("settings.keyClear")
					})
				]
			}),
			willClear && /* @__PURE__ */ jsx("p", {
				className: "mt-1 text-xs text-red-600",
				children: t("settings.keyWillClearOnSave")
			}),
			!editing && !willClear && !isStored && /* @__PURE__ */ jsx("p", {
				className: "mt-1 text-xs text-gray-400",
				children: t("settings.keyHintEmpty")
			})
		]
	});
}
//#endregion
//#region src/components/admin/EvalAdminConsole/index.tsx
function DetailPageWrapper({ onDirtyChange }) {
	const { id } = useParams();
	return /* @__PURE__ */ jsx(TestCaseDetailPage, {
		testCaseId: id,
		onDirtyChange
	});
}
function EvalAdminConsoleInner({ requirePermission }) {
	const [editorDirty, setEditorDirty] = React.useState(false);
	if (requirePermission === false) return /* @__PURE__ */ jsx(NotAuthorized, { missingPermission: "PLATFORM_ADMIN" });
	return /* @__PURE__ */ jsxs("div", {
		className: "flex flex-col h-full min-h-0",
		children: [/* @__PURE__ */ jsx(TopNav, { confirmBeforeLeaving: editorDirty }), /* @__PURE__ */ jsx("div", {
			className: "flex-1 overflow-auto",
			children: /* @__PURE__ */ jsxs(Routes, { children: [
				/* @__PURE__ */ jsx(Route, {
					index: true,
					element: /* @__PURE__ */ jsx(TestCasesListPage, {})
				}),
				/* @__PURE__ */ jsx(Route, {
					path: "new",
					element: /* @__PURE__ */ jsx(TestCaseDetailPage, {
						testCaseId: void 0,
						mode: "create",
						onDirtyChange: setEditorDirty
					})
				}),
				/* @__PURE__ */ jsx(Route, {
					path: "settings",
					element: /* @__PURE__ */ jsx(SettingsPage, {})
				}),
				/* @__PURE__ */ jsx(Route, {
					path: ":id",
					element: /* @__PURE__ */ jsx(DetailPageWrapper, { onDirtyChange: setEditorDirty })
				})
			] })
		})]
	});
}
function TopNav({ confirmBeforeLeaving }) {
	const navigate = useNavigate();
	const location = useLocation();
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const splat = useParams()["*"] ?? "";
	const fullPath = location.pathname;
	const base = splat && fullPath.endsWith(splat) ? fullPath.slice(0, fullPath.length - splat.length).replace(/\/$/, "") : fullPath.replace(/\/$/, "");
	const indexPath = base || "/";
	const settingsPath = `${base}/settings`;
	const isSettings = splat === "settings" || splat.startsWith("settings/");
	const [pendingPath, setPendingPath] = React.useState(null);
	function go(path) {
		if (confirmBeforeLeaving) {
			setPendingPath(path);
			return;
		}
		navigate(path);
	}
	return /* @__PURE__ */ jsxs("nav", {
		"aria-label": t("console.navAriaLabel"),
		className: "flex items-center border-b border-gray-200 px-4 bg-white",
		children: [
			/* @__PURE__ */ jsx(TopNavLink, {
				active: !isSettings,
				onClick: () => go(indexPath),
				children: t("console.tabs.testCases")
			}),
			/* @__PURE__ */ jsx(TopNavLink, {
				active: isSettings,
				onClick: () => go(settingsPath),
				children: t("console.tabs.settings")
			}),
			/* @__PURE__ */ jsx(ConfirmDiscardDialog, {
				open: pendingPath !== null,
				onOpenChange: (open) => {
					if (!open) setPendingPath(null);
				},
				onConfirm: () => {
					const target = pendingPath;
					setPendingPath(null);
					if (target) navigate(target);
				}
			})
		]
	});
}
function TopNavLink({ active, onClick, children }) {
	return /* @__PURE__ */ jsx("button", {
		type: "button",
		"aria-current": active ? "page" : void 0,
		onClick,
		className: ["cursor-pointer px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors", active ? "text-blue-600 border-blue-600" : "text-gray-600 border-transparent hover:text-gray-900"].join(" "),
		children
	});
}
function EvalAdminConsole(props) {
	const { config } = useEvalSvc();
	return /* @__PURE__ */ jsx(EvalSvcErrorBoundary, {
		onError: (err) => config.onError?.(err),
		children: /* @__PURE__ */ jsx(EvalAdminConsoleInner, { ...props })
	});
}
//#endregion
//#region src/index.ts
var evalSvcUiVersion = "0.1.84";
//#endregion
export { EVAL_SVC_I18N_NS, TestCaseEditor as EditorTab, EvalAdminConsole, EvalSvcErrorBoundary, EvalSvcProvider, RunHistoryTable as HistoryTab, JsonEditor, NotAuthorized, RunResultsView as ResultsTab, SettingsPage, TestCaseDetailPage, TestCasesListPage, cacheKeys, evalSvcEnResources, evalSvcUiVersion, evalTypeIsProgrammaticOnly, evalTypeRequiresExpectedJson, evalTypeRequiresJudge, parseEvalSvcError, registerEvalSvcI18n, testCaseEditSchema, useAddCellAndRun, useCatalogModels, useCloneTestCase, useCreateTestCase, useDeleteTestCase, useEvalSettings, useEvalSvc, useLatestRunForTestCase, useLatestRunsForTestCases, useRerunCell, useRerunRun, useRun, useRunCells, useRunEventsSse, useRunHistory, useTestCase, useTestCases, useUpdateEvalSettings, useUpdateTestCase };

//# sourceMappingURL=index.js.map