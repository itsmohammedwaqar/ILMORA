import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Card, Input } from '@/components/ui';
import type { ResourceFolder, ResourceFolderInput } from '@/features/resources/types/resource';
import type { PYQFolder, PYQFolderInput } from '@/features/resources/types/pyq';
import type { ResourceSection } from '@/features/resources/types/resourceLibrary';

type Folder = ResourceFolder | PYQFolder;
type FolderInput = ResourceFolderInput | PYQFolderInput;

interface ResourceFolderFormProps {
  section: ResourceSection;
  folder?: Folder;
  onCancel: () => void;
  onSubmit: (input: FolderInput) => void;
}

export function ResourceFolderForm({
  section,
  folder,
  onCancel,
  onSubmit,
}: ResourceFolderFormProps) {
  const [name, setName] = useState(folder?.name ?? '');
  const [error, setError] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      onSubmit({ name: name.trim() });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Folder could not be saved.');
    }
  }

  return (
    <Card
      className="mt-5"
      header={
        <h3 className="font-semibold text-ink">
          {folder ? 'Rename folder' : `Create ${section === 'faculty' ? 'resource' : 'PYQ'} folder`}
        </h3>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <Input
          autoFocus
          error={error}
          label="Folder name"
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Lecture notes"
          required
          value={name}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="submit">{folder ? 'Save folder' : 'Create folder'}</Button>
          <Button onClick={onCancel} type="button" variant="outline">
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
