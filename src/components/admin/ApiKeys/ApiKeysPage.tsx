import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useCreateEvalApiKey,
  useEvalApiKeys,
  useRevokeEvalApiKey,
  type EvalMcpRole,
  type IssuedEvalApiKeyDTO,
} from '../../../hooks/useEvalApiKeys';
import { parseEvalSvcError } from '../../../errors/parseEvalSvcError';
import { EVAL_SVC_I18N_NS } from '../../../i18n';

const ROLES: EvalMcpRole[] = ['viewer', 'operator', 'admin'];
const ROLE_LABEL_KEYS: Record<EvalMcpRole, string> = {
  viewer: 'apiKeys.roles.viewer',
  operator: 'apiKeys.roles.operator',
  admin: 'apiKeys.roles.admin',
};
const SCOPES = ['eval:read', 'eval:write', 'eval:admin'] as const;

export function ApiKeysPage() {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const keys = useEvalApiKeys();
  const createKey = useCreateEvalApiKey();
  const revokeKey = useRevokeEvalApiKey();

  const [name, setName] = useState('');
  const [role, setRole] = useState<EvalMcpRole>('operator');
  const [selectedScopes, setSelectedScopes] = useState<string[]>([]);
  const [issued, setIssued] = useState<IssuedEvalApiKeyDTO | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!copied) return;
    timerRef.current = setTimeout(() => setCopied(false), 1500);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [copied]);

  function toggleScope(scope: string) {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope],
    );
  }

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    try {
      const created = await createKey.mutateAsync({
        name: name.trim(),
        role,
        ...(selectedScopes.length > 0 ? { scopes: selectedScopes } : {}),
      });
      setIssued(created);
      setCopied(false);
      setCopyError(null);
      setName('');
      setSelectedScopes([]);
    } catch (err) {
      setError(parseEvalSvcError(err).message || t('apiKeys.loadError'));
    }
  }

  async function handleCopy() {
    if (!issued) return;
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(issued.plaintext);
      setCopied(true);
    } catch {
      setCopyError(t('apiKeys.copyFailed'));
    }
  }

  function handleRevoke(id: string) {
    setError(null);
    revokeKey.mutate(id, {
      onSuccess: () => {
        if (issued?.id === id) setIssued(null);
      },
      onError: (err) => {
        setError(parseEvalSvcError(err).message || t('apiKeys.loadError'));
      },
    });
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 space-y-6" data-testid="api-keys-page">
      <header>
        <h1 className="text-2xl font-semibold text-gray-900">{t('apiKeys.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('apiKeys.subtitle')}</p>
      </header>

      {issued && (
        <div
          role="status"
          className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm space-y-2"
        >
          <p className="font-semibold text-amber-900">{t('apiKeys.oneTimeTitle')}</p>
          <code className="block break-all rounded bg-white px-2 py-1 text-xs border border-amber-200">
            {issued.plaintext}
          </code>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="h-8 cursor-pointer rounded-md border border-gray-300 bg-white px-3 text-xs font-medium text-gray-800 hover:bg-gray-50"
            >
              {copied ? t('apiKeys.copied') : t('apiKeys.copy')}
            </button>
            <button
              type="button"
              onClick={() => setIssued(null)}
              className="h-8 cursor-pointer rounded-md border border-gray-300 bg-white px-3 text-xs font-medium text-gray-800 hover:bg-gray-50"
            >
              {t('apiKeys.done')}
            </button>
          </div>
          {copyError && (
            <p role="alert" className="text-xs text-red-700">
              {copyError}
            </p>
          )}
        </div>
      )}

      <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
        <form onSubmit={(e) => void handleIssue(e)} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block text-xs font-medium text-gray-700 sm:col-span-2">
              {t('apiKeys.nameLabel')}
              <input
                required
                placeholder={t('apiKeys.namePlaceholder')}
                className="mt-1 block h-9 w-full rounded-md border border-gray-300 px-3 text-sm"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="block text-xs font-medium text-gray-700">
              {t('apiKeys.roleLabel')}
              <select
                className="mt-1 block h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm"
                value={role}
                onChange={(e) => setRole(e.target.value as EvalMcpRole)}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(ROLE_LABEL_KEYS[r])}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <fieldset className="flex flex-wrap items-center gap-3 text-xs">
            <legend className="mb-1 text-xs font-medium text-gray-700">
              {t('apiKeys.scopesLabel')}
            </legend>
            {SCOPES.map((s) => (
              <label key={s} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedScopes.includes(s)}
                  onChange={() => toggleScope(s)}
                />
                <span className="font-mono">{s}</span>
              </label>
            ))}
          </fieldset>

          <div>
            <button
              type="submit"
              disabled={!name.trim() || createKey.isPending}
              className="h-9 cursor-pointer rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {createKey.isPending ? t('apiKeys.issuing') : t('apiKeys.issueButton')}
            </button>
          </div>
        </form>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-5">
        {keys.isLoading && (
          <p className="text-sm text-gray-500">{t('apiKeys.loading')}</p>
        )}
        {keys.isError && (
          <p role="alert" className="text-sm text-red-700">
            {t('apiKeys.loadError')}
          </p>
        )}
        {keys.data && keys.data.length === 0 && (
          <p className="text-sm text-gray-500">{t('apiKeys.empty')}</p>
        )}
        {keys.data && keys.data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="py-2 pr-3">{t('apiKeys.columns.prefix')}</th>
                  <th className="py-2 pr-3">{t('apiKeys.columns.name')}</th>
                  <th className="py-2 pr-3">{t('apiKeys.columns.role')}</th>
                  <th className="py-2 pr-3">{t('apiKeys.columns.scopes')}</th>
                  <th className="py-2 pr-3">{t('apiKeys.columns.lastUsed')}</th>
                  <th className="py-2 pr-3">{t('apiKeys.columns.status')}</th>
                  <th className="py-2 text-right">{t('apiKeys.columns.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {keys.data.map((k) => (
                  <tr key={k.id} className="border-t border-gray-200">
                    <td className="py-2 pr-3 font-mono text-xs">{k.keyPrefix}</td>
                    <td className="py-2 pr-3 font-medium">{k.name}</td>
                    <td className="py-2 pr-3">{k.role}</td>
                    <td className="py-2 pr-3 font-mono text-xs">
                      {k.scopes.join(', ')}
                    </td>
                    <td className="py-2 pr-3 text-xs text-gray-600">
                      {k.lastUsedAt ?? t('apiKeys.neverUsed')}
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          k.revokedAt
                            ? 'bg-gray-200 text-gray-700'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {k.revokedAt ? t('apiKeys.revoked') : t('apiKeys.active')}
                      </span>
                    </td>
                    <td className="py-2 text-right">
                      {!k.revokedAt && (
                        <button
                          type="button"
                          disabled={revokeKey.isPending}
                          onClick={() => handleRevoke(k.id)}
                          className="h-8 cursor-pointer rounded-md border border-red-200 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          {t('apiKeys.revoke')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
