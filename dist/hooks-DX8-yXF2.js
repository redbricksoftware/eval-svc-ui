import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { EventStreamContentType, fetchEventSource } from "@microsoft/fetch-event-source";
//#region src/provider/evalSvcContext.ts
var EvalSvcContext = createContext(null);
function useEvalSvc() {
	const ctx = useContext(EvalSvcContext);
	if (!ctx) throw new Error("useEvalSvc must be used inside <EvalSvcProvider>");
	return ctx;
}
//#endregion
//#region src/hooks/cacheKeys.ts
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
	settings: { one: ["evalSvc", "settings"] }
};
//#endregion
//#region src/hooks/useTestCases.ts
function useTestCases(args = {}) {
	const { http } = useEvalSvc();
	const params = {};
	if (args.search) params.search = args.search;
	if (args.evalType) params.evalType = args.evalType;
	if (args.tags?.length) params.tags = args.tags.join(",");
	if (args.enabledOnly !== void 0) params.enabledOnly = args.enabledOnly;
	if (args.limit !== void 0) params.limit = args.limit;
	if (args.cursor) params.cursor = args.cursor;
	return useQuery({
		queryKey: cacheKeys.testCases.list(params),
		queryFn: async () => {
			return (await http.get("/test-cases", { params })).data;
		}
	});
}
//#endregion
//#region src/hooks/useTestCase.ts
function useTestCase(id) {
	const { http } = useEvalSvc();
	return useQuery({
		queryKey: cacheKeys.testCases.one(id),
		queryFn: async () => {
			return (await http.get(`/test-cases/${id}`)).data;
		},
		enabled: Boolean(id)
	});
}
//#endregion
//#region src/hooks/useCreateTestCase.ts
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
//#endregion
//#region src/hooks/useUpdateTestCase.ts
function useUpdateTestCase() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async ({ id, dto }) => {
			return (await http.patch(`/test-cases/${id}`, dto)).data;
		},
		onSuccess: (_data, { id }) => {
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.one(id) });
		}
	});
}
//#endregion
//#region src/hooks/useDeleteTestCase.ts
function useDeleteTestCase() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async (id) => {
			await http.delete(`/test-cases/${id}`);
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
		}
	});
}
//#endregion
//#region src/hooks/useCloneTestCase.ts
function useCloneTestCase() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async ({ id, name }) => {
			return (await http.post(`/test-cases/${id}/clone`, { name })).data;
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
		}
	});
}
//#endregion
//#region src/hooks/useSaveAndRun.ts
function useSaveAndRun() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async ({ id, dto }) => {
			await http.patch(`/test-cases/${id}`, dto);
			return (await http.post(`/test-cases/${id}/run`)).data;
		},
		onSuccess: (_data, { id }) => {
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.one(id) });
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.latestRun(id) });
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
		}
	});
}
//#endregion
//#region src/hooks/useRun.ts
function useRun(id) {
	const { http } = useEvalSvc();
	return useQuery({
		queryKey: cacheKeys.runs.one(id),
		queryFn: async () => {
			return (await http.get(`/runs/${id}`)).data;
		},
		enabled: Boolean(id)
	});
}
//#endregion
//#region src/hooks/useRunCells.ts
function useRunCells(runId, args = {}) {
	const { http } = useEvalSvc();
	const params = {};
	if (args.status) params.status = args.status;
	if (args.provider) params.provider = args.provider;
	if (args.modelId) params.modelId = args.modelId;
	return useQuery({
		queryKey: [...cacheKeys.runs.cells(runId), params],
		queryFn: async () => {
			return (await http.get(`/runs/${runId}/cells`, { params })).data;
		},
		enabled: Boolean(runId)
	});
}
//#endregion
//#region src/hooks/useRunHistory.ts
function useRunHistory(testCaseId) {
	const { http } = useEvalSvc();
	return useInfiniteQuery({
		queryKey: cacheKeys.testCases.history(testCaseId),
		queryFn: async ({ pageParam }) => {
			const params = { limit: 20 };
			if (pageParam) params.cursor = pageParam;
			return (await http.get(`/test-cases/${testCaseId}/runs`, { params })).data;
		},
		initialPageParam: void 0,
		getNextPageParam: (lastPage) => lastPage.nextCursor ?? void 0,
		enabled: Boolean(testCaseId)
	});
}
//#endregion
//#region src/hooks/useLatestRunForTestCase.ts
var LATEST_RUN_STALE_MS = 15e3;
function useLatestRunForTestCase(testCaseId) {
	const { http } = useEvalSvc();
	return useQuery({
		queryKey: cacheKeys.testCases.latestRun(testCaseId),
		queryFn: async () => {
			try {
				return (await http.get(`/test-cases/${testCaseId}/runs/latest`)).data;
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
//#endregion
//#region src/hooks/useLatestRunsForTestCases.ts
var LATEST_RUNS_STALE_MS = 15e3;
function useLatestRunsForTestCases(testCaseIds) {
	const { http } = useEvalSvc();
	const ids = [...new Set(testCaseIds)].sort();
	const query = useQuery({
		queryKey: cacheKeys.testCases.latestRunsBatch(ids),
		queryFn: async () => {
			return (await http.get("/runs/latest", { params: { testCaseIds: ids.join(",") } })).data;
		},
		enabled: ids.length > 0,
		staleTime: LATEST_RUNS_STALE_MS,
		refetchOnWindowFocus: false
	});
	return {
		byTestCaseId: useMemo(() => {
			const m = /* @__PURE__ */ new Map();
			for (const run of query.data ?? []) m.set(run.testCaseId, run);
			return m;
		}, [query.data]),
		isLoading: ids.length > 0 && query.isLoading
	};
}
//#endregion
//#region src/hooks/useRerunCell.ts
function useRerunCell() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async ({ runId, cellId }) => {
			return (await http.post(`/runs/${runId}/cells/${cellId}/rerun`)).data;
		},
		onSuccess: (_data, { runId }) => {
			qc.invalidateQueries({ queryKey: cacheKeys.runs.cells(runId) });
			qc.invalidateQueries({ queryKey: cacheKeys.runs.one(runId) });
		}
	});
}
//#endregion
//#region src/hooks/useRerunRun.ts
function useRerunRun() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async ({ testCaseId }) => {
			return (await http.post(`/test-cases/${testCaseId}/run`)).data;
		},
		onSuccess: (_data, { testCaseId }) => {
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.latestRun(testCaseId) });
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.history(testCaseId) });
			qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
		}
	});
}
//#endregion
//#region src/hooks/useAddCellAndRun.ts
function useAddCellAndRun() {
	const { http } = useEvalSvc();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: async ({ runId, provider, modelId }) => {
			return (await http.post(`/runs/${runId}/cells`, {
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
//#endregion
//#region src/hooks/useCatalogModels.ts
function useCatalogModels() {
	const { http } = useEvalSvc();
	return useQuery({
		queryKey: cacheKeys.catalog.models,
		queryFn: async () => {
			return (await http.get("/catalog/models")).data;
		},
		staleTime: 600 * 1e3
	});
}
//#endregion
//#region src/hooks/useRunEventsSse.ts
/**
* Thrown to tell fetchEventSource to STOP retrying. The library retries on any
* onerror that returns (or throws a non-FatalError); throwing this signals a
* non-recoverable condition (auth failure, wrong content-type) where retrying
* is pointless.
*/
var SseFatalError = class extends Error {};
/** Base reconnect backoff for transient errors (ms). */
var SSE_RETRY_MS = 2e3;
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
		if (!runId || !enabled) {
			console.debug(`[SSE] effect skip runId=${runId ?? "null"} enabled=${enabled}`);
			return;
		}
		const ctrl = new AbortController();
		abortRef.current = ctrl;
		const url = `${config.baseURL}/runs/${runId}/events`;
		console.debug(`[SSE] effect open runId=${runId} url=${url}`);
		const connect = async () => {
			const auth = authRef.current;
			const extraHeaders = auth.mode === "header" ? await auth.getHeaders() : {};
			fetchEventSource(url, {
				credentials: auth.mode === "header" ? "same-origin" : "include",
				headers: extraHeaders,
				signal: ctrl.signal,
				onopen: async (response) => {
					console.debug(`[SSE] onopen runId=${runId} status=${response.status} contentType=${response.headers.get("content-type") ?? "null"}`);
					const contentType = response.headers.get("content-type");
					if (response.status === 401 || response.status === 403) throw new SseFatalError(`SSE auth failed (${response.status})`);
					if (!response.ok || !contentType?.includes(EventStreamContentType)) throw new SseFatalError(`SSE expected ${EventStreamContentType}, got status=${response.status} contentType=${contentType ?? "null"}`);
					qc.invalidateQueries({ queryKey: cacheKeys.runs.cells(runId) });
				},
				onmessage(ev) {
					if (!ev.data) {
						console.debug(`[SSE] onmessage empty runId=${runId} event=${ev.event}`);
						return;
					}
					let event;
					try {
						event = JSON.parse(ev.data);
					} catch (e) {
						console.warn(`[SSE] onmessage JSON parse fail runId=${runId} data=${ev.data}`, e);
						return;
					}
					console.debug(`[SSE] onmessage runId=${runId} type=${event.type}`);
					if (event.type === "cell.status") patchCellStatus(qc, runId, event.cellId, event.status);
					else if (event.type === "cell.completed") {
						patchCellStatus(qc, runId, event.cellId, event.status);
						patchRunCounters(qc, runId, event);
						qc.invalidateQueries({ queryKey: cacheKeys.runs.cells(runId) });
					} else if (event.type === "run.completed") {
						console.debug(`[SSE] run.completed processing runId=${runId} status=${event.status}`);
						patchRunStatus(qc, runId, event.status);
						qc.invalidateQueries({ queryKey: cacheKeys.runs.one(runId) });
						qc.invalidateQueries({ queryKey: cacheKeys.runs.cells(runId) });
						ctrl.abort();
					}
				},
				onclose() {
					console.debug(`[SSE] onclose runId=${runId} aborted=${ctrl.signal.aborted}`);
				},
				onerror(err) {
					if (ctrl.signal.aborted) {
						console.debug(`[SSE] onerror after abort runId=${runId}`);
						return;
					}
					if (err instanceof SseFatalError) {
						console.warn(`[SSE] fatal, not retrying runId=${runId}`, err);
						throw err;
					}
					console.warn(`[SSE] transient error, retrying runId=${runId}`, err);
					return SSE_RETRY_MS;
				}
			}).catch((err) => {
				console.debug(`[SSE] fetchEventSource promise rejected runId=${runId}`, err);
			});
		};
		connect().catch((err) => {
			console.warn(`[SSE] connect() rejected runId=${runId}`, err);
		});
		return () => {
			console.debug(`[SSE] effect cleanup abort runId=${runId}`);
			ctrl.abort();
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
//#endregion
//#region src/hooks/useEvalSettings.ts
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
		}
	});
}
//#endregion
export { useEvalSvc as S, useCreateTestCase as _, useAddCellAndRun as a, cacheKeys as b, useLatestRunsForTestCases as c, useRunCells as d, useRun as f, useUpdateTestCase as g, useDeleteTestCase as h, useCatalogModels as i, useLatestRunForTestCase as l, useCloneTestCase as m, useUpdateEvalSettings as n, useRerunRun as o, useSaveAndRun as p, useRunEventsSse as r, useRerunCell as s, useEvalSettings as t, useRunHistory as u, useTestCase as v, EvalSvcContext as x, useTestCases as y };

//# sourceMappingURL=hooks-DX8-yXF2.js.map