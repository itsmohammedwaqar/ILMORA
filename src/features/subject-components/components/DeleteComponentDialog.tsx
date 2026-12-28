import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';

interface DeleteComponentDialogProps {
  component: SubjectComponent | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteComponentDialog({
  component,
  onCancel,
  onConfirm,
}: DeleteComponentDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (component && !dialog.open) dialog.showModal();
    if (!component && dialog.open) dialog.close();
  }, [component]);

  if (!component) return null;

  return (
    <dialog
      aria-describedby="delete-component-description"
      aria-labelledby="delete-component-title"
      aria-modal="true"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-line bg-surface p-0 text-ink shadow-raised backdrop:bg-ink/30"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      ref={dialogRef}
      role="alertdialog"
    >
      <div className="p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-ink" id="delete-component-title">
          Delete component?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted" id="delete-component-description">
          “{component.name}” will be removed from this subject. This action cannot be undone.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button onClick={onCancel} variant="outline">
            Cancel
          </Button>
          <Button className="bg-danger hover:bg-danger/90" onClick={onConfirm}>
            Delete component
          </Button>
        </div>
      </div>
    </dialog>
  );
}
