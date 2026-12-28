import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Card, Input } from '@/components/ui';
import type { ResourceFolder, ResourceInput } from '@/features/resources/types/resource';
import type { PYQFolder, PYQInput } from '@/features/resources/types/pyq';
import type { ResourceSection } from '@/features/resources/types/resourceLibrary';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';
import { formatFileSize } from '@/features/resources/utils/resourceValidation';

type Folder = ResourceFolder | PYQFolder;

interface ResourceUploadFormProps {
  file: File;
  section: ResourceSection;
  folders: Folder[];
  units: SyllabusUnit[];
  initialFolderId: string | null;
  onCancel: () => void;
  onSubmit: (input: ResourceInput | PYQInput) => Promise<void>;
}

export function ResourceUploadForm({
  file,
  section,
  folders,
  units,
  initialFolderId,
  onCancel,
  onSubmit,
}: ResourceUploadFormProps) {
  const [description, setDescription] = useState('');
  const [folderId, setFolderId] = useState(initialFolderId ?? '');
  const [academicYear, setAcademicYear] = useState('');
  const [examinationType, setExaminationType] = useState('');
  const [unitId, setUnitId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const input: ResourceInput | PYQInput =
      section === 'faculty'
        ? { description, folderId: folderId || null }
        : {
            academicYear,
            examinationType,
            unitId: unitId || undefined,
            description,
            folderId: folderId || null,
          };
    try {
      await onSubmit(input);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'The file could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      className="mt-5 border-accent/30"
      header={
        <h3 className="font-semibold text-ink">
          {section === 'faculty' ? 'Add faculty resource' : 'Add previous-year paper'}
        </h3>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="rounded-control border border-line bg-surface-muted px-3.5 py-3">
          <p className="break-all text-sm font-medium text-ink">{file.name}</p>
          <p className="mt-1 text-xs text-muted">{formatFileSize(file.size)}</p>
        </div>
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
        {busy && (
          <p aria-live="polite" className="text-sm text-muted" role="status">
            Saving file to this browser…
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} type="submit">
            {busy ? 'Saving…' : 'Upload file'}
          </Button>
          <Button disabled={busy} onClick={onCancel} type="button" variant="outline">
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
