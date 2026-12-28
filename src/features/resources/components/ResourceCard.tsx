import { useState } from 'react';
import type { FormEvent } from 'react';
import { Download, Eye, File, FileSpreadsheet, FileText, PencilLine, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input } from '@/components/ui';
import type { Resource, ResourceFolder, ResourceInput } from '@/features/resources/types/resource';
import type { PYQFolder, PYQInput, PYQRecord } from '@/features/resources/types/pyq';
import type { ResourceSection } from '@/features/resources/types/resourceLibrary';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';
import { formatFileSize, formatResourceDate } from '@/features/resources/utils/resourceValidation';
import { DuplicateResourceNameError } from '@/features/resources/services/resourceStorage';

type ResourceItem = Resource | PYQRecord;
type Folder = ResourceFolder | PYQFolder;

interface ResourceCardProps {
  item: ResourceItem;
  section: ResourceSection;
  folders: Folder[];
  units: SyllabusUnit[];
  onDelete: (item: ResourceItem) => void;
  onDownload: (item: ResourceItem) => void;
  onPreview: (item: ResourceItem) => void;
  onMove: (item: ResourceItem, folderId: string | null, allowDuplicate: boolean) => void;
  onSave: (item: ResourceItem, input: ResourceInput | PYQInput, allowDuplicate: boolean) => void;
}

export function ResourceCard({
  item,
  section,
  folders,
  units,
  onDelete,
  onDownload,
  onPreview,
  onMove,
  onSave,
}: ResourceCardProps) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [description, setDescription] = useState(item.description);
  const [folderId, setFolderId] = useState(item.folderId ?? '');
  const pyq = section === 'pyq' ? (item as PYQRecord) : undefined;
  const [academicYear, setAcademicYear] = useState(pyq?.academicYear ?? '');
  const [examinationType, setExaminationType] = useState(pyq?.examinationType ?? '');
  const [unitId, setUnitId] = useState(pyq?.unitId ?? '');

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const input: ResourceInput | PYQInput =
      section === 'faculty'
        ? { description, folderId: folderId || null }
        : {
            description,
            folderId: folderId || null,
            academicYear,
            examinationType,
            unitId: unitId || undefined,
          };
    try {
      onSave(item, input, false);
      setEditing(false);
    } catch (saveError) {
      if (
        saveError instanceof DuplicateResourceNameError &&
        window.confirm('A file with this name is already in that folder. Move it there anyway?')
      ) {
        try {
          onSave(item, input, true);
          setEditing(false);
        } catch (retryError) {
          setError(
            retryError instanceof Error ? retryError.message : 'Details could not be saved.',
          );
        }
      } else {
        setError(saveError instanceof Error ? saveError.message : 'Details could not be saved.');
      }
    }
  }

  function handleMove(nextFolderId: string) {
    setError('');
    const destination = nextFolderId || null;
    try {
      onMove(item, destination, false);
    } catch (moveError) {
      if (
        moveError instanceof DuplicateResourceNameError &&
        window.confirm('A file with this name is already in that folder. Move it there anyway?')
      ) {
        try {
          onMove(item, destination, true);
        } catch (retryError) {
          setError(retryError instanceof Error ? retryError.message : 'File could not be moved.');
        }
      } else {
        setError(moveError instanceof Error ? moveError.message : 'File could not be moved.');
      }
    }
  }

  return (
    <Card className="min-w-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-control bg-accent-soft text-accent"
          >
            {['xls', 'xlsx'].includes(item.fileExtension) ? (
              <FileSpreadsheet className="size-5" />
            ) : ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt'].includes(item.fileExtension) ? (
              <FileText className="size-5" />
            ) : (
              <File className="size-5" />
            )}
          </span>
          <div className="min-w-0">
            <h3 className="break-words font-semibold text-ink">{item.fileName}</h3>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
              <Badge variant="neutral">.{item.fileExtension.toUpperCase()}</Badge>
              <span>{formatFileSize(item.fileSize)}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={item.uploadedAt}>{formatResourceDate(item.uploadedAt)}</time>
            </div>
            {pyq && (
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant="information">{pyq.academicYear}</Badge>
                <Badge variant="neutral">{pyq.examinationType}</Badge>
                {pyq.unitId && (
                  <Badge variant="neutral">
                    {units.find((unit) => unit.id === pyq.unitId)?.name ?? 'Unit unavailable'}
                  </Badge>
                )}
              </div>
            )}
            {item.description && (
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted">
                {item.description}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-1 sm:justify-end">
          <Button
            aria-label={`Preview ${item.fileName}`}
            onClick={() => onPreview(item)}
            variant="ghost"
          >
            <Eye aria-hidden="true" className="size-4" />
            <span className="sr-only sm:not-sr-only">Preview</span>
          </Button>
          <Button
            aria-label={`Download ${item.fileName}`}
            onClick={() => onDownload(item)}
            variant="ghost"
          >
            <Download aria-hidden="true" className="size-4" />
            <span className="sr-only sm:not-sr-only">Download</span>
          </Button>
          <Button
            aria-label={`Edit details for ${item.fileName}`}
            onClick={() => setEditing((value) => !value)}
            variant="ghost"
          >
            <PencilLine aria-hidden="true" className="size-4" />
            <span className="sr-only sm:not-sr-only">Edit</span>
          </Button>
          <Button
            aria-label={`Delete ${item.fileName}`}
            className="text-danger hover:bg-danger-surface"
            onClick={() => onDelete(item)}
            variant="ghost"
          >
            <Trash2 aria-hidden="true" className="size-4" />
            <span className="sr-only sm:not-sr-only">Delete</span>
          </Button>
        </div>
      </div>

      {editing ? (
        <form className="mt-5 space-y-4 border-t border-line pt-5" onSubmit={handleSave}>
          {section === 'pyq' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Academic year"
                onChange={(event) => setAcademicYear(event.target.value)}
                placeholder="2025–26"
                required
                value={academicYear}
              />
              <Input
                label="Examination type"
                onChange={(event) => setExaminationType(event.target.value)}
                placeholder="CIE, SEE, Quiz…"
                required
                value={examinationType}
              />
            </div>
          )}
          {section === 'pyq' && (
            <label className="block space-y-1.5 text-sm font-medium text-ink">
              Syllabus unit <span className="font-normal text-subtle">(optional)</span>
              <select
                className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus"
                onChange={(event) => setUnitId(event.target.value)}
                value={unitId}
              >
                <option value="">No unit linked</option>
                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Input
            label="Description or note"
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add helpful context for this file"
            value={description}
          />
          <label className="block space-y-1.5 text-sm font-medium text-ink">
            Folder
            <select
              className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus"
              onChange={(event) => setFolderId(event.target.value)}
              value={folderId}
            >
              <option value="">Unorganized</option>
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.name}
                </option>
              ))}
            </select>
          </label>
          {error && (
            <p aria-live="polite" className="text-sm text-danger" role="alert">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Save details</Button>
            <Button
              onClick={() => {
                setEditing(false);
                setError('');
              }}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-subtle">
            {item.folderId
              ? (folders.find((folder) => folder.id === item.folderId)?.name ??
                'Folder unavailable')
              : 'Unorganized'}
          </span>
          <label className="flex items-center gap-2 text-xs text-muted">
            Move to
            <select
              aria-label={`Move ${item.fileName} to a folder`}
              className="h-9 max-w-52 rounded-control border border-line-strong bg-surface px-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-focus"
              onChange={(event) => handleMove(event.target.value)}
              value={item.folderId ?? ''}
            >
              <option value="">Unorganized</option>
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
    </Card>
  );
}
