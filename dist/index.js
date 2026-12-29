import axios from "axios";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { json, jsonParseLinter } from "@codemirror/lang-json";
import { linter } from "@codemirror/lint";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import i18next from "i18next";
import { i as registerEvalSvcI18n, n as EVAL_SVC_I18N_NS, r as evalSvcEnResources, t as EvalSvcProvider } from "./provider-lg4BBnRt.js";
import { useTranslation } from "react-i18next";
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { n as useEvalSvc } from "./evalSvcContext-CuQXlDHQ.js";
import { A as useTestCasePages, C as useRunCells, D as useUpdateTestCase, E as useDeleteTestCase, M as cacheKeys, O as useCreateTestCase, S as useRunHistory, T as useCloneTestCase, _ as useAddCellAndRun, a as useEvalApiKeys, b as useLatestRunsForTestCases, c as useUploadAttachment, d as useEvalSettings, f as useTestProviderKey, g as useRefreshOllamaModels, h as useCatalogModels, i as useCreateEvalApiKey, j as useTestCases, k as useTestCase, l as useRevokeWebhookToken, m as useRunEventsSse, n as streamEvalAiChat, o as useRevokeEvalApiKey, p as useUpdateEvalSettings, r as useEvalAiStatus, s as useSuiteSummary, t as parseEvalAiStreamChunk, u as useRotateWebhookToken, v as useRerunRun, w as useRun, x as useLatestRunForTestCase, y as useRerunCell } from "./hooks-CSLP8ywS.js";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
// src/errors/parseEvalSvcError.ts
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
// src/components/shared/JsonEditor.tsx
var extensions = [json(), linter(jsonParseLinter())];
var MAX_EAGER_PARSE_BYTES = 262144;
/**
* A CodeMirror-based JSON editor with syntax highlighting and live lint diagnostics.
* `onValidJsonChange` is called only when the current value is valid JSON.
*/
function JsonEditor({ value, onChange, onValidJsonChange, height = "200px", readOnly = false, className }) {
	const handleChange = useCallback((v) => {
		onChange(v);
		if (onValidJsonChange) {
			if (v.length > MAX_EAGER_PARSE_BYTES) return;
			try {
				onValidJsonChange(JSON.parse(v));
			} catch {}
		}
	}, [onChange, onValidJsonChange]);
	return /* @__PURE__ */ jsx(CodeMirror, {
		value,
		height,
		extensions,
		onChange: handleChange,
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
// src/components/shared/EvalSvcErrorBoundary.tsx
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
// src/components/shared/NotAuthorized.tsx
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
// src/components/shared/ConfirmDiscardDialog.tsx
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
		children: /* @__PURE__ */ jsxs(Dialog.Portal, { children: [/* @__PURE__ */ jsx(Dialog.Overlay, { className: "fixed inset-0 z-40 bg-black/40" }), /* @__PURE__ */ jsxs(Dialog.Content, {
			className: "fixed left-1/2 top-1/2 z-50 w-[28rem] max-w-[90vw] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6 shadow-xl focus:outline-none",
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
// node_modules/@redbricksoftware/eval-svc-sdk/dist/types/enums.js
var EvalProviderENUM;
(function(EvalProviderENUM) {
	EvalProviderENUM["ANTHROPIC"] = "ANTHROPIC";
	EvalProviderENUM["OPENAI"] = "OPENAI";
	EvalProviderENUM["GEMINI"] = "GEMINI";
	EvalProviderENUM["OLLAMA"] = "OLLAMA";
})(EvalProviderENUM || (EvalProviderENUM = {}));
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
var EvalRunKindENUM;
(function(EvalRunKindENUM) {
	EvalRunKindENUM["SCHEDULED"] = "SCHEDULED";
	EvalRunKindENUM["MANUAL"] = "MANUAL";
	EvalRunKindENUM["DRY_RUN"] = "DRY_RUN";
	EvalRunKindENUM["WEBHOOK"] = "WEBHOOK";
})(EvalRunKindENUM || (EvalRunKindENUM = {}));
var EvalRunStatusENUM;
(function(EvalRunStatusENUM) {
	EvalRunStatusENUM["PENDING"] = "PENDING";
	EvalRunStatusENUM["RUNNING"] = "RUNNING";
	EvalRunStatusENUM["COMPLETED"] = "COMPLETED";
	EvalRunStatusENUM["ABORTED"] = "ABORTED";
	EvalRunStatusENUM["FAILED"] = "FAILED";
})(EvalRunStatusENUM || (EvalRunStatusENUM = {}));
var EvalRunCellStatusENUM;
(function(EvalRunCellStatusENUM) {
	EvalRunCellStatusENUM["PENDING"] = "PENDING";
	EvalRunCellStatusENUM["RUNNING"] = "RUNNING";
	EvalRunCellStatusENUM["PASSED"] = "PASSED";
	EvalRunCellStatusENUM["FAILED"] = "FAILED";
	EvalRunCellStatusENUM["ERRORED"] = "ERRORED";
	EvalRunCellStatusENUM["SKIPPED"] = "SKIPPED";
})(EvalRunCellStatusENUM || (EvalRunCellStatusENUM = {}));
var EvalErrorCodeENUM;
(function(EvalErrorCodeENUM) {
	EvalErrorCodeENUM["JUDGE_UNAVAILABLE"] = "JUDGE_UNAVAILABLE";
})(EvalErrorCodeENUM || (EvalErrorCodeENUM = {}));
var EvalOutputFormatENUM;
(function(EvalOutputFormatENUM) {
	EvalOutputFormatENUM["JSON"] = "JSON";
	EvalOutputFormatENUM["XML"] = "XML";
	EvalOutputFormatENUM["TEXT"] = "TEXT";
})(EvalOutputFormatENUM || (EvalOutputFormatENUM = {}));
var EvalOutputEnforcementENUM;
(function(EvalOutputEnforcementENUM) {
	EvalOutputEnforcementENUM["NONE"] = "NONE";
	EvalOutputEnforcementENUM["NATIVE"] = "NATIVE";
	EvalOutputEnforcementENUM["PROMPT"] = "PROMPT";
})(EvalOutputEnforcementENUM || (EvalOutputEnforcementENUM = {}));
// src/hooks/useOneAtATime.ts
/**
* What starts something may be clicked again before React has disabled the button: until `done` is
* called, such a click is left out. A ref, for the state of a mutation is known only after the next render.
*/
function useOneAtATime() {
	const isBusy = useRef(false);
	return useCallback((start) => {
		if (isBusy.current) return;
		isBusy.current = true;
		start(() => {
			isBusy.current = false;
		});
	}, []);
}
// src/hooks/useDebounce.ts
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
// src/components/admin/TestCases/ModelsChips.tsx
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
// src/components/admin/TestCases/LastResultBadge.tsx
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
// src/components/admin/TestCases/TestCasesTable.tsx
function TestCasesTable({ items, onRowClick, onRunClick, startingRunOf }) {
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
							children: /* @__PURE__ */ jsxs("div", {
								className: "flex flex-col items-start gap-1",
								children: [/* @__PURE__ */ jsx("button", {
									type: "button",
									onClick: () => onRowClick(item.id),
									className: "font-medium text-blue-600 hover:underline text-left",
									children: item.name
								}), (item.scheduleEnabled || item.webhookEnabled || (item.attachments?.length ?? 0) > 0) && /* @__PURE__ */ jsxs("div", {
									className: "flex flex-wrap gap-1",
									children: [
										(item.attachments?.length ?? 0) > 0 && /* @__PURE__ */ jsx("span", {
											className: "inline-flex items-center rounded-full bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-700 ring-1 ring-inset ring-sky-200",
											children: item.attachments.length === 1 ? t("table.attachmentsBadgeOne") : t("table.attachmentsBadgeMany", { count: item.attachments.length })
										}),
										item.scheduleEnabled && /* @__PURE__ */ jsx("span", {
											className: "inline-flex items-center rounded-full bg-purple-50 px-1.5 py-0.5 text-[11px] font-medium text-purple-700 ring-1 ring-inset ring-purple-200",
											children: t("editor.triggers.badgeScheduled")
										}),
										item.webhookEnabled && /* @__PURE__ */ jsx("span", {
											className: "inline-flex items-center rounded-full bg-teal-50 px-1.5 py-0.5 text-[11px] font-medium text-teal-700 ring-1 ring-inset ring-teal-200",
											children: t("editor.triggers.badgeWebhook")
										})
									]
								})]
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
									disabled: startingRunOf !== void 0,
									className: "rounded px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 hover:text-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed",
									children: startingRunOf === item.id ? t("table.actions.starting") : t("table.actions.run")
								})]
							})
						})
					]
				}, item.id))
			})]
		})
	});
}
// src/components/admin/TestCases/TestCasesListPage.tsx
var EVAL_TYPE_OPTIONS = Object.values(EvalTypeENUM);
function TestCasesListPage({ onCreateNew }) {
	const navigate = useNavigate();
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const [search, setSearch] = useState("");
	const [evalType, setEvalType] = useState("");
	const [tagsInput, setTagsInput] = useState("");
	const [enabledOnly, setEnabledOnly] = useState(false);
	const debouncedSearch = useDebounce(search, 300);
	const tags = useDebounce(tagsInput, 300).split(",").map((tag) => tag.trim()).filter(Boolean);
	const { data, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useTestCasePages({
		search: debouncedSearch || void 0,
		evalType: evalType || void 0,
		tags: tags.length ? tags : void 0,
		enabledOnly: enabledOnly || void 0,
		limit: 20
	});
	const allItems = data?.pages.flatMap((page) => page.items) ?? [];
	const run = useRerunRun();
	const oneAtATime = useOneAtATime();
	const runError = run.isError ? parseEvalSvcError(run.error) : null;
	function handleRowClick(id) {
		navigate(id);
	}
	function handleRunClick(id) {
		oneAtATime((done) => run.mutate({ testCaseId: id }, {
			onSuccess: () => navigate(`${id}?tab=results`),
			onSettled: done
		}));
	}
	function handleCreateNew() {
		if (onCreateNew) onCreateNew();
		else navigate("new");
	}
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
			runError && /* @__PURE__ */ jsx("p", {
				role: "alert",
				className: "text-sm text-red-600",
				children: runError.status !== null && runError.status < 500 ? runError.message : t("results.errorGeneric")
			}),
			isPending ? /* @__PURE__ */ jsx("p", {
				className: "text-sm text-gray-500",
				children: t("list.loading")
			}) : allItems.length === 0 && isError ? null : allItems.length === 0 ? /* @__PURE__ */ jsxs("div", {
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
				onRunClick: handleRunClick,
				startingRunOf: run.isPending ? run.variables.testCaseId : void 0
			}),
			hasNextPage && /* @__PURE__ */ jsx("div", {
				className: "flex justify-center",
				children: /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: () => void fetchNextPage(),
					disabled: isFetchingNextPage,
					className: "rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors",
					children: t("list.loadMore")
				})
			})
		]
	});
}
// src/components/admin/TestCaseDetail/EditorTab/CloneDialog.tsx
/** As eval-svc has it. */
var MAX_NAME_LENGTH = 200;
/**
* Inline rename dialog for cloning a test case. Replaces the blocking,
* untranslatable, unstylable `window.prompt()` previously used. Built on the
* existing @radix-ui/react-dialog peer dependency for focus trapping + a11y.
*/
function CloneDialog({ open, onOpenChange, defaultName, pending, error, onEdit, onConfirm }) {
	return /* @__PURE__ */ jsx(Dialog.Root, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ jsxs(Dialog.Portal, { children: [/* @__PURE__ */ jsx(Dialog.Overlay, { className: "fixed inset-0 z-40 bg-black/40" }), open && /* @__PURE__ */ jsx(CloneDialogBody, {
			defaultName,
			pending,
			error,
			onEdit,
			onConfirm
		}, defaultName)] })
	});
}
function CloneDialogBody({ defaultName, pending, error, onEdit, onConfirm }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const [name, setName] = React.useState(defaultName.slice(0, MAX_NAME_LENGTH));
	const trimmed = name.trim();
	const canConfirm = trimmed.length > 0 && !pending;
	const handleConfirm = () => {
		if (canConfirm) onConfirm(trimmed);
	};
	return /* @__PURE__ */ jsxs(Dialog.Content, {
		className: "fixed left-1/2 top-1/2 z-50 w-[28rem] max-w-[90vw] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6 shadow-xl focus:outline-none",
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
				children: [
					/* @__PURE__ */ jsx("label", {
						htmlFor: "clone-name",
						className: "block text-sm font-medium text-gray-700",
						children: t("cloneDialog.nameLabel")
					}),
					/* @__PURE__ */ jsx("input", {
						id: "clone-name",
						"data-testid": "clone-name-input",
						type: "text",
						autoFocus: true,
						value: name,
						maxLength: MAX_NAME_LENGTH,
						"aria-invalid": Boolean(error),
						onChange: (e) => {
							setName(e.target.value);
							onEdit?.();
						},
						onKeyDown: (e) => {
							if (e.key === "Enter") {
								e.preventDefault();
								handleConfirm();
							}
						},
						disabled: pending,
						className: "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
					}),
					error && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "text-sm text-red-600",
						children: error
					})
				]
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
// src/components/admin/TestCaseDetail/EditorTab/test-case-zod-schema.ts
var modelSelection = z.object({
	provider: z.enum(EvalProviderENUM),
	modelId: z.string().min(1).max(200)
});
var attachmentRefSchema = z.object({
	id: z.string().uuid(),
	sha256: z.string().min(1),
	mimeType: z.enum([
		"image/jpeg",
		"image/png",
		"image/webp"
	]),
	filename: z.string().max(255).optional()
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
/** What was typed as expected JSON and is none. It is the value of the field, so no save can take it for JSON. */
var InvalidJson = class {
	text;
	constructor(text) {
		this.text = text;
	}
};
var MAX_EXPECTED_TEXT = 5e4;
var MAX_EVAL_PROMPT = 2e4;
var testCaseEditObject = z.object({
	name: z.string().min(1, "validation.nameRequired").max(200),
	description: z.string().max(2e3, "validation.descriptionTooLong").nullable().default(null),
	systemPrompt: z.string().min(1, "validation.systemPromptRequired").max(2e4),
	userPrompt: z.string().min(1, "validation.userPromptRequired").max(2e4),
	inputData: z.string().max(5e4, "validation.inputDataTooLong").default(""),
	evalType: z.enum(EvalTypeENUM),
	outputFormat: z.enum(EvalOutputFormatENUM).nullable().default(null),
	outputSchema: z.unknown().nullable().default(null),
	outputSample: z.string().max(5e4).nullable().default(null),
	outputEnforcement: z.enum(EvalOutputEnforcementENUM).default(EvalOutputEnforcementENUM.NONE),
	judgeModelProvider: z.enum(EvalProviderENUM).nullable().default(null),
	judgeModelId: z.string().max(200).nullable().default(null),
	scheduleEnabled: z.boolean().default(false),
	scheduleCron: z.string().max(100).nullable().default(null),
	webhookEnabled: z.boolean().default(false),
	expectedJson: z.unknown().nullable().default(null),
	expectedText: z.string().nullable().default(null),
	evalPrompt: z.string().nullable().default(null),
	models: z.array(modelSelection).min(1, "validation.modelsRequired"),
	tags: z.array(z.string()).default([]),
	attachments: z.array(attachmentRefSchema).max(5, "validation.attachmentsTooMany").default([]),
	enabled: z.boolean().default(true)
});
new Set(Object.keys(testCaseEditObject.shape));
var testCaseEditSchema = testCaseEditObject.superRefine((data, ctx) => {
	const checkLength = (field, maximum) => {
		const input = data[field];
		if (input && input.length > maximum) ctx.addIssue({
			code: "too_big",
			origin: "string",
			maximum,
			inclusive: true,
			path: [field],
			input
		});
	};
	if (data.evalType === EvalTypeENUM.TEXT_CLOSE) checkLength("expectedText", MAX_EXPECTED_TEXT);
	if (evalTypeShowsEvalPrompt(data.evalType)) checkLength("evalPrompt", MAX_EVAL_PROMPT);
	const effectiveFormat = data.outputFormat ?? (TEXT_EVAL_TYPES.has(data.evalType) ? EvalOutputFormatENUM.TEXT : EvalOutputFormatENUM.JSON);
	if (data.outputSchema instanceof InvalidJson) ctx.addIssue({
		code: "custom",
		path: ["outputSchema"],
		message: "validation.invalidJson"
	});
	else if (data.outputSchema !== null && data.outputSchema !== void 0 && (typeof data.outputSchema !== "object" || Array.isArray(data.outputSchema))) ctx.addIssue({
		code: "custom",
		path: ["outputSchema"],
		message: "validation.outputSchemaObject"
	});
	if (data.outputEnforcement === EvalOutputEnforcementENUM.NATIVE) {
		if (effectiveFormat !== EvalOutputFormatENUM.JSON || data.outputSchema === null || data.outputSchema === void 0 || data.outputSchema instanceof InvalidJson) ctx.addIssue({
			code: "custom",
			path: ["outputSchema"],
			message: "validation.outputSchemaRequiredForNative"
		});
	}
	const hasJudgeProvider = data.judgeModelProvider !== null && data.judgeModelProvider !== void 0;
	const hasJudgeModel = Boolean(data.judgeModelId && data.judgeModelId.trim().length > 0);
	if (hasJudgeProvider && !hasJudgeModel) ctx.addIssue({
		code: "custom",
		path: ["judgeModelId"],
		message: "validation.judgeModelRequired"
	});
	else if (!hasJudgeProvider && hasJudgeModel) ctx.addIssue({
		code: "custom",
		path: ["judgeModelProvider"],
		message: "validation.judgeProviderRequired"
	});
	const trimmedCron = data.scheduleCron?.trim() ?? "";
	if (data.scheduleEnabled && !trimmedCron) ctx.addIssue({
		code: "custom",
		path: ["scheduleCron"],
		message: "validation.scheduleCronRequired"
	});
	else if (trimmedCron && trimmedCron.split(/\s+/).length !== 5) ctx.addIssue({
		code: "custom",
		path: ["scheduleCron"],
		message: "validation.scheduleCronInvalid"
	});
	if (TEXT_EVAL_TYPES.has(data.evalType)) {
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
	if (data.expectedJson instanceof InvalidJson) ctx.addIssue({
		code: "custom",
		path: ["expectedJson"],
		message: "validation.invalidJson"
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
// src/components/admin/TestCaseDetail/EditorTab/EvalTypePicker.tsx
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
// src/components/shared/FieldError.tsx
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
// src/components/shared/translateFieldError.ts
/** Translate an RHF error message (which may be an i18n key OR a raw server
*  string) for display; returns undefined when there's no message. Lives in its
*  own module (not FieldError.tsx) so the react-refresh component-file rule
*  stays happy — that file may only export components. */
function translateFieldError(t, message) {
	return message ? t(message, { defaultValue: message }) : void 0;
}
// src/components/admin/TestCaseDetail/EditorTab/ExpectedJsonField.tsx
function ExpectedJsonField({ control, errors, evalType, disabled }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const isTextEval = evalTypeIsTextEval(evalType);
	const message = useWatch({
		control,
		name: "expectedJson"
	}) instanceof InvalidJson ? "validation.invalidJson" : errors.expectedJson?.message;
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
						onChange: (value) => field.onChange({ target: { value } }),
						disabled
					})
				})
			}),
			!isTextEval && /* @__PURE__ */ jsx(FieldError, { message: translateFieldError(t, message) })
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
function ExpectedJsonEditor({ value, onChange, disabled }) {
	const toEditorString = (v) => v === null || v === void 0 ? "" : v instanceof InvalidJson ? v.text : JSON.stringify(v, null, 2);
	const toSignature = (v) => v === null || v === void 0 ? "" : v instanceof InvalidJson ? `x:${v.text}` : `j:${JSON.stringify(v)}`;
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
			let next = null;
			if (v.trim()) try {
				next = JSON.parse(v);
			} catch {
				next = new InvalidJson(v);
			}
			setLastSyncSig(toSignature(next));
			onChange(next);
		},
		height: "200px",
		readOnly: disabled
	});
}
// src/components/admin/TestCaseDetail/EditorTab/ExpectedTextField.tsx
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
// src/components/admin/TestCaseDetail/EditorTab/inferJsonSchema.ts
function inferNode(value) {
	if (value === null) return { type: "null" };
	if (typeof value === "boolean") return { type: "boolean" };
	if (typeof value === "number") return { type: Number.isInteger(value) ? "integer" : "number" };
	if (typeof value === "string") return { type: "string" };
	if (Array.isArray(value)) {
		if (value.length === 0) return { type: "array" };
		return {
			type: "array",
			items: inferNode(value[0])
		};
	}
	if (typeof value === "object") {
		const obj = value;
		const properties = {};
		const required = [];
		for (const [k, v] of Object.entries(obj)) {
			properties[k] = inferNode(v);
			required.push(k);
		}
		return {
			type: "object",
			properties,
			required,
			additionalProperties: false
		};
	}
	return {};
}
/**
* Infers a strict JSON Schema (keys + types only, NO ground-truth literal values)
* from an Expected JSON object so models can be constrained to the right shape
* without leaking the expected answer.
*/
function inferJsonSchema(value) {
	if (value === null || value === void 0 || typeof value !== "object" || Array.isArray(value) || value instanceof InvalidJson) return null;
	return inferNode(value);
}
// src/components/admin/TestCaseDetail/EditorTab/OutputContractSection.tsx
var FORMAT_OPTIONS = [
	EvalOutputFormatENUM.JSON,
	EvalOutputFormatENUM.XML,
	EvalOutputFormatENUM.TEXT
];
var FORMAT_LABEL_KEYS = {
	[EvalOutputFormatENUM.JSON]: "outputContract.formats.JSON",
	[EvalOutputFormatENUM.XML]: "outputContract.formats.XML",
	[EvalOutputFormatENUM.TEXT]: "outputContract.formats.TEXT"
};
var ENFORCEMENT_OPTIONS = [
	EvalOutputEnforcementENUM.NONE,
	EvalOutputEnforcementENUM.PROMPT,
	EvalOutputEnforcementENUM.NATIVE
];
var ENFORCEMENT_LABEL_KEYS = {
	[EvalOutputEnforcementENUM.NONE]: "outputContract.enforcements.NONE",
	[EvalOutputEnforcementENUM.PROMPT]: "outputContract.enforcements.PROMPT",
	[EvalOutputEnforcementENUM.NATIVE]: "outputContract.enforcements.NATIVE"
};
var ENFORCEMENT_HINT_KEYS = {
	[EvalOutputEnforcementENUM.NONE]: "outputContract.enforcementHints.NONE",
	[EvalOutputEnforcementENUM.PROMPT]: "outputContract.enforcementHints.PROMPT",
	[EvalOutputEnforcementENUM.NATIVE]: "outputContract.enforcementHints.NATIVE"
};
function OutputContractSection({ control, register, setValue, errors, evalType, expectedJson, disabled = false }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const isTextEval = evalTypeIsTextEval(evalType);
	const outputFormat = useWatch({
		control,
		name: "outputFormat"
	});
	const outputSchema = useWatch({
		control,
		name: "outputSchema"
	});
	const outputEnforcement = useWatch({
		control,
		name: "outputEnforcement"
	});
	const effectiveFormat = outputFormat ?? (isTextEval ? EvalOutputFormatENUM.TEXT : EvalOutputFormatENUM.JSON);
	const inferredCandidate = inferJsonSchema(expectedJson);
	const canInfer = !disabled && inferredCandidate !== null;
	const schemaErrorMessage = outputSchema instanceof InvalidJson ? "validation.invalidJson" : errors.outputSchema?.message;
	const handleFormatSelect = (next) => {
		setValue("outputFormat", next, {
			shouldValidate: true,
			shouldDirty: true
		});
		if (next !== EvalOutputFormatENUM.JSON && outputEnforcement === EvalOutputEnforcementENUM.NATIVE) setValue("outputEnforcement", EvalOutputEnforcementENUM.PROMPT, {
			shouldValidate: true,
			shouldDirty: true
		});
	};
	const handleInfer = () => {
		if (!inferredCandidate) return;
		setValue("outputSchema", inferredCandidate, {
			shouldValidate: true,
			shouldDirty: true
		});
		if (outputEnforcement === EvalOutputEnforcementENUM.NONE) setValue("outputEnforcement", EvalOutputEnforcementENUM.NATIVE, {
			shouldValidate: true,
			shouldDirty: true
		});
	};
	const samplePlaceholder = effectiveFormat === EvalOutputFormatENUM.XML ? t("outputContract.samplePlaceholderXml") : effectiveFormat === EvalOutputFormatENUM.JSON ? t("outputContract.samplePlaceholderJson") : t("outputContract.samplePlaceholderText");
	return /* @__PURE__ */ jsxs("section", {
		className: "space-y-4 rounded-md border border-gray-200 bg-gray-50/60 p-4",
		"aria-label": t("outputContract.heading"),
		children: [
			/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
				className: "text-sm font-medium text-gray-800",
				children: t("outputContract.heading")
			}), /* @__PURE__ */ jsx("p", {
				className: "mt-0.5 text-xs text-gray-500",
				children: t("outputContract.subheading")
			})] }),
			/* @__PURE__ */ jsxs("div", {
				className: "space-y-1.5",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "block text-xs font-medium text-gray-700",
						children: t("outputContract.formatLabel")
					}),
					/* @__PURE__ */ jsx("div", {
						role: "group",
						"aria-label": t("outputContract.formatLabel"),
						className: "inline-flex rounded-md border border-gray-300 bg-white overflow-hidden text-xs",
						children: FORMAT_OPTIONS.map((fmt) => {
							const isSelected = effectiveFormat === fmt;
							const lockedOut = !isTextEval && fmt !== EvalOutputFormatENUM.JSON;
							return /* @__PURE__ */ jsx("button", {
								type: "button",
								"aria-pressed": isSelected,
								disabled: disabled || lockedOut,
								onClick: () => handleFormatSelect(fmt),
								className: [
									"px-3 py-1.5 font-medium transition-colors border-r last:border-r-0 border-gray-300",
									"focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-500",
									isSelected ? "bg-blue-600 text-white" : "bg-white text-gray-700 hover:bg-gray-50",
									(disabled || lockedOut) && "opacity-50 cursor-not-allowed"
								].filter(Boolean).join(" "),
								children: t(FORMAT_LABEL_KEYS[fmt])
							}, fmt);
						})
					}),
					!isTextEval && /* @__PURE__ */ jsx("p", {
						className: "text-xs text-gray-500",
						children: t("outputContract.jsonLockedHint")
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "space-y-1.5",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "block text-xs font-medium text-gray-700",
						children: t("outputContract.enforcementLabel")
					}),
					/* @__PURE__ */ jsx("div", {
						role: "group",
						"aria-label": t("outputContract.enforcementLabel"),
						className: "inline-flex rounded-md border border-gray-300 bg-white overflow-hidden text-xs",
						children: ENFORCEMENT_OPTIONS.map((mode) => {
							const isSelected = outputEnforcement === mode;
							const nativeUnavailable = mode === EvalOutputEnforcementENUM.NATIVE && effectiveFormat !== EvalOutputFormatENUM.JSON;
							return /* @__PURE__ */ jsx("button", {
								type: "button",
								"aria-pressed": isSelected,
								disabled: disabled || nativeUnavailable,
								onClick: () => setValue("outputEnforcement", mode, {
									shouldValidate: true,
									shouldDirty: true
								}),
								className: [
									"px-3 py-1.5 font-medium transition-colors border-r last:border-r-0 border-gray-300",
									"focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-500",
									isSelected ? "bg-blue-600 text-white" : "bg-white text-gray-700 hover:bg-gray-50",
									(disabled || nativeUnavailable) && "opacity-50 cursor-not-allowed"
								].filter(Boolean).join(" "),
								children: t(ENFORCEMENT_LABEL_KEYS[mode])
							}, mode);
						})
					}),
					/* @__PURE__ */ jsx("p", {
						className: "text-xs text-gray-500",
						children: t(ENFORCEMENT_HINT_KEYS[outputEnforcement])
					})
				]
			}),
			effectiveFormat === EvalOutputFormatENUM.JSON && /* @__PURE__ */ jsxs("div", {
				className: "space-y-1.5",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ jsx("span", {
							className: "block text-xs font-medium text-gray-700",
							children: t("outputContract.schemaLabel")
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							disabled: !canInfer,
							onClick: handleInfer,
							className: "rounded border border-blue-300 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-500",
							children: t("outputContract.inferButton")
						})]
					}),
					(outputEnforcement !== EvalOutputEnforcementENUM.NONE || outputSchema !== null && outputSchema !== void 0) && /* @__PURE__ */ jsx("div", {
						role: "group",
						"aria-label": t("outputContract.schemaLabel"),
						children: /* @__PURE__ */ jsx(Controller, {
							name: "outputSchema",
							control,
							render: ({ field }) => /* @__PURE__ */ jsx(OutputSchemaEditor, {
								value: field.value,
								onChange: (value) => field.onChange({ target: { value } }),
								disabled
							})
						})
					}),
					/* @__PURE__ */ jsx("p", {
						className: "text-xs text-gray-500",
						children: t("outputContract.schemaHint")
					}),
					/* @__PURE__ */ jsx(FieldError, { message: translateFieldError(t, schemaErrorMessage) })
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "space-y-1",
				children: [
					/* @__PURE__ */ jsx("label", {
						htmlFor: "outputSample",
						className: "block text-xs font-medium text-gray-700",
						children: t("outputContract.sampleLabel")
					}),
					/* @__PURE__ */ jsx("textarea", {
						id: "outputSample",
						rows: 4,
						disabled,
						placeholder: samplePlaceholder,
						className: "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500",
						...register("outputSample")
					}),
					/* @__PURE__ */ jsx("p", {
						className: "text-xs text-gray-500",
						children: t("outputContract.sampleHint")
					}),
					/* @__PURE__ */ jsx(FieldError, { message: translateFieldError(t, errors.outputSample?.message) })
				]
			})
		]
	});
}
function OutputSchemaEditor({ value, onChange, disabled }) {
	const toEditorString = (v) => v === null || v === void 0 ? "" : v instanceof InvalidJson ? v.text : JSON.stringify(v, null, 2);
	const toSignature = (v) => v === null || v === void 0 ? "" : v instanceof InvalidJson ? `x:${v.text}` : `j:${JSON.stringify(v)}`;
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
			let next = null;
			if (v.trim()) try {
				next = JSON.parse(v);
			} catch {
				next = new InvalidJson(v);
			}
			setLastSyncSig(toSignature(next));
			onChange(next);
		},
		height: "180px",
		readOnly: disabled
	});
}
// src/components/admin/TestCaseDetail/EditorTab/TriggersSection.tsx
var CRON_PRESETS = [
	{
		labelKey: "editor.triggers.presets.hourly",
		value: "0 * * * *"
	},
	{
		labelKey: "editor.triggers.presets.every6h",
		value: "0 */6 * * *"
	},
	{
		labelKey: "editor.triggers.presets.daily",
		value: "0 6 * * *"
	},
	{
		labelKey: "editor.triggers.presets.weekly",
		value: "0 6 * * 1"
	}
];
function TriggersSection({ control, register, setValue, errors, testCaseId, hasWebhookToken, nextScheduledRunAt, disabled = false }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const scheduleEnabled = useWatch({
		control,
		name: "scheduleEnabled"
	});
	const webhookEnabled = useWatch({
		control,
		name: "webhookEnabled"
	});
	const enabled = useWatch({
		control,
		name: "enabled"
	});
	const rotateMutation = useRotateWebhookToken();
	const revokeMutation = useRevokeWebhookToken();
	const [revealed, setRevealed] = useState(null);
	const [tokenError, setTokenError] = useState(null);
	const [copied, setCopied] = useState(false);
	const tokenExists = hasWebhookToken || revealed !== null;
	const handleGenerate = async () => {
		if (!testCaseId) return;
		setTokenError(null);
		setCopied(false);
		try {
			const res = await rotateMutation.mutateAsync(testCaseId);
			setRevealed(res);
			setValue("webhookEnabled", true, { shouldDirty: false });
		} catch (err) {
			setTokenError(parseEvalSvcError(err).message);
		}
	};
	const handleRevoke = async () => {
		if (!testCaseId) return;
		setTokenError(null);
		setCopied(false);
		try {
			await revokeMutation.mutateAsync(testCaseId);
			setRevealed(null);
			setValue("webhookEnabled", false, { shouldDirty: false });
		} catch (err) {
			setTokenError(parseEvalSvcError(err).message);
		}
	};
	const curlSnippet = revealed ? `curl -X POST "<eval-svc-url>${revealed.webhookPath}" \\\n  -H "X-Eval-Webhook-Token: ${revealed.token}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"triggeredBy":"ci"}'` : "";
	const handleCopy = async () => {
		if (!curlSnippet) return;
		try {
			await navigator.clipboard.writeText(curlSnippet);
			setCopied(true);
		} catch {
			setCopied(false);
		}
	};
	return /* @__PURE__ */ jsxs("section", {
		className: "space-y-4 rounded-md border border-gray-200 bg-gray-50/50 p-4",
		"aria-label": t("editor.triggers.heading"),
		children: [
			/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
				className: "text-sm font-medium text-gray-800",
				children: t("editor.triggers.heading")
			}), /* @__PURE__ */ jsx("p", {
				className: "mt-0.5 text-xs text-gray-500",
				children: t("editor.triggers.subheading")
			})] }),
			/* @__PURE__ */ jsxs("div", {
				className: "space-y-2",
				children: [/* @__PURE__ */ jsxs("label", {
					className: "flex items-center gap-2 text-sm text-gray-700",
					children: [/* @__PURE__ */ jsx("input", {
						type: "checkbox",
						disabled,
						className: "h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500",
						...register("scheduleEnabled")
					}), /* @__PURE__ */ jsx("span", { children: t("editor.triggers.scheduleToggle") })]
				}), scheduleEnabled && /* @__PURE__ */ jsxs("div", {
					className: "space-y-2 pl-6",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "flex flex-wrap gap-1.5",
							children: CRON_PRESETS.map((preset) => /* @__PURE__ */ jsx("button", {
								type: "button",
								disabled,
								onClick: () => setValue("scheduleCron", preset.value, {
									shouldValidate: true,
									shouldDirty: true
								}),
								className: "cursor-pointer rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-700 hover:border-blue-400 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50",
								children: t(preset.labelKey)
							}, preset.value))
						}),
						/* @__PURE__ */ jsxs("label", {
							className: "block",
							children: [/* @__PURE__ */ jsx("span", {
								className: "mb-1 block text-xs font-medium text-gray-600",
								children: t("editor.triggers.cronLabel")
							}), /* @__PURE__ */ jsx("input", {
								type: "text",
								disabled,
								placeholder: t("editor.triggers.cronPlaceholder"),
								className: "block w-full max-w-xs rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500",
								...register("scheduleCron")
							})]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "text-xs text-gray-500",
							children: t("editor.triggers.cronHint")
						}),
						/* @__PURE__ */ jsx(FieldError, { message: translateFieldError(t, errors.scheduleCron?.message) }),
						nextScheduledRunAt && /* @__PURE__ */ jsx("p", {
							className: "text-xs text-gray-600",
							children: t("editor.triggers.nextRun", { time: new Date(nextScheduledRunAt).toLocaleString() })
						}),
						!enabled && /* @__PURE__ */ jsx("p", {
							className: "text-xs text-amber-700",
							children: t("editor.triggers.disabledWarning")
						})
					]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "space-y-2 border-t border-gray-200 pt-3",
				children: [/* @__PURE__ */ jsxs("label", {
					className: "flex items-center gap-2 text-sm text-gray-700",
					children: [/* @__PURE__ */ jsx("input", {
						type: "checkbox",
						disabled,
						className: "h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500",
						...register("webhookEnabled")
					}), /* @__PURE__ */ jsx("span", { children: t("editor.triggers.webhookToggle") })]
				}), webhookEnabled && /* @__PURE__ */ jsx("div", {
					className: "space-y-2 pl-6",
					children: !testCaseId ? /* @__PURE__ */ jsx("p", {
						className: "text-xs text-gray-500",
						children: t("editor.triggers.webhookSaveFirst")
					}) : /* @__PURE__ */ jsxs(Fragment, { children: [
						/* @__PURE__ */ jsxs("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ jsx("span", {
									className: "text-xs text-gray-600",
									children: tokenExists ? t("editor.triggers.webhookTokenConfigured") : t("editor.triggers.webhookTokenMissing")
								}),
								/* @__PURE__ */ jsx("button", {
									type: "button",
									disabled: disabled || rotateMutation.isPending,
									onClick: () => void handleGenerate(),
									className: "cursor-pointer rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50",
									children: rotateMutation.isPending ? t("editor.triggers.working") : tokenExists ? t("editor.triggers.rotateToken") : t("editor.triggers.generateToken")
								}),
								tokenExists && /* @__PURE__ */ jsx("button", {
									type: "button",
									disabled: disabled || revokeMutation.isPending,
									onClick: () => void handleRevoke(),
									className: "cursor-pointer rounded px-2.5 py-1 text-xs text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50",
									children: t("editor.triggers.revokeToken")
								})
							]
						}),
						tokenError && /* @__PURE__ */ jsx("p", {
							className: "text-xs text-red-600",
							role: "alert",
							children: tokenError
						}),
						revealed && /* @__PURE__ */ jsxs("div", {
							className: "space-y-2 rounded-md border border-green-200 bg-green-50 p-3",
							children: [
								/* @__PURE__ */ jsx("p", {
									className: "text-xs font-medium text-green-800",
									children: t("editor.triggers.oneTimeNotice")
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ jsx("span", {
										className: "text-xs font-medium text-gray-700",
										children: t("editor.triggers.curlLabel")
									}), /* @__PURE__ */ jsx("button", {
										type: "button",
										onClick: () => void handleCopy(),
										className: "cursor-pointer rounded border border-green-300 bg-white px-2 py-0.5 text-xs text-green-800 hover:bg-green-100",
										children: copied ? t("editor.triggers.copied") : t("editor.triggers.copy")
									})]
								}),
								/* @__PURE__ */ jsx("pre", {
									className: "overflow-x-auto rounded border border-green-200 bg-white p-2 text-xs font-mono text-gray-800",
									children: curlSnippet
								})
							]
						})
					] })
				})]
			})
		]
	});
}
// src/components/admin/TestCaseDetail/EditorTab/AdvancedJudgeSection.tsx
var PROVIDERS$1 = [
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
var CUSTOM_MODEL_SENTINEL$1 = "__custom__";
function AdvancedJudgeSection({ control, setValue, errors, evalType, disabled = false }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const { data: settings } = useEvalSettings();
	const { data: catalog } = useCatalogModels();
	const judgeModelProvider = useWatch({
		control,
		name: "judgeModelProvider"
	});
	const judgeModelId = useWatch({
		control,
		name: "judgeModelId"
	});
	const hasOverride = judgeModelProvider !== null && judgeModelProvider !== void 0 || Boolean(judgeModelId && judgeModelId.trim().length > 0);
	const [expanded, setExpanded] = useState(hasOverride);
	const [sawOverride, setSawOverride] = useState(hasOverride);
	const [useCustomModel, setUseCustomModel] = useState(false);
	if (hasOverride && !sawOverride) {
		setSawOverride(true);
		setExpanded(true);
	} else if (!hasOverride && sawOverride) setSawOverride(false);
	const activeProvider = judgeModelProvider ?? settings?.judgeModelProvider ?? EvalProviderENUM.ANTHROPIC;
	const activeModelId = judgeModelId ?? "";
	const providerModels = catalog?.providers.find((p) => p.provider === activeProvider)?.models ?? [];
	const showModelDropdown = providerModels.length > 0 && !useCustomModel;
	const modelInList = providerModels.some((m) => m.modelId === activeModelId);
	const handleToggleOverride = (checked) => {
		if (!checked) {
			setUseCustomModel(false);
			setValue("judgeModelProvider", null, {
				shouldValidate: true,
				shouldDirty: true
			});
			setValue("judgeModelId", null, {
				shouldValidate: true,
				shouldDirty: true
			});
			return;
		}
		const defaultProvider = settings?.judgeModelProvider ?? EvalProviderENUM.ANTHROPIC;
		const defaultProviderModels = catalog?.providers.find((p) => p.provider === defaultProvider)?.models ?? [];
		const initialModel = settings?.judgeModelId || defaultProviderModels[0]?.modelId || "";
		setUseCustomModel(false);
		setValue("judgeModelProvider", defaultProvider, {
			shouldValidate: true,
			shouldDirty: true
		});
		setValue("judgeModelId", initialModel, {
			shouldValidate: true,
			shouldDirty: true
		});
	};
	const handleProviderChange = (nextProvider) => {
		setUseCustomModel(false);
		setValue("judgeModelProvider", nextProvider, {
			shouldValidate: true,
			shouldDirty: true
		});
		const nextModels = catalog?.providers.find((p) => p.provider === nextProvider)?.models ?? [];
		if (nextModels.length > 0 && !nextModels.some((m) => m.modelId === activeModelId)) setValue("judgeModelId", nextModels[0].modelId, {
			shouldValidate: true,
			shouldDirty: true
		});
	};
	const defaultJudgeSummary = settings ? t("editor.advanced.useDefaultWithModel", {
		provider: settings.judgeModelProvider,
		modelId: settings.judgeModelId
	}) : t("editor.advanced.useDefault");
	return /* @__PURE__ */ jsxs("section", {
		className: "rounded-md border border-gray-200 bg-gray-50/50",
		children: [/* @__PURE__ */ jsx("button", {
			type: "button",
			"aria-expanded": expanded,
			onClick: () => setExpanded((prev) => !prev),
			className: "flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-500",
			children: /* @__PURE__ */ jsxs("span", {
				className: "flex items-center gap-2",
				children: [
					/* @__PURE__ */ jsx("span", { children: expanded ? "▾" : "▸" }),
					/* @__PURE__ */ jsx("span", { children: t("editor.advanced.heading") }),
					hasOverride && judgeModelProvider && judgeModelId && /* @__PURE__ */ jsxs("span", {
						className: "rounded-full bg-blue-100 px-2 py-0.5 text-xs font-normal text-blue-700",
						children: [
							judgeModelProvider,
							" / ",
							judgeModelId
						]
					})
				]
			})
		}), expanded && /* @__PURE__ */ jsxs("div", {
			className: "space-y-4 border-t border-gray-200 px-4 py-4",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "space-y-2",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "block text-xs font-medium text-gray-700",
						children: t("editor.advanced.judgeOverrideLabel")
					}),
					/* @__PURE__ */ jsxs("label", {
						className: "flex items-center gap-2 text-sm text-gray-700",
						children: [/* @__PURE__ */ jsx("input", {
							type: "checkbox",
							checked: hasOverride,
							disabled,
							onChange: (e) => handleToggleOverride(e.target.checked),
							className: "h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
						}), /* @__PURE__ */ jsx("span", { children: t("editor.advanced.useOverride") })]
					}),
					!hasOverride && /* @__PURE__ */ jsx("p", {
						className: "text-xs text-gray-500",
						children: defaultJudgeSummary
					}),
					evalTypeIsProgrammaticOnly(evalType) && /* @__PURE__ */ jsx("p", {
						className: "text-xs text-gray-500",
						children: t("editor.advanced.programmaticNote")
					})
				]
			}), hasOverride && /* @__PURE__ */ jsxs("div", {
				className: "space-y-3",
				children: [/* @__PURE__ */ jsxs("label", {
					className: "block",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "mb-1 block text-xs font-medium text-gray-600",
							children: t("settings.judgeProviderLabel")
						}),
						/* @__PURE__ */ jsx("select", {
							value: activeProvider,
							disabled,
							onChange: (e) => handleProviderChange(e.target.value),
							className: "block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-500",
							children: PROVIDERS$1.map((p) => /* @__PURE__ */ jsx("option", {
								value: p.value,
								children: t(p.labelKey)
							}, p.value))
						}),
						/* @__PURE__ */ jsx(FieldError, { message: translateFieldError(t, errors.judgeModelProvider?.message) })
					]
				}), /* @__PURE__ */ jsxs("label", {
					className: "block",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "mb-1 block text-xs font-medium text-gray-600",
							children: t("settings.judgeModelLabel")
						}),
						showModelDropdown ? /* @__PURE__ */ jsxs("select", {
							value: activeModelId,
							disabled,
							onChange: (e) => {
								if (e.target.value === CUSTOM_MODEL_SENTINEL$1) setUseCustomModel(true);
								else setValue("judgeModelId", e.target.value, {
									shouldValidate: true,
									shouldDirty: true
								});
							},
							className: "block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500",
							children: [
								activeModelId && !modelInList && /* @__PURE__ */ jsx("option", {
									value: activeModelId,
									children: activeModelId
								}),
								providerModels.map((m) => /* @__PURE__ */ jsx("option", {
									value: m.modelId,
									children: m.label && m.label !== m.modelId ? `${m.label} (${m.modelId})` : m.modelId
								}, m.modelId)),
								/* @__PURE__ */ jsx("option", {
									value: CUSTOM_MODEL_SENTINEL$1,
									children: t("settings.judgeModelCustomOption")
								})
							]
						}) : /* @__PURE__ */ jsxs("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ jsx("input", {
								type: "text",
								value: activeModelId,
								disabled,
								onChange: (e) => setValue("judgeModelId", e.target.value, {
									shouldValidate: true,
									shouldDirty: true
								}),
								placeholder: t("settings.judgeModelPlaceholder"),
								className: "block flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
							}), providerModels.length > 0 && /* @__PURE__ */ jsx("button", {
								type: "button",
								disabled,
								onClick: () => {
									setUseCustomModel(false);
									if (!activeModelId.trim()) setValue("judgeModelId", providerModels[0].modelId, {
										shouldValidate: true,
										shouldDirty: true
									});
								},
								className: "cursor-pointer whitespace-nowrap rounded border border-gray-300 bg-white px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-500",
								children: t("settings.judgeModelUseDropdown")
							})]
						}),
						/* @__PURE__ */ jsx(FieldError, { message: translateFieldError(t, errors.judgeModelId?.message) })
					]
				})]
			})]
		})]
	});
}
// src/components/admin/TestCaseDetail/EditorTab/EvalPromptField.tsx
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
// src/components/admin/TestCaseDetail/EditorTab/ModelsPicker.tsx
function isModelSelected(models, provider, modelId) {
	return models.some((m) => m.provider === provider && m.modelId === modelId);
}
function ModelsPicker({ value, onChange, error, disabled }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const { data: catalog, isLoading, isError, refetch } = useCatalogModels();
	const refreshOllama = useRefreshOllamaModels();
	const [open, setOpen] = useState(false);
	const [menuLayout, setMenuLayout] = useState({
		placement: "bottom",
		maxHeight: 320
	});
	const dropdownRef = useRef(null);
	const triggerRef = useRef(null);
	const providerLabelOf = (provider) => t(`modelsPicker.providerLabels.${provider}`, { defaultValue: provider });
	const computeMenuLayout = useCallback(() => {
		const rect = triggerRef.current?.getBoundingClientRect();
		if (!rect) return;
		const VIEWPORT_MARGIN = 16;
		const MAX_HEIGHT = 320;
		const MIN_HEIGHT = 120;
		const spaceBelow = Math.max(0, window.innerHeight - rect.bottom - VIEWPORT_MARGIN);
		const spaceAbove = Math.max(0, rect.top - VIEWPORT_MARGIN);
		const placement = spaceBelow < 240 && spaceAbove > spaceBelow ? "top" : "bottom";
		setMenuLayout({
			placement,
			maxHeight: Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Math.floor(placement === "top" ? spaceAbove : spaceBelow)))
		});
	}, []);
	useEffect(() => {
		if (!open) return;
		computeMenuLayout();
		const handleReposition = () => computeMenuLayout();
		window.addEventListener("resize", handleReposition);
		window.addEventListener("scroll", handleReposition, true);
		return () => {
			window.removeEventListener("resize", handleReposition);
			window.removeEventListener("scroll", handleReposition, true);
		};
	}, [open, computeMenuLayout]);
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
					onClick: () => {
						if (!open) computeMenuLayout();
						setOpen((o) => !o);
					},
					"aria-haspopup": "listbox",
					"aria-expanded": open,
					className: "inline-flex items-center gap-1 rounded-md border border-dashed border-gray-400 px-3 py-1.5 text-sm text-gray-600 hover:border-blue-400 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-500",
					children: t("modelsPicker.addModel")
				}), open && /* @__PURE__ */ jsxs("div", {
					role: "listbox",
					"aria-label": t("modelsPicker.selectModelAria"),
					style: { maxHeight: `${menuLayout.maxHeight}px` },
					className: ["absolute left-0 z-50 w-72 overflow-y-auto rounded-md border border-gray-200 bg-white shadow-lg", menuLayout.placement === "top" ? "bottom-full mb-1" : "top-full mt-1"].join(" "),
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
							return /* @__PURE__ */ jsxs("div", { children: [
								/* @__PURE__ */ jsxs("div", {
									className: ["flex items-center justify-between gap-2 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider", isConfigured ? "text-gray-500 bg-gray-50" : "text-gray-300 bg-gray-50"].join(" "),
									children: [/* @__PURE__ */ jsxs("span", { children: [providerLabel, !isConfigured && /* @__PURE__ */ jsxs("span", {
										className: "ml-1 normal-case font-normal tracking-normal text-gray-300",
										children: ["— ", t("modelsPicker.unconfigured")]
									})] }), providerEntry.provider === EvalProviderENUM.OLLAMA && isConfigured && /* @__PURE__ */ jsxs("button", {
										type: "button",
										onClick: () => refreshOllama.mutate(),
										disabled: refreshOllama.isPending,
										"aria-label": t("modelsPicker.refreshOllamaAria"),
										className: "normal-case font-normal tracking-normal text-blue-600 hover:text-blue-800 disabled:opacity-50 cursor-pointer focus-visible:outline-1 focus-visible:outline-blue-500",
										children: [
											"↻",
											" ",
											refreshOllama.isPending ? t("modelsPicker.refreshingOllama") : t("modelsPicker.refreshOllama")
										]
									})]
								}),
								providerEntry.provider === EvalProviderENUM.OLLAMA && isConfigured && providerEntry.models.length === 0 && /* @__PURE__ */ jsx("div", {
									className: "px-4 py-2 text-xs text-gray-400",
									children: t("modelsPicker.noOllamaModels")
								}),
								providerEntry.models.map((model) => {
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
								})
							] }, providerEntry.provider);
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
// src/components/admin/TestCaseDetail/EditorTab/InputDataField.tsx
function InputDataField({ value, onChange, error, disabled }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const [mode, setMode] = useState("text");
	return /* @__PURE__ */ jsxs("div", {
		className: "space-y-1",
		children: [
			/* @__PURE__ */ jsxs("div", {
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
			}),
			mode === "json" ? /* @__PURE__ */ jsx("div", {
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
				"aria-invalid": Boolean(error),
				disabled,
				placeholder: t("inputData.placeholder"),
				value,
				onChange: (e) => onChange(e.target.value),
				className: [
					"w-full rounded-md border border-gray-300 px-3 py-2 text-sm",
					"focus:outline-none focus:ring-2 focus:ring-blue-500",
					disabled && "bg-gray-50 opacity-60 cursor-not-allowed"
				].filter(Boolean).join(" ")
			}),
			/* @__PURE__ */ jsx(FieldError, { message: error })
		]
	});
}
// src/components/admin/TestCaseDetail/EditorTab/AttachmentsField.tsx
var ALLOWED_MIME_TYPES = /* @__PURE__ */ new Set([
	"image/jpeg",
	"image/png",
	"image/webp"
]);
var MAX_ATTACHMENTS = 5;
function AttachmentsField({ value, onChange, error, disabled = false }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const fileInputRef = useRef(null);
	const latestValueRef = useRef(value);
	useEffect(() => {
		latestValueRef.current = value;
	}, [value]);
	const uploadMutation = useUploadAttachment();
	const [uploadError, setUploadError] = useState(null);
	const atLimit = value.length >= MAX_ATTACHMENTS;
	const isBusy = disabled || uploadMutation.isPending;
	const handleFiles = async (e) => {
		const files = Array.from(e.target.files ?? []);
		e.target.value = "";
		if (files.length === 0) return;
		setUploadError(null);
		const added = [];
		const seenIds = new Set(latestValueRef.current.map((a) => a.id));
		for (const file of files) {
			if (!ALLOWED_MIME_TYPES.has(file.type)) {
				setUploadError(t("editor.attachments.errors.unsupportedType"));
				continue;
			}
			if (latestValueRef.current.length + added.length >= MAX_ATTACHMENTS) {
				setUploadError(t("validation.attachmentsTooMany"));
				break;
			}
			try {
				const meta = await uploadMutation.mutateAsync(file);
				if (!seenIds.has(meta.id)) {
					seenIds.add(meta.id);
					added.push({
						id: meta.id,
						sha256: meta.sha256,
						mimeType: meta.mimeType,
						filename: meta.filename ?? file.name
					});
				}
			} catch (err) {
				const parsed = parseEvalSvcError(err);
				setUploadError(parsed.message || t("editor.attachments.errors.uploadFailed"));
			}
		}
		if (added.length > 0) {
			const current = latestValueRef.current;
			const currentIds = new Set(current.map((a) => a.id));
			onChange([...current, ...added.filter((a) => !currentIds.has(a.id))]);
		}
	};
	const handleRemove = (id) => {
		setUploadError(null);
		onChange(value.filter((a) => a.id !== id));
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "space-y-2",
		"data-testid": "attachments-field",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "flex items-center justify-between",
				children: [/* @__PURE__ */ jsx("label", {
					className: "block text-sm font-medium text-gray-700",
					children: t("editor.attachments.label")
				}), /* @__PURE__ */ jsxs("div", {
					className: "flex items-center gap-2",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "text-xs text-gray-500",
							children: t("editor.attachments.count", {
								count: value.length,
								max: MAX_ATTACHMENTS
							})
						}),
						/* @__PURE__ */ jsx("input", {
							ref: fileInputRef,
							type: "file",
							accept: "image/jpeg,image/png,image/webp",
							multiple: true,
							className: "sr-only",
							disabled: isBusy || atLimit,
							"aria-label": t("editor.attachments.inputAria"),
							onChange: (e) => void handleFiles(e)
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							disabled: isBusy || atLimit,
							onClick: () => fileInputRef.current?.click(),
							className: "rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50",
							children: uploadMutation.isPending ? t("editor.attachments.uploading") : t("editor.attachments.addButton")
						})
					]
				})]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "text-xs text-gray-500",
				children: t("editor.attachments.hint")
			}),
			value.length > 0 && /* @__PURE__ */ jsx("ul", {
				className: "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5",
				children: value.map((att) => /* @__PURE__ */ jsxs("li", {
					className: "group relative flex flex-col overflow-hidden rounded-md border border-gray-200 bg-gray-50",
					children: [/* @__PURE__ */ jsx(AttachmentThumbnail, { attachment: att }), /* @__PURE__ */ jsxs("div", {
						className: "flex items-center justify-between gap-1 px-2 py-1",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ jsx("p", {
								className: "truncate text-[11px] font-medium text-gray-700",
								title: att.filename ?? att.id,
								children: att.filename ?? att.id.slice(0, 8)
							}), /* @__PURE__ */ jsx("p", {
								className: "text-[10px] uppercase text-gray-400",
								children: att.mimeType.replace("image/", "")
							})]
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							disabled,
							onClick: () => handleRemove(att.id),
							"aria-label": t("editor.attachments.removeAria", { name: att.filename ?? att.id }),
							className: "shrink-0 rounded px-1.5 py-0.5 text-xs text-gray-500 hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-40",
							children: "×"
						})]
					})]
				}, att.id))
			}),
			/* @__PURE__ */ jsx(FieldError, { message: uploadError ?? error })
		]
	});
}
function AttachmentThumbnail({ attachment }) {
	const { config, http } = useEvalSvc();
	const isCookieMode = config.auth.mode === "cookie";
	const directSrc = `${config.baseURL.replace(/\/+$/, "")}/attachments/${encodeURIComponent(attachment.id)}`;
	const [blobState, setBlobState] = useState(null);
	useEffect(() => {
		if (isCookieMode) return;
		const controller = new AbortController();
		let cancelled = false;
		let objectUrl = null;
		http.get(`/attachments/${encodeURIComponent(attachment.id)}`, {
			responseType: "blob",
			signal: controller.signal
		}).then((res) => {
			if (cancelled) return;
			objectUrl = URL.createObjectURL(res.data);
			setBlobState({
				id: attachment.id,
				url: objectUrl
			});
		}).catch(() => {
			if (!cancelled) setBlobState(null);
		});
		return () => {
			cancelled = true;
			controller.abort();
			if (objectUrl) URL.revokeObjectURL(objectUrl);
		};
	}, [
		attachment.id,
		http,
		isCookieMode
	]);
	const blobSrc = blobState?.id === attachment.id ? blobState.url : null;
	const src = isCookieMode ? directSrc : blobSrc;
	return /* @__PURE__ */ jsx("div", {
		className: "flex h-24 w-full items-center justify-center bg-gray-100",
		children: src ? /* @__PURE__ */ jsx("img", {
			src,
			alt: attachment.filename ?? attachment.id,
			className: "h-full w-full object-cover"
		}) : /* @__PURE__ */ jsx("span", {
			className: "text-[10px] text-gray-400",
			children: "…"
		})
	});
}
// src/components/admin/TestCaseDetail/EditorTab/TestCaseEditor.tsx
var DEFAULT_VALUES = {
	name: "",
	description: null,
	systemPrompt: "",
	userPrompt: "",
	inputData: "",
	evalType: EvalTypeENUM.JSON_REQUIRED_CLOSE,
	outputFormat: null,
	outputSchema: null,
	outputSample: null,
	outputEnforcement: EvalOutputEnforcementENUM.NONE,
	judgeModelProvider: null,
	judgeModelId: null,
	scheduleEnabled: false,
	scheduleCron: null,
	webhookEnabled: false,
	expectedJson: null,
	expectedText: null,
	evalPrompt: null,
	models: [],
	tags: [],
	attachments: [],
	enabled: true
};
/**
* The form fields that render an inline error (a <FieldError>, or ModelsPicker's
* inline error) — the ONLY paths a server field-error can visibly land on via
* setError(). A server error naming anything else (tags / enabled / evalType, or
* an unknown/nested key) has no inline surface, so applyApiError routes it to the
* global banner instead of setError()-ing it into a field nobody displays. Keep this in sync with the FieldError/error props
* rendered in the form below.
*/
var FIELD_ERROR_RENDERED = /* @__PURE__ */ new Set([
	"name",
	"description",
	"inputData",
	"systemPrompt",
	"userPrompt",
	"outputSchema",
	"outputSample",
	"judgeModelProvider",
	"judgeModelId",
	"scheduleCron",
	"expectedJson",
	"expectedText",
	"evalPrompt",
	"models",
	"attachments"
]);
function TestCaseEditor({ testCaseId, mode, onSaveAndRun, onCancel, onCloneSuccess, onDirtyChange }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const [createdId, setCreatedId] = useState(null);
	const effectiveId = testCaseId ?? createdId ?? void 0;
	const isEdit = mode === "edit" && Boolean(testCaseId) || Boolean(createdId);
	const { data: existing, isLoading, isError: existingLoadFailed, refetch: refetchExisting } = useTestCase(testCaseId ?? "");
	const { register, control, handleSubmit, reset, setValue, setError, formState: { errors, isSubmitting, isDirty } } = useForm({
		resolver: zodResolver(testCaseEditSchema),
		defaultValues: DEFAULT_VALUES
	});
	const [tagsText, setTagsText] = useState("");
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
				outputFormat: existing.outputFormat ?? null,
				outputSchema: existing.outputSchema ?? null,
				outputSample: existing.outputSample ?? null,
				outputEnforcement: existing.outputEnforcement ?? EvalOutputEnforcementENUM.NONE,
				judgeModelProvider: existing.judgeModelProvider ?? null,
				judgeModelId: existing.judgeModelId ?? null,
				scheduleEnabled: existing.scheduleEnabled ?? false,
				scheduleCron: existing.scheduleCron ?? null,
				webhookEnabled: existing.webhookEnabled ?? false,
				expectedJson: existing.expectedJson ?? null,
				expectedText: existing.expectedText ?? null,
				evalPrompt: existing.evalPrompt ?? null,
				models: existing.models ?? [],
				tags: existing.tags ?? [],
				attachments: existing.attachments ?? [],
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
	const inputDataValue = useWatch({
		control,
		name: "inputData"
	});
	const attachmentsValue = useWatch({
		control,
		name: "attachments"
	}) ?? [];
	const nameValue = useWatch({
		control,
		name: "name"
	});
	const expectedJson = useWatch({
		control,
		name: "expectedJson"
	});
	const createMutation = useCreateTestCase();
	const updateMutation = useUpdateTestCase();
	const cloneMutation = useCloneTestCase();
	const runMutation = useRerunRun();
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
	/**
	* Form values as an update. null clears a field that is empty, or that the eval
	* type does not use and the form hides: eval-svc leaves an absent field as it
	* is, and then refuses the old value for the new eval type.
	*/
	const toUpdateDto = (data) => {
		const isText = evalTypeIsTextEval(data.evalType);
		const effectiveFormat = data.outputFormat ?? (isText ? EvalOutputFormatENUM.TEXT : EvalOutputFormatENUM.JSON);
		const normalizedSchema = effectiveFormat === EvalOutputFormatENUM.JSON && data.outputSchema && !(data.outputSchema instanceof InvalidJson) ? data.outputSchema : null;
		const normalizedSample = data.outputSample?.trim() ? data.outputSample : null;
		return {
			...data,
			description: data.description?.trim() ? data.description : null,
			outputFormat: effectiveFormat,
			outputSchema: normalizedSchema,
			outputSample: normalizedSample,
			outputEnforcement: data.outputEnforcement,
			judgeModelProvider: data.judgeModelProvider ?? null,
			judgeModelId: data.judgeModelId?.trim() ? data.judgeModelId.trim() : null,
			scheduleEnabled: data.scheduleEnabled,
			scheduleCron: data.scheduleCron?.trim() ? data.scheduleCron.trim() : null,
			webhookEnabled: data.webhookEnabled,
			evalPrompt: evalTypeShowsEvalPrompt(data.evalType) && data.evalPrompt?.trim() ? data.evalPrompt : null,
			expectedJson: isText ? null : data.expectedJson,
			expectedText: data.evalType === EvalTypeENUM.TEXT_CLOSE ? data.expectedText : null,
			attachments: data.attachments ?? []
		};
	};
	/** Form values as a new test case, where an empty field is absent. */
	const toCreateDto = (data) => {
		const dto = toUpdateDto(data);
		return {
			...dto,
			description: dto.description ?? void 0,
			outputFormat: dto.outputFormat ?? void 0,
			outputSchema: dto.outputSchema ?? void 0,
			outputSample: dto.outputSample ?? void 0,
			judgeModelProvider: dto.judgeModelProvider ?? void 0,
			judgeModelId: dto.judgeModelId ?? void 0,
			scheduleCron: dto.scheduleCron ?? void 0,
			evalPrompt: dto.evalPrompt ?? void 0,
			expectedJson: dto.expectedJson ?? void 0,
			expectedText: dto.expectedText ?? void 0
		};
	};
	/** An error that no field shows. Save would do nothing, and not say so. */
	const onInvalid = (invalid) => {
		const isHidden = Object.entries(invalid).some(([field, error]) => !FIELD_ERROR_RENDERED.has(field) || !error?.message);
		setGlobalError(isHidden ? t("editor.errors.invalid") : null);
	};
	const oneAtATime = useOneAtATime();
	const submit = (event, send) => {
		event.preventDefault();
		oneAtATime((done) => void send().finally(done));
	};
	const save = () => handleSubmit(async (data) => {
		setGlobalError(null);
		setSaveState("saving");
		try {
			if (isEdit && effectiveId) await updateMutation.mutateAsync({
				id: effectiveId,
				dto: toUpdateDto(data)
			});
			else {
				const created = await createMutation.mutateAsync(toCreateDto(data));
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
	}, onInvalid)();
	const saveAndRun = () => handleSubmit(async (data) => {
		setGlobalError(null);
		setSaveState("saving");
		if (isEdit && effectiveId) {
			try {
				await updateMutation.mutateAsync({
					id: effectiveId,
					dto: toUpdateDto(data)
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
			created = await createMutation.mutateAsync(toCreateDto(data));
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
	}, onInvalid)();
	const onCloneConfirm = async (clonedName) => {
		if (!effectiveId) return;
		try {
			const cloned = await cloneMutation.mutateAsync({
				id: effectiveId,
				name: clonedName
			});
			setCloneDialogOpen(false);
			onCloneSuccess?.(cloned.id);
		} catch {}
	};
	const cloneError = cloneMutation.isError ? parseEvalSvcError(cloneMutation.error) : null;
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
	const hasInvalidJson = expectedJson instanceof InvalidJson && !evalTypeIsTextEval(evalType);
	return /* @__PURE__ */ jsxs("form", {
		"data-testid": "editor-tab",
		onSubmit: (e) => submit(e, save),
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
				children: [
					/* @__PURE__ */ jsx("label", {
						htmlFor: "description",
						className: "block text-sm font-medium text-gray-700",
						children: t("editor.labels.description")
					}),
					/* @__PURE__ */ jsx("textarea", {
						id: "description",
						rows: 2,
						disabled: isBusy,
						placeholder: t("editor.placeholders.description"),
						className: "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500",
						...register("description")
					}),
					/* @__PURE__ */ jsx(FieldError, { message: translateFieldError(t, errors.description?.message) })
				]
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
						onChange: (next) => {
							field.onChange(next);
							if (!evalTypeIsTextEval(next)) setValue("outputFormat", EvalOutputFormatENUM.JSON, {
								shouldValidate: true,
								shouldDirty: true
							});
						},
						disabled: isBusy
					})
				})]
			}),
			/* @__PURE__ */ jsx(InputDataField, {
				value: inputDataValue,
				onChange: (v) => setValue("inputData", v, {
					shouldValidate: true,
					shouldDirty: true
				}),
				error: translateFieldError(t, errors.inputData?.message),
				disabled: isBusy
			}),
			/* @__PURE__ */ jsx(AttachmentsField, {
				value: attachmentsValue,
				onChange: (next) => setValue("attachments", next, {
					shouldValidate: true,
					shouldDirty: true
				}),
				error: translateFieldError(t, errors.attachments?.message),
				disabled: isBusy
			}),
			/* @__PURE__ */ jsx(ExpectedJsonField, {
				control,
				errors,
				evalType,
				disabled: isBusy
			}),
			/* @__PURE__ */ jsx(ExpectedTextField, {
				register,
				errors,
				evalType,
				disabled: isBusy
			}),
			/* @__PURE__ */ jsx(OutputContractSection, {
				control,
				register,
				setValue,
				errors,
				evalType,
				expectedJson,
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
			/* @__PURE__ */ jsx(TriggersSection, {
				control,
				register,
				setValue,
				errors,
				testCaseId: effectiveId,
				hasWebhookToken: Boolean(existing?.hasWebhookToken),
				nextScheduledRunAt: existing?.nextScheduledRunAt ?? null,
				disabled: isBusy
			}),
			/* @__PURE__ */ jsx(AdvancedJudgeSection, {
				control,
				setValue,
				errors,
				evalType,
				disabled: isBusy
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
						onClick: () => {
							cloneMutation.reset();
							setCloneDialogOpen(true);
						},
						disabled: isBusy || cloneMutation.isPending,
						className: "rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50",
						children: t("editor.buttons.clone")
					}),
					/* @__PURE__ */ jsx("button", {
						type: "submit",
						disabled: isBusy || hasInvalidJson,
						className: "rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50",
						children: t("editor.buttons.save")
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: (e) => submit(e, saveAndRun),
						disabled: isBusy || hasInvalidJson,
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
				onOpenChange: (open) => {
					cloneMutation.reset();
					setCloneDialogOpen(open);
				},
				defaultName: t("cloneDialog.copyOfPrefix", { name: nameValue?.trim() || existing?.name || "" }).trim(),
				pending: cloneMutation.isPending,
				error: cloneError && (cloneError.status !== null && cloneError.status < 500 ? cloneError.message : t("editor.errors.cloneFailed")),
				onEdit: cloneMutation.reset,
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
// src/components/admin/TestCaseDetail/ResultsTab/ProgrammaticDiffView.tsx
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
function buildDiffPathSets(diffPaths) {
	const exact = /* @__PURE__ */ new Set();
	const ancestors = /* @__PURE__ */ new Set();
	for (const p of diffPaths) {
		exact.add(p);
		let dot = p.lastIndexOf(".");
		while (dot > 0) {
			ancestors.add(p.slice(0, dot));
			dot = p.lastIndexOf(".", dot - 1);
		}
	}
	return {
		exact,
		ancestors
	};
}
function lineMatchesDiff(linePath, sets) {
	if (!linePath) return false;
	if (sets.exact.has(linePath) || sets.ancestors.has(linePath)) return true;
	let dot = linePath.lastIndexOf(".");
	while (dot > 0) {
		if (sets.exact.has(linePath.slice(0, dot))) return true;
		dot = linePath.lastIndexOf(".", dot - 1);
	}
	return false;
}
function highlightDiffPaths(json, sets) {
	if (sets.exact.size === 0) return /* @__PURE__ */ jsx(Fragment, { children: json });
	const lines = json.split("\n");
	const linePaths = buildLinePaths(json);
	return /* @__PURE__ */ jsx(Fragment, { children: lines.map((line, i) => {
		const isDiff = lineMatchesDiff(linePaths[i], sets);
		return /* @__PURE__ */ jsxs("span", { children: [isDiff ? /* @__PURE__ */ jsx("span", {
			className: "bg-red-100 text-red-800",
			children: line
		}) : line, i < lines.length - 1 ? "\n" : ""] }, i);
	}) });
}
function ProgrammaticDiffView({ expectedJson, capturedJson, diffSummary }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const paths = diffSummary?.diffPaths;
	const diffSets = useMemo(() => buildDiffPathSets(paths ?? []), [paths]);
	const expectedNode = useMemo(() => highlightDiffPaths(prettyPrint(expectedJson), diffSets), [expectedJson, diffSets]);
	const capturedNode = useMemo(() => highlightDiffPaths(prettyPrint(capturedJson), diffSets), [capturedJson, diffSets]);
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
					children: expectedNode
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
					children: capturedNode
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
				diffSummary.truncated && /* @__PURE__ */ jsx("div", {
					className: "text-gray-500",
					children: t("diff.truncated")
				}),
				!diffSummary.missingKeys.length && !diffSummary.extraKeys.length && !diffSummary.diffPaths.length && /* @__PURE__ */ jsx("div", {
					className: "text-green-600",
					children: t("diff.noDiff")
				})
			]
		}) : null]
	});
}
// src/components/admin/TestCaseDetail/ResultsTab/JudgeVerdictView.tsx
function JudgeVerdictView({ verdict, judgeModel, errorCode }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const isUnavailable = verdict?.unavailable === true || errorCode === EvalErrorCodeENUM.JUDGE_UNAVAILABLE;
	if (verdict === null || verdict === void 0 || isUnavailable) return /* @__PURE__ */ jsx("div", {
		className: "rounded-md border border-gray-200 bg-gray-50 px-4 py-3",
		children: /* @__PURE__ */ jsx("p", {
			className: "text-sm text-gray-400",
			children: isUnavailable ? t("judgeVerdict.judgeUnavailable") : t("judgeVerdict.nullVerdict")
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
// src/components/admin/TestCaseDetail/ResultsTab/runResultsView.helpers.ts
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
	reasoning: z.string().default(""),
	unavailable: z.boolean().optional()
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
// src/format.ts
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
// src/components/admin/TestCaseDetail/ResultsTab/ModelResultRow.tsx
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
// src/components/admin/TestCaseDetail/ResultsTab/RunResultsView.tsx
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
	const sseEnabled = runLoading || run?.status === EvalRunStatusENUM.RUNNING || run?.status === EvalRunStatusENUM.PENDING;
	useRunEventsSse(runId, sseEnabled);
	const rerunRunMutation = useRerunRun();
	const oneAtATime = useOneAtATime();
	const { data: latestRun, isSuccess: latestRunResolved } = useLatestRunForTestCase(testCaseId);
	const latestState = !latestRunResolved ? "unknown" : latestRun?.id === runId ? "latest" : "historical";
	const cells = React.useMemo(() => cellsResp?.items ?? [], [cellsResp?.items]);
	const isFreshRun = run !== void 0 && run.completedCells === 0 && cells.length > 0 && cells.every((c) => c.status === EvalRunCellStatusENUM.PENDING);
	const { expectedJson, evalType } = React.useMemo(() => parseTestCaseSnapshot(run?.testCaseSnapshot), [run?.testCaseSnapshot]);
	const mergedRows = React.useMemo(() => buildMergedRows(testCase?.models ?? null, cells), [testCase?.models, cells]);
	const [rerunError, setRerunError] = React.useState(null);
	const handleRerunAll = () => {
		oneAtATime((done) => {
			setRerunError(null);
			rerunRunMutation.mutate({ testCaseId }, {
				onSuccess: (result) => onRerunAll?.(result.runId),
				onError: (err) => setRerunError(errorToMessage(err, t, "rerunAll")),
				onSettled: done
			});
		});
	};
	if (runLoading) return /* @__PURE__ */ jsx("div", {
		"data-testid": "results-tab",
		children: /* @__PURE__ */ jsx(RunHeaderSkeleton, {})
	});
	if (runFailed && !run) return /* @__PURE__ */ jsx("div", {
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
		children: [
			(runFailed || cellsFailed && cellsResp) && /* @__PURE__ */ jsx(QueryErrorCard, {
				message: t("results.errorRefreshing"),
				onRetry: () => {
					refetchRun();
					refetchCells();
				}
			}),
			/* @__PURE__ */ jsx("div", {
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
			}),
			cellsLoading ? /* @__PURE__ */ jsxs("div", {
				className: "space-y-2",
				children: [/* @__PURE__ */ jsx(CellSkeleton, {}), /* @__PURE__ */ jsx(CellSkeleton, {})]
			}) : cellsFailed && !cellsResp ? /* @__PURE__ */ jsx(QueryErrorCard, {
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
					judgeModel: run.testCaseSnapshot?.judge?.modelId ?? settings?.judgeModelId
				}, row.cell.id) : /* @__PURE__ */ jsx(PlaceholderModelRow, {
					runId,
					provider: row.provider,
					modelId: row.modelId,
					latestState
				}, `pseudo-${row.provider}-${row.modelId}`))
			})
		]
	});
}
function CellResultRow({ runId, cell, expectedJson, evalType, judgeModel }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const rerunMutation = useRerunCell();
	const oneAtATime = useOneAtATime();
	return /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(ModelResultRow, {
		cell,
		expectedJson,
		evalType,
		judgeModel,
		onRerun: () => oneAtATime((done) => rerunMutation.mutate({
			runId,
			cellId: cell.id
		}, { onSettled: done })),
		rerunPending: rerunMutation.isPending,
		rerunError: rerunMutation.isError ? errorToMessage(rerunMutation.error, t, "rerunCell") : null
	}) });
}
function PlaceholderModelRow({ runId, provider, modelId, latestState }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const addCellMutation = useAddCellAndRun();
	const oneAtATime = useOneAtATime();
	const providerLabel = t(`results.providerLabels.${provider}`, { defaultValue: provider });
	const onRun = latestState === "latest" ? () => oneAtATime((done) => addCellMutation.mutate({
		runId,
		provider,
		modelId
	}, { onSettled: done })) : void 0;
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
// node_modules/date-fns/constructFrom.js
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
// node_modules/date-fns/toDate.js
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
// node_modules/date-fns/_lib/defaultOptions.js
var defaultOptions = {};
function getDefaultOptions() {
	return defaultOptions;
}
// node_modules/date-fns/_lib/getTimezoneOffsetInMilliseconds.js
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
// node_modules/date-fns/_lib/normalizeDates.js
function normalizeDates(context, ...dates) {
	const normalize = constructFrom.bind(null, context || dates.find((date) => typeof date === "object"));
	return dates.map(normalize);
}
// node_modules/date-fns/compareAsc.js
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
// node_modules/date-fns/constructNow.js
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
// node_modules/date-fns/differenceInCalendarMonths.js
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
// node_modules/date-fns/_lib/getRoundingMethod.js
function getRoundingMethod(method) {
	return (number) => {
		const result = (method ? Math[method] : Math.trunc)(number);
		return result === 0 ? 0 : result;
	};
}
// node_modules/date-fns/differenceInMilliseconds.js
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
// node_modules/date-fns/endOfDay.js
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
// node_modules/date-fns/endOfMonth.js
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
// node_modules/date-fns/isLastDayOfMonth.js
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
// node_modules/date-fns/differenceInMonths.js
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
// node_modules/date-fns/differenceInSeconds.js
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
// node_modules/date-fns/locale/en-US/_lib/formatDistance.js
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
	if (options?.addSuffix) {
		if (options.comparison && options.comparison > 0) return "in " + result;
		else return result + " ago";
	}
	return result;
};
// node_modules/date-fns/locale/_lib/buildFormatLongFn.js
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
// node_modules/date-fns/locale/en-US/_lib/formatRelative.js
var formatRelativeLocale = {
	lastWeek: "'last' eeee 'at' p",
	yesterday: "'yesterday at' p",
	today: "'today at' p",
	tomorrow: "'tomorrow at' p",
	nextWeek: "eeee 'at' p",
	other: "P"
};
var formatRelative = (token, _date, _baseDate, _options) => formatRelativeLocale[token];
// node_modules/date-fns/locale/_lib/buildLocalizeFn.js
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
// node_modules/date-fns/locale/en-US/_lib/localize.js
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
// node_modules/date-fns/locale/_lib/buildMatchFn.js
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
// node_modules/date-fns/locale/_lib/buildMatchPatternFn.js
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
// node_modules/date-fns/locale/en-US.js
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
	localize: {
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
	},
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
// node_modules/date-fns/formatDistance.js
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
	if (minutes < 2) {
		if (options?.includeSeconds) {
			if (seconds < 5) return locale.formatDistance("lessThanXSeconds", 5, localizeOptions);
			else if (seconds < 10) return locale.formatDistance("lessThanXSeconds", 10, localizeOptions);
			else if (seconds < 20) return locale.formatDistance("lessThanXSeconds", 20, localizeOptions);
			else if (seconds < 40) return locale.formatDistance("halfAMinute", 0, localizeOptions);
			else if (seconds < 60) return locale.formatDistance("lessThanXMinutes", 1, localizeOptions);
			else return locale.formatDistance("xMinutes", 1, localizeOptions);
		} else if (minutes === 0) return locale.formatDistance("lessThanXMinutes", 1, localizeOptions);
		else return locale.formatDistance("xMinutes", minutes, localizeOptions);
	} else if (minutes < 45) return locale.formatDistance("xMinutes", minutes, localizeOptions);
	else if (minutes < 90) return locale.formatDistance("aboutXHours", 1, localizeOptions);
	else if (minutes < 1440) {
		const hours = Math.round(minutes / 60);
		return locale.formatDistance("aboutXHours", hours, localizeOptions);
	} else if (minutes < minutesInAlmostTwoDays) return locale.formatDistance("xDays", 1, localizeOptions);
	else if (minutes < 43200) {
		const days = Math.round(minutes / minutesInDay);
		return locale.formatDistance("xDays", days, localizeOptions);
	} else if (minutes < 86400) {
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
// node_modules/date-fns/formatDistanceToNow.js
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
// src/components/admin/TestCaseDetail/HistoryTab/RunHistoryTable.tsx
var STATUS_COLORS = {
	[EvalRunStatusENUM.PENDING]: "bg-gray-100 text-gray-600",
	[EvalRunStatusENUM.RUNNING]: "bg-blue-100 text-blue-700",
	[EvalRunStatusENUM.COMPLETED]: "bg-green-100 text-green-700",
	[EvalRunStatusENUM.FAILED]: "bg-red-100 text-red-700"
};
var TRIGGER_KIND_LABEL_KEYS = {
	[EvalRunKindENUM.SCHEDULED]: "history.kindLabels.SCHEDULED",
	[EvalRunKindENUM.WEBHOOK]: "history.kindLabels.WEBHOOK"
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
	const triggerKindKey = TRIGGER_KIND_LABEL_KEYS[run.kind];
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
				children: /* @__PURE__ */ jsxs("div", {
					className: "flex items-center gap-1.5",
					children: [/* @__PURE__ */ jsx("span", {
						className: `inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColor}`,
						children: statusLabel
					}), triggerKindKey && /* @__PURE__ */ jsx("span", {
						className: "inline-flex items-center rounded-full bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700 ring-1 ring-inset ring-purple-200",
						children: t(triggerKindKey)
					})]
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
// src/components/admin/TestCaseDetail/TestCaseDetailPage.tsx
var TAB_IDS = [
	"results",
	"editor",
	"history"
];
var pathOfCopy = (id) => `../${encodeURIComponent(id)}?tab=editor`;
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
	/** Where the person wants to go, while they are asked about their unsaved changes. */
	const [askedTo, setAskedTo] = useState(null);
	/** The copy that was made while the form had unsaved changes. */
	const [copyId, setCopyId] = useState(null);
	function handleEditorDirtyChange(dirty) {
		setEditorDirty(dirty);
		onDirtyChange?.(dirty);
	}
	function askBeforeLeaving(e, to) {
		if (!editorDirty) return;
		e.preventDefault();
		setAskedTo(to);
	}
	function handleCloned(id) {
		if (editorDirty) setCopyId(id);
		else navigate(pathOfCopy(id), { relative: "path" });
	}
	function confirmDiscardAndLeave() {
		setAskedTo(null);
		if (askedTo) navigate(askedTo, { relative: "path" });
	}
	const { data: latestRun, isLoading: latestRunLoading, isFetching: latestRunFetching } = useLatestRunForTestCase(testCaseId ?? "");
	const latestRunId = latestRun?.id ?? null;
	const runsQueryResolved = !latestRunLoading && !(latestRun === null && latestRunFetching);
	const isLiveRun = latestRun?.status === EvalRunStatusENUM.RUNNING || latestRun?.status === EvalRunStatusENUM.PENDING;
	const { data: historyData } = useRunHistory(resolvedMode === "edit" ? testCaseId ?? "" : "");
	const hasAnyRuns = (historyData?.pages.flatMap((p) => p.items).length ?? 0) > 0;
	function setActiveTab(tab) {
		setActiveTabState(tab);
		setSearchParams((prev) => {
			const next = new URLSearchParams(prev);
			next.set("tab", tab);
			return next;
		});
	}
	function handleSaveAndRun(runId, savedTestCaseId) {
		if (resolvedMode === "create") navigate(`../${encodeURIComponent(savedTestCaseId)}?tab=results`, {
			replace: true,
			relative: "path"
		});
		else {
			setActiveRunId(runId);
			setActiveTab("results");
		}
	}
	function handleSelectRun(runId) {
		setActiveRunId(runId);
		setActiveTab("results");
	}
	const resultsDisabled = resolvedMode === "create" || latestRunId === null && activeRunId === null;
	const historyDisabled = resolvedMode === "create" || !hasAnyRuns;
	if (runsQueryResolved && activeTab === "results" && resultsDisabled) setActiveTabState("editor");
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
					onClick: (e) => askBeforeLeaving(e, ".."),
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
			copyId && /* @__PURE__ */ jsxs("p", {
				role: "status",
				className: "border-b border-green-200 bg-green-50 px-6 py-2 text-sm text-green-800",
				children: [
					t("detail.copyCreated"),
					" ",
					/* @__PURE__ */ jsx(Link, {
						to: pathOfCopy(copyId),
						relative: "path",
						onClick: (e) => askBeforeLeaving(e, pathOfCopy(copyId)),
						className: "underline",
						children: t("detail.openCopy")
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "flex-1 overflow-auto p-6",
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
							onCloneSuccess: handleCloned,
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
				open: askedTo !== null,
				onOpenChange: (open) => {
					if (!open) setAskedTo(null);
				},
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
// src/components/admin/Settings/SettingsPage.tsx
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
var CUSTOM_MODEL_SENTINEL = "__custom__";
var IDLE_TEST_STATE = { status: "idle" };
function createInitialTestStates() {
	return {
		[EvalProviderENUM.ANTHROPIC]: IDLE_TEST_STATE,
		[EvalProviderENUM.OPENAI]: IDLE_TEST_STATE,
		[EvalProviderENUM.GEMINI]: IDLE_TEST_STATE,
		[EvalProviderENUM.OLLAMA]: IDLE_TEST_STATE
	};
}
function SettingsPage() {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const { data, isLoading, isError, refetch } = useEvalSettings();
	const { data: catalog } = useCatalogModels();
	const mutation = useUpdateEvalSettings();
	const testMutation = useTestProviderKey();
	const [judgeProvider, setJudgeProvider] = useState(EvalProviderENUM.ANTHROPIC);
	const [judgeModelId, setJudgeModelId] = useState("");
	const [useCustomJudgeModel, setUseCustomJudgeModel] = useState(false);
	const [ollamaBaseUrl, setOllamaBaseUrl] = useState("");
	const [anthropicKey, setAnthropicKey] = useState({ pending: null });
	const [openaiKey, setOpenaiKey] = useState({ pending: null });
	const [geminiKey, setGeminiKey] = useState({ pending: null });
	const [testStates, setTestStates] = useState(createInitialTestStates);
	const clearTestState = (provider) => {
		setTestStates((prev) => prev[provider].status === "idle" ? prev : {
			...prev,
			[provider]: IDLE_TEST_STATE
		});
	};
	const handleTestProvider = async (provider, opts) => {
		setTestStates((prev) => ({
			...prev,
			[provider]: { status: "testing" }
		}));
		try {
			const res = await testMutation.mutateAsync({
				provider,
				...opts?.apiKey !== void 0 ? { apiKey: opts.apiKey } : {},
				...opts?.ollamaBaseUrl !== void 0 ? { ollamaBaseUrl: opts.ollamaBaseUrl } : {}
			});
			setTestStates((prev) => ({
				...prev,
				[provider]: {
					status: res.ok ? "ok" : "error",
					message: res.message,
					latencyMs: res.latencyMs
				}
			}));
		} catch (err) {
			setTestStates((prev) => ({
				...prev,
				[provider]: {
					status: "error",
					message: parseEvalSvcError(err).message || t("settings.testFailed")
				}
			}));
		}
	};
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
	const providerModels = catalog?.providers.find((p) => p.provider === judgeProvider)?.models ?? [];
	const showModelDropdown = providerModels.length > 0 && !useCustomJudgeModel;
	const judgeModelInList = providerModels.some((m) => m.modelId === judgeModelId);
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
			setTestStates(createInitialTestStates());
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
									onChange: (e) => {
										const nextProvider = e.target.value;
										setJudgeProvider(nextProvider);
										setUseCustomJudgeModel(false);
										const nextModels = catalog?.providers.find((p) => p.provider === nextProvider)?.models ?? [];
										if (nextModels.length > 0 && !nextModels.some((m) => m.modelId === judgeModelId)) setJudgeModelId(nextModels[0].modelId);
									},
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
									showModelDropdown ? /* @__PURE__ */ jsxs("select", {
										value: judgeModelId,
										onChange: (e) => {
											if (e.target.value === CUSTOM_MODEL_SENTINEL) setUseCustomJudgeModel(true);
											else setJudgeModelId(e.target.value);
										},
										"aria-invalid": !judgeModelValid,
										"aria-describedby": !judgeModelValid ? "judge-model-error" : void 0,
										className: "block w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500",
										children: [
											judgeModelId && !judgeModelInList && /* @__PURE__ */ jsx("option", {
												value: judgeModelId,
												children: judgeModelId
											}),
											providerModels.map((m) => /* @__PURE__ */ jsx("option", {
												value: m.modelId,
												children: m.label && m.label !== m.modelId ? `${m.label} (${m.modelId})` : m.modelId
											}, m.modelId)),
											/* @__PURE__ */ jsx("option", {
												value: CUSTOM_MODEL_SENTINEL,
												children: t("settings.judgeModelCustomOption")
											})
										]
									}) : /* @__PURE__ */ jsxs("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ jsx("input", {
											type: "text",
											value: judgeModelId,
											onChange: (e) => setJudgeModelId(e.target.value),
											placeholder: t("settings.judgeModelPlaceholder"),
											"aria-invalid": !judgeModelValid,
											"aria-describedby": !judgeModelValid ? "judge-model-error" : void 0,
											className: "block flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
										}), providerModels.length > 0 && /* @__PURE__ */ jsx("button", {
											type: "button",
											onClick: () => {
												setUseCustomJudgeModel(false);
												if (!judgeModelId.trim()) setJudgeModelId(providerModels[0].modelId);
											},
											className: "cursor-pointer whitespace-nowrap rounded border border-gray-300 px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-500",
											children: t("settings.judgeModelUseDropdown")
										})]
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
					}), /* @__PURE__ */ jsxs("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ jsxs("label", {
							className: "block",
							children: [/* @__PURE__ */ jsx("span", {
								className: "block text-xs font-medium text-gray-600 mb-1",
								children: t("settings.ollamaUrlLabel")
							}), /* @__PURE__ */ jsxs("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ jsx("input", {
									type: "text",
									value: ollamaBaseUrl,
									onChange: (e) => {
										setOllamaBaseUrl(e.target.value);
										clearTestState(EvalProviderENUM.OLLAMA);
									},
									placeholder: t("settings.ollamaUrlPlaceholder"),
									className: "block flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
								}), /* @__PURE__ */ jsx("button", {
									type: "button",
									disabled: ollamaBaseUrl.trim().length === 0 || testStates[EvalProviderENUM.OLLAMA].status === "testing",
									onClick: () => void handleTestProvider(EvalProviderENUM.OLLAMA, { ollamaBaseUrl: ollamaBaseUrl.trim() }),
									"aria-label": t("settings.testOllamaAria"),
									className: "cursor-pointer whitespace-nowrap rounded border border-gray-300 px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-500",
									children: testStates[EvalProviderENUM.OLLAMA].status === "testing" ? t("settings.testingKey") : t("settings.testOllama")
								})]
							})]
						}), /* @__PURE__ */ jsx(ProviderTestStatus, { state: testStates[EvalProviderENUM.OLLAMA] })]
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
							setState: (s) => {
								setAnthropicKey(s);
								clearTestState(EvalProviderENUM.ANTHROPIC);
							},
							testState: testStates[EvalProviderENUM.ANTHROPIC],
							onTest: (apiKey) => void handleTestProvider(EvalProviderENUM.ANTHROPIC, apiKey !== void 0 ? { apiKey } : void 0),
							t
						}),
						/* @__PURE__ */ jsx(ApiKeyField, {
							label: t("settings.openaiKeyLabel"),
							isStored: data.hasOpenaiKey,
							state: openaiKey,
							setState: (s) => {
								setOpenaiKey(s);
								clearTestState(EvalProviderENUM.OPENAI);
							},
							testState: testStates[EvalProviderENUM.OPENAI],
							onTest: (apiKey) => void handleTestProvider(EvalProviderENUM.OPENAI, apiKey !== void 0 ? { apiKey } : void 0),
							t
						}),
						/* @__PURE__ */ jsx(ApiKeyField, {
							label: t("settings.geminiKeyLabel"),
							isStored: data.hasGeminiKey,
							state: geminiKey,
							setState: (s) => {
								setGeminiKey(s);
								clearTestState(EvalProviderENUM.GEMINI);
							},
							testState: testStates[EvalProviderENUM.GEMINI],
							onTest: (apiKey) => void handleTestProvider(EvalProviderENUM.GEMINI, apiKey !== void 0 ? { apiKey } : void 0),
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
function ProviderTestStatus({ state }) {
	if (state.status === "ok") return /* @__PURE__ */ jsxs("p", {
		className: "mt-1 text-xs text-green-600",
		children: [
			"✓ ",
			state.message,
			state.latencyMs !== void 0 ? ` (${state.latencyMs}ms)` : ""
		]
	});
	if (state.status === "error") return /* @__PURE__ */ jsxs("p", {
		className: "mt-1 text-xs text-red-600",
		role: "alert",
		children: ["✕ ", state.message]
	});
	return null;
}
function ApiKeyField({ label, isStored, state, setState, testState, onTest, t }) {
	const willClear = state.pending === CLEAR_SENTINEL;
	const editing = state.pending !== null && !willClear;
	const trimmedPending = typeof state.pending === "string" ? state.pending.trim() : "";
	const isTesting = testState.status === "testing";
	return /* @__PURE__ */ jsxs("div", {
		className: "space-y-1",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "block text-xs font-medium text-gray-600",
				children: label
			}),
			editing ? /* @__PURE__ */ jsxs("div", {
				className: "flex items-center gap-2",
				children: [
					/* @__PURE__ */ jsx("input", {
						type: "password",
						value: typeof state.pending === "string" ? state.pending : "",
						onChange: (e) => setState({ pending: e.target.value }),
						placeholder: t("settings.keyEditing"),
						"aria-label": label,
						autoComplete: "off",
						spellCheck: false,
						className: "block flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
					}),
					trimmedPending.length > 0 && /* @__PURE__ */ jsx("button", {
						type: "button",
						disabled: isTesting,
						onClick: () => onTest(trimmedPending),
						"aria-label": t("settings.testKeyAria", { label }),
						className: "cursor-pointer rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40",
						children: isTesting ? t("settings.testingKey") : t("settings.testKey")
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: () => setState({ pending: null }),
						className: "cursor-pointer rounded px-2 py-1 text-xs text-gray-600 hover:bg-gray-100",
						children: t("settings.cancel")
					})
				]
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
					isStored && /* @__PURE__ */ jsx("button", {
						type: "button",
						disabled: isTesting,
						onClick: () => onTest(),
						"aria-label": t("settings.testKeyAria", { label }),
						className: "cursor-pointer rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40",
						children: isTesting ? t("settings.testingKey") : t("settings.testKey")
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
			/* @__PURE__ */ jsx(ProviderTestStatus, { state: testState }),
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
// src/components/admin/SetupWizard/EvalSetupWizard.tsx
var TEMPLATES = {
	exact: {
		evalType: EvalTypeENUM.JSON_EXACT,
		name: "onboarding-json-exact",
		systemPrompt: "Return ONLY a valid JSON object matching the requested fields.",
		userPrompt: "Extract the customer name and priority from: \"Acme Corp requests urgent help.\"",
		evalPrompt: "",
		expectedJson: JSON.stringify({
			customer: "Acme Corp",
			priority: "urgent"
		}, null, 2)
	},
	rubric: {
		evalType: EvalTypeENUM.RUBRIC,
		name: "onboarding-quality-rubric",
		systemPrompt: "You are a concise, helpful customer support assistant.",
		userPrompt: "Politely explain how to reset a password in 3 short steps.",
		evalPrompt: "Response must be polite, under 120 words, and list 3 clear sequential steps.",
		expectedJson: ""
	},
	schema: {
		evalType: EvalTypeENUM.JSON_SCHEMA_ONLY,
		name: "onboarding-json-schema",
		systemPrompt: "Return ONLY a valid JSON object summarizing the ticket.",
		userPrompt: "Summarize: \"Login fails with 500 after SSO redirect.\"",
		evalPrompt: "",
		expectedJson: JSON.stringify({
			summary: "string",
			severity: "string"
		}, null, 2)
	}
};
function modelKey(m) {
	return `${m.provider}:${m.modelId}`;
}
function EvalSetupWizard({ basePath = "" }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const navigate = useNavigate();
	const settings = useEvalSettings();
	const catalog = useCatalogModels();
	const updateSettings = useUpdateEvalSettings();
	const testProvider = useTestProviderKey();
	const createTestCase = useCreateTestCase();
	const runTestCase = useRerunRun();
	const [step, setStep] = useState(1);
	const [stepError, setStepError] = useState(null);
	const [applyError, setApplyError] = useState(null);
	const [isApplying, setIsApplying] = useState(false);
	const [synced, setSynced] = useState(false);
	const [judgeProvider, setJudgeProvider] = useState(EvalProviderENUM.ANTHROPIC);
	const [judgeModelId, setJudgeModelId] = useState("");
	const [anthropicKey, setAnthropicKey] = useState("");
	const [openaiKey, setOpenaiKey] = useState("");
	const [geminiKey, setGeminiKey] = useState("");
	const [ollamaBaseUrl, setOllamaBaseUrl] = useState("");
	const [testMessages, setTestMessages] = useState({});
	const [testingProvider, setTestingProvider] = useState(null);
	const [template, setTemplate] = useState("rubric");
	const [suiteTag, setSuiteTag] = useState("smoke");
	const [evalName, setEvalName] = useState(TEMPLATES.rubric.name);
	const [systemPrompt, setSystemPrompt] = useState(TEMPLATES.rubric.systemPrompt);
	const [userPrompt, setUserPrompt] = useState(TEMPLATES.rubric.userPrompt);
	const [evalPrompt, setEvalPrompt] = useState(TEMPLATES.rubric.evalPrompt);
	const [expectedJson, setExpectedJson] = useState(TEMPLATES.rubric.expectedJson);
	const [selectedModels, setSelectedModels] = useState([]);
	if (settings.data && !synced) {
		setSynced(true);
		setJudgeProvider(settings.data.judgeModelProvider);
		setJudgeModelId(settings.data.judgeModelId);
		setOllamaBaseUrl(settings.data.ollamaBaseUrl ?? "");
	}
	const allModels = useMemo(() => {
		const out = [];
		for (const group of catalog.data?.providers ?? []) for (const m of group.models) out.push({
			provider: group.provider,
			modelId: m.modelId
		});
		return out;
	}, [catalog.data]);
	const judgeProviderModels = useMemo(() => catalog.data?.providers.find((p) => p.provider === judgeProvider)?.models ?? [], [catalog.data, judgeProvider]);
	const providers = useMemo(() => {
		const d = settings.data;
		return [
			{
				provider: EvalProviderENUM.ANTHROPIC,
				labelKey: "settings.providers.anthropic",
				hasKey: Boolean(d?.hasAnthropicKey || anthropicKey.trim())
			},
			{
				provider: EvalProviderENUM.OPENAI,
				labelKey: "settings.providers.openai",
				hasKey: Boolean(d?.hasOpenaiKey || openaiKey.trim())
			},
			{
				provider: EvalProviderENUM.GEMINI,
				labelKey: "settings.providers.gemini",
				hasKey: Boolean(d?.hasGeminiKey || geminiKey.trim())
			},
			{
				provider: EvalProviderENUM.OLLAMA,
				labelKey: "settings.providers.ollamaLocal",
				hasKey: Boolean(d?.ollamaBaseUrl || ollamaBaseUrl.trim())
			}
		];
	}, [
		settings.data,
		anthropicKey,
		openaiKey,
		geminiKey,
		ollamaBaseUrl
	]);
	function buildSettingsPatch() {
		const base = settings.data;
		const patch = {};
		if (!base) return patch;
		if (judgeProvider !== base.judgeModelProvider) patch.judgeModelProvider = judgeProvider;
		const trimmedJudge = judgeModelId.trim();
		if (trimmedJudge && trimmedJudge !== base.judgeModelId) patch.judgeModelId = trimmedJudge;
		if (anthropicKey.trim()) patch.anthropicApiKey = anthropicKey.trim();
		if (openaiKey.trim()) patch.openaiApiKey = openaiKey.trim();
		if (geminiKey.trim()) patch.geminiApiKey = geminiKey.trim();
		if (ollamaBaseUrl.trim() !== (base.ollamaBaseUrl ?? "")) patch.ollamaBaseUrl = ollamaBaseUrl.trim() || null;
		return patch;
	}
	const settingsPatch = buildSettingsPatch();
	const hasSettingsChanges = Object.keys(settingsPatch).length > 0;
	const activeTemplate = TEMPLATES[template];
	function applyTemplate(next) {
		setTemplate(next);
		const tpl = TEMPLATES[next];
		setEvalName(tpl.name);
		setSystemPrompt(tpl.systemPrompt);
		setUserPrompt(tpl.userPrompt);
		setEvalPrompt(tpl.evalPrompt);
		setExpectedJson(tpl.expectedJson);
		setStepError(null);
	}
	function toggleModel(m) {
		const k = modelKey(m);
		setSelectedModels((prev) => prev.some((x) => modelKey(x) === k) ? prev.filter((x) => modelKey(x) !== k) : [...prev, m]);
	}
	async function handleTestConnection(provider) {
		setTestingProvider(provider);
		try {
			const key = provider === EvalProviderENUM.ANTHROPIC ? anthropicKey.trim() || void 0 : provider === EvalProviderENUM.OPENAI ? openaiKey.trim() || void 0 : provider === EvalProviderENUM.GEMINI ? geminiKey.trim() || void 0 : void 0;
			const url = provider === EvalProviderENUM.OLLAMA ? ollamaBaseUrl.trim() || void 0 : void 0;
			const res = await testProvider.mutateAsync({
				provider,
				...key ? { apiKey: key } : {},
				...url ? { ollamaBaseUrl: url } : {}
			});
			setTestMessages((prev) => ({
				...prev,
				[provider]: {
					ok: res.ok,
					text: res.message
				}
			}));
		} catch (err) {
			setTestMessages((prev) => ({
				...prev,
				[provider]: {
					ok: false,
					text: parseEvalSvcError(err).message || t("settings.testFailed")
				}
			}));
		} finally {
			setTestingProvider(null);
		}
	}
	function handleNextFromStep1() {
		setStepError(null);
		if (!judgeModelId.trim()) {
			setStepError(t("wizard.errors.judgeModelRequired"));
			return;
		}
		setStep(2);
	}
	function handleNextFromStep2() {
		setStepError(null);
		if (!evalName.trim()) {
			setStepError(t("wizard.errors.nameRequired"));
			return;
		}
		if (!systemPrompt.trim() || !userPrompt.trim()) {
			setStepError(t("wizard.errors.promptsRequired"));
			return;
		}
		if (selectedModels.length === 0) {
			setStepError(t("wizard.errors.modelsRequired"));
			return;
		}
		if (activeTemplate.evalType !== EvalTypeENUM.RUBRIC) try {
			JSON.parse(expectedJson || "{}");
		} catch {
			setStepError(t("wizard.errors.expectedJsonInvalid"));
			return;
		}
		setStep(3);
	}
	async function handleApplyAndRun() {
		setApplyError(null);
		setIsApplying(true);
		try {
			if (hasSettingsChanges) await updateSettings.mutateAsync(settingsPatch);
			const trimmedTag = suiteTag.trim();
			const dto = {
				name: evalName.trim(),
				systemPrompt: systemPrompt.trim(),
				userPrompt: userPrompt.trim(),
				inputData: "",
				evalType: activeTemplate.evalType,
				...activeTemplate.evalType === EvalTypeENUM.RUBRIC ? { evalPrompt: evalPrompt.trim() || void 0 } : { expectedJson: JSON.parse(expectedJson || "{}") },
				models: selectedModels,
				tags: trimmedTag ? [trimmedTag] : [],
				enabled: true
			};
			const created = await createTestCase.mutateAsync(dto);
			await runTestCase.mutateAsync({ testCaseId: created.id });
			const cleanBase = basePath.replace(/\/$/, "");
			navigate(`${cleanBase}/${encodeURIComponent(created.id)}`);
		} catch (err) {
			setApplyError(parseEvalSvcError(err).message || t("wizard.errors.applyFailed"));
		} finally {
			setIsApplying(false);
		}
	}
	if (settings.isLoading) return /* @__PURE__ */ jsx("div", {
		className: "p-6 text-sm text-gray-500",
		children: t("settings.loading")
	});
	if (settings.isError || !settings.data) return /* @__PURE__ */ jsxs("div", {
		className: "m-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700",
		role: "alert",
		children: [t("settings.loadError"), /* @__PURE__ */ jsx("button", {
			type: "button",
			className: "ml-3 underline cursor-pointer",
			onClick: () => void settings.refetch(),
			children: t("settings.retry")
		})]
	});
	const steps = [
		{
			id: 1,
			label: t("wizard.steps.providers")
		},
		{
			id: 2,
			label: t("wizard.steps.firstEval")
		},
		{
			id: 3,
			label: t("wizard.steps.review")
		}
	];
	return /* @__PURE__ */ jsxs("div", {
		className: "mx-auto max-w-4xl px-6 py-8 space-y-6",
		"data-testid": "eval-setup-wizard",
		children: [
			/* @__PURE__ */ jsxs("header", { children: [/* @__PURE__ */ jsx("h1", {
				className: "text-2xl font-semibold text-gray-900",
				children: t("wizard.title")
			}), /* @__PURE__ */ jsx("p", {
				className: "mt-1 text-sm text-gray-600",
				children: t("wizard.subtitle")
			})] }),
			/* @__PURE__ */ jsx("nav", {
				"aria-label": t("wizard.stepsNavAria"),
				className: "flex flex-wrap gap-2",
				children: steps.map((s) => /* @__PURE__ */ jsxs("button", {
					type: "button",
					"aria-current": step === s.id ? "step" : void 0,
					onClick: () => {
						if (s.id < step) {
							setStepError(null);
							setStep(s.id);
						}
					},
					className: ["rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer border", step === s.id ? "border-blue-600 bg-blue-600 text-white" : s.id < step ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-gray-200 bg-gray-50 text-gray-500"].join(" "),
					children: [
						s.id,
						". ",
						s.label
					]
				}, s.id))
			}),
			step === 1 && /* @__PURE__ */ jsxs("section", {
				className: "space-y-5 rounded-lg border border-gray-200 bg-white p-5",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "space-y-3",
						children: providers.map(({ provider, labelKey, hasKey }) => {
							const value = provider === EvalProviderENUM.ANTHROPIC ? anthropicKey : provider === EvalProviderENUM.OPENAI ? openaiKey : provider === EvalProviderENUM.GEMINI ? geminiKey : ollamaBaseUrl;
							const onValueChange = provider === EvalProviderENUM.ANTHROPIC ? setAnthropicKey : provider === EvalProviderENUM.OPENAI ? setOpenaiKey : provider === EvalProviderENUM.GEMINI ? setGeminiKey : setOllamaBaseUrl;
							const testMsg = testMessages[provider];
							return /* @__PURE__ */ jsxs("div", {
								className: "rounded-md border border-gray-200 p-3 space-y-2",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ jsx("span", {
											className: "text-sm font-medium text-gray-900",
											children: t(labelKey)
										}), /* @__PURE__ */ jsx("span", {
											className: `rounded-full px-2 py-0.5 text-xs font-medium ${hasKey ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`,
											children: hasKey ? t("wizard.readyBadge") : t("wizard.needsKeyBadge")
										})]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [/* @__PURE__ */ jsx("input", {
											"aria-label": t(labelKey),
											type: provider === EvalProviderENUM.OLLAMA ? "url" : "password",
											autoComplete: "off",
											placeholder: provider === EvalProviderENUM.OLLAMA ? t("settings.ollamaUrlPlaceholder") : t("wizard.providerKeyPlaceholder"),
											className: "h-9 min-w-[220px] flex-1 rounded-md border border-gray-300 px-3 text-sm",
											value,
											onChange: (e) => onValueChange(e.target.value)
										}), /* @__PURE__ */ jsx("button", {
											type: "button",
											disabled: testingProvider === provider,
											onClick: () => void handleTestConnection(provider),
											className: "h-9 cursor-pointer rounded-md border border-gray-300 bg-white px-3 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50",
											children: testingProvider === provider ? t("wizard.testing") : t("wizard.testConnection")
										})]
									}),
									testMsg && /* @__PURE__ */ jsx("p", {
										role: "status",
										className: `text-xs ${testMsg.ok ? "text-emerald-700" : "text-red-700"}`,
										children: testMsg.text
									})
								]
							}, provider);
						})
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "border-t border-gray-200 pt-4 space-y-3",
						children: [/* @__PURE__ */ jsx("h2", {
							className: "text-sm font-semibold text-gray-800",
							children: t("wizard.judgeSectionTitle")
						}), /* @__PURE__ */ jsxs("div", {
							className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
							children: [/* @__PURE__ */ jsxs("label", {
								className: "block text-xs font-medium text-gray-700",
								children: [t("wizard.judgeProviderLabel"), /* @__PURE__ */ jsx("select", {
									className: "mt-1 h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm",
									value: judgeProvider,
									onChange: (e) => {
										const next = e.target.value;
										setJudgeProvider(next);
										const firstModel = catalog.data?.providers.find((p) => p.provider === next)?.models[0]?.modelId ?? "";
										if (firstModel) setJudgeModelId(firstModel);
									},
									children: providers.map((p) => /* @__PURE__ */ jsx("option", {
										value: p.provider,
										children: t(p.labelKey)
									}, p.provider))
								})]
							}), /* @__PURE__ */ jsxs("label", {
								className: "block text-xs font-medium text-gray-700",
								children: [t("wizard.judgeModelLabel"), judgeProviderModels.length > 0 ? /* @__PURE__ */ jsxs("select", {
									className: "mt-1 h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm",
									value: judgeProviderModels.some((m) => m.modelId === judgeModelId) ? judgeModelId : "",
									onChange: (e) => setJudgeModelId(e.target.value),
									children: [/* @__PURE__ */ jsx("option", {
										value: "",
										children: "—"
									}), judgeProviderModels.map((m) => /* @__PURE__ */ jsx("option", {
										value: m.modelId,
										children: m.modelId
									}, m.modelId))]
								}) : /* @__PURE__ */ jsx("input", {
									className: "mt-1 h-9 w-full rounded-md border border-gray-300 px-3 text-sm",
									value: judgeModelId,
									onChange: (e) => setJudgeModelId(e.target.value)
								})]
							})]
						})]
					}),
					stepError && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "text-sm text-red-700",
						children: stepError
					}),
					/* @__PURE__ */ jsx("div", {
						className: "flex justify-end",
						children: /* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: handleNextFromStep1,
							className: "h-9 cursor-pointer rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700",
							children: t("wizard.next")
						})
					})
				]
			}),
			step === 2 && /* @__PURE__ */ jsxs("section", {
				className: "space-y-4 rounded-lg border border-gray-200 bg-white p-5",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
						children: [/* @__PURE__ */ jsxs("label", {
							className: "block text-xs font-medium text-gray-700",
							children: [t("wizard.templateLabel"), /* @__PURE__ */ jsxs("select", {
								className: "mt-1 h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm",
								value: template,
								onChange: (e) => applyTemplate(e.target.value),
								children: [
									/* @__PURE__ */ jsx("option", {
										value: "rubric",
										children: t("wizard.templates.rubric")
									}),
									/* @__PURE__ */ jsx("option", {
										value: "exact",
										children: t("wizard.templates.exact")
									}),
									/* @__PURE__ */ jsx("option", {
										value: "schema",
										children: t("wizard.templates.schema")
									})
								]
							})]
						}), /* @__PURE__ */ jsxs("label", {
							className: "block text-xs font-medium text-gray-700",
							children: [t("wizard.optionalTagLabel"), /* @__PURE__ */ jsx("input", {
								placeholder: t("wizard.optionalTagPlaceholder"),
								className: "mt-1 h-9 w-full rounded-md border border-gray-300 px-3 text-sm",
								value: suiteTag,
								onChange: (e) => setSuiteTag(e.target.value)
							})]
						})]
					}),
					/* @__PURE__ */ jsxs("label", {
						className: "block text-xs font-medium text-gray-700",
						children: [t("wizard.evalNameLabel"), /* @__PURE__ */ jsx("input", {
							className: "mt-1 h-9 w-full rounded-md border border-gray-300 px-3 text-sm",
							value: evalName,
							onChange: (e) => setEvalName(e.target.value)
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
						children: [/* @__PURE__ */ jsxs("label", {
							className: "block text-xs font-medium text-gray-700",
							children: [t("wizard.evalSystemPromptLabel"), /* @__PURE__ */ jsx("textarea", {
								rows: 3,
								className: "mt-1 w-full rounded-md border border-gray-300 p-2 text-sm",
								value: systemPrompt,
								onChange: (e) => setSystemPrompt(e.target.value)
							})]
						}), /* @__PURE__ */ jsxs("label", {
							className: "block text-xs font-medium text-gray-700",
							children: [t("wizard.evalUserPromptLabel"), /* @__PURE__ */ jsx("textarea", {
								rows: 3,
								className: "mt-1 w-full rounded-md border border-gray-300 p-2 text-sm",
								value: userPrompt,
								onChange: (e) => setUserPrompt(e.target.value)
							})]
						})]
					}),
					activeTemplate.evalType === EvalTypeENUM.RUBRIC ? /* @__PURE__ */ jsxs("label", {
						className: "block text-xs font-medium text-gray-700",
						children: [t("wizard.evalPromptLabel"), /* @__PURE__ */ jsx("textarea", {
							rows: 2,
							className: "mt-1 w-full rounded-md border border-gray-300 p-2 text-sm",
							value: evalPrompt,
							onChange: (e) => setEvalPrompt(e.target.value)
						})]
					}) : /* @__PURE__ */ jsxs("label", {
						className: "block text-xs font-medium text-gray-700",
						children: [t("wizard.evalExpectedJsonLabel"), /* @__PURE__ */ jsx("textarea", {
							rows: 4,
							className: "mt-1 w-full rounded-md border border-gray-300 p-2 font-mono text-xs",
							value: expectedJson,
							onChange: (e) => setExpectedJson(e.target.value)
						})]
					}),
					/* @__PURE__ */ jsxs("fieldset", {
						className: "space-y-2",
						children: [/* @__PURE__ */ jsx("legend", {
							className: "text-xs font-medium text-gray-700",
							children: t("wizard.modelsLabel")
						}), allModels.length === 0 ? /* @__PURE__ */ jsx("p", {
							className: "text-xs text-gray-500",
							children: t("modelsPicker.noModels")
						}) : /* @__PURE__ */ jsx("div", {
							className: "grid grid-cols-1 gap-1.5 sm:grid-cols-2",
							children: allModels.map((m) => {
								const k = modelKey(m);
								const checked = selectedModels.some((x) => modelKey(x) === k);
								return /* @__PURE__ */ jsxs("label", {
									className: "inline-flex items-center gap-2 rounded border border-gray-200 px-2.5 py-1.5 text-xs cursor-pointer",
									children: [/* @__PURE__ */ jsx("input", {
										type: "checkbox",
										checked,
										onChange: () => toggleModel(m)
									}), /* @__PURE__ */ jsxs("span", {
										className: "font-mono",
										children: [
											m.provider,
											"/",
											m.modelId
										]
									})]
								}, k);
							})
						})]
					}),
					stepError && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "text-sm text-red-700",
						children: stepError
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "flex justify-between",
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: () => {
								setStepError(null);
								setStep(1);
							},
							className: "h-9 cursor-pointer rounded-md border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50",
							children: t("wizard.back")
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: handleNextFromStep2,
							className: "h-9 cursor-pointer rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700",
							children: t("wizard.next")
						})]
					})
				]
			}),
			step === 3 && /* @__PURE__ */ jsxs("section", {
				className: "space-y-4 rounded-lg border border-gray-200 bg-white p-5",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "space-y-2 text-sm text-gray-800",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "flex items-center justify-between border-b border-gray-100 pb-2",
								children: [/* @__PURE__ */ jsx("span", { children: hasSettingsChanges ? t("wizard.reviewSettingsSaving") : t("wizard.reviewSettingsReusing") }), /* @__PURE__ */ jsxs("span", {
									className: "font-mono text-xs text-gray-600",
									children: [
										judgeProvider,
										"/",
										judgeModelId
									]
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "flex items-center justify-between border-b border-gray-100 pb-2",
								children: [/* @__PURE__ */ jsxs("span", { children: [
									t("wizard.reviewTestCaseTitle"),
									": ",
									/* @__PURE__ */ jsx("strong", { children: evalName }),
									" (",
									activeTemplate.evalType,
									")"
								] }), /* @__PURE__ */ jsx("span", {
									className: "text-xs text-gray-600",
									children: suiteTag.trim() ? t("wizard.reviewSuiteTag", { tag: suiteTag.trim() }) : t("wizard.reviewNoSuiteTag")
								})]
							}),
							/* @__PURE__ */ jsxs("p", {
								className: "text-xs text-gray-600",
								children: [
									t("wizard.reviewModelsCount", { count: selectedModels.length }),
									":",
									" ",
									/* @__PURE__ */ jsx("span", {
										className: "font-mono",
										children: selectedModels.map((m) => `${m.provider}/${m.modelId}`).join(", ")
									})
								]
							})
						]
					}),
					applyError && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "text-sm text-red-700",
						children: applyError
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "flex justify-between",
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							disabled: isApplying,
							onClick: () => setStep(2),
							className: "h-9 cursor-pointer rounded-md border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50",
							children: t("wizard.back")
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							disabled: isApplying,
							onClick: () => void handleApplyAndRun(),
							className: "h-9 cursor-pointer rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50",
							children: isApplying ? t("wizard.applying") : t("wizard.applyAndRun")
						})]
					})
				]
			})
		]
	});
}
// src/components/admin/Suites/SuitesPage.tsx
function SuitesPage() {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const testCases = useTestCases({ limit: 100 });
	const [tagInput, setTagInput] = useState("");
	const [activeTag, setActiveTag] = useState("");
	const discoveredTags = useMemo(() => {
		const set = /* @__PURE__ */ new Set();
		for (const tc of testCases.data?.items ?? []) for (const tag of tc.tags ?? []) if (tag.trim()) set.add(tag.trim());
		return Array.from(set).sort();
	}, [testCases.data]);
	const effectiveTag = activeTag || discoveredTags[0] || "";
	const summary = useSuiteSummary(effectiveTag);
	function handleLoad(e) {
		e.preventDefault();
		const trimmed = tagInput.trim();
		if (trimmed) setActiveTag(trimmed);
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "mx-auto max-w-5xl px-6 py-8 space-y-6",
		"data-testid": "suites-page",
		children: [
			/* @__PURE__ */ jsxs("header", { children: [/* @__PURE__ */ jsx("h1", {
				className: "text-2xl font-semibold text-gray-900",
				children: t("suites.title")
			}), /* @__PURE__ */ jsx("p", {
				className: "mt-1 text-sm text-gray-600",
				children: t("suites.subtitle")
			})] }),
			/* @__PURE__ */ jsxs("section", {
				className: "rounded-lg border border-gray-200 bg-white p-5 space-y-4",
				children: [/* @__PURE__ */ jsxs("form", {
					onSubmit: handleLoad,
					className: "flex flex-wrap items-end gap-2",
					children: [/* @__PURE__ */ jsxs("label", {
						className: "block text-xs font-medium text-gray-700",
						children: [t("suites.tagInputLabel"), /* @__PURE__ */ jsx("input", {
							placeholder: t("suites.tagInputPlaceholder"),
							className: "mt-1 block h-9 w-64 rounded-md border border-gray-300 px-3 text-sm",
							value: tagInput,
							onChange: (e) => setTagInput(e.target.value)
						})]
					}), /* @__PURE__ */ jsx("button", {
						type: "submit",
						disabled: !tagInput.trim(),
						className: "h-9 cursor-pointer rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50",
						children: t("suites.loadSummary")
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "space-y-1.5",
					children: [/* @__PURE__ */ jsx("p", {
						className: "text-xs font-medium text-gray-600",
						children: t("suites.discoveredTags")
					}), discoveredTags.length === 0 ? /* @__PURE__ */ jsx("p", {
						className: "text-xs text-gray-500",
						children: t("suites.noTags")
					}) : /* @__PURE__ */ jsx("div", {
						className: "flex flex-wrap gap-1.5",
						children: discoveredTags.map((tag) => /* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: () => {
								setActiveTag(tag);
								setTagInput(tag);
							},
							className: `cursor-pointer rounded-full px-3 py-1 text-xs font-medium border ${effectiveTag === tag ? "border-blue-600 bg-blue-600 text-white" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"}`,
							children: tag
						}, tag))
					})]
				})]
			}),
			effectiveTag && /* @__PURE__ */ jsxs("section", {
				className: "rounded-lg border border-gray-200 bg-white p-5 space-y-4",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ jsx("h2", {
							className: "text-lg font-semibold text-gray-900",
							children: effectiveTag
						}), summary.data && /* @__PURE__ */ jsxs("div", {
							className: "flex gap-4 text-xs text-gray-600",
							children: [/* @__PURE__ */ jsxs("span", { children: [
								t("suites.stats.testCases"),
								": ",
								/* @__PURE__ */ jsx("strong", { children: summary.data.testCaseCount })
							] }), /* @__PURE__ */ jsxs("span", { children: [
								t("suites.stats.latestRuns"),
								": ",
								/* @__PURE__ */ jsx("strong", { children: summary.data.latestRunCount })
							] })]
						})]
					}),
					summary.isLoading && /* @__PURE__ */ jsx("p", {
						className: "text-sm text-gray-500",
						children: t("suites.loading")
					}),
					summary.isError && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "text-sm text-red-700",
						children: t("suites.error")
					}),
					summary.data && summary.data.models.length === 0 && /* @__PURE__ */ jsx("p", {
						className: "text-sm text-gray-500",
						children: t("suites.emptySummary", { tag: effectiveTag })
					}),
					summary.data && summary.data.models.length > 0 && /* @__PURE__ */ jsx("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ jsxs("table", {
							className: "w-full text-sm",
							children: [/* @__PURE__ */ jsx("thead", {
								className: "text-left text-xs uppercase text-gray-500",
								children: /* @__PURE__ */ jsxs("tr", { children: [
									/* @__PURE__ */ jsx("th", {
										className: "py-2 pr-3",
										children: t("suites.columns.model")
									}),
									/* @__PURE__ */ jsx("th", {
										className: "py-2 pr-3 text-right",
										children: t("suites.columns.cells")
									}),
									/* @__PURE__ */ jsx("th", {
										className: "py-2 pr-3 text-right",
										children: t("suites.columns.passRate")
									}),
									/* @__PURE__ */ jsx("th", {
										className: "py-2 pr-3 text-right",
										children: t("suites.columns.errorRate")
									}),
									/* @__PURE__ */ jsx("th", {
										className: "py-2 pr-3 text-right",
										children: t("suites.columns.avgLatency")
									}),
									/* @__PURE__ */ jsx("th", {
										className: "py-2 text-right",
										children: t("suites.columns.totalCost")
									})
								] })
							}), /* @__PURE__ */ jsx("tbody", { children: summary.data.models.map((m) => /* @__PURE__ */ jsxs("tr", {
								className: "border-t border-gray-200",
								children: [
									/* @__PURE__ */ jsxs("td", {
										className: "py-2 pr-3 font-mono text-xs",
										children: [
											m.provider,
											"/",
											m.modelId
										]
									}),
									/* @__PURE__ */ jsxs("td", {
										className: "py-2 pr-3 text-right",
										children: [
											m.passedCells,
											" / ",
											m.failedCells,
											" / ",
											m.erroredCells
										]
									}),
									/* @__PURE__ */ jsxs("td", {
										className: "py-2 pr-3 text-right",
										children: [(m.passRate * 100).toFixed(1), "%"]
									}),
									/* @__PURE__ */ jsxs("td", {
										className: "py-2 pr-3 text-right",
										children: [(m.errorRate * 100).toFixed(1), "%"]
									}),
									/* @__PURE__ */ jsxs("td", {
										className: "py-2 pr-3 text-right",
										children: [Math.round(m.avgLatencyMs), "ms"]
									}),
									/* @__PURE__ */ jsxs("td", {
										className: "py-2 text-right",
										children: ["$", m.totalCostUsd.toFixed(4)]
									})
								]
							}, `${m.provider}:${m.modelId}`)) })]
						})
					})
				]
			})
		]
	});
}
// src/components/admin/ApiKeys/ApiKeysPage.tsx
var ROLES = [
	"viewer",
	"operator",
	"admin"
];
var ROLE_LABEL_KEYS = {
	viewer: "apiKeys.roles.viewer",
	operator: "apiKeys.roles.operator",
	admin: "apiKeys.roles.admin"
};
var SCOPES = [
	"eval:read",
	"eval:write",
	"eval:admin"
];
function ApiKeysPage() {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const keys = useEvalApiKeys();
	const createKey = useCreateEvalApiKey();
	const revokeKey = useRevokeEvalApiKey();
	const [name, setName] = useState("");
	const [role, setRole] = useState("operator");
	const [selectedScopes, setSelectedScopes] = useState([]);
	const [issued, setIssued] = useState(null);
	const [copied, setCopied] = useState(false);
	const [copyError, setCopyError] = useState(null);
	const [error, setError] = useState(null);
	const timerRef = useRef(null);
	useEffect(() => {
		if (!copied) return;
		timerRef.current = setTimeout(() => setCopied(false), 1500);
		return () => {
			if (timerRef.current) clearTimeout(timerRef.current);
		};
	}, [copied]);
	function toggleScope(scope) {
		setSelectedScopes((prev) => prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]);
	}
	async function handleIssue(e) {
		e.preventDefault();
		if (!name.trim()) return;
		setError(null);
		try {
			const created = await createKey.mutateAsync({
				name: name.trim(),
				role,
				...selectedScopes.length > 0 ? { scopes: selectedScopes } : {}
			});
			setIssued(created);
			setCopied(false);
			setCopyError(null);
			setName("");
			setSelectedScopes([]);
		} catch (err) {
			setError(parseEvalSvcError(err).message || t("apiKeys.loadError"));
		}
	}
	async function handleCopy() {
		if (!issued) return;
		setCopyError(null);
		try {
			await navigator.clipboard.writeText(issued.plaintext);
			setCopied(true);
		} catch {
			setCopyError(t("apiKeys.copyFailed"));
		}
	}
	function handleRevoke(id) {
		setError(null);
		revokeKey.mutate(id, {
			onSuccess: () => {
				if (issued?.id === id) setIssued(null);
			},
			onError: (err) => {
				setError(parseEvalSvcError(err).message || t("apiKeys.loadError"));
			}
		});
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "mx-auto max-w-5xl px-6 py-8 space-y-6",
		"data-testid": "api-keys-page",
		children: [
			/* @__PURE__ */ jsxs("header", { children: [/* @__PURE__ */ jsx("h1", {
				className: "text-2xl font-semibold text-gray-900",
				children: t("apiKeys.title")
			}), /* @__PURE__ */ jsx("p", {
				className: "mt-1 text-sm text-gray-600",
				children: t("apiKeys.subtitle")
			})] }),
			issued && /* @__PURE__ */ jsxs("div", {
				role: "status",
				className: "rounded-md border border-amber-300 bg-amber-50 p-4 text-sm space-y-2",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "font-semibold text-amber-900",
						children: t("apiKeys.oneTimeTitle")
					}),
					/* @__PURE__ */ jsx("code", {
						className: "block break-all rounded bg-white px-2 py-1 text-xs border border-amber-200",
						children: issued.plaintext
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: () => void handleCopy(),
							className: "h-8 cursor-pointer rounded-md border border-gray-300 bg-white px-3 text-xs font-medium text-gray-800 hover:bg-gray-50",
							children: copied ? t("apiKeys.copied") : t("apiKeys.copy")
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: () => setIssued(null),
							className: "h-8 cursor-pointer rounded-md border border-gray-300 bg-white px-3 text-xs font-medium text-gray-800 hover:bg-gray-50",
							children: t("apiKeys.done")
						})]
					}),
					copyError && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "text-xs text-red-700",
						children: copyError
					})
				]
			}),
			/* @__PURE__ */ jsxs("section", {
				className: "rounded-lg border border-gray-200 bg-white p-5 space-y-4",
				children: [/* @__PURE__ */ jsxs("form", {
					onSubmit: (e) => void handleIssue(e),
					className: "space-y-3",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "grid grid-cols-1 gap-3 sm:grid-cols-3",
							children: [/* @__PURE__ */ jsxs("label", {
								className: "block text-xs font-medium text-gray-700 sm:col-span-2",
								children: [t("apiKeys.nameLabel"), /* @__PURE__ */ jsx("input", {
									required: true,
									placeholder: t("apiKeys.namePlaceholder"),
									className: "mt-1 block h-9 w-full rounded-md border border-gray-300 px-3 text-sm",
									value: name,
									onChange: (e) => setName(e.target.value)
								})]
							}), /* @__PURE__ */ jsxs("label", {
								className: "block text-xs font-medium text-gray-700",
								children: [t("apiKeys.roleLabel"), /* @__PURE__ */ jsx("select", {
									className: "mt-1 block h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm",
									value: role,
									onChange: (e) => setRole(e.target.value),
									children: ROLES.map((r) => /* @__PURE__ */ jsx("option", {
										value: r,
										children: t(ROLE_LABEL_KEYS[r])
									}, r))
								})]
							})]
						}),
						/* @__PURE__ */ jsxs("fieldset", {
							className: "flex flex-wrap items-center gap-3 text-xs",
							children: [/* @__PURE__ */ jsx("legend", {
								className: "mb-1 text-xs font-medium text-gray-700",
								children: t("apiKeys.scopesLabel")
							}), SCOPES.map((s) => /* @__PURE__ */ jsxs("label", {
								className: "inline-flex items-center gap-1.5 cursor-pointer",
								children: [/* @__PURE__ */ jsx("input", {
									type: "checkbox",
									checked: selectedScopes.includes(s),
									onChange: () => toggleScope(s)
								}), /* @__PURE__ */ jsx("span", {
									className: "font-mono",
									children: s
								})]
							}, s))]
						}),
						/* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx("button", {
							type: "submit",
							disabled: !name.trim() || createKey.isPending,
							className: "h-9 cursor-pointer rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50",
							children: createKey.isPending ? t("apiKeys.issuing") : t("apiKeys.issueButton")
						}) })
					]
				}), error && /* @__PURE__ */ jsx("p", {
					role: "alert",
					className: "text-sm text-red-700",
					children: error
				})]
			}),
			/* @__PURE__ */ jsxs("section", {
				className: "rounded-lg border border-gray-200 bg-white p-5",
				children: [
					keys.isLoading && /* @__PURE__ */ jsx("p", {
						className: "text-sm text-gray-500",
						children: t("apiKeys.loading")
					}),
					keys.isError && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "text-sm text-red-700",
						children: t("apiKeys.loadError")
					}),
					keys.data && keys.data.length === 0 && /* @__PURE__ */ jsx("p", {
						className: "text-sm text-gray-500",
						children: t("apiKeys.empty")
					}),
					keys.data && keys.data.length > 0 && /* @__PURE__ */ jsx("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ jsxs("table", {
							className: "w-full text-sm",
							children: [/* @__PURE__ */ jsx("thead", {
								className: "text-left text-xs uppercase text-gray-500",
								children: /* @__PURE__ */ jsxs("tr", { children: [
									/* @__PURE__ */ jsx("th", {
										className: "py-2 pr-3",
										children: t("apiKeys.columns.prefix")
									}),
									/* @__PURE__ */ jsx("th", {
										className: "py-2 pr-3",
										children: t("apiKeys.columns.name")
									}),
									/* @__PURE__ */ jsx("th", {
										className: "py-2 pr-3",
										children: t("apiKeys.columns.role")
									}),
									/* @__PURE__ */ jsx("th", {
										className: "py-2 pr-3",
										children: t("apiKeys.columns.scopes")
									}),
									/* @__PURE__ */ jsx("th", {
										className: "py-2 pr-3",
										children: t("apiKeys.columns.lastUsed")
									}),
									/* @__PURE__ */ jsx("th", {
										className: "py-2 pr-3",
										children: t("apiKeys.columns.status")
									}),
									/* @__PURE__ */ jsx("th", {
										className: "py-2 text-right",
										children: t("apiKeys.columns.actions")
									})
								] })
							}), /* @__PURE__ */ jsx("tbody", { children: keys.data.map((k) => /* @__PURE__ */ jsxs("tr", {
								className: "border-t border-gray-200",
								children: [
									/* @__PURE__ */ jsx("td", {
										className: "py-2 pr-3 font-mono text-xs",
										children: k.keyPrefix
									}),
									/* @__PURE__ */ jsx("td", {
										className: "py-2 pr-3 font-medium",
										children: k.name
									}),
									/* @__PURE__ */ jsx("td", {
										className: "py-2 pr-3",
										children: k.role
									}),
									/* @__PURE__ */ jsx("td", {
										className: "py-2 pr-3 font-mono text-xs",
										children: k.scopes.join(", ")
									}),
									/* @__PURE__ */ jsx("td", {
										className: "py-2 pr-3 text-xs text-gray-600",
										children: k.lastUsedAt ?? t("apiKeys.neverUsed")
									}),
									/* @__PURE__ */ jsx("td", {
										className: "py-2 pr-3",
										children: /* @__PURE__ */ jsx("span", {
											className: `rounded-full px-2 py-0.5 text-xs font-medium ${k.revokedAt ? "bg-gray-200 text-gray-700" : "bg-emerald-100 text-emerald-800"}`,
											children: k.revokedAt ? t("apiKeys.revoked") : t("apiKeys.active")
										})
									}),
									/* @__PURE__ */ jsx("td", {
										className: "py-2 text-right",
										children: !k.revokedAt && /* @__PURE__ */ jsx("button", {
											type: "button",
											disabled: revokeKey.isPending,
											onClick: () => handleRevoke(k.id),
											className: "h-8 cursor-pointer rounded-md border border-red-200 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50",
											children: t("apiKeys.revoke")
										})
									})
								]
							}, k.id)) })]
						})
					})
				]
			})
		]
	});
}
// src/components/admin/AiCopilot/EvalAssistantDrawer.tsx
function mergeToolCall(existing, incoming) {
	const list = existing ? [...existing] : [];
	const idx = list.findIndex((tc) => tc.toolCallId === incoming.toolCallId);
	if (idx === -1) list.push(incoming);
	else list[idx] = {
		...list[idx],
		toolName: incoming.toolName || list[idx].toolName,
		state: incoming.state
	};
	return list;
}
function isAbortError(err) {
	return err instanceof Error && err.name === "AbortError";
}
function EvalAssistantDrawer({ open, onClose }) {
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const { config } = useEvalSvc();
	const status = useEvalAiStatus();
	const [messages, setMessages] = useState([]);
	const [input, setInput] = useState("");
	const [streaming, setStreaming] = useState(false);
	const [error, setError] = useState(null);
	const abortRef = useRef(null);
	const nextIdRef = useRef(0);
	const messagesEndRef = useRef(null);
	useEffect(() => {
		return () => {
			abortRef.current?.abort();
		};
	}, []);
	useEffect(() => {
		if (!open) return;
		function onKeyDown(e) {
			if (e.key === "Escape") {
				abortRef.current?.abort();
				abortRef.current = null;
				setStreaming(false);
				onClose();
			}
		}
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [open, onClose]);
	useEffect(() => {
		if (!open) return;
		messagesEndRef.current?.scrollIntoView?.({ behavior: "smooth" });
	}, [open, messages]);
	if (!open) return null;
	const enabled = Boolean(status.data?.enabled);
	const subtitle = status.data ? `${status.data.provider} / ${status.data.model}` : null;
	function abortActiveStream() {
		if (abortRef.current) {
			abortRef.current.abort();
			abortRef.current = null;
		}
		setStreaming(false);
	}
	function handleClose() {
		abortActiveStream();
		onClose();
	}
	function handleClear() {
		abortActiveStream();
		setMessages([]);
		setError(null);
	}
	async function handleSubmit(e) {
		e.preventDefault();
		const trimmed = input.trim();
		if (!trimmed || streaming || !enabled) return;
		const userId = `m-${++nextIdRef.current}`;
		const assistantId = `m-${++nextIdRef.current}`;
		const userMsg = {
			id: userId,
			role: "user",
			content: trimmed
		};
		const assistantMsg = {
			id: assistantId,
			role: "assistant",
			content: "",
			toolCalls: []
		};
		const history = [...messages.map((m) => ({
			role: m.role,
			content: m.content
		})), {
			role: "user",
			content: trimmed
		}];
		setInput("");
		setError(null);
		setMessages((prev) => [
			...prev,
			userMsg,
			assistantMsg
		]);
		setStreaming(true);
		const ctrl = new AbortController();
		abortRef.current = ctrl;
		try {
			await streamEvalAiChat(config, history, {
				signal: ctrl.signal,
				onTextDelta: (delta) => {
					setMessages((prev) => prev.map((m) => m.id === assistantId ? {
						...m,
						content: m.content + delta
					} : m));
				},
				onToolCall: (toolCall) => {
					setMessages((prev) => prev.map((m) => m.id === assistantId ? {
						...m,
						toolCalls: mergeToolCall(m.toolCalls, toolCall)
					} : m));
				},
				onError: (errorText) => {
					setError(errorText || t("copilot.errorFallback"));
				}
			});
		} catch (err) {
			if (!isAbortError(err)) setError(err instanceof Error && err.message ? err.message : t("copilot.errorFallback"));
		} finally {
			if (abortRef.current === ctrl) {
				abortRef.current = null;
				setStreaming(false);
			}
		}
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "fixed inset-0 z-50 flex justify-end",
		children: [/* @__PURE__ */ jsx("div", {
			className: "fixed inset-0 bg-black/25",
			"aria-hidden": "true",
			onClick: handleClose
		}), /* @__PURE__ */ jsxs("aside", {
			role: "dialog",
			"aria-modal": "true",
			"aria-label": t("copilot.title"),
			className: "relative z-10 flex h-full w-full max-w-md flex-col border-l border-gray-200 bg-white shadow-xl",
			children: [
				/* @__PURE__ */ jsxs("header", {
					className: "flex items-start justify-between gap-3 border-b border-gray-200 px-4 py-3",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ jsx("h2", {
							className: "text-sm font-semibold text-gray-900",
							children: t("copilot.title")
						}), subtitle && /* @__PURE__ */ jsx("p", {
							className: "truncate font-mono text-xs text-gray-500",
							children: subtitle
						})]
					}), /* @__PURE__ */ jsxs("div", {
						className: "flex shrink-0 items-center gap-2",
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: handleClear,
							className: "h-8 cursor-pointer rounded-md border border-gray-300 bg-white px-2.5 text-xs font-medium text-gray-700 hover:bg-gray-50",
							children: t("copilot.clear")
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: handleClose,
							"aria-label": t("copilot.closeAria"),
							className: "h-8 cursor-pointer rounded-md border border-gray-300 bg-white px-2.5 text-xs font-medium text-gray-700 hover:bg-gray-50",
							children: t("copilot.close")
						})]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "flex-1 overflow-y-auto px-4 py-4 space-y-3",
					"data-testid": "copilot-messages",
					children: [
						status.isLoading && /* @__PURE__ */ jsx("p", {
							className: "text-xs text-gray-500",
							children: t("copilot.statusLoading")
						}),
						status.isError && /* @__PURE__ */ jsx("div", {
							role: "alert",
							className: "rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700",
							children: t("copilot.statusError")
						}),
						status.data && !status.data.enabled && /* @__PURE__ */ jsx("div", {
							role: "status",
							className: "rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900",
							children: t("copilot.unconfigured")
						}),
						messages.length === 0 && enabled && /* @__PURE__ */ jsx("p", {
							className: "text-xs text-gray-500",
							children: t("copilot.emptyHint")
						}),
						messages.map((msg) => {
							const isUser = msg.role === "user";
							return /* @__PURE__ */ jsxs("div", {
								className: `flex flex-col ${isUser ? "items-end" : "items-start"}`,
								children: [!isUser && msg.toolCalls && msg.toolCalls.length > 0 && /* @__PURE__ */ jsx("div", {
									className: "mb-1.5 flex flex-wrap gap-1.5",
									children: msg.toolCalls.map((tc) => /* @__PURE__ */ jsxs("span", {
										"data-state": tc.state,
										className: `inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium ${tc.state === "done" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-blue-50 text-blue-700 border border-blue-200"}`,
										children: [/* @__PURE__ */ jsx("span", { children: tc.toolName || tc.toolCallId }), /* @__PURE__ */ jsx("span", {
											className: "font-sans text-[10px] opacity-80",
											children: tc.state === "done" ? t("copilot.toolDone") : t("copilot.toolRunning")
										})]
									}, tc.toolCallId))
								}), /* @__PURE__ */ jsx("div", {
									className: `max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${isUser ? "bg-blue-600 text-white" : "border border-gray-200 bg-gray-50 text-gray-900"}`,
									children: msg.content || (!isUser && streaming ? t("copilot.thinking") : "")
								})]
							}, msg.id);
						}),
						error && /* @__PURE__ */ jsx("div", {
							role: "alert",
							className: "rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700",
							children: error
						}),
						/* @__PURE__ */ jsx("div", { ref: messagesEndRef })
					]
				}),
				/* @__PURE__ */ jsx("form", {
					onSubmit: (e) => void handleSubmit(e),
					className: "border-t border-gray-200 bg-white p-3",
					children: /* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ jsx("input", {
							type: "text",
							"aria-label": t("copilot.inputLabel"),
							placeholder: t("copilot.inputPlaceholder"),
							value: input,
							onChange: (e) => setInput(e.target.value),
							disabled: !enabled,
							className: "h-9 flex-1 rounded-md border border-gray-300 px-3 text-sm disabled:bg-gray-100 disabled:text-gray-500"
						}), streaming ? /* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: abortActiveStream,
							className: "h-9 shrink-0 cursor-pointer rounded-md border border-red-300 bg-white px-3 text-sm font-medium text-red-700 hover:bg-red-50",
							children: t("copilot.stop")
						}) : /* @__PURE__ */ jsx("button", {
							type: "submit",
							disabled: !enabled || !input.trim(),
							className: "h-9 shrink-0 cursor-pointer rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50",
							children: t("copilot.send")
						})]
					})
				})
			]
		})]
	});
}
// src/components/admin/EvalAdminConsole/index.tsx
function DetailPageWrapper({ onDirtyChange }) {
	const { id } = useParams();
	return /* @__PURE__ */ jsx(TestCaseDetailPage, {
		testCaseId: id,
		onDirtyChange
	}, id);
}
function EvalAdminConsoleInner({ requirePermission }) {
	const [editorDirty, setEditorDirty] = React.useState(false);
	const [copilotOpen, setCopilotOpen] = React.useState(false);
	if (requirePermission === false) return /* @__PURE__ */ jsx(NotAuthorized, { missingPermission: "PLATFORM_ADMIN" });
	return /* @__PURE__ */ jsxs("div", {
		className: "evalui-console flex flex-col h-full min-h-0",
		children: [
			/* @__PURE__ */ jsx(TopNav, {
				confirmBeforeLeaving: editorDirty,
				copilotOpen,
				onToggleCopilot: () => setCopilotOpen((prev) => !prev)
			}),
			/* @__PURE__ */ jsx("div", {
				className: "flex-1 overflow-auto",
				children: /* @__PURE__ */ jsxs(Routes, { children: [
					/* @__PURE__ */ jsx(Route, {
						index: true,
						element: /* @__PURE__ */ jsx(TestCasesListPage, {})
					}),
					/* @__PURE__ */ jsx(Route, {
						path: "wizard",
						element: /* @__PURE__ */ jsx(WizardWrapper, {})
					}),
					/* @__PURE__ */ jsx(Route, {
						path: "suites",
						element: /* @__PURE__ */ jsx(SuitesPage, {})
					}),
					/* @__PURE__ */ jsx(Route, {
						path: "api-keys",
						element: /* @__PURE__ */ jsx(ApiKeysPage, {})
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
					}),
					/* @__PURE__ */ jsx(Route, {
						path: "*",
						element: /* @__PURE__ */ jsx(Navigate, {
							to: ".",
							replace: true
						})
					})
				] })
			}),
			/* @__PURE__ */ jsx(EvalAssistantDrawer, {
				open: copilotOpen,
				onClose: () => setCopilotOpen(false)
			})
		]
	});
}
function useMountBase() {
	const params = useParams();
	const location = useLocation();
	const splat = params["*"] ?? "";
	const fullPath = location.pathname;
	return {
		base: splat && fullPath.endsWith(splat) ? fullPath.slice(0, fullPath.length - splat.length).replace(/\/$/, "") : fullPath.replace(/\/$/, ""),
		splat
	};
}
function WizardWrapper() {
	const { base } = useMountBase();
	return /* @__PURE__ */ jsx(EvalSetupWizard, { basePath: base });
}
function TopNav({ confirmBeforeLeaving, copilotOpen, onToggleCopilot }) {
	const navigate = useNavigate();
	const { t } = useTranslation(EVAL_SVC_I18N_NS);
	const { base, splat } = useMountBase();
	const indexPath = base || "/";
	const wizardPath = `${base}/wizard`;
	const suitesPath = `${base}/suites`;
	const apiKeysPath = `${base}/api-keys`;
	const settingsPath = `${base}/settings`;
	const isWizard = splat === "wizard" || splat.startsWith("wizard/");
	const isSuites = splat === "suites" || splat.startsWith("suites/");
	const isApiKeys = splat === "api-keys" || splat.startsWith("api-keys/");
	const isSettings = splat === "settings" || splat.startsWith("settings/");
	const isTestCases = !isWizard && !isSuites && !isApiKeys && !isSettings;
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
		className: "flex flex-wrap items-center border-b border-gray-200 px-4 bg-white",
		children: [
			/* @__PURE__ */ jsx(TopNavLink, {
				active: isWizard,
				onClick: () => go(wizardPath),
				children: t("console.tabs.wizard")
			}),
			/* @__PURE__ */ jsx(TopNavLink, {
				active: isTestCases,
				onClick: () => go(indexPath),
				children: t("console.tabs.testCases")
			}),
			/* @__PURE__ */ jsx(TopNavLink, {
				active: isSuites,
				onClick: () => go(suitesPath),
				children: t("console.tabs.suites")
			}),
			/* @__PURE__ */ jsx(TopNavLink, {
				active: isApiKeys,
				onClick: () => go(apiKeysPath),
				children: t("console.tabs.apiKeys")
			}),
			/* @__PURE__ */ jsx(TopNavLink, {
				active: isSettings,
				onClick: () => go(settingsPath),
				children: t("console.tabs.settings")
			}),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				"aria-pressed": copilotOpen,
				"aria-label": t("copilot.toggleAria"),
				onClick: onToggleCopilot,
				className: ["ml-auto my-1.5 cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors", copilotOpen ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"].join(" "),
				children: t("copilot.toggleButton")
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
// src/index.ts
var evalSvcUiVersion = "0.1.93";
export { ApiKeysPage, EVAL_SVC_I18N_NS, TestCaseEditor as EditorTab, EvalAdminConsole, EvalAssistantDrawer, EvalSetupWizard, EvalSvcErrorBoundary, EvalSvcProvider, RunHistoryTable as HistoryTab, JsonEditor, NotAuthorized, RunResultsView as ResultsTab, SettingsPage, SuitesPage, TestCaseDetailPage, TestCasesListPage, cacheKeys, evalSvcEnResources, evalSvcUiVersion, evalTypeIsProgrammaticOnly, evalTypeRequiresExpectedJson, evalTypeRequiresJudge, parseEvalAiStreamChunk, parseEvalSvcError, registerEvalSvcI18n, streamEvalAiChat, testCaseEditSchema, useAddCellAndRun, useCatalogModels, useCloneTestCase, useCreateEvalApiKey, useCreateTestCase, useDeleteTestCase, useEvalAiStatus, useEvalApiKeys, useEvalSettings, useEvalSvc, useLatestRunForTestCase, useLatestRunsForTestCases, useRefreshOllamaModels, useRerunCell, useRerunRun, useRevokeEvalApiKey, useRevokeWebhookToken, useRotateWebhookToken, useRun, useRunCells, useRunEventsSse, useRunHistory, useSuiteSummary, useTestCase, useTestCases, useTestProviderKey, useUpdateEvalSettings, useUpdateTestCase, useUploadAttachment };

//# sourceMappingURL=index.js.map