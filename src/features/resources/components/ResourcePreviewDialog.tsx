import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui';
import type { Resource } from '@/features/resources/types/resource';
import type { PYQRecord } from '@/features/resources/types/pyq';

type ResourceItem = Resource | PYQRecord;

interface ResourcePreviewDialogProps {
  item: ResourceItem | null;
  blob?: Blob;
  loading: boolean;
  error?: string;
  onClose: () => void;
  onDownload: (item: ResourceItem) => void;
}

export function ResourcePreviewDialog({
  item,
  blob,
  loading,
  error,
  onClose,
  onDownload,
}: ResourcePreviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [objectUrlState, setObjectUrlState] = useState<{ blob: Blob; url: string } | null>(null);
  const [textContentState, setTextContentState] = useState<{ fileId: string; text: string } | null>(
    null,
  );
  const isText = item?.fileExtension === 'txt';
  const canPreview = item && ['pdf', 'png', 'jpg', 'jpeg', 'txt'].includes(item.fileExtension);
  const objectUrl = objectUrlState && objectUrlState.blob === blob ? objectUrlState.url : '';
  const textContent = item && textContentState?.fileId === item.id ? textContentState.text : '';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    if (!item && dialog.open) dialog.close();
  }, [item]);

  useEffect(() => {
    if (!blob || !item || !canPreview) {
      return;
    }
    const url = URL.createObjectURL(blob);
    const frame = requestAnimationFrame(() => setObjectUrlState({ blob, url }));
    if (isText) {
      void blob
        .text()
        .then((text) => setTextContentState({ fileId: item.id, text }))
        .catch(() =>
          setTextContentState({ fileId: item.id, text: 'This text file could not be read.' }),
        );
    }
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
    };
  }, [blob, canPreview, isText, item]);

  if (!item) return null;

  return (
    <dialog
      aria-labelledby="resource-preview-title"
      aria-modal="true"
      className="m-auto max-h-[92vh] w-[calc(100%-1.5rem)] max-w-5xl rounded-card border border-line bg-surface p-0 text-ink shadow-raised backdrop:bg-ink/40"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      ref={dialogRef}
    >
      <div className="flex items-start justify-between gap-4 border-b border-line px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h2 className="break-words font-semibold text-ink" id="resource-preview-title">
            {item.fileName}
          </h2>
          <p className="mt-1 text-xs text-muted">.{item.fileExtension.toUpperCase()}</p>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button onClick={() => onDownload(item)} variant="outline">
            <Download aria-hidden="true" className="size-4" />
            Download
          </Button>
          <Button aria-label="Close preview" onClick={onClose} variant="ghost">
            <X aria-hidden="true" className="size-4" />
          </Button>
        </div>
      </div>
      <div className="max-h-[calc(92vh-4rem)] overflow-auto p-4 sm:p-6">
        {loading ? (
          <p className="py-16 text-center text-sm text-muted">Loading file…</p>
        ) : error ? (
          <p className="py-16 text-center text-sm text-danger" role="alert">
            {error}
          </p>
        ) : !blob ? (
          <p className="py-16 text-center text-sm text-danger" role="alert">
            This file is missing from browser storage.
          </p>
        ) : !canPreview ? (
          <div className="py-16 text-center">
            <p className="font-medium text-ink">
              Preview is not available for this format in the browser.
            </p>
            <p className="mt-2 text-sm text-muted">
              Download the original file to open it in a compatible application.
            </p>
          </div>
        ) : item.fileExtension === 'pdf' ? (
          objectUrl ? (
            <iframe
              className="h-[72vh] w-full rounded-control border border-line"
              src={objectUrl}
              title={`Preview of ${item.fileName}`}
            />
          ) : (
            <p className="py-16 text-center text-sm text-muted">Preparing preview…</p>
          )
        ) : ['png', 'jpg', 'jpeg'].includes(item.fileExtension) ? (
          objectUrl ? (
            <img
              alt={`Preview of ${item.fileName}`}
              className="mx-auto max-h-[72vh] max-w-full object-contain"
              src={objectUrl}
            />
          ) : (
            <p className="py-16 text-center text-sm text-muted">Preparing preview…</p>
          )
        ) : (
          <pre className="max-h-[72vh] overflow-auto whitespace-pre-wrap break-words rounded-control border border-line bg-surface-muted p-4 text-sm leading-relaxed text-ink">
            {textContent || 'Loading text…'}
          </pre>
        )}
      </div>
    </dialog>
  );
}
