import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';

const STORAGE_KEY = 'ilmora.subjectComponents.v1';
const statuses = new Set(['not_started', 'in_progress', 'completed']);

function isSubjectComponent(value: unknown): value is SubjectComponent {
  if (typeof value !== 'object' || value === null) return false;

  const component = value as Partial<SubjectComponent>;
  return (
    typeof component.id === 'string' &&
    typeof component.semesterId === 'string' &&
    typeof component.subjectId === 'string' &&
    typeof component.name === 'string' &&
    (component.description === undefined || typeof component.description === 'string') &&
    (component.importanceNotes === undefined || typeof component.importanceNotes === 'string') &&
    (component.completionCriteria === undefined ||
      typeof component.completionCriteria === 'string') &&
    (component.weightage === undefined ||
      (Number.isFinite(component.weightage) &&
        component.weightage >= 0 &&
        component.weightage <= 100)) &&
    typeof component.status === 'string' &&
    statuses.has(component.status) &&
    typeof component.displayOrder === 'number' &&
    Number.isFinite(component.displayOrder) &&
    typeof component.createdAt === 'string' &&
    typeof component.updatedAt === 'string'
  );
}

function getStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function readComponentRecords(): SubjectComponent[] {
  const storage = getStorage();
  if (!storage) return [];

  try {
    const serialized = storage.getItem(STORAGE_KEY);
    if (!serialized) return [];

    const parsed: unknown = JSON.parse(serialized);
    return Array.isArray(parsed) ? parsed.filter(isSubjectComponent) : [];
  } catch {
    return [];
  }
}

export function writeComponentRecords(components: SubjectComponent[]): void {
  const storage = getStorage();
  if (!storage) {
    throw new Error('Browser storage is unavailable. Component changes could not be saved.');
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(components));
  } catch {
    throw new Error(
      'Component changes could not be saved. Check your browser storage and try again.',
    );
  }
}
