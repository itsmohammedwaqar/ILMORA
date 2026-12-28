import { readComponentRecords } from '@/features/subject-components/services/componentRecords';
import { readUnitRecords } from '@/features/syllabus/services/unitRecords';
import { indexedDbFileStorage } from '@/features/resources/services/indexedDbFileStorage';
import {
  readResourceMetadata,
  writeResourceMetadata,
} from '@/features/resources/services/resourceMetadata';
import type {
  Resource,
  ResourceFolder,
  ResourceInput,
  ResourceOwnership,
} from '@/features/resources/types/resource';
import type { PYQFolder, PYQInput, PYQRecord } from '@/features/resources/types/pyq';
import type {
  FolderDeletionPolicy,
  ResourceLibraryData,
  ResourceSection,
} from '@/features/resources/types/resourceLibrary';
import {
  getFileExtension,
  hasDuplicateFileName,
  matchesOwner,
  validateFolderName,
  validateResourceFile,
} from '@/features/resources/utils/resourceValidation';

export class DuplicateResourceNameError extends Error {
  constructor() {
    super('A file with this name is already in the selected folder.');
    this.name = 'DuplicateResourceNameError';
  }
}

export class ResourceValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ResourceValidationError';
  }
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function assertComponent(owner: ResourceOwnership): void {
  const exists = readComponentRecords().some(
    (component) =>
      component.id === owner.componentId &&
      component.subjectId === owner.subjectId &&
      component.semesterId === owner.semesterId,
  );
  if (!exists) throw new ResourceValidationError('This component is no longer available.');
}

function assertFolder(
  library: ResourceLibraryData,
  owner: ResourceOwnership,
  section: ResourceSection,
  folderId: string | null,
): void {
  if (folderId === null) return;
  const folders = section === 'faculty' ? library.resourceFolders : library.pyqFolders;
  if (!folders.some((folder) => folder.id === folderId && matchesOwner(folder, owner))) {
    throw new ResourceValidationError('Choose a folder in this component.');
  }
}

function scopeLibrary(library: ResourceLibraryData, owner: ResourceOwnership): ResourceLibraryData {
  return {
    resources: library.resources.filter((item) => matchesOwner(item, owner)),
    resourceFolders: library.resourceFolders.filter((item) => matchesOwner(item, owner)),
    pyqRecords: library.pyqRecords.filter((item) => matchesOwner(item, owner)),
    pyqFolders: library.pyqFolders.filter((item) => matchesOwner(item, owner)),
  };
}

export function getResourceLibrary(owner: ResourceOwnership): ResourceLibraryData {
  return scopeLibrary(readResourceMetadata(), owner);
}

function validateDuplicate(
  records: Resource[] | PYQRecord[],
  fileName: string,
  folderId: string | null,
  allowDuplicate: boolean,
  excludeId?: string,
): void {
  if (!allowDuplicate && hasDuplicateFileName(records, fileName, folderId, excludeId)) {
    throw new DuplicateResourceNameError();
  }
}

