import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';

const STORAGE_KEY = 'ilmora.syllabusUnits.v1';

function isSyllabusUnit(value: unknown): value is SyllabusUnit {
  if (typeof value !== 'object' || value === null) return false;
  const unit = value as Partial<SyllabusUnit>;
  return (
    typeof unit.id === 'string' &&
    typeof unit.semesterId === 'string' &&
    typeof unit.subjectId === 'string' &&
    typeof unit.componentId === 'string' &&
    typeof unit.name === 'string' &&
    (unit.description === undefined || typeof unit.description === 'string') &&
    typeof unit.displayOrder === 'number' &&
    Number.isFinite(unit.displayOrder) &&
    typeof unit.createdAt === 'string' &&
    typeof unit.updatedAt === 'string'
  );
}

function getStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function readUnitRecords(): SyllabusUnit[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const serialized = storage.getItem(STORAGE_KEY);
    if (!serialized) return [];
    const parsed: unknown = JSON.parse(serialized);
    return Array.isArray(parsed) ? parsed.filter(isSyllabusUnit) : [];
  } catch {
    return [];
  }
}

export function writeUnitRecords(units: SyllabusUnit[]): void {
  const storage = getStorage();
  if (!storage)
    throw new Error('Browser storage is unavailable. Syllabus units could not be saved.');
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(units));
  } catch {
    throw new Error(
      'Syllabus unit changes could not be saved. Check browser storage and try again.',
    );
  }
}
