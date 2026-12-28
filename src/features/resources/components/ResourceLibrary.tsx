import { useMemo, useRef, useState } from 'react';
import { FileUp, FolderPlus, PencilLine, Trash2 } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input } from '@/components/ui';
import {
  DeleteResourceDialog,
  DeleteResourceFolderDialog,
} from '@/features/resources/components/DeleteResourceDialog';
import { ResourceCard } from '@/features/resources/components/ResourceCard';
import { ResourceFolderForm } from '@/features/resources/components/ResourceFolderForm';
import { ResourcePreviewDialog } from '@/features/resources/components/ResourcePreviewDialog';
import { ResourceUploadForm } from '@/features/resources/components/ResourceUploadForm';
import {
  createResourceFolder,
  deleteResource,
  deleteResourceFolder,
  getResourceBlob,
  getResourceLibrary,
  moveResourceToFolder,
  renameResourceFolder,
  updateFacultyResource,
  updatePYQ,
  uploadFacultyResource,
  uploadPYQ,
} from '@/features/resources/services/resourceStorage';
import type {
  Resource,
  ResourceFolder,
  ResourceInput,
  ResourceOwnership,
} from '@/features/resources/types/resource';
import type { PYQFolder, PYQInput, PYQRecord } from '@/features/resources/types/pyq';
import type {
  FolderDeletionPolicy,
  ResourceSection,
} from '@/features/resources/types/resourceLibrary';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';
import {
  hasDuplicateFileName,
  validateResourceFile,
  SUPPORTED_RESOURCE_EXTENSIONS,
} from '@/features/resources/utils/resourceValidation';
import { filterResourceRecords } from '@/features/resources/utils/resourceQueries';

type ResourceItem = Resource | PYQRecord;
type Folder = ResourceFolder | PYQFolder;
type FolderSelection = 'all' | 'unorganized' | string;

interface ResourceLibraryProps {
  owner: ResourceOwnership;
  units: SyllabusUnit[];
}

interface SelectedResource {
  item: ResourceItem;
  section: ResourceSection;
}

interface SelectedFolder {
  folder: Folder;
  section: ResourceSection;
}

