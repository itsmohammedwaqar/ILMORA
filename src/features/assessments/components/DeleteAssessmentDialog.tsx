import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui';
import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';

interface DeleteAssessmentDialogProps {
  assessment: AcademicAssessment | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteAssessmentDialog({
  assessment,
  onCancel,
  onConfirm,
}: DeleteAssessmentDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (assessment && !dialog.open) dialog.showModal();
    if (!assessment && dialog.open) dialog.close();
  }, [assessment]);
  if (!assessment) return null;

  return (
    <dialog
      aria-describedby="delete-assessment-description"
      aria-labelledby="delete-assessment-title"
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
        <h2 className="text-lg font-semibold text-ink" id="delete-assessment-title">
          Delete assessment?
        </h2>
        <p
          className="mt-2 break-words text-sm leading-relaxed text-muted"
          id="delete-assessment-description"
        >
          “{assessment.title}” and its marks will be permanently removed from this semester.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button onClick={onCancel} variant="outline">
            Cancel
          </Button>
          <Button className="bg-danger hover:bg-danger/90" onClick={onConfirm}>
            Delete assessment
          </Button>
        </div>
      </div>
    </dialog>
  );
}
