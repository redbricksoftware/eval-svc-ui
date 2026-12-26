import { useInfiniteQuery, useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { n as useEvalSvc, r as scrubError } from "./evalSvcContext-CuQXlDHQ.js";
import axios from "axios";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { EventStreamContentType, fetchEventSource } from "@microsoft/fetch-event-source";
// src/hooks/cacheKeys.ts
var cacheKeys = {
	testCases: {
		all: ["evalSvc", "testCases"],
		list: (q) => [
			"evalSvc",
			"testCases",
			"list",
			q
		],
		one: (id) => [
			"evalSvc",
			"testCases",
			id
		],
		latestRun: (id) => [
			"evalSvc",
			"testCases",
			id,
			"runs",
			"latest"
		],
		latestRunsBatch: (ids) => [
			"evalSvc",
			"testCases",
			"runs",
			"latest",
			"batch",
			ids
		],
		history: (id) => [
			"evalSvc",
			"testCases",
			id,
			"runs"
		]
	},
	runs: {
		one: (id) => [
			"evalSvc",
			"runs",
			id
		],
		cells: (id) => [
			"evalSvc",
			"runs",
			id,
			"cells"
		]
	},
	catalog: { models: [
		"evalSvc",
		"catalog",
		"models"
	] },
	settings: { one: ["evalSvc", "settings"] },
	suites: {
		all: ["evalSvc", "suites"],
		summary: (tag) => [
			"evalSvc",
			"suites",
			"summary",
			tag
		]
	},
	apiKeys: { all: ["evalSvc", "apiKeys"] },
	aiStatus: () => ["evalSvc", "ai-status"]
};
// src/hooks/useTestCases.ts
function toParams(args) {
	const params = {};
	if (args.search) params.search = args.search;
	if (args.evalType) params.evalType = args.evalType;
	if (args.tags?.length) params.tags = args.tags.join(",");
	if (args.enabledOnly !== void 0) params.enabledOnly = args.enabledOnly;
	if (args.limit !== void 0) params.limit = args.limit;
	if (args.cursor) params.cursor = args.cursor;
	return params;
}
function useTestCases(args = {}) {
	const { http } = useEvalSvc();
	const params = toParams(args);
	return useQuery({
		queryKey: cacheKeys.testCases.list(params),
		queryFn: async () => {
			return (await http.get("/test-cases", { params })).data;
		}
	});
}
/** The list page by page. A refetch replaces every page, so a changed or deleted test case shows as such. */
function useTestCasePages(args) {
	const { http } = useEvalSvc();
	const params = toParams(args);
	return useInfiniteQuery({
		queryKey: [...cacheKeys.testCases.list(params), "pages"],
		queryFn: async ({ pageParam }) => {
			return (await http.get("/test-cases", { params: pageParam ? {
				...params,
				cursor: pageParam
			} : params })).data;
		},
		initialPageParam: void 0,
		getNextPageParam: (lastPage) => lastPage.nextCursor ?? void 0
	});
}
// src/hooks/useTestCase.ts
function useTestCase(id) {
	const { http } = useEvalSvc();
	return useQuery({
		queryKey: cacheKeys.testCases.one(id),
		queryFn: async () => {
			return (await http.get(`/test-cases/${encodeURIComponent(id)}`)).data;
		},
		enabled: Boolean(id)
	});
}
// src/hooks/useCreateTestCase.ts
function useCreateTestCase() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async (dto) => {
			return (await http.post("/test-cases", dto)).data;
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
		}
	});
}
// src/hooks/useUpdateTestCase.ts
function useUpdateTestCase() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async ({ id, dto }) => {
			return (await http.patch(`/test-cases/${encodeURIComponent(id)}`, dto)).data;
		},
		onSuccess: (_data, { id }) => {
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.one(id) });
		}
	});
}
// src/hooks/useDeleteTestCase.ts
/**
* Permanently deletes a test case.
*
* @warning No confirm-delete UI is provided by this library.
* Callers MUST present a confirmation dialog before invoking this mutation.
* Calling `mutate` without a prior confirmation step will immediately and
* irrecoverably delete the test case.
*/
function useDeleteTestCase() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async (id) => {
			await http.delete(`/test-cases/${encodeURIComponent(id)}`);
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
		}
	});
}
// src/hooks/useCloneTestCase.ts
function useCloneTestCase() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async ({ id, name }) => {
			return (await http.post(`/test-cases/${encodeURIComponent(id)}/clone`, { name })).data;
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
		}
	});
}
// src/hooks/useRun.ts
function useRun(id) {
	const { http } = useEvalSvc();
	return useQuery({
		queryKey: cacheKeys.runs.one(id),
		queryFn: async () => {
			return (await http.get(`/runs/${encodeURIComponent(id)}`)).data;
		},
		enabled: Boolean(id)
	});
}
// src/hooks/useRunCells.ts
function useRunCells(runId, args = {}) {
	const { http } = useEvalSvc();
	const params = {};
	if (args.status) params.status = args.status;
	if (args.provider) params.provider = args.provider;
	if (args.modelId) params.modelId = args.modelId;
	return useQuery({
		queryKey: [...cacheKeys.runs.cells(runId), params],
		queryFn: async () => {
			return (await http.get(`/runs/${encodeURIComponent(runId)}/cells`, { params })).data;
		},
		enabled: Boolean(runId)
	});
}
// src/hooks/useRunHistory.ts
function useRunHistory(testCaseId) {
	const { http } = useEvalSvc();
	return useInfiniteQuery({
		queryKey: cacheKeys.testCases.history(testCaseId),
		queryFn: async ({ pageParam }) => {
			const params = { limit: 20 };
			if (pageParam) params.cursor = pageParam;
			return (await http.get(`/test-cases/${encodeURIComponent(testCaseId)}/runs`, { params })).data;
		},
		initialPageParam: void 0,
		getNextPageParam: (lastPage) => lastPage.nextCursor ?? void 0,
		enabled: Boolean(testCaseId)
	});
}
// src/hooks/useLatestRunForTestCase.ts
var LATEST_RUN_STALE_MS = 15e3;
function useLatestRunForTestCase(testCaseId) {
	const { http } = useEvalSvc();
	return useQuery({
		queryKey: cacheKeys.testCases.latestRun(testCaseId),
		queryFn: async () => {
			try {
				return (await http.get(`/test-cases/${encodeURIComponent(testCaseId)}/runs/latest`)).data;
			} catch (err) {
				if (axios.isAxiosError(err) && err.response?.status === 404) return null;
				throw err;
			}
		},
		enabled: Boolean(testCaseId),
		staleTime: LATEST_RUN_STALE_MS,
		refetchOnWindowFocus: false
	});
}
// src/hooks/useLatestRunsForTestCases.ts
var LATEST_RUNS_STALE_MS = 15e3;
var MAX_BATCH_IDS = 200;
function useLatestRunsForTestCases(testCaseIds) {
	const { http } = useEvalSvc();
	const batches = useMemo(() => {
		const seen = /* @__PURE__ */ new Set();
		const unique = [];
		for (const id of testCaseIds) if (!seen.has(id)) {
			seen.add(id);
			unique.push(id);
		}
		const chunks = [];
		for (let i = 0; i < unique.length; i += MAX_BATCH_IDS) chunks.push(unique.slice(i, i + MAX_BATCH_IDS));
		return chunks;
	}, [testCaseIds]);
	const queries = useQueries({ queries: batches.map((ids) => {
		const sorted = [...ids].sort();
		return {
			queryKey: cacheKeys.testCases.latestRunsBatch(sorted),
			queryFn: async () => {
				return (await http.get("/runs/latest", { params: { testCaseIds: sorted.join(",") } })).data;
			},
			staleTime: LATEST_RUNS_STALE_MS,
			refetchOnWindowFocus: false
		};
	}) });
	const dataKey = queries.map((q) => q.dataUpdatedAt).join(",");
	return {
		byTestCaseId: useMemo(() => {
			const m = /* @__PURE__ */ new Map();
			for (const q of queries) for (const run of q.data ?? []) m.set(run.testCaseId, run);
			return m;
		}, [dataKey, batches]),
		isLoading: queries.some((q) => q.isLoading)
	};
}
// src/hooks/useRerunCell.ts
function useRerunCell() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async ({ runId, cellId }) => {
			return (await http.post(`/runs/${encodeURIComponent(runId)}/cells/${encodeURIComponent(cellId)}/rerun`)).data;
		},
		onSuccess: (_data, { runId }) => {
			qc.invalidateQueries({ queryKey: cacheKeys.runs.cells(runId) });
			qc.invalidateQueries({ queryKey: cacheKeys.runs.one(runId) });
		}
	});
}
// src/hooks/useRerunRun.ts
function useRerunRun() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async ({ testCaseId }) => {
			return (await http.post(`/test-cases/${encodeURIComponent(testCaseId)}/run`)).data;
		},
		onSuccess: (_data, { testCaseId }) => {
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.latestRun(testCaseId) });
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.history(testCaseId) });
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
			qc.invalidateQueries({ queryKey: [
				"evalSvc",
				"testCases",
				"runs",
				"latest",
				"batch"
			] });
		}
	});
}
// src/hooks/useAddCellAndRun.ts
function useAddCellAndRun() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async ({ runId, provider, modelId }) => {
			return (await http.post(`/runs/${encodeURIComponent(runId)}/cells`, {
				provider,
				modelId
			})).data;
		},
		onSuccess: (_data, { runId }) => {
			qc.invalidateQueries({ queryKey: cacheKeys.runs.cells(runId) });
			qc.invalidateQueries({ queryKey: cacheKeys.runs.one(runId) });
		}
	});
}
// src/hooks/useCatalogModels.ts
function useCatalogModels() {
	const { http } = useEvalSvc();
	return useQuery({
		queryKey: cacheKeys.catalog.models,
		queryFn: async () => {
			return (await http.get("/catalog/models")).data;
		},
		staleTime: 3e4
	});
}
function useRefreshOllamaModels() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async () => {
			await http.post("/catalog/ollama/refresh");
		},
		onSuccess: async () => {
			await qc.invalidateQueries({ queryKey: cacheKeys.catalog.models });
		}
	});
}
// src/hooks/useRunEventsSse.ts
/**
* Thrown to tell fetchEventSource to STOP retrying. The library retries on any
* onerror that returns (or throws a non-FatalError); throwing this signals a
* non-recoverable condition (auth failure, wrong content-type) where retrying
* is pointless.
*/
var SseFatalError = class extends Error {};
/** Base reconnect backoff for transient errors (ms), doubled for each further attempt up to the maximum. */
var SSE_RETRY_MS = 2e3;
var SSE_RETRY_MAX_MS = 3e4;
/** A stream that was open for this long worked. The waits begin again at the shortest. */
var SSE_STABLE_MS = 1e4;
/** What a timer can hold: with more it goes off at once. */
var MAX_TIMER_MS = 2 ** 31 - 1;
/** The service is away or full for a moment: the stream comes back later. */
var isRetriableStatus = (status) => status === 408 || status === 429 || status >= 500;
/**
* Trailing-debounce window for coalescing cell.completed cache invalidations
* (EVALUI-PERF-001). Staggered model completions each arrive as a separate SSE
* message React Query can't batch on its own; without this, a run with K
* models issues up to K full GET /runs/:id/cells refetches. Collapsing bursts
* that land within this window into one trailing refetch keeps the cache
* fresh within ~1 tick of the last completion instead of after every single one.
*/
var CELLS_INVALIDATE_COALESCE_MS = 200;
/**
* Opens an SSE stream for a run and patches the TanStack Query cache in real time.
* - `cell.status` → updates the matching cell's status in the cells cache
* - `cell.completed` → updates cell + increments run counters
* - `run.completed` → updates run status + closes the stream
* Cleanup on unmount aborts the fetch.
*
* Pass `enabled=false` once the run reaches a terminal status. When it flips back
* to true (e.g. a per-cell rerun resets the run to RUNNING), the effect re-fires
* and opens a fresh SSE connection — the server closes the prior stream on
* `run.completed` so a new subscribe is required to resume live updates.
*/
function useRunEventsSse(runId, enabled = true) {
	const { config } = useEvalSvc();
	const qc = useQueryClient();
	const abortRef = useRef(null);
	const authRef = useRef(config.auth);
	const authSignature = config.auth.mode;
	useLayoutEffect(() => {
		authRef.current = config.auth;
	});
	useEffect(() => {
		if (!runId || !enabled) return;
		const ctrl = new AbortController();
		abortRef.current = ctrl;
		const url = `${config.baseURL.replace(/\/+$/, "")}/runs/${encodeURIComponent(runId)}/events`;
		let tokenRefreshReconnects = 0;
		const MAX_TOKEN_REFRESH_RECONNECTS = 2;
		let cellsInvalidateTimer = null;
		const scheduleCellsInvalidate = () => {
			if (cellsInvalidateTimer !== null) return;
			cellsInvalidateTimer = setTimeout(() => {
				cellsInvalidateTimer = null;
				qc.invalidateQueries({ queryKey: cacheKeys.runs.cells(runId) });
			}, CELLS_INVALIDATE_COALESCE_MS);
		};
		const cancelCellsInvalidate = () => {
			if (cellsInvalidateTimer !== null) {
				clearTimeout(cellsInvalidateTimer);
				cellsInvalidateTimer = null;
			}
		};
		let attempts = 0;
		let openedAt = null;
		let reconnectTimer = null;
		const reconnectLater = (atLeastMs = 0) => {
			if (ctrl.signal.aborted || reconnectTimer !== null) return;
			if (openedAt !== null && Date.now() - openedAt >= SSE_STABLE_MS) attempts = 0;
			openedAt = null;
			const delay = Math.min(Math.max(atLeastMs, Math.min(SSE_RETRY_MS * 2 ** attempts, SSE_RETRY_MAX_MS)), MAX_TIMER_MS);
			attempts += 1;
			reconnectTimer = setTimeout(() => {
				reconnectTimer = null;
				start();
			}, delay);
		};
		const connect = async () => {
			const auth = authRef.current;
			const isHeader = auth.mode === "header";
			const extraHeaders = isHeader ? await auth.getHeaders() : {};
			if (ctrl.signal.aborted) return;
			fetchEventSource(url, {
				credentials: isHeader ? "same-origin" : "include",
				headers: extraHeaders,
				signal: ctrl.signal,
				onopen: async (response) => {
					const contentType = response.headers.get("content-type");
					if (response.status === 401 && isHeader && !ctrl.signal.aborted && tokenRefreshReconnects < MAX_TOKEN_REFRESH_RECONNECTS) {
						tokenRefreshReconnects += 1;
						Promise.resolve().then(() => {
							if (!ctrl.signal.aborted) start();
						});
						throw new SseFatalError(`SSE 401 — re-resolving header-mode token (attempt ${tokenRefreshReconnects})`);
					}
					if (response.status === 401 || response.status === 403) throw new SseFatalError(`SSE auth failed (${response.status})`);
					if (isRetriableStatus(response.status)) {
						reconnectLater((Number(response.headers.get("retry-after")) || 0) * 1e3);
						throw new SseFatalError(`SSE unavailable (${response.status}), reconnecting`);
					}
					if (!response.ok || !contentType?.includes(EventStreamContentType)) throw new SseFatalError(`SSE expected ${EventStreamContentType}, got status=${response.status} contentType=${contentType ?? "null"}`);
					tokenRefreshReconnects = 0;
					openedAt = Date.now();
					qc.invalidateQueries({ queryKey: cacheKeys.runs.cells(runId) });
				},
				onmessage(ev) {
					if (!ev.data) return;
					let event;
					try {
						event = JSON.parse(ev.data);
					} catch (e) {
						console.warn(`[SSE] onmessage JSON parse fail runId=${runId} data=${ev.data}`, e);
						return;
					}
					if (event === null) return;
					if (event.type === "run.snapshot") patchRunSnapshot(qc, runId, event);
					else if (event.type === "cell.status") patchCellStatus(qc, runId, event.cellId, event.status);
					else if (event.type === "cell.completed") {
						patchCellStatus(qc, runId, event.cellId, event.status);
						patchRunCounters(qc, runId, event);
						scheduleCellsInvalidate();
					} else if (event.type === "run.completed") {
						cancelCellsInvalidate();
						patchRunStatus(qc, runId, event.status);
						qc.invalidateQueries({ queryKey: cacheKeys.runs.one(runId) });
						qc.invalidateQueries({ queryKey: cacheKeys.runs.cells(runId) });
						qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
						ctrl.abort();
					}
				},
				onclose() {
					reconnectLater();
				},
				onerror(err) {
					if (ctrl.signal.aborted) return;
					if (err instanceof SseFatalError) {
						console.warn(`[SSE] fatal, not retrying runId=${runId}`, scrubError(err));
						throw err;
					}
					console.warn(`[SSE] transient error, retrying runId=${runId}`, scrubError(err));
					reconnectLater();
					throw err;
				}
			}).catch(() => {});
		};
		const start = () => {
			connect().catch((err) => {
				console.warn(`[SSE] connect() rejected runId=${runId}`, scrubError(err));
				reconnectLater();
			});
		};
		start();
		return () => {
			ctrl.abort();
			if (reconnectTimer !== null) clearTimeout(reconnectTimer);
			cancelCellsInvalidate();
		};
	}, [
		runId,
		enabled,
		config.baseURL,
		authSignature,
		qc
	]);
}
function patchCellStatus(qc, runId, cellId, status) {
	qc.getQueryCache().findAll({ queryKey: cacheKeys.runs.cells(runId) }).forEach((entry) => {
		qc.setQueryData(entry.queryKey, (prev) => {
			if (!prev) return prev;
			return {
				...prev,
				items: prev.items.map((c) => c.id === cellId ? {
					...c,
					status
				} : c)
			};
		});
	});
}
function patchRunCounters(qc, runId, event) {
	qc.setQueryData(cacheKeys.runs.one(runId), (prev) => {
		if (!prev) return prev;
		return {
			...prev,
			passedCells: prev.passedCells + (event.passedDelta ?? 0),
			failedCells: prev.failedCells + (event.failedDelta ?? 0),
			erroredCells: prev.erroredCells + (event.erroredDelta ?? 0),
			totalCostUsd: prev.totalCostUsd + (event.costDelta ?? 0),
			completedCells: prev.completedCells + 1
		};
	});
}
function patchRunStatus(qc, runId, status) {
	qc.setQueryData(cacheKeys.runs.one(runId), (prev) => {
		if (!prev) return prev;
		return {
			...prev,
			status
		};
	});
}
function patchRunSnapshot(qc, runId, snapshot) {
	qc.setQueryData(cacheKeys.runs.one(runId), (prev) => {
		if (!prev) return prev;
		return {
			...prev,
			status: snapshot.status,
			totalCells: snapshot.totalCells,
			completedCells: snapshot.completedCells,
			passedCells: snapshot.passedCells,
			failedCells: snapshot.failedCells,
			erroredCells: snapshot.erroredCells,
			totalCostUsd: snapshot.totalCostUsd
		};
	});
}
// src/hooks/useEvalSettings.ts
function useEvalSettings() {
	const { http } = useEvalSvc();
	return useQuery({
		queryKey: cacheKeys.settings.one,
		queryFn: async () => {
			return (await http.get("/settings")).data;
		}
	});
}
function useUpdateEvalSettings() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async (patch) => {
			return (await http.patch("/settings", patch)).data;
		},
		onSuccess: (data) => {
			qc.setQueryData(cacheKeys.settings.one, data);
			qc.invalidateQueries({ queryKey: cacheKeys.catalog.models });
		}
	});
}
function useTestProviderKey() {
	const { http } = useEvalSvc();
	return useMutation({ mutationFn: async (dto) => {
		return (await http.post("/settings/test-provider", dto)).data;
	} });
}
// src/hooks/useWebhookToken.ts
function useRotateWebhookToken() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async (testCaseId) => {
			return (await http.post(`/test-cases/${encodeURIComponent(testCaseId)}/webhook-token/rotate`)).data;
		},
		onSuccess: (_data, testCaseId) => {
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.one(testCaseId) });
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
		}
	});
}
function useRevokeWebhookToken() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async (testCaseId) => {
			await http.delete(`/test-cases/${encodeURIComponent(testCaseId)}/webhook-token`);
		},
		onSuccess: (_data, testCaseId) => {
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.one(testCaseId) });
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
		}
	});
}
// src/hooks/useUploadAttachment.ts
function useUploadAttachment() {
	const { http } = useEvalSvc();
	return useMutation({ mutationFn: async (file) => {
		const form = new FormData();
		form.append("file", file, file.name);
		return (await http.post("/attachments", form)).data;
	} });
}
// src/hooks/useSuiteSummary.ts
function useSuiteSummary(tag) {
	const { http } = useEvalSvc();
	const trimmed = tag.trim();
	return useQuery({
		queryKey: cacheKeys.suites.summary(trimmed),
		queryFn: async () => {
			return (await http.get("/suites/summary", { params: { tag: trimmed } })).data;
		},
		enabled: trimmed.length > 0
	});
}
// src/hooks/useEvalApiKeys.ts
function useEvalApiKeys() {
	const { http } = useEvalSvc();
	return useQuery({
		queryKey: cacheKeys.apiKeys.all,
		queryFn: async () => {
			return (await http.get("/api-keys")).data;
		}
	});
}
function useCreateEvalApiKey() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async (dto) => {
			return (await http.post("/api-keys", dto)).data;
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: cacheKeys.apiKeys.all });
		}
	});
}
function useRevokeEvalApiKey() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async (id) => {
			return (await http.delete(`/api-keys/${encodeURIComponent(id)}`)).data;
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: cacheKeys.apiKeys.all });
		}
	});
}
// src/hooks/useEvalAi.ts
/**
* Checks whether the eval-svc Read-Only AI Copilot is configured and which
* provider/model it uses.
*/
function useEvalAiStatus() {
	const { http } = useEvalSvc();
	return useQuery({
		queryKey: cacheKeys.aiStatus(),
		queryFn: async () => {
			return (await http.get("/ai/status")).data;
		}
	});
}
/**
* Parses a single SSE line from a Vercel AI SDK v5 UIMessage Stream.
* Returns null for blank lines, comments, `[DONE]`, malformed JSON, or
* unrecognized chunk types.
*/
function parseEvalAiStreamChunk(line) {
	const trimmed = line.trim();
	if (!trimmed || !trimmed.startsWith("data:")) return null;
	const payload = trimmed.slice(5).trim();
	if (!payload || payload === "[DONE]") return null;
	let parsed;
	try {
		parsed = JSON.parse(payload);
	} catch {
		return null;
	}
	if (!parsed || typeof parsed !== "object") return null;
	const event = parsed;
	if (event.type === "text-delta" && typeof event.delta === "string") return {
		type: "text-delta",
		delta: event.delta
	};
	if (event.type === "tool-input-available" && typeof event.toolCallId === "string") return {
		type: "tool-call",
		toolCall: {
			toolCallId: event.toolCallId,
			toolName: typeof event.toolName === "string" ? event.toolName : "",
			state: "running"
		}
	};
	if (event.type === "tool-output-available" && typeof event.toolCallId === "string") return {
		type: "tool-call",
		toolCall: {
			toolCallId: event.toolCallId,
			toolName: typeof event.toolName === "string" ? event.toolName : "",
			state: "done"
		}
	};
	if (event.type === "error" && typeof event.errorText === "string") return {
		type: "error",
		errorText: event.errorText
	};
	return null;
}
function dispatchStreamLine(line, callbacks) {
	const event = parseEvalAiStreamChunk(line);
	if (!event) return;
	if (event.type === "text-delta" && event.delta !== void 0) callbacks.onTextDelta?.(event.delta);
	else if (event.type === "tool-call" && event.toolCall) callbacks.onToolCall?.(event.toolCall);
	else if (event.type === "error" && event.errorText !== void 0) callbacks.onError?.(event.errorText);
}
async function readHttpErrorMessage(res) {
	const text = await res.text().catch(() => "");
	if (!text) return `HTTP ${res.status}`;
	try {
		const parsed = JSON.parse(text);
		if (Array.isArray(parsed.message)) return parsed.message.join("; ");
		if (typeof parsed.message === "string" && parsed.message.trim()) return parsed.message;
	} catch {}
	return text.length > 240 ? `HTTP ${res.status}` : text;
}
/**
* Streams a chat completion from `POST /ai/chat` using the provider's auth
* config (cookie credentials or dynamic header resolver) and native `fetch`.
*/
async function streamEvalAiChat(config, messages, callbacks) {
	const url = `${config.baseURL.replace(/\/+$/, "")}/ai/chat`;
	const isHeader = config.auth.mode === "header";
	const extraHeaders = config.auth.mode === "header" ? await config.auth.getHeaders() : {};
	const res = await fetch(url, {
		method: "POST",
		credentials: isHeader ? "same-origin" : "include",
		headers: {
			"Content-Type": "application/json",
			Accept: "text/event-stream",
			...extraHeaders
		},
		body: JSON.stringify({ messages }),
		signal: callbacks.signal
	});
	if (!res.ok) throw new Error(await readHttpErrorMessage(res));
	if (!res.body) throw new Error("Streaming response body is unavailable");
	const reader = res.body.getReader();
	const decoder = new TextDecoder();
	let buffer = "";
	try {
		for (;;) {
			const { value, done } = await reader.read();
			if (done) break;
			buffer += decoder.decode(value, { stream: true });
			const lines = buffer.split(/\r?\n/);
			buffer = lines.pop() ?? "";
			for (const line of lines) dispatchStreamLine(line, callbacks);
		}
		buffer += decoder.decode();
		if (buffer.trim()) dispatchStreamLine(buffer, callbacks);
	} finally {
		reader.releaseLock();
	}
}
export { useTestCasePages as A, useRunCells as C, useUpdateTestCase as D, useDeleteTestCase as E, cacheKeys as M, useCreateTestCase as O, useRunHistory as S, useCloneTestCase as T, useAddCellAndRun as _, useEvalApiKeys as a, useLatestRunsForTestCases as b, useUploadAttachment as c, useEvalSettings as d, useTestProviderKey as f, useRefreshOllamaModels as g, useCatalogModels as h, useCreateEvalApiKey as i, useTestCases as j, useTestCase as k, useRevokeWebhookToken as l, useRunEventsSse as m, streamEvalAiChat as n, useRevokeEvalApiKey as o, useUpdateEvalSettings as p, useEvalAiStatus as r, useSuiteSummary as s, parseEvalAiStreamChunk as t, useRotateWebhookToken as u, useRerunRun as v, useRun as w, useLatestRunForTestCase as x, useRerunCell as y };

//# sourceMappingURL=hooks-CSLP8ywS.js.map