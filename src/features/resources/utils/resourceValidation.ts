import type { Resource, ResourceOwnership } from '@/features/resources/types/resource';
import type { PYQRecord } from '@/features/resources/types/pyq';

export const MAX_RESOURCE_FILE_SIZE = 25 * 1024 * 1024;

export const SUPPORTED_RESOURCE_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'ppt',
  'pptx',
  'xls',
  'xlsx',
  'txt',
  'png',
  'jpg',
  'jpeg',
] as const;

const allowedExtensions = new Set<string>(SUPPORTED_RESOURCE_EXTENSIONS);
const acceptedMimeTypes: Record<string, string[]> = {
  pdf: ['application/pdf'],
  doc: ['application/msword'],
  docx: [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/zip',
  ],
  ppt: ['application/vnd.ms-powerpoint'],
  pptx: [
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/zip',
  ],
  xls: ['application/vnd.ms-excel'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/zip'],
  txt: ['text/plain'],
  png: ['image/png'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
};

function normalizeName(value: string): string {
  return value.trim().normalize('NFKC').toLocaleLowerCase();
}

export function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');
  return lastDot > 0 ? fileName.slice(lastDot + 1).toLocaleLowerCase() : '';
}

export function validateResourceFile(file: File): string | undefined {
  const extension = getFileExtension(file.name);
  if (!allowedExtensions.has(extension)) {
    return 'Choose a PDF, Office document, text file, PNG, JPG, or JPEG.';
  }
  const mimeType = file.type.toLocaleLowerCase();
  if (
    mimeType &&
    mimeType !== 'application/octet-stream' &&
    !acceptedMimeTypes[extension].includes(mimeType)
  ) {
    return 'The selected file type does not match its extension.';
  }
  if (file.size <= 0) return 'The selected file is empty.';
  if (file.size > MAX_RESOURCE_FILE_SIZE) {
    return `Files must be ${formatFileSize(MAX_RESOURCE_FILE_SIZE)} or smaller.`;
  }

  return undefined;
}

export function validateFolderName(name: string, existingNames: string[]): string | undefined {
  const normalized = normalizeName(name);
  if (!normalized) return 'Folder name is required.';
  if (existingNames.some((existing) => normalizeName(existing) === normalized)) {
    return 'A folder with this name already exists here.';
  }
  return undefined;
}

export function hasDuplicateFileName<T extends Resource | PYQRecord>(
  records: T[],
  fileName: string,
  folderId: string | null,
  excludeId?: string,
): boolean {
  const normalized = normalizeName(fileName);
  return records.some(
    (record) =>
      record.id !== excludeId &&
      record.folderId === folderId &&
      normalizeName(record.fileName) === normalized,
  );
}

export function matchesOwner(record: ResourceOwnership, owner: ResourceOwnership): boolean {
  return (
    record.semesterId === owner.semesterId &&
    record.subjectId === owner.subjectId &&
    record.componentId === owner.componentId
  );
}

export function formatFileSize(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatResourceDate(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
