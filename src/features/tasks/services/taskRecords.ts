import type { AcademicTask } from '@/features/tasks/types/academicTask';

const STORAGE_KEY = 'ilmora.academicTasks.v1';
const categories = new Set(['assignment', 'study', 'practical', 'project', 'revision', 'other']);
const priorities = new Set(['low', 'medium', 'high', 'critical']);
const statuses = new Set(['not_started', 'in_progress', 'completed']);

function isAcademicTask(value: unknown): value is AcademicTask {
  if (typeof value !== 'object' || value === null) return false;
  const task = value as Partial<AcademicTask>;
  return (
    typeof task.id === 'string' &&
    typeof task.semesterId === 'string' &&
    typeof task.subjectId === 'string' &&
    typeof task.title === 'string' &&
    (task.description === undefined || typeof task.description === 'string') &&
    (task.componentId === undefined || typeof task.componentId === 'string') &&
    (task.syllabusUnitId === undefined || typeof task.syllabusUnitId === 'string') &&
    (task.syllabusTopicId === undefined || typeof task.syllabusTopicId === 'string') &&
    typeof task.category === 'string' &&
    categories.has(task.category) &&
    typeof task.priority === 'string' &&
    priorities.has(task.priority) &&
    typeof task.status === 'string' &&
    statuses.has(task.status) &&
    (task.dueDate === undefined || typeof task.dueDate === 'string') &&
    typeof task.createdAt === 'string' &&
    typeof task.updatedAt === 'string' &&
    (task.completedAt === undefined || typeof task.completedAt === 'string')
  );
}

function getStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function readAcademicTaskRecords(): AcademicTask[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const serialized = storage.getItem(STORAGE_KEY);
    if (!serialized) return [];
    const parsed: unknown = JSON.parse(serialized);
    return Array.isArray(parsed) ? parsed.filter(isAcademicTask) : [];
  } catch {
    return [];
  }
}

export function writeAcademicTaskRecords(tasks: AcademicTask[]): void {
  const storage = getStorage();
  if (!storage) throw new Error('Browser storage is unavailable. Tasks could not be saved.');
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    throw new Error('Tasks could not be saved. Check your browser storage and try again.');
  }
}
