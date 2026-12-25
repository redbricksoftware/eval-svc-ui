import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { EvalAttachmentRefDTO } from '@redbricksoftware/eval-svc-sdk/types';
import { AttachmentsField } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/AttachmentsField';
import { baseUrl, defaultHandlers } from '../../../../msw-handlers';
import { renderWithProviders } from '../../../../test-utils';

const ATT_1_ID = '01900000-0000-7000-8000-000000000001';
const ATT_2_ID = '01900000-0000-7000-8000-000000000002';

const server = setupServer(...defaultHandlers);

describe('AttachmentsField', () => {
  beforeEach(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => {
    server.resetHandlers();
    server.close();
  });

  it('uploads an allowed image and calls onChange with returned metadata ref', async () => {
    server.use(
      http.post(`${baseUrl}/attachments`, () =>
        HttpResponse.json({
          id: ATT_1_ID,
          sha256: 'a'.repeat(64),
          mimeType: 'image/png',
          byteSize: 4,
          width: 1,
          height: 1,
          filename: 'slide.png',
        }),
      ),
    );
    const onChange = vi.fn();
    renderWithProviders(<AttachmentsField value={[]} onChange={onChange} />);

    const input = screen.getByLabelText('Upload image attachment') as HTMLInputElement;
    const file = new File([new Uint8Array([1, 2, 3, 4])], 'slide.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith([
        {
          id: ATT_1_ID,
          sha256: 'a'.repeat(64),
          mimeType: 'image/png',
          filename: 'slide.png',
        },
      ]);
    });
  });

  it('deduplicates when upload returns an attachment id already present', async () => {
    const existing: EvalAttachmentRefDTO[] = [
      {
        id: ATT_1_ID,
        sha256: 'a'.repeat(64),
        mimeType: 'image/png',
        filename: 'slide.png',
      },
    ];
    server.use(
      http.post(`${baseUrl}/attachments`, () =>
        HttpResponse.json({
          id: ATT_1_ID,
          sha256: 'a'.repeat(64),
          mimeType: 'image/png',
          byteSize: 4,
          width: 1,
          height: 1,
          filename: 'dup.png',
        }),
      ),
    );
    const onChange = vi.fn();
    renderWithProviders(<AttachmentsField value={existing} onChange={onChange} />);

    const input = screen.getByLabelText('Upload image attachment') as HTMLInputElement;
    const file = new File([new Uint8Array([1, 2, 3, 4])], 'dup.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText('+ Add image')).not.toBeDisabled();
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows an error for disallowed file types without uploading', async () => {
    const onChange = vi.fn();
    renderWithProviders(<AttachmentsField value={[]} onChange={onChange} />);

    const input = screen.getByLabelText('Upload image attachment') as HTMLInputElement;
    const file = new File([new Uint8Array([1, 2, 3])], 'anim.gif', { type: 'image/gif' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(
        screen.getByText('Only JPEG, PNG, and WebP images are supported.'),
      ).toBeInTheDocument();
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('renders proxied thumbnail src in cookie mode and removes item on click', () => {
    const value: EvalAttachmentRefDTO[] = [
      {
        id: ATT_1_ID,
        sha256: 'a'.repeat(64),
        mimeType: 'image/png',
        filename: 'microscope.png',
      },
      {
        id: ATT_2_ID,
        sha256: 'b'.repeat(64),
        mimeType: 'image/webp',
        filename: 'cell.webp',
      },
    ];
    const onChange = vi.fn();
    renderWithProviders(<AttachmentsField value={value} onChange={onChange} />);

    const img = screen.getByAltText('microscope.png') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe(`${baseUrl}/attachments/${ATT_1_ID}`);

    fireEvent.click(screen.getByLabelText('Remove microscope.png'));
    expect(onChange).toHaveBeenCalledWith([value[1]]);
  });

  it('disables add button once 5 attachments are present', () => {
    const value: EvalAttachmentRefDTO[] = [1, 2, 3, 4, 5].map((n) => ({
      id: `01900000-0000-7000-8000-00000000000${n}`,
      sha256: String(n).repeat(64).slice(0, 64),
      mimeType: 'image/jpeg' as const,
      filename: `img-${n}.jpg`,
    }));
    renderWithProviders(<AttachmentsField value={value} onChange={vi.fn()} />);

    expect(screen.getByText('+ Add image')).toBeDisabled();
    expect(screen.getByText('5 / 5')).toBeInTheDocument();
  });
});
