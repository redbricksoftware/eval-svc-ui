import { useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { QueryClient, QueryClientContext, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import { r as scrubError, t as EvalSvcContext } from "./evalSvcContext-CuQXlDHQ.js";
import i18next from "i18next";
import { jsx } from "react/jsx-runtime";
// src/provider/config.ts
function isAbsoluteHttpUrl(value) {
	return typeof value === "string" && /^https?:\/\//.test(value) && URL.canParse(value);
}
/**
* Validate an EvalSvcConfig at provider mount so a malformed config fails
* loudly up-front instead of lazily on the first request. Throws an Error with
* a descriptive message; returns nothing on success.
*/
function validateEvalSvcConfig(config) {
	if (!config || typeof config !== "object") throw new Error("EvalSvcConfig is required");
	const { baseURL } = config;
	if (!(typeof baseURL === "string" && /^\/(?![/\\])/.test(baseURL)) && !isAbsoluteHttpUrl(baseURL)) throw new Error(`EvalSvcConfig.baseURL must be an absolute http(s) URL or a path that starts with "/", got: ${String(baseURL)}`);
	if (config.auth?.mode === "header" && typeof config.auth.getHeaders !== "function") throw new Error("EvalSvcConfig.auth.mode 'header' requires a getHeaders function");
}
// src/provider/http.ts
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
		const status = axios.isAxiosError(err) ? err.response?.status : void 0;
		if (status === void 0 || status >= 500) getConfig().onError?.(scrubError(err));
		return Promise.reject(err);
	});
	return client;
}
var evalSvc_en_default = {
	console: {
		"tabs": {
			"wizard": "Setup Wizard",
			"testCases": "Test Cases",
			"suites": "Suites",
			"apiKeys": "API Keys",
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
			"run": "Run",
			"starting": "Starting…"
		},
		"openAria": "Open {{name}}",
		"runAria": "Run {{name}}",
		"enabled": "Enabled",
		"disabled": "Disabled",
		"attachmentsBadgeOne": "1 image",
		"attachmentsBadgeMany": "{{count}} images"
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
		"tablistAria": "Test case detail tabs",
		"copyCreated": "The copy was created. It has the saved version, not your unsaved changes.",
		"openCopy": "Open the copy"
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
			"cloneFailed": "Clone failed. Please try again.",
			"invalid": "Some values are not valid, so nothing was saved.",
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
		"retry": "Retry",
		"attachments": {
			"label": "Image Attachments",
			"count": "{{count}} / {{max}}",
			"addButton": "+ Add image",
			"uploading": "Uploading…",
			"inputAria": "Upload image attachment",
			"hint": "Optional JPEG, PNG, or WebP images (up to 5) sent to vision-capable models.",
			"removeAria": "Remove {{name}}",
			"errors": {
				"unsupportedType": "Only JPEG, PNG, and WebP images are supported.",
				"uploadFailed": "Failed to upload image."
			}
		},
		"advanced": {
			"heading": "Advanced",
			"judgeOverrideLabel": "Judge model",
			"useDefault": "Use default judge model",
			"useDefaultWithModel": "Use default ({{provider}} / {{modelId}})",
			"useOverride": "Override judge model for this test case",
			"programmaticNote": "Only applies to judge-backed eval modes (Required Close, Exact Shape Close, Rubric, Text Close)."
		},
		"triggers": {
			"heading": "Triggers (Schedule & Webhook)",
			"subheading": "Run this test case automatically on a UTC timer or from an external webhook (CI, deploy pipeline, alert).",
			"scheduleToggle": "Run on a schedule (UTC)",
			"cronLabel": "Cron expression (5 fields, UTC)",
			"cronPlaceholder": "0 */6 * * *",
			"cronHint": "Format: minute hour day-of-month month day-of-week (UTC).",
			"presets": {
				"hourly": "Hourly",
				"every6h": "Every 6h",
				"daily": "Daily 06:00 UTC",
				"weekly": "Weekly Mon 06:00 UTC"
			},
			"nextRun": "Next scheduled run: {{time}}",
			"disabledWarning": "This test case is disabled — scheduled runs are paused until you re-enable it.",
			"webhookToggle": "Enable webhook trigger",
			"webhookSaveFirst": "Save this test case first to generate a webhook token.",
			"webhookTokenConfigured": "Token configured",
			"webhookTokenMissing": "No token generated yet",
			"generateToken": "Generate token",
			"rotateToken": "Rotate token",
			"revokeToken": "Revoke",
			"working": "Working…",
			"oneTimeNotice": "Copy this token now — it won't be shown again.",
			"curlLabel": "Example curl request",
			"copy": "Copy",
			"copied": "Copied",
			"badgeScheduled": "Scheduled",
			"badgeWebhook": "Webhook"
		}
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
	outputContract: {
		"heading": "Output Format & Schema",
		"subheading": "Optional contract sent to the model so output shape stays consistent across runs (separate from Expected JSON).",
		"formatLabel": "Output format",
		"formats": {
			"JSON": "JSON",
			"XML": "XML",
			"TEXT": "Text"
		},
		"jsonLockedHint": "JSON eval types require JSON output.",
		"enforcementLabel": "Enforcement mode",
		"enforcements": {
			"NONE": "None",
			"PROMPT": "Prompt instructions",
			"NATIVE": "Native structured output"
		},
		"enforcementHints": {
			"NONE": "Your System Prompt and User Prompt are sent verbatim without extra format instructions or schema enforcement.",
			"PROMPT": "Appends the schema and/or sample template to the prompt sent to the model.",
			"NATIVE": "Enforces the JSON Schema at the provider API level (OpenAI, Anthropic, Gemini, Ollama)."
		},
		"schemaLabel": "Output Schema (JSON Schema)",
		"schemaHint": "Sent to the model as the structural contract — never include ground-truth expected values here.",
		"inferButton": "Infer from Expected JSON",
		"sampleLabel": "Sample Output / Template (optional)",
		"sampleHint": "Illustrative template only — use placeholder values, not ground-truth answers.",
		"samplePlaceholderXml": "<invoice>\n  <customer>Example Co</customer>\n  <amount>100</amount>\n</invoice>",
		"samplePlaceholderJson": "{\n  \"customer\": \"Example Co\",\n  \"amount\": 100\n}",
		"samplePlaceholderText": "Name: Jane Doe\nSummary: One-sentence recap."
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
		"noOllamaModels": "No local models found",
		"refreshOllama": "Refresh",
		"refreshingOllama": "Refreshing…",
		"refreshOllamaAria": "Refresh Ollama models",
		"unconfigured": "API key not configured",
		"loading": "Loading models…",
		"catalogError": "Couldn't load model catalog",
		"retry": "Retry",
		"selectModelAria": "Select model",
		"addedTag": "✓ added",
		"providerLabels": {
			"ANTHROPIC": "Anthropic (Claude)",
			"OPENAI": "OpenAI (GPT)",
			"GEMINI": "Google (Gemini)",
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
		"errorRefreshing": "Could not refresh. These results may be out of date.",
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
		"noDiff": "No differences detected",
		"truncated": "A long list was not compared in full: an element may be shown against one that is not the most similar."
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
		},
		"kindLabels": {
			"SCHEDULED": "Scheduled",
			"WEBHOOK": "Webhook"
		}
	},
	settings: {
		"title": "Settings",
		"judgeSection": "Default judge model",
		"apiKeysSection": "Provider API keys",
		"ollamaSection": "Ollama",
		"judgeProviderLabel": "Provider",
		"judgeModelLabel": "Model ID",
		"judgeModelCustomOption": "Custom model ID…",
		"judgeModelUseDropdown": "Choose from list",
		"judgeModelRequired": "A judge model ID is required.",
		"judgeModelPlaceholder": "claude-sonnet-5-6",
		"ollamaUrlLabel": "Base URL",
		"ollamaUrlPlaceholder": "http://localhost:11434",
		"anthropicKeyLabel": "Anthropic (Claude) API key",
		"openaiKeyLabel": "OpenAI (GPT) API key",
		"geminiKeyLabel": "Google (Gemini) API key",
		"testKey": "Test",
		"testingKey": "Testing…",
		"testKeyAria": "Test {{label}}",
		"testOllama": "Test connection",
		"testOllamaAria": "Test Ollama connection",
		"testFailed": "Couldn't test connection.",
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
		"providerHint": "The default judge LLM that scores JSON_REQUIRED_CLOSE / JSON_EXACT_SHAPE_CLOSE / RUBRIC / TEXT_CLOSE cells (can be overridden per test case under Editor → Advanced). Switching providers takes effect immediately on the next run — no restart required.",
		"providers": {
			"anthropic": "Anthropic (Claude)",
			"openai": "OpenAI (GPT)",
			"gemini": "Google (Gemini)",
			"ollamaLocal": "Ollama (Local)"
		},
		"dash": "—"
	},
	validation: {
		"nameRequired": "Name is required",
		"systemPromptRequired": "System prompt is required",
		"userPromptRequired": "User prompt is required",
		"modelsRequired": "At least one model is required",
		"descriptionTooLong": "The description can have at most 2,000 characters",
		"inputDataTooLong": "Input data can have at most 50,000 characters",
		"evalPromptRequiredAgent": "Eval Prompt is required for Rubric mode",
		"expectedJsonRequired": "Expected JSON is required for this eval type",
		"expectedTextRequired": "A gold reference is required for Text Close mode",
		"evalPromptRequired": "Eval Prompt is required for this eval mode",
		"invalidJson": "Invalid JSON — fix before saving",
		"outputSchemaObject": "Output schema must be a JSON object",
		"outputSchemaRequiredForNative": "A JSON Schema is required when enforcement is Native structured output",
		"judgeModelRequired": "Select or enter a judge model ID",
		"judgeProviderRequired": "Select a judge provider",
		"scheduleCronRequired": "Enter a 5-field cron expression when scheduling is enabled",
		"scheduleCronInvalid": "Cron expression must have 5 space-separated fields (UTC)",
		"attachmentsTooMany": "A test case can have at most 5 image attachments"
	},
	notAuthorized: {
		"heading": "You do not have access to this page.",
		"missingPermission": "Missing permission: {{permission}}"
	},
	runHeader: { "triggeredBySystem": "System" },
	errorBoundary: {
		"heading": "Eval admin failed to render — refresh to try again.",
		"reset": "Reset"
	},
	wizard: {
		"title": "Eval Setup Wizard",
		"subtitle": "Configure AI providers, pick a default judge model, and run your first evaluation in minutes.",
		"stepsNavAria": "Eval setup wizard steps",
		"steps": {
			"providers": "Providers & Judge",
			"firstEval": "First Evaluation",
			"review": "Review & Run"
		},
		"back": "Back",
		"next": "Next",
		"applyAndRun": "Apply & Run",
		"applying": "Applying & starting run…",
		"readyBadge": "Ready",
		"needsKeyBadge": "Needs API key",
		"optionalTagLabel": "Suite tag (optional)",
		"optionalTagPlaceholder": "e.g. smoke",
		"templateLabel": "Quick-start template",
		"templates": {
			"exact": "Exact Answer (JSON Exact)",
			"rubric": "Quality Rubric (LLM Judge)",
			"schema": "JSON Schema Only"
		},
		"providerKeyPlaceholder": "Paste API key (optional if already stored)",
		"testConnection": "Test connection",
		"testing": "Testing…",
		"judgeSectionTitle": "Default Judge Model",
		"judgeProviderLabel": "Judge provider",
		"judgeModelLabel": "Judge model",
		"evalNameLabel": "Test case name",
		"evalSystemPromptLabel": "System prompt",
		"evalUserPromptLabel": "User prompt",
		"evalPromptLabel": "Rubric / eval criteria",
		"evalExpectedJsonLabel": "Expected JSON",
		"modelsLabel": "Models to compare",
		"reviewSettingsSaving": "Settings changes will be saved",
		"reviewSettingsReusing": "Existing provider & judge settings will be reused",
		"reviewTestCaseTitle": "First test case",
		"reviewSuiteTag": "Suite tag: {{tag}}",
		"reviewNoSuiteTag": "No suite tag",
		"reviewModelsCount": "{{count}} model(s) selected",
		"errors": {
			"judgeModelRequired": "Choose or enter a judge model ID.",
			"nameRequired": "Enter a test case name.",
			"promptsRequired": "System prompt and user prompt are required.",
			"modelsRequired": "Select at least one model to compare.",
			"expectedJsonInvalid": "Expected JSON must be valid JSON.",
			"applyFailed": "Couldn't complete setup. Please review the error and retry."
		}
	},
	suites: {
		"title": "Suites",
		"subtitle": "Tag-based evaluation suites summarizing pass rate, error rate, latency, and cost across latest runs.",
		"tagInputLabel": "Suite tag",
		"tagInputPlaceholder": "Enter a tag (e.g. smoke)",
		"loadSummary": "Load summary",
		"discoveredTags": "Tags from your test cases",
		"noTags": "No tagged test cases yet. Add a tag to any test case or type one above.",
		"loading": "Loading suite summary…",
		"error": "Couldn't load suite summary.",
		"emptySummary": "No runs found for tag \"{{tag}}\" yet.",
		"stats": {
			"testCases": "Test cases",
			"latestRuns": "Latest runs"
		},
		"columns": {
			"model": "Model",
			"cells": "Cells (Pass / Fail / Err)",
			"passRate": "Pass rate",
			"errorRate": "Error rate",
			"avgLatency": "Avg latency",
			"totalCost": "Total cost"
		}
	},
	apiKeys: {
		"title": "MCP API Keys",
		"subtitle": "Issue role-scoped API keys for CI, automation, and external MCP clients. Plaintext secrets are shown once.",
		"nameLabel": "Key name",
		"namePlaceholder": "e.g. ci-eval-runner",
		"roleLabel": "Role",
		"roles": {
			"viewer": "Viewer (read-only)",
			"operator": "Operator (read & run)",
			"admin": "Admin (full access)"
		},
		"scopesLabel": "Optional explicit scopes (leave blank for role defaults)",
		"issueButton": "Issue API key",
		"issuing": "Issuing…",
		"oneTimeTitle": "Copy this API key now — it will not be shown again.",
		"copy": "Copy",
		"copied": "Copied",
		"done": "Done",
		"copyFailed": "Couldn't copy to clipboard.",
		"loading": "Loading API keys…",
		"loadError": "Couldn't load API keys.",
		"empty": "No API keys issued yet.",
		"revoke": "Revoke",
		"revoked": "Revoked",
		"active": "Active",
		"columns": {
			"prefix": "Prefix",
			"name": "Name",
			"role": "Role",
			"scopes": "Scopes",
			"lastUsed": "Last used",
			"status": "Status",
			"actions": "Actions"
		},
		"neverUsed": "Never"
	},
	copilot: {
		"toggleButton": "Copilot",
		"toggleAria": "Toggle Eval AI Copilot",
		"title": "Eval AI Copilot",
		"clear": "Clear",
		"close": "Close",
		"closeAria": "Close Eval AI Copilot",
		"statusLoading": "Checking copilot availability…",
		"statusError": "Couldn't check copilot status.",
		"unconfigured": "No API key is configured for the selected judge/copilot provider. Configure one in Settings to enable the assistant.",
		"emptyHint": "Ask about test cases, recent evaluation runs, model errors, or available catalog models.",
		"thinking": "Thinking…",
		"toolRunning": "running",
		"toolDone": "done",
		"inputLabel": "Message for Eval AI Copilot",
		"inputPlaceholder": "Ask about runs, failures, or test cases…",
		"send": "Send",
		"stop": "Stop",
		"errorFallback": "Copilot request failed. Please try again."
	}
};
// src/i18n/index.ts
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
// src/provider/EvalSvcProvider.tsx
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
	const hostQueryClient = useContext(QueryClientContext);
	const [ownQueryClient] = useState(() => queryClient ?? hostQueryClient ?? createDefaultQueryClient());
	return /* @__PURE__ */ jsx(QueryClientProvider, {
		client: queryClient ?? hostQueryClient ?? ownQueryClient,
		children: /* @__PURE__ */ jsx(EvalSvcContext.Provider, {
			value,
			children
		})
	});
}
export { registerEvalSvcI18n as i, EVAL_SVC_I18N_NS as n, evalSvcEnResources as r, EvalSvcProvider as t };

//# sourceMappingURL=provider-lg4BBnRt.js.map