export function ResourceLibrary({ owner, units }: ResourceLibraryProps) {
  const { semesterId, subjectId, componentId } = owner;
  const scopedOwner = useMemo(
    () => ({ semesterId, subjectId, componentId }),
    [semesterId, subjectId, componentId],
  );
  const [section, setSection] = useState<ResourceSection>('faculty');
  const [library, setLibrary] = useState(() => getResourceLibrary(scopedOwner));
  const [folderSelection, setFolderSelection] = useState<FolderSelection>('all');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [extensionFilter, setExtensionFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [examFilter, setExamFilter] = useState('all');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingFolderId, setPendingFolderId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [folderForm, setFolderForm] = useState<{ folder?: Folder } | null>(null);
  const [folderToDelete, setFolderToDelete] = useState<SelectedFolder | null>(null);
  const [resourceToDelete, setResourceToDelete] = useState<SelectedResource | null>(null);
  const [preview, setPreview] = useState<{
    item: ResourceItem;
    section: ResourceSection;
    blob?: Blob;
    loading: boolean;
    error?: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const folders: Folder[] = section === 'faculty' ? library.resourceFolders : library.pyqFolders;
  const records: ResourceItem[] = section === 'faculty' ? library.resources : library.pyqRecords;
  const scopedFolders = folders.filter(
    (folder) =>
      folder.semesterId === semesterId &&
      folder.subjectId === subjectId &&
      folder.componentId === componentId,
  );
  const scopedRecords = records.filter(
    (item) =>
      item.semesterId === semesterId &&
      item.subjectId === subjectId &&
      item.componentId === componentId,
  );
  const pyqRecords = section === 'pyq' ? (scopedRecords as PYQRecord[]) : [];
  const years = [...new Set(pyqRecords.map((record) => record.academicYear))].sort((a, b) =>
    b.localeCompare(a),
  );
  const examTypes = [...new Set(pyqRecords.map((record) => record.examinationType))].sort((a, b) =>
    a.localeCompare(b),
  );

  const visibleRecords = filterResourceRecords(scopedRecords, {
    section,
    folderSelection,
    search,
    sortOrder,
    extensionFilter,
    yearFilter,
    examFilter,
  });

  function refresh() {
    setLibrary(getResourceLibrary(scopedOwner));
  }

  function switchSection(next: ResourceSection) {
    setSection(next);
    setFolderSelection('all');
    setSearch('');
    setExtensionFilter('all');
    setYearFilter('all');
    setExamFilter('all');
    setPendingFile(null);
    setFolderForm(null);
    setNotice('');
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    setUploadError('');
    if (!file) return;
    const error = validateResourceFile(file);
    if (error) {
      setUploadError(error);
      setPendingFile(null);
      return;
    }
    setPendingFolderId(
      folderSelection !== 'all' && folderSelection !== 'unorganized' ? folderSelection : null,
    );
    setPendingFile(file);
  }

  async function handleUpload(input: ResourceInput | PYQInput) {
    if (!pendingFile) return;
    const currentRecords = section === 'faculty' ? library.resources : library.pyqRecords;
    const folderId = input.folderId;
    const duplicate = hasDuplicateFileName(
      currentRecords.filter(
        (item) =>
          item.semesterId === semesterId &&
          item.subjectId === subjectId &&
          item.componentId === componentId,
      ),
      pendingFile.name,
      folderId,
    );
    const allowDuplicate =
      duplicate &&
      window.confirm(
        `A file named “${pendingFile.name}” already exists in this folder. Upload another copy?`,
      );
    if (duplicate && !allowDuplicate) {
      setNotice('Upload cancelled. The existing file was kept.');
      setPendingFile(null);
      return;
    }
    setUploadError('');
    setBusy(true);
    try {
      if (section === 'faculty') {
        await uploadFacultyResource(
          scopedOwner,
          pendingFile,
          input as ResourceInput,
          allowDuplicate,
        );
      } else {
        await uploadPYQ(scopedOwner, pendingFile, input as PYQInput, allowDuplicate);
      }
      setPendingFile(null);
      setFolderSelection(folderId ?? 'unorganized');
      setNotice(
        section === 'faculty' ? 'Faculty resource uploaded.' : 'Previous-year paper uploaded.',
      );
      refresh();
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'The file could not be uploaded.');
      throw error;
    } finally {
      setBusy(false);
    }
  }

  function handleFolderSubmit(name: string) {
    if (folderForm?.folder) {
      const updated = renameResourceFolder(scopedOwner, section, folderForm.folder.id, name);
      if (!updated) throw new Error('This folder could not be found.');
      setNotice(`${updated.name} was renamed.`);
    } else {
      const created = createResourceFolder(scopedOwner, section, name);
      setFolderSelection(created.id);
      setNotice(`${created.name} was created.`);
    }
    setFolderForm(null);
    refresh();
  }

  async function handleDeleteFolder(policy: FolderDeletionPolicy) {
    if (!folderToDelete) return;
    setBusy(true);
    try {
      const deleted = await deleteResourceFolder(
        scopedOwner,
        folderToDelete.section,
        folderToDelete.folder.id,
        policy,
      );
      if (deleted) {
        if (folderSelection === folderToDelete.folder.id)
          setFolderSelection(policy === 'move_to_unorganized' ? 'unorganized' : 'all');
        setNotice(
          policy === 'move_to_unorganized'
            ? 'Folder deleted; its contents are now unorganized.'
            : 'Folder and contents deleted.',
        );
        setFolderToDelete(null);
        refresh();
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Folder could not be deleted.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteResource() {
    if (!resourceToDelete) return;
    setBusy(true);
    try {
      const deleted = await deleteResource(
        scopedOwner,
        resourceToDelete.section,
        resourceToDelete.item.id,
      );
      if (deleted) {
        setNotice(`${resourceToDelete.item.fileName} and its stored file were deleted.`);
        setResourceToDelete(null);
        refresh();
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'File could not be deleted.');
    } finally {
      setBusy(false);
    }
  }

  function handleSave(
    item: ResourceItem,
    input: ResourceInput | PYQInput,
    allowDuplicate: boolean,
  ) {
    const updated =
      section === 'faculty'
        ? updateFacultyResource(scopedOwner, item.id, input as ResourceInput, allowDuplicate)
        : updatePYQ(scopedOwner, item.id, input as PYQInput, allowDuplicate);
    if (!updated) throw new Error('This resource could not be found. Refresh and try again.');
    setNotice(`${updated.fileName} details were updated.`);
    refresh();
  }

  function handleMove(item: ResourceItem, folderId: string | null, allowDuplicate: boolean) {
    if (!moveResourceToFolder(scopedOwner, section, item.id, folderId, allowDuplicate)) {
      throw new Error('This resource could not be found.');
    }
    setNotice(`${item.fileName} was moved.`);
    refresh();
  }

  async function handlePreview(item: ResourceItem) {
    setPreview({ item, section, loading: true });
    try {
      const blob = await getResourceBlob(scopedOwner, section, item.id);
      setPreview({
        item,
        section,
        blob,
        loading: false,
        error: blob
          ? undefined
          : 'This file is missing from browser storage. Its details are still available.',
      });
    } catch (error) {
      setPreview({
        item,
        section,
        loading: false,
        error: error instanceof Error ? error.message : 'File could not be opened.',
      });
    }
  }

  async function handleDownload(item: ResourceItem, fromSection = section) {
    try {
      const blob = await getResourceBlob(scopedOwner, fromSection, item.id);
      if (!blob) {
        setNotice(`The file for ${item.fileName} is missing from browser storage.`);
        return;
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = item.fileName;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice(`${item.fileName} download started.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'File could not be downloaded.');
    }
  }

  const recordsForDelete =
    folderToDelete?.section === 'faculty' ? library.resources : library.pyqRecords;
  const deleteFolderCount = folderToDelete
    ? recordsForDelete.filter(
        (item) =>
          item.folderId === folderToDelete.folder.id &&
          item.semesterId === semesterId &&
          item.subjectId === subjectId &&
          item.componentId === componentId,
      ).length
    : 0;
  const tabCountFaculty = library.resources.filter(
    (item) =>
      item.semesterId === semesterId &&
      item.subjectId === subjectId &&
      item.componentId === componentId,
  ).length;
  const tabCountPYQ = library.pyqRecords.filter(
    (item) =>
      item.semesterId === semesterId &&
      item.subjectId === subjectId &&
      item.componentId === componentId,
  ).length;

  return (
    <section aria-labelledby="resources-heading" className="mt-12" id="resources">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink" id="resources-heading">
            Resources
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Keep teaching materials and previous-year papers organized for this component.
          </p>
        </div>
      </div>

      <div
        aria-label="Resource library sections"
        className="mt-6 flex flex-wrap gap-2 border-b border-line"
        role="tablist"
      >
        <button
          aria-controls="resource-library-panel"
          aria-selected={section === 'faculty'}
          className={`inline-flex min-h-control items-center gap-2 border-b-2 px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-focus ${section === 'faculty' ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'}`}
          id="faculty-resources-tab"
          onClick={() => switchSection('faculty')}
          role="tab"
          type="button"
        >
          Faculty Resources <Badge variant="neutral">{tabCountFaculty}</Badge>
        </button>
        <button
          aria-controls="resource-library-panel"
          aria-selected={section === 'pyq'}
          className={`inline-flex min-h-control items-center gap-2 border-b-2 px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-focus ${section === 'pyq' ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'}`}
          id="pyq-resources-tab"
          onClick={() => switchSection('pyq')}
          role="tab"
          type="button"
        >
          Previous Year Questions <Badge variant="neutral">{tabCountPYQ}</Badge>
        </button>
      </div>

      <div
        aria-labelledby={section === 'faculty' ? 'faculty-resources-tab' : 'pyq-resources-tab'}
        className="pt-5"
        id="resource-library-panel"
        role="tabpanel"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input
              label="Search files"
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                section === 'faculty' ? 'Name or description' : 'Name, year, exam or note'
              }
              type="search"
              value={search}
            />
            <label className="block space-y-1.5 text-sm font-medium text-ink">
              Folder view
              <select
                className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus"
                onChange={(event) => setFolderSelection(event.target.value)}
                value={folderSelection}
              >
                <option value="all">All files</option>
                <option value="unorganized">Unorganized</option>
                {scopedFolders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5 text-sm font-medium text-ink">
              Sort by upload date
              <select
                className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus"
                onChange={(event) => setSortOrder(event.target.value as 'newest' | 'oldest')}
                value={sortOrder}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>
            {section === 'faculty' ? (
              <label className="block space-y-1.5 text-sm font-medium text-ink">
                File type
                <select
                  className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus"
                  onChange={(event) => setExtensionFilter(event.target.value)}
                  value={extensionFilter}
                >
                  <option value="all">All file types</option>
                  {SUPPORTED_RESOURCE_EXTENSIONS.map((extension) => (
                    <option key={extension} value={extension}>
                      .{extension}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <>
                <label className="block space-y-1.5 text-sm font-medium text-ink">
                  Academic year
                  <select
                    className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus"
                    onChange={(event) => setYearFilter(event.target.value)}
                    value={yearFilter}
                  >
                    <option value="all">All years</option>
                    {years.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1.5 text-sm font-medium text-ink">
                  Examination type
                  <select
                    className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus"
                    onChange={(event) => setExamFilter(event.target.value)}
                    value={examFilter}
                  >
                    <option value="all">All types</option>
                    {examTypes.map((exam) => (
                      <option key={exam} value={exam}>
                        {exam}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                setFolderForm({});
                setPendingFile(null);
              }}
              variant="outline"
            >
              <FolderPlus aria-hidden="true" className="size-4" /> Create folder
            </Button>
            <Button onClick={() => fileInputRef.current?.click()}>
              <FileUp aria-hidden="true" className="size-4" />
              {section === 'faculty' ? 'Upload resource' : 'Upload paper'}
            </Button>
            <input
              accept={SUPPORTED_RESOURCE_EXTENSIONS.map((extension) => `.${extension}`).join(',')}
              aria-label={
                section === 'faculty'
                  ? 'Choose a faculty resource file'
                  : 'Choose a previous-year paper'
              }
              className="sr-only"
              onChange={handleFileChange}
              ref={fileInputRef}
              type="file"
            />
          </div>
        </div>

        <p className="mt-2 text-xs text-subtle">
          Supported formats: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, PNG, JPG and JPEG. Maximum
          file size: 25 MB.
        </p>
        {uploadError && (
          <p aria-live="polite" className="mt-3 text-sm text-danger" role="alert">
            {uploadError}
          </p>
        )}
        {notice && (
          <p aria-live="polite" className="mt-3 text-sm text-muted" role="status">
            {notice}
          </p>
        )}

        {folderForm && (
          <ResourceFolderForm
            folder={folderForm.folder}
            key={folderForm.folder?.id ?? `new-${section}-folder`}
            onCancel={() => setFolderForm(null)}
            onSubmit={(input) => handleFolderSubmit(input.name)}
            section={section}
          />
        )}
        {pendingFile && (
          <ResourceUploadForm
            file={pendingFile}
            folders={scopedFolders}
            initialFolderId={pendingFolderId}
            key={`${section}-${pendingFile.name}-${pendingFile.lastModified}`}
            onCancel={() => {
              setPendingFile(null);
              setUploadError('');
            }}
            onSubmit={handleUpload}
            section={section}
            units={units}
          />
        )}

        <Card
          className="mt-6"
          header={
            <h3 className="font-semibold text-ink">
              {section === 'faculty' ? 'Resource folders' : 'PYQ folders'}
            </h3>
          }
        >
          {scopedFolders.length === 0 ? (
            <p className="text-sm text-muted">
              Create a folder to organize files for this component.
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {scopedFolders.map((folder) => {
                const count = scopedRecords.filter((item) => item.folderId === folder.id).length;
                return (
                  <li
                    className={`flex min-w-0 items-center justify-between gap-2 rounded-control border px-3 py-3 ${folderSelection === folder.id ? 'border-accent bg-accent-soft/50' : 'border-line bg-surface'}`}
                    key={folder.id}
                  >
                    <button
                      className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-focus"
                      onClick={() => setFolderSelection(folder.id)}
                      type="button"
                    >
                      <span className="block truncate text-sm font-medium text-ink">
                        {folder.name}
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        {count} {count === 1 ? 'file' : 'files'}
                      </span>
                    </button>
                    <Button
                      aria-label={`Rename folder ${folder.name}`}
                      onClick={() => setFolderForm({ folder })}
                      variant="ghost"
                    >
                      <PencilLine aria-hidden="true" className="size-4" />
                    </Button>
                    <Button
                      aria-label={`Delete folder ${folder.name}`}
                      className="text-danger hover:bg-danger-surface"
                      onClick={() => setFolderToDelete({ folder, section })}
                      variant="ghost"
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="mt-6 flex items-center justify-between gap-4">
          <h3 className="font-semibold text-ink">
            {folderSelection === 'all'
              ? 'All files'
              : folderSelection === 'unorganized'
                ? 'Unorganized files'
                : (scopedFolders.find((folder) => folder.id === folderSelection)?.name ??
                  'Folder files')}
          </h3>
          <p className="text-sm text-muted">
            {visibleRecords.length} {visibleRecords.length === 1 ? 'file' : 'files'}
          </p>
        </div>
        {visibleRecords.length === 0 ? (
          <div className="mt-4 rounded-panel border border-dashed border-line-strong bg-surface px-5 py-10">
            <EmptyState
              action={
                scopedRecords.length === 0 && !pendingFile ? (
                  <Button onClick={() => fileInputRef.current?.click()}>
                    <FileUp aria-hidden="true" className="size-4" />
                    {section === 'faculty' ? 'Upload first resource' : 'Upload first paper'}
                  </Button>
                ) : undefined
              }
              description={
                scopedRecords.length === 0
                  ? 'Uploaded files will be stored privately in this browser and remain scoped to this component.'
                  : 'Try another search or filter, or choose a different folder.'
              }
              heading={
                scopedRecords.length === 0
                  ? section === 'faculty'
                    ? 'No faculty resources yet'
                    : 'No previous-year papers yet'
                  : 'No files match'
              }
              icon={<FileUp className="size-5" />}
            />
          </div>
        ) : (
          <ul
            aria-label={section === 'faculty' ? 'Faculty resources' : 'Previous-year papers'}
            className="mt-4 space-y-3"
          >
            {visibleRecords.map((item) => (
              <li key={item.id}>
                <ResourceCard
                  folders={scopedFolders}
                  item={item}
                  onDelete={(record) => setResourceToDelete({ item: record, section })}
                  onDownload={(record) => void handleDownload(record)}
                  onMove={handleMove}
                  onPreview={(record) => void handlePreview(record)}
                  onSave={handleSave}
                  section={section}
                  units={units}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <DeleteResourceDialog
        busy={busy}
        item={resourceToDelete?.item ?? null}
        onCancel={() => {
          if (!busy) setResourceToDelete(null);
        }}
        onConfirm={() => void handleDeleteResource()}
      />
      <DeleteResourceFolderDialog
        busy={busy}
        contentCount={deleteFolderCount}
        folder={folderToDelete?.folder ?? null}
        onCancel={() => {
          if (!busy) setFolderToDelete(null);
        }}
        onChoosePolicy={(policy) => void handleDeleteFolder(policy)}
        section={folderToDelete?.section ?? section}
      />
      <ResourcePreviewDialog
        blob={preview?.blob}
        error={preview?.error}
        item={preview?.item ?? null}
        loading={preview?.loading ?? false}
        onClose={() => setPreview(null)}
        onDownload={(item) => void handleDownload(item, preview?.section ?? section)}
      />
    </section>
  );
}
