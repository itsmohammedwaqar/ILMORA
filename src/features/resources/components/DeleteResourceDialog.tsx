import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui';
import type { Resource, ResourceFolder } from '@/features/resources/types/resource';
import type { PYQFolder, PYQRecord } from '@/features/resources/types/pyq';
import type {
  FolderDeletionPolicy,
  ResourceSection,
} from '@/features/resources/types/resourceLibrary';

type ResourceItem = Resource | PYQRecord;
type Folder = ResourceFolder | PYQFolder;

interface DeleteResourceDialogProps {
  item: ResourceItem | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteResourceDialog({
  item,
  busy,
  onCancel,
  onConfirm,
}: DeleteResourceDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    if (!item && dialog.open) dialog.close();
  }, [item]);
  if (!item) return null;

  return (
    <dialog
      aria-describedby="delete-resource-description"
      aria-labelledby="delete-resource-title"
      aria-modal="true"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-line bg-surface p-0 text-ink shadow-raised backdrop:bg-ink/30"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      ref={dialogRef}
      role="alertdialog"
    >
      <div className="p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-ink" id="delete-resource-title">
          Delete this file?
        </h2>
        <p
          className="mt-2 break-words text-sm leading-relaxed text-muted"
          id="delete-resource-description"
        >
          “{item.fileName}” and its stored file will be permanently removed from this component.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button disabled={busy} onClick={onCancel} variant="outline">
            Cancel
          </Button>
          <Button className="bg-danger hover:bg-danger/90" disabled={busy} onClick={onConfirm}>
            {busy ? 'Deleting…' : 'Delete file'}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

interface DeleteResourceFolderDialogProps {
  folder: Folder | null;
  section: ResourceSection;
  contentCount: number;
  busy: boolean;
  onCancel: () => void;
  onChoosePolicy: (policy: FolderDeletionPolicy) => void;
}

export function DeleteResourceFolderDialog({
  folder,
  section,
  contentCount,
  busy,
  onCancel,
  onChoosePolicy,
}: DeleteResourceFolderDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (folder && !dialog.open) dialog.showModal();
    if (!folder && dialog.open) dialog.close();
  }, [folder]);
  if (!folder) return null;
  const itemLabel = section === 'faculty' ? 'faculty file' : 'paper';

  return (
    <dialog
      aria-describedby="delete-resource-folder-description"
      aria-labelledby="delete-resource-folder-title"
      aria-modal="true"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-line bg-surface p-0 text-ink shadow-raised backdrop:bg-ink/30"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      ref={dialogRef}
      role="alertdialog"
    >
      <div className="p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-ink" id="delete-resource-folder-title">
          Delete folder?
        </h2>
        <p
          className="mt-2 text-sm leading-relaxed text-muted"
          id="delete-resource-folder-description"
        >
          “{folder.name}” contains {contentCount} {contentCount === 1 ? itemLabel : `${itemLabel}s`}
          . Choose what should happen to its contents.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Button
            disabled={busy}
            onClick={() => onChoosePolicy('move_to_unorganized')}
            variant="outline"
          >
            Delete folder and move contents to unorganized
          </Button>
          <Button
            className="bg-danger hover:bg-danger/90"
            disabled={busy}
            onClick={() => onChoosePolicy('delete_contents')}
          >
            Delete folder and all {contentCount} {contentCount === 1 ? 'file' : 'files'}
          </Button>
          <Button disabled={busy} onClick={onCancel} variant="ghost">
            Cancel
          </Button>
        </div>
      </div>
    </dialog>
  );
}
