<h1 align="center">@redbricksoftware/eval-svc-ui</h1>

<p align="center">
  Standalone React component library and TanStack Query hooks for the <a href="https://github.com/redbricksoftware/eval-svc"><code>eval-svc</code></a> admin UI — authoring test cases, streaming live SSE runs, and inspecting diffs, judge verdicts, and settings.
</p>

<p align="center">
  <a href="https://github.com/redbricksoftware/eval-svc-ui/blob/main/package.json"><img src="https://img.shields.io/github/package-json/v/redbricksoftware/eval-svc-ui?color=0ea5e9&label=version" alt="Version" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/redbricksoftware/eval-svc-ui?color=22c55e" alt="License" /></a>
  <a href="https://github.com/redbricksoftware/eval-svc-ui/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/redbricksoftware/eval-svc-ui/ci.yml?branch=main&label=build" alt="Build Status" /></a>
  <img src="https://img.shields.io/badge/CSS-preflight--free-10b981" alt="Preflight-free CSS" />
  <a href="https://github.com/sponsors/redbricksoftware"><img src="https://img.shields.io/badge/Sponsor-GitHub%20Sponsors-ea4aaa?logo=githubsponsors&logoColor=white" alt="Sponsor RedBrick Software" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/TanStack%20Query-5-FF4154?logo=reactquery&logoColor=white" alt="TanStack Query 5" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8" />
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> ·
  <a href="#standalone--external-use">Standalone Setup</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#mounting">Mounting</a> ·
  <a href="#entry-points">Entry Points</a> ·
  <a href="#license">License</a>
</p>

The eval service is never called from the browser directly; all traffic is
**proxied through your backend** (e.g. `/admin/eval-svc/*`). This library's
hooks issue requests against a `baseURL` you point at that proxy.

