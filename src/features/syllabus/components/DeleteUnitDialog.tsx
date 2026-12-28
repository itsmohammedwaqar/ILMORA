import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';

interface DeleteUnitDialogProps {
  unit: SyllabusUnit | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteUnitDialog({ unit, onCancel, onConfirm }: DeleteUnitDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (unit && !dialog.open) dialog.showModal();
    if (!unit && dialog.open) dialog.close();
  }, [unit]);
  if (!unit) return null;

  return (
    <dialog
      aria-describedby="delete-unit-description"
      aria-labelledby="delete-unit-title"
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
        <h2 className="text-lg font-semibold text-ink" id="delete-unit-title">
          Delete unit?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted" id="delete-unit-description">
          “{unit.name}” and all of its topics will be removed from this component. This action
          cannot be undone.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button onClick={onCancel} variant="outline">
            Cancel
          </Button>
          <Button className="bg-danger hover:bg-danger/90" onClick={onConfirm}>
            Delete unit
          </Button>
        </div>
      </div>
    </dialog>
  );
}
