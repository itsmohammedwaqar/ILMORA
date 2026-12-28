import type { Resource, ResourceFolder } from '@/features/resources/types/resource';
import type { PYQFolder, PYQRecord } from '@/features/resources/types/pyq';
import type { ResourceLibraryData } from '@/features/resources/types/resourceLibrary';

const STORAGE_KEY = 'ilmora.academicResources.v1';

function getStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

function hasOwnership(value: Record<string, unknown>): boolean {
  return (
    typeof value.semesterId === 'string' &&
    typeof value.subjectId === 'string' &&
    typeof value.componentId === 'string'
  );
}

function hasTimestamps(value: Record<string, unknown>): boolean {
  return typeof value.createdAt === 'string' && typeof value.updatedAt === 'string';
}

function isResource(value: unknown): value is Resource {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    hasOwnership(item) &&
    hasTimestamps(item) &&
    typeof item.id === 'string' &&
    typeof item.fileId === 'string' &&
    typeof item.fileName === 'string' &&
    typeof item.fileExtension === 'string' &&
    typeof item.fileSize === 'number' &&
    (item.folderId === null || typeof item.folderId === 'string') &&
    typeof item.description === 'string' &&
    typeof item.uploadedAt === 'string'
  );
}

function isResourceFolder(value: unknown): value is ResourceFolder {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    hasOwnership(item) &&
    hasTimestamps(item) &&
    typeof item.id === 'string' &&
    typeof item.name === 'string'
  );
}

function isPYQRecord(value: unknown): value is PYQRecord {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    hasOwnership(item) &&
    hasTimestamps(item) &&
    typeof item.id === 'string' &&
    typeof item.fileId === 'string' &&
    typeof item.fileName === 'string' &&
    typeof item.fileExtension === 'string' &&
    typeof item.fileSize === 'number' &&
    (item.folderId === null || typeof item.folderId === 'string') &&
    typeof item.academicYear === 'string' &&
    typeof item.examinationType === 'string' &&
    (item.unitId === undefined || typeof item.unitId === 'string') &&
    typeof item.description === 'string' &&
    typeof item.uploadedAt === 'string'
  );
}

function isPYQFolder(value: unknown): value is PYQFolder {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    hasOwnership(item) &&
    hasTimestamps(item) &&
    typeof item.id === 'string' &&
    typeof item.name === 'string'
  );
}

export function emptyResourceLibrary(): ResourceLibraryData {
  return { resources: [], resourceFolders: [], pyqRecords: [], pyqFolders: [] };
}

export function readResourceMetadata(): ResourceLibraryData {
  const storage = getStorage();
  if (!storage) return emptyResourceLibrary();

  try {
    const serialized = storage.getItem(STORAGE_KEY);
    if (!serialized) return emptyResourceLibrary();
    const parsed: unknown = JSON.parse(serialized);
    if (typeof parsed !== 'object' || parsed === null) return emptyResourceLibrary();
    const value = parsed as Record<string, unknown>;
    return {
      resources: Array.isArray(value.resources) ? value.resources.filter(isResource) : [],
      resourceFolders: Array.isArray(value.resourceFolders)
        ? value.resourceFolders.filter(isResourceFolder)
        : [],
      pyqRecords: Array.isArray(value.pyqRecords) ? value.pyqRecords.filter(isPYQRecord) : [],
      pyqFolders: Array.isArray(value.pyqFolders) ? value.pyqFolders.filter(isPYQFolder) : [],
    };
  } catch {
    return emptyResourceLibrary();
  }
}

export function writeResourceMetadata(data: ResourceLibraryData): void {
  const storage = getStorage();
  if (!storage)
    throw new Error('Browser storage is unavailable. Resource details could not be saved.');
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    throw new Error(
      'Resource details could not be saved. Check your browser storage and try again.',
    );
  }
}