Install via a GitHub URL dependency (`github:redbricksoftware/eval-svc-ui`).
Companion packages: [`@redbricksoftware/eval-svc`](https://github.com/redbricksoftware/eval-svc)
and [`@redbricksoftware/eval-svc-sdk`](https://github.com/redbricksoftware/eval-svc-sdk).

## Screenshots

### Test Cases List

![Test Cases List](https://raw.githubusercontent.com/redbricksoftware/eval-svc-ui/main/docs/screenshots/test-cases-list.png)

### Run Results, JSON Diff & LLM Judge Verdict

![Run Results with side-by-side JSON diff and LLM judge verdict](https://raw.githubusercontent.com/redbricksoftware/eval-svc-ui/main/docs/screenshots/run-results.png)

### Test Case Editor

![Test Case Editor with CodeMirror JSON editor and multi-model picker](https://raw.githubusercontent.com/redbricksoftware/eval-svc-ui/main/docs/screenshots/test-case-editor.png)

### Run History

![Run History table](https://raw.githubusercontent.com/redbricksoftware/eval-svc-ui/main/docs/screenshots/run-history.png)

### Settings

![Settings page for judge model, Ollama URL, and provider API keys](https://raw.githubusercontent.com/redbricksoftware/eval-svc-ui/main/docs/screenshots/settings.png)

## Standalone & External Use

This library is **fully standalone and domain-agnostic** — it has zero
KineticFlux package or domain dependencies and ships an optional precompiled
stylesheet (`@redbricksoftware/eval-svc-ui/styles.css`, preflight-free) for
non-Tailwind hosts.

See **[`STANDALONE.md`](./STANDALONE.md)** for the complete integration guide:
Full UI vs. headless `/hooks` mode, **styling (`styles.css` or Tailwind
`@source`)**, `i18next` initialization, splat-route mounting, `EvalSvcConfig`
options, using `@redbricksoftware/eval-svc-sdk/proxy`, and Vitest setup.

### Quick Agent Prompt (Pickup Consumers)

Paste this prompt into a coding agent inside the consuming React project:

```text
Integrate `@redbricksoftware/eval-svc-ui` into this React project using its
`STANDALONE.md` guide:
1. Install `@redbricksoftware/eval-svc-ui` and its peer dependencies (or use
   `@redbricksoftware/eval-svc-ui/hooks` + `/provider` for headless mode).
2. Styling (Full UI mode):
   - Non-Tailwind app: `import '@redbricksoftware/eval-svc-ui/styles.css';`
     (preflight-free, won't reset host CSS).
   - Tailwind app: scan `node_modules/@redbricksoftware/eval-svc-ui/dist`
     (`@source` in v4 / `content` in v3) instead.
3. Ensure `i18next` is initialized with `initReactI18next` before render.
4. Wrap the eval section in `<EvalSvcProvider config={{ baseURL, auth, onError }}>`
   pointing `baseURL` at your authenticated backend proxy (use
   `@redbricksoftware/eval-svc-sdk/proxy`), and mount `<EvalAdminConsole />` on
   a splat route (`/eval/*`) behind your own auth guard (omit `requirePermission`).
5. For Vitest, inline `['i18next', '@redbricksoftware/eval-svc-ui']` in
   `test.server.deps.inline`. Verify typecheck, build, styling, and live SSE
   updates.
```

## Installation

This package declares its UI runtime as **peer dependencies** — the host app
must already provide them (they are not bundled, to avoid duplicate React /
react-query / react-router instances). Install the package alongside its peers:

```bash
npm i @codemirror/lang-json @codemirror/lint @microsoft/fetch-event-source \
      i18next react-i18next \
      @radix-ui/react-dialog \
      @tanstack/react-query @uiw/react-codemirror \
      axios react react-dom react-hook-form react-router zod
```

(`web/` already has all of these.) The exact accepted ranges are the
`peerDependencies` block in [`package.json`](./package.json).

## Mounting

The host mounts `<EvalAdminConsole />` under a **router splat route** (e.g.
`/admin/eval/*`) inside an `<EvalSvcProvider config={…}>`. The console renders
its own internal `<Routes>` (test-case list, `new`, `:id` detail, `settings`),
so it needs the splat (`/*`) to own everything below its mount base.

```tsx
import { Routes, Route } from 'react-router';
import { EvalSvcProvider, EvalAdminConsole } from '@redbricksoftware/eval-svc-ui';

function AdminEvalSection() {
  return (
    <EvalSvcProvider
      config={{
        baseURL: 'https://api.example.com/admin/eval-svc',
        auth: { mode: 'cookie' },
        onError: (err) => toast.error(String(err)),
      }}
    >
      <Routes>
        {/* splat — the console owns its own subroutes below this base */}
        <Route path="/admin/eval/*" element={<EvalAdminConsole />} />
      </Routes>
    </EvalSvcProvider>
  );
}
```

Requirements:

- A **react-router** context must be present above the console (it calls
  `useNavigate` / `useParams` and renders nested `<Routes>`).
- A **host-provided i18next instance** must be initialized (via
  `initReactI18next`) before first render — `react-i18next` is a peer dep and
  this library attaches its namespace to the host's singleton (see [i18n](#i18n)).
- The provider establishes its own react-query `QueryClient` by default; pass
  `queryClient` to `<EvalSvcProvider>` to share an existing one.

You can also mount the individual page components instead of the whole console
— `TestCasesListPage`, `TestCaseDetailPage`, `EditorTab`, `ResultsTab`,
`HistoryTab`, `SettingsPage` — wiring up routes yourself. They have the same
provider/router/i18n requirements.

`EvalAdminConsole` accepts an optional `requirePermission?: boolean`; pass
`false` to render `<NotAuthorized />` (when omitted, the host is assumed to have
already gated access).

## `EvalSvcConfig`

The shape passed to `<EvalSvcProvider config={…}>` (from
[`src/provider/config.ts`](./src/provider/config.ts)):

| Field           | Type                                                                                   | Required | Notes |
| --------------- | -------------------------------------------------------------------------------------- | :------: | ----- |
| `baseURL`       | `string`                                                                               |    ✅    | Absolute `http(s)` URL of the eval-svc proxy (e.g. `…/admin/eval-svc`). A relative path is rejected at mount. |
| `auth`          | `{ mode: 'cookie' }` \| `{ mode: 'header'; getHeaders }`                                |    ✅    | `cookie` sets `withCredentials` on the axios client (session-cookie auth). `header` calls `getHeaders()` fresh on every request — `getHeaders: () => Record<string,string> \| Promise<…>` (e.g. an `Authorization` bearer header). |
| `onError`       | `(err: unknown) => void`                                                                |          | Called on 5xx / network failures (and render-time crashes inside the console) so the host can toast / report. 4xx domain errors do not fire it — handle them at the call site via `parseEvalSvcError`. |
| `intlLocale`    | `string`                                                                                |          | BCP-47 tag (e.g. `'fr-FR'`) for absolute timestamp formatting. Defaults to the runtime locale. |
| `dateFnsLocale` | `import('date-fns').Locale`                                                             |          | date-fns locale (e.g. `import { fr } from 'date-fns/locale'`) for relative-time strings. Independent of `intlLocale`. |

The config is validated at provider mount (`validateEvalSvcConfig`) so a
malformed config fails loudly up-front rather than lazily on the first request.

## i18n

Strings live under a single i18next namespace, exported as `EVAL_SVC_I18N_NS`
(`'evalSvc'`). `<EvalSvcProvider>` **auto-registers the English `evalSvc` bundle
on the host's shared i18next instance** when the provider module loads — so in
the common case the host does nothing.

Registration is idempotent and non-destructive (`addResourceBundle(…, deep=true,
overwrite=false)`), so host overrides and additional locales are preserved.

For eager registration (e.g. at i18next init time) or to add locales, the
library exports:

- `registerEvalSvcI18n(instance?)` — attach the English bundle to a given
  i18next instance (defaults to the `i18next` singleton `react-i18next` reads).
- `evalSvcEnResources` — the raw English resource object, to merge yourself.
- `EVAL_SVC_I18N_NS` — the namespace constant (`'evalSvc'`).

Only English ships with the package; the host supplies any additional locales
for the `evalSvc` namespace.

## Entry points

| Specifier                        | Surface |
| -------------------------------- | ------- |
| `@redbricksoftware/eval-svc-ui`       | Full surface: `EvalSvcProvider`, `EvalAdminConsole`, page components, shared components (`JsonEditor`, `EvalSvcErrorBoundary`, `NotAuthorized`), validation helpers, i18n exports, `parseEvalSvcError`, **and** all the hooks. |
| `@redbricksoftware/eval-svc-ui/hooks` | Slim hooks-only entry (react-query hooks + `cacheKeys`) for consumers composing their own UI, without pulling the component tree. |

The field-level building blocks (`EvalTypePicker`, `ModelsPicker`,
`ModelResultRow`, etc.) are intentionally **not** exported — mount a page (or a
tab) and let it compose its own children.

## Development

`dist/` is **committed and shipped** — consumers pull the prebuilt JS via the
GitHub-URL dependency, not source, so a stale `dist/` silently breaks every
consumer (undefined exports / missing modules).

After cloning, install the git hooks once:

```bash
npm run hooks:install
```

This wires `.githooks`:

- **pre-commit** auto-bumps the patch version in `package.json` on every source
  commit, so each build maps to a distinct, traceable version (bypass once with
  `git commit --no-verify`). A `dist/`-only commit is **not** bumped — the built
  bundle embeds the version it was built from, so a rebuilt-`dist/` commit rides
  along at the same version.
- **pre-push** runs `npm run check:dist`, which does a clean rebuild and
  **blocks the push if the committed `dist/` differs from a fresh build**. Run
  `npm run build`, commit `dist/`, and push again.

Other scripts:

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint src test
npm test            # vitest run
npm run build       # vite build (emits dist/)
```

## Contributing

Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). Please report security problems privately, as described in [SECURITY.md](SECURITY.md).

## License

[MIT](./LICENSE)
