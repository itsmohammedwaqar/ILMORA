import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui';
import type { Subject } from '@/features/subjects/types/subject';

interface DeleteSubjectDialogProps {
  subject: Subject | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteSubjectDialog({ subject, onCancel, onConfirm }: DeleteSubjectDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (subject && !dialog.open) dialog.showModal();
    if (!subject && dialog.open) dialog.close();
  }, [subject]);

  if (!subject) return null;

  return (
    <dialog
      aria-describedby="delete-subject-description"
      aria-labelledby="delete-subject-title"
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
        <h2 className="text-lg font-semibold text-ink" id="delete-subject-title">
          Delete subject?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted" id="delete-subject-description">
          “{subject.name}” will be removed from this semester. This action cannot be undone.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button onClick={onCancel} variant="outline">
            Cancel
          </Button>
          <Button className="bg-danger hover:bg-danger/90" onClick={onConfirm}>
            Delete subject
          </Button>
        </div>
      </div>
    </dialog>
  );
}
