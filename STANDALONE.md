# Standalone Integration Guide (`@redbricksoftware/eval-svc-ui`)

`@redbricksoftware/eval-svc-ui` is a **standalone, domain-agnostic React component library + TanStack Query hooks** for [`@redbricksoftware/eval-svc`](https://github.com/redbricksoftware/eval-svc). It has **zero KineticFlux package or domain dependencies**.

Its companion packages are:
- **Backend service:** `@redbricksoftware/eval-svc` (`github:redbricksoftware/eval-svc`)
- **TypeScript SDK & proxy helpers:** `@redbricksoftware/eval-svc-sdk` (`github:redbricksoftware/eval-svc-sdk`)

---

## 1. Integration Modes

| Mode | Import Entry | Best For |
| --- | --- | --- |
| **Full Admin Console** | `@redbricksoftware/eval-svc-ui` | Drop-in `<EvalAdminConsole />` with test-case CRUD, editor, live SSE results, run history, and settings pages |
| **Individual Pages / Tabs** | `@redbricksoftware/eval-svc-ui` | Mounting `TestCasesListPage`, `TestCaseDetailPage`, `EditorTab`, `ResultsTab`, `HistoryTab`, or `SettingsPage` inside your own routes |
| **Headless / Hooks-Only** | `@redbricksoftware/eval-svc-ui/hooks` + `@redbricksoftware/eval-svc-ui/provider` | Building a custom UI without pulling in the component tree (no Tailwind required) |

---

## 2. Host App Prerequisites (Full UI)

### Peer Dependencies
Install the peer dependencies declared in [`package.json`](./package.json) (not bundled, to avoid duplicate runtime instances):

```bash
npm i @codemirror/lang-json @codemirror/lint @microsoft/fetch-event-source \
      @radix-ui/react-dialog @tanstack/react-query @uiw/react-codemirror \
      axios i18next react react-dom react-hook-form react-i18next \
      react-router zod
```

### Styling (Precompiled CSS or Tailwind Scan)
For **non-Tailwind hosts**, import the precompiled, **preflight-free** stylesheet once in your app entrypoint (it omits Tailwind Preflight so it won't reset your existing CSS):

```ts
import '@redbricksoftware/eval-svc-ui/styles.css';
```

For **Tailwind hosts**, skip `styles.css` and point your Tailwind scanner at the package's `dist/` folder:

- **Tailwind v4** (in your root CSS file):
  ```css
  @import "tailwindcss";
  @source "../node_modules/@redbricksoftware/eval-svc-ui/dist";
  ```
- **Tailwind v3** (in `tailwind.config.js`):
  ```js
  content: [
    './src/**/*.{ts,tsx}',
    './node_modules/@redbricksoftware/eval-svc-ui/dist/**/*.js',
  ],
  ```

### i18next Initialization
`react-i18next` is a peer dependency. Your host app **must initialize `i18next` with `initReactI18next` before `<EvalSvcProvider>` mounts**.

`<EvalSvcProvider>` idempotently attaches the English `evalSvc` bundle to the shared `i18next` singleton during render (`addResourceBundle(..., deep=true, overwrite=false)`), so host overrides and extra locales are preserved.

To supply translations or override labels:
```ts
import { EVAL_SVC_I18N_NS, evalSvcEnResources } from '@redbricksoftware/eval-svc-ui';
// Use EVAL_SVC_I18N_NS ('evalSvc') when adding your own locale bundles.
```

### Routing & Auth Gating
Mount `<EvalAdminConsole />` on a **react-router splat route** (`/*`):

```tsx
import { Routes, Route } from 'react-router';
import { EvalSvcProvider, EvalAdminConsole } from '@redbricksoftware/eval-svc-ui';

export function EvalSection() {
  return (
    <EvalSvcProvider
      config={{
        baseURL: '/admin/eval-svc', // or 'https://api.example.com/admin/eval-svc'
        auth: {
          mode: 'header',
          getHeaders: async () => ({ Authorization: `Bearer ${await getAccessToken()}` }),
        },
        onError: (err) => console.error('eval-svc error', err),
      }}
    >
      <Routes>
        <Route path="/eval/*" element={<EvalAdminConsole />} />
      </Routes>
    </EvalSvcProvider>
  );
}
```

> **Note:** Gate access in your host router and **omit** `requirePermission`. Passing `requirePermission={false}` renders a default `<NotAuthorized missingPermission="PLATFORM_ADMIN" />` fallback.

### `EvalSvcConfig` Options
- **`baseURL`** *(required)*: Absolute `http(s)://...` URL **or** root-relative path starting with `/` (e.g. `'/admin/eval-svc'`). Must point at your authenticated backend proxy — **never** directly at `eval-svc`.
- **`auth`** *(required)*:
  - `{ mode: 'cookie' }` — sends credentials (`withCredentials: true` / `credentials: 'include'`).
  - `{ mode: 'header'; getHeaders: () => Record<string, string> | Promise<Record<string, string>> }` — called fresh on every HTTP request and SSE reconnect. `useRunEventsSse` automatically retries up to 2 times on `401` after re-resolving headers.
- **`onError`**: Called on `5xx`, network failures (with credential fields scrubbed), and render-time errors caught by `EvalSvcErrorBoundary`.
- **`intlLocale` / `dateFnsLocale`**: Optional localization for absolute and relative timestamps.
- **`queryClient`**: Optional prop on `<EvalSvcProvider>` to explicitly share a TanStack Query client (defaults to the ambient host `QueryClientContext` if present, otherwise creates an isolated client).

### Vitest Host Tests
If your host app runs Vitest and mounts components from `eval-svc-ui`, inline both `i18next` and `@redbricksoftware/eval-svc-ui` so the `i18next` singleton is shared across module boundaries:

```ts
// vitest.config.ts
test: {
  server: { deps: { inline: ['i18next', '@redbricksoftware/eval-svc-ui'] } },
}
```

---

## 3. Backend Proxy Requirement

The browser never calls `eval-svc` directly (`eval-svc` has no user auth and no CORS). Your backend must expose an authenticated reverse proxy matching `baseURL` that:
1. Enforces admin authorization.
2. Strips the mount prefix and injects `Authorization: Bearer <EVAL_INTERNAL_TOKEN>`.
3. Blocks `/internal/*` (returns `403`).
4. Streams `GET /runs/:id/events` as SSE without buffering or body timeouts.

See **`@redbricksoftware/eval-svc-sdk/proxy`** (and **`STANDALONE.md` in `@redbricksoftware/eval-svc`**) for drop-in Node/Express/Nest and Web Fetch/Next.js proxy handlers.

---

## 4. Development & `dist/` Contract

`dist/` is **committed and shipped** because consumers install via GitHub URLs.

```bash
npm run typecheck
npx tsc -p tsconfig.test.json --noEmit
npm run lint
npm run build
npm test
npm run check:dist   # rebuilds dist/ and fails if committed dist/ drifts
```

---

## 5. Copy-Paste Agent Prompt for Pickup Consumers

```text
You are integrating `@redbricksoftware/eval-svc-ui` into this React project.
Read `STANDALONE.md` and `README.md` in `eval-svc-ui` first, then execute
these steps:

1. Install package & peer dependencies:
   - Install `@redbricksoftware/eval-svc-ui` (`github:redbricksoftware/eval-svc-ui`)
     and all required peer deps listed in `STANDALONE.md` §2 (matching React 19,
     react-router v8, @tanstack/react-query v5, i18next v27, react-i18next v18,
     zod v4, etc.).
   - For Full UI mode, either `import '@redbricksoftware/eval-svc-ui/styles.css'`
     (non-Tailwind hosts; preflight-free) or configure Tailwind to scan
     `node_modules/@redbricksoftware/eval-svc-ui/dist` (`@source` for Tailwind v4
     or `content` for Tailwind v3).
   - If the app does NOT use Tailwind/react-router/Radix, use the headless
     `@redbricksoftware/eval-svc-ui/hooks` + `@redbricksoftware/eval-svc-ui/provider`
     entrypoints instead.

2. Wire provider & routes:
   - Ensure `i18next` is initialized with `initReactI18next` before first render.
   - Wrap the eval section in `<EvalSvcProvider config={...}>` pointing
     `baseURL` at this project's authenticated backend proxy (e.g.
     `/admin/eval-svc`), NOT directly at `eval-svc`.
   - Choose `auth: { mode: 'cookie' }` or `{ mode: 'header', getHeaders }`.
   - Mount `<EvalAdminConsole />` on a splat route (e.g. `/eval/*`) behind your
     own auth/admin guard, omitting `requirePermission`.

3. Tests & verification:
   - If using Vitest, add
     `server: { deps: { inline: ['i18next', '@redbricksoftware/eval-svc-ui'] } }`.
   - Verify typecheck, build, and that styles render properly on the list,
     detail/editor, results (SSE live updates), history, and settings pages.
```
