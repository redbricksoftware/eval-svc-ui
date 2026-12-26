import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  EvalAttachmentMimeType,
  EvalAttachmentRefDTO,
} from '@redbricksoftware/eval-svc-sdk/types';
import { useEvalSvc } from '../../../../provider/evalSvcContext';
import { useUploadAttachment } from '../../../../hooks/useUploadAttachment';
import { parseEvalSvcError } from '../../../../errors/parseEvalSvcError';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';
import { FieldError } from '../../../shared/FieldError';

const ALLOWED_MIME_TYPES: ReadonlySet<string> = new Set<EvalAttachmentMimeType>([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_ATTACHMENTS = 5;

export interface AttachmentsFieldProps {
  value: EvalAttachmentRefDTO[];
  onChange: (next: EvalAttachmentRefDTO[]) => void;
  error?: string;
  disabled?: boolean;
}

export function AttachmentsField({
  value,
  onChange,
  error,
  disabled = false,
}: AttachmentsFieldProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const latestValueRef = useRef(value);
  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);
  const uploadMutation = useUploadAttachment();
  const [uploadError, setUploadError] = useState<string | null>(null);

  const atLimit = value.length >= MAX_ATTACHMENTS;
  const isBusy = disabled || uploadMutation.isPending;

  const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadError(null);
    const added: EvalAttachmentRefDTO[] = [];
    const seenIds = new Set(latestValueRef.current.map((a) => a.id));

    for (const file of files) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        setUploadError(t('editor.attachments.errors.unsupportedType'));
        continue;
      }
      if (latestValueRef.current.length + added.length >= MAX_ATTACHMENTS) {
        setUploadError(t('validation.attachmentsTooMany'));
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
            filename: meta.filename ?? file.name,
          });
        }
      } catch (err) {
        const parsed = parseEvalSvcError(err);
        setUploadError(parsed.message || t('editor.attachments.errors.uploadFailed'));
      }
    }

    if (added.length > 0) {
      const current = latestValueRef.current;
      const currentIds = new Set(current.map((a) => a.id));
      const merged = [...current, ...added.filter((a) => !currentIds.has(a.id))];
      onChange(merged);
    }
  };

  const handleRemove = (id: string) => {
    setUploadError(null);
    onChange(value.filter((a) => a.id !== id));
  };

  return (
    <div className="space-y-2" data-testid="attachments-field">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-700">
          {t('editor.attachments.label')}
        </label>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">
            {t('editor.attachments.count', { count: value.length, max: MAX_ATTACHMENTS })}
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            disabled={isBusy || atLimit}
            aria-label={t('editor.attachments.inputAria')}
            onChange={(e) => void handleFiles(e)}
          />
          <button
            type="button"
            disabled={isBusy || atLimit}
            onClick={() => fileInputRef.current?.click()}
            className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50"
          >
            {uploadMutation.isPending
              ? t('editor.attachments.uploading')
              : t('editor.attachments.addButton')}
          </button>
        </div>
      </div>

      <p className="text-xs text-gray-500">{t('editor.attachments.hint')}</p>

      {value.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {value.map((att) => (
            <li
              key={att.id}
              className="group relative flex flex-col overflow-hidden rounded-md border border-gray-200 bg-gray-50"
            >
              <AttachmentThumbnail attachment={att} />
              <div className="flex items-center justify-between gap-1 px-2 py-1">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-medium text-gray-700" title={att.filename ?? att.id}>
                    {att.filename ?? att.id.slice(0, 8)}
                  </p>
                  <p className="text-[10px] uppercase text-gray-400">
                    {att.mimeType.replace('image/', '')}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleRemove(att.id)}
                  aria-label={t('editor.attachments.removeAria', { name: att.filename ?? att.id })}
                  className="shrink-0 rounded px-1.5 py-0.5 text-xs text-gray-500 hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-40"
                >
                  ×
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <FieldError message={uploadError ?? error} />
    </div>
  );
}

function AttachmentThumbnail({ attachment }: { attachment: EvalAttachmentRefDTO }) {
  const { config, http } = useEvalSvc();
  const isCookieMode = config.auth.mode === 'cookie';
  const directSrc = `${config.baseURL.replace(/\/+$/, '')}/attachments/${encodeURIComponent(attachment.id)}`;
  const [blobState, setBlobState] = useState<{ id: string; url: string } | null>(null);

  useEffect(() => {
    if (isCookieMode) return;
    const controller = new AbortController();
    let cancelled = false;
    let objectUrl: string | null = null;
    void http
      .get<Blob>(`/attachments/${encodeURIComponent(attachment.id)}`, {
        responseType: 'blob',
        signal: controller.signal,
      })
      .then((res) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(res.data);
        setBlobState({ id: attachment.id, url: objectUrl });
      })
      .catch(() => {
        if (!cancelled) setBlobState(null);
      });
    return () => {
      cancelled = true;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attachment.id, http, isCookieMode]);

  const blobSrc = blobState?.id === attachment.id ? blobState.url : null;
  const src = isCookieMode ? directSrc : blobSrc;

  return (
    <div className="flex h-24 w-full items-center justify-center bg-gray-100">
      {src ? (
        <img
          src={src}
          alt={attachment.filename ?? attachment.id}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-[10px] text-gray-400">…</span>
      )}
    </div>
  );
}