export async function uploadFacultyResource(
  owner: ResourceOwnership,
  file: File,
  input: ResourceInput,
  allowDuplicate = false,
): Promise<Resource> {
  const fileError = validateResourceFile(file);
  if (fileError) throw new ResourceValidationError(fileError);
  const library = readResourceMetadata();
  assertComponent(owner);
  assertFolder(library, owner, 'faculty', input.folderId);
  const resources = library.resources.filter((item) => matchesOwner(item, owner));
  validateDuplicate(resources, file.name, input.folderId, allowDuplicate);

  const timestamp = new Date().toISOString();
  const fileId = createId('resource-file');
  const resource: Resource = {
    ...owner,
    id: createId('resource'),
    fileId,
    fileName: file.name,
    fileExtension: getFileExtension(file.name),
    fileSize: file.size,
    folderId: input.folderId,
    description: input.description.trim(),
    uploadedAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await indexedDbFileStorage.putMany([{ fileId, blob: file.slice(0, file.size, file.type) }]);
  try {
    writeResourceMetadata({ ...library, resources: [...library.resources, resource] });
  } catch (error) {
    try {
      await indexedDbFileStorage.deleteMany([fileId]);
    } catch {
      throw new Error(
        'The file was uploaded but its details could not be saved. Try again before leaving this page.',
      );
    }
    throw error;
  }
  return resource;
}

function validatePYQInput(owner: ResourceOwnership, input: PYQInput): PYQInput {
  const academicYear = input.academicYear.trim();
  const examinationType = input.examinationType.trim();
  if (!academicYear) throw new ResourceValidationError('Academic year is required.');
  if (!examinationType) throw new ResourceValidationError('Examination type is required.');
  if (input.unitId) {
    const unitExists = readUnitRecords().some(
      (unit) =>
        unit.id === input.unitId &&
        unit.semesterId === owner.semesterId &&
        unit.subjectId === owner.subjectId &&
        unit.componentId === owner.componentId,
    );
    if (!unitExists) throw new ResourceValidationError('Choose a syllabus unit in this component.');
  }
  return {
    ...input,
    academicYear,
    examinationType,
    unitId: input.unitId || undefined,
    description: input.description.trim(),
  };
}

export async function uploadPYQ(
  owner: ResourceOwnership,
  file: File,
  input: PYQInput,
  allowDuplicate = false,
): Promise<PYQRecord> {
  const fileError = validateResourceFile(file);
  if (fileError) throw new ResourceValidationError(fileError);
  const values = validatePYQInput(owner, input);
  const library = readResourceMetadata();
  assertComponent(owner);
  assertFolder(library, owner, 'pyq', values.folderId);
  const records = library.pyqRecords.filter((item) => matchesOwner(item, owner));
  validateDuplicate(records, file.name, values.folderId, allowDuplicate);

  const timestamp = new Date().toISOString();
  const fileId = createId('pyq-file');
  const record: PYQRecord = {
    ...owner,
    ...values,
    id: createId('pyq'),
    fileId,
    fileName: file.name,
    fileExtension: getFileExtension(file.name),
    fileSize: file.size,
    uploadedAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await indexedDbFileStorage.putMany([{ fileId, blob: file.slice(0, file.size, file.type) }]);
  try {
    writeResourceMetadata({ ...library, pyqRecords: [...library.pyqRecords, record] });
  } catch (error) {
    try {
      await indexedDbFileStorage.deleteMany([fileId]);
    } catch {
      throw new Error(
        'The paper was uploaded but its details could not be saved. Try again before leaving this page.',
      );
    }
    throw error;
  }
  return record;
}

export function createResourceFolder(
  owner: ResourceOwnership,
  section: ResourceSection,
  name: string,
): ResourceFolder | PYQFolder {
  const library = readResourceMetadata();
  assertComponent(owner);
  const currentFolders = section === 'faculty' ? library.resourceFolders : library.pyqFolders;
  const ownerFolders = currentFolders.filter((folder) => matchesOwner(folder, owner));
  const normalizedName = name.trim();
  const error = validateFolderName(
    normalizedName,
    ownerFolders.map((folder) => folder.name),
  );
  if (error) throw new ResourceValidationError(error);
  const timestamp = new Date().toISOString();
  const folder = {
    ...owner,
    id: createId(`${section}-folder`),
    name: normalizedName,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  writeResourceMetadata(
    section === 'faculty'
      ? { ...library, resourceFolders: [...library.resourceFolders, folder] }
      : { ...library, pyqFolders: [...library.pyqFolders, folder] },
  );
  return folder;
}

export function renameResourceFolder(
  owner: ResourceOwnership,
  section: ResourceSection,
  folderId: string,
  name: string,
): ResourceFolder | PYQFolder | undefined {
  const library = readResourceMetadata();
  const folders = section === 'faculty' ? library.resourceFolders : library.pyqFolders;
  const folder = folders.find((item) => item.id === folderId && matchesOwner(item, owner));
  if (!folder) return undefined;
  const ownerFolders = folders.filter((item) => matchesOwner(item, owner));
  const normalizedName = name.trim();
  const error = validateFolderName(
    normalizedName,
    ownerFolders.filter((item) => item.id !== folderId).map((item) => item.name),
  );
  if (error) throw new ResourceValidationError(error);
  const updated = { ...folder, name: normalizedName, updatedAt: new Date().toISOString() };
  writeResourceMetadata(
    section === 'faculty'
      ? {
          ...library,
          resourceFolders: library.resourceFolders.map((item) =>
            item.id === folderId ? updated : item,
          ),
        }
      : {
          ...library,
          pyqFolders: library.pyqFolders.map((item) => (item.id === folderId ? updated : item)),
        },
  );
  return updated;
}

export async function deleteResourceFolder(
  owner: ResourceOwnership,
  section: ResourceSection,
  folderId: string,
  policy: FolderDeletionPolicy,
): Promise<boolean> {
  const library = readResourceMetadata();
  const folders = section === 'faculty' ? library.resourceFolders : library.pyqFolders;
  const folder = folders.find((item) => item.id === folderId && matchesOwner(item, owner));
  if (!folder) return false;
  const resources = library.resources.filter((item) => matchesOwner(item, owner));
  const pyqs = library.pyqRecords.filter((item) => matchesOwner(item, owner));
  const sectionItems = section === 'faculty' ? resources : pyqs;
  const contents = sectionItems.filter((item) => item.folderId === folderId);
  const next: ResourceLibraryData = {
    ...library,
    resourceFolders:
      section === 'faculty'
        ? library.resourceFolders.filter((item) => item.id !== folderId)
        : library.resourceFolders,
    pyqFolders:
      section === 'pyq'
        ? library.pyqFolders.filter((item) => item.id !== folderId)
        : library.pyqFolders,
    resources:
      section === 'faculty'
        ? policy === 'move_to_unorganized'
          ? library.resources.map((item) =>
              item.folderId === folderId && matchesOwner(item, owner)
                ? { ...item, folderId: null, updatedAt: new Date().toISOString() }
                : item,
            )
          : library.resources.filter(
              (item) => !(item.folderId === folderId && matchesOwner(item, owner)),
            )
        : library.resources,
    pyqRecords:
      section === 'pyq'
        ? policy === 'move_to_unorganized'
          ? library.pyqRecords.map((item) =>
              item.folderId === folderId && matchesOwner(item, owner)
                ? { ...item, folderId: null, updatedAt: new Date().toISOString() }
                : item,
            )
          : library.pyqRecords.filter(
              (item) => !(item.folderId === folderId && matchesOwner(item, owner)),
            )
        : library.pyqRecords,
  };
  if (policy === 'move_to_unorganized' || contents.length === 0) {
    writeResourceMetadata(next);
    return true;
  }

  const fileIds = [...new Set(contents.map((item) => item.fileId))];
  const savedFiles = await indexedDbFileStorage.getMany(fileIds);
  await indexedDbFileStorage.deleteMany(fileIds);
  try {
    writeResourceMetadata(next);
  } catch (error) {
    try {
      await indexedDbFileStorage.putMany(savedFiles);
    } catch {
      throw new Error(
        'Folder contents were removed from storage, but the metadata could not be updated. Contact support before continuing.',
      );
    }
    throw error;
  }
  return true;
}

export function updateFacultyResource(
  owner: ResourceOwnership,
  resourceId: string,
  input: ResourceInput,
  allowDuplicate = false,
): Resource | undefined {
  const library = readResourceMetadata();
  const existing = library.resources.find(
    (item) => item.id === resourceId && matchesOwner(item, owner),
  );
  if (!existing) return undefined;
  assertFolder(library, owner, 'faculty', input.folderId);
  validateDuplicate(
    library.resources.filter((item) => matchesOwner(item, owner)),
    existing.fileName,
    input.folderId,
    allowDuplicate,
    resourceId,
  );
  const updated = {
    ...existing,
    ...input,
    description: input.description.trim(),
    updatedAt: new Date().toISOString(),
  };
  writeResourceMetadata({
    ...library,
    resources: library.resources.map((item) => (item.id === resourceId ? updated : item)),
  });
  return updated;
}

export function updatePYQ(
  owner: ResourceOwnership,
  recordId: string,
  input: PYQInput,
  allowDuplicate = false,
): PYQRecord | undefined {
  const library = readResourceMetadata();
  const existing = library.pyqRecords.find(
    (item) => item.id === recordId && matchesOwner(item, owner),
  );
  if (!existing) return undefined;
  const values = validatePYQInput(owner, input);
  assertFolder(library, owner, 'pyq', values.folderId);
  validateDuplicate(
    library.pyqRecords.filter((item) => matchesOwner(item, owner)),
    existing.fileName,
    values.folderId,
    allowDuplicate,
    recordId,
  );
  const updated = { ...existing, ...values, updatedAt: new Date().toISOString() };
  writeResourceMetadata({
    ...library,
    pyqRecords: library.pyqRecords.map((item) => (item.id === recordId ? updated : item)),
  });
  return updated;
}

export function moveResourceToFolder(
  owner: ResourceOwnership,
  section: ResourceSection,
  recordId: string,
  folderId: string | null,
  allowDuplicate = false,
): boolean {
  const library = readResourceMetadata();
  assertFolder(library, owner, section, folderId);
  const records = section === 'faculty' ? library.resources : library.pyqRecords;
  const item = records.find((record) => record.id === recordId && matchesOwner(record, owner));
  if (!item) return false;
  validateDuplicate(
    records.filter((record) => matchesOwner(record, owner)),
    item.fileName,
    folderId,
    allowDuplicate,
    recordId,
  );
  const updated = { ...item, folderId, updatedAt: new Date().toISOString() };
  writeResourceMetadata(
    section === 'faculty'
      ? {
          ...library,
          resources: library.resources.map((record) =>
            record.id === recordId ? (updated as Resource) : record,
          ),
        }
      : {
          ...library,
          pyqRecords: library.pyqRecords.map((record) =>
            record.id === recordId ? (updated as PYQRecord) : record,
          ),
        },
  );
  return true;
}

export async function getResourceBlob(
  owner: ResourceOwnership,
  section: ResourceSection,
  recordId: string,
): Promise<Blob | undefined> {
  const library = getResourceLibrary(owner);
  const record =
    section === 'faculty'
      ? library.resources.find((item) => item.id === recordId)
      : library.pyqRecords.find((item) => item.id === recordId);
  if (!record) return undefined;
  return (await indexedDbFileStorage.getMany([record.fileId]))[0]?.blob;
}

async function removeRecordsWithFiles(
  next: ResourceLibraryData,
  records: Array<Resource | PYQRecord>,
): Promise<void> {
  const fileIds = [...new Set(records.map((record) => record.fileId))];
  const savedFiles = await indexedDbFileStorage.getMany(fileIds);
  await indexedDbFileStorage.deleteMany(fileIds);
  try {
    writeResourceMetadata(next);
  } catch (error) {
    try {
      await indexedDbFileStorage.putMany(savedFiles);
    } catch {
      throw new Error(
        'Resource details could not be saved, and the file backup could not be restored.',
      );
    }
    throw error;
  }
}

export async function deleteResource(
  owner: ResourceOwnership,
  section: ResourceSection,
  recordId: string,
): Promise<boolean> {
  const library = readResourceMetadata();
  if (section === 'faculty') {
    const record = library.resources.find(
      (item) => item.id === recordId && matchesOwner(item, owner),
    );
    if (!record) return false;
    await removeRecordsWithFiles(
      { ...library, resources: library.resources.filter((item) => item.id !== recordId) },
      [record],
    );
  } else {
    const record = library.pyqRecords.find(
      (item) => item.id === recordId && matchesOwner(item, owner),
    );
    if (!record) return false;
    await removeRecordsWithFiles(
      { ...library, pyqRecords: library.pyqRecords.filter((item) => item.id !== recordId) },
      [record],
    );
  }
  return true;
}

export async function purgeResourceDataForOwner<T>(
  owner: Partial<ResourceOwnership>,
  deleteParent: () => T,
): Promise<T> {
  const library = readResourceMetadata();
  const belongs = (record: ResourceOwnership) =>
    (owner.semesterId === undefined || record.semesterId === owner.semesterId) &&
    (owner.subjectId === undefined || record.subjectId === owner.subjectId) &&
    (owner.componentId === undefined || record.componentId === owner.componentId);
  const resources = library.resources.filter(belongs);
  const pyqs = library.pyqRecords.filter(belongs);
  const previous = library;
  const next: ResourceLibraryData = {
    resources: library.resources.filter((item) => !belongs(item)),
    resourceFolders: library.resourceFolders.filter((item) => !belongs(item)),
    pyqRecords: library.pyqRecords.filter((item) => !belongs(item)),
    pyqFolders: library.pyqFolders.filter((item) => !belongs(item)),
  };
  const files = [...resources, ...pyqs];
  const fileIds = [...new Set(files.map((item) => item.fileId))];
  const savedFiles = fileIds.length > 0 ? await indexedDbFileStorage.getMany(fileIds) : [];
  if (fileIds.length > 0) {
    await indexedDbFileStorage.deleteMany(fileIds);
  }
  try {
    if (
      files.length ||
      library.resourceFolders.length !== next.resourceFolders.length ||
      library.pyqFolders.length !== next.pyqFolders.length
    ) {
      writeResourceMetadata(next);
    }
    const result = deleteParent();
    if (result === false) {
      writeResourceMetadata(previous);
      if (savedFiles.length > 0) await indexedDbFileStorage.putMany(savedFiles);
    }
    return result;
  } catch (error) {
    try {
      writeResourceMetadata(previous);
      if (savedFiles.length > 0) await indexedDbFileStorage.putMany(savedFiles);
    } catch {
      throw new Error(
        'The parent could not be deleted, and resource cleanup could not be fully rolled back.',
      );
    }
    throw error;
  }
}
