import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui';
import type { CourseType } from '@/features/course-types/types/courseType';

interface DeleteCourseTypeDialogProps {
  courseType: CourseType | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteCourseTypeDialog({
  courseType,
  onCancel,
  onConfirm,
}: DeleteCourseTypeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (courseType && !dialog.open) dialog.showModal();
    if (!courseType && dialog.open) dialog.close();
  }, [courseType]);

  if (!courseType) return null;

  return (
    <dialog
      aria-describedby="delete-course-type-description"
      aria-labelledby="delete-course-type-title"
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
        <h2 className="text-lg font-semibold text-ink" id="delete-course-type-title">
          Delete course type?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted" id="delete-course-type-description">
          “{courseType.name}” will be removed from this semester. This action cannot be undone.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button onClick={onCancel} variant="outline">
            Cancel
          </Button>
          <Button className="bg-danger hover:bg-danger/90" onClick={onConfirm}>
            Delete course type
          </Button>
        </div>
      </div>
    </dialog>
  );
}
