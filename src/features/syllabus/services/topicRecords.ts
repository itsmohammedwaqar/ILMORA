import type { SyllabusTopic } from '@/features/syllabus/types/syllabusTopic';

const STORAGE_KEY = 'ilmora.syllabusTopics.v1';
const statuses = new Set(['not_started', 'in_progress', 'completed']);

function isSyllabusTopic(value: unknown): value is SyllabusTopic {
  if (typeof value !== 'object' || value === null) return false;
  const topic = value as Partial<SyllabusTopic>;
  return (
    typeof topic.id === 'string' &&
    typeof topic.semesterId === 'string' &&
    typeof topic.subjectId === 'string' &&
    typeof topic.componentId === 'string' &&
    typeof topic.unitId === 'string' &&
    typeof topic.name === 'string' &&
    (topic.description === undefined || typeof topic.description === 'string') &&
    typeof topic.status === 'string' &&
    statuses.has(topic.status) &&
    typeof topic.displayOrder === 'number' &&
    Number.isFinite(topic.displayOrder) &&
    typeof topic.createdAt === 'string' &&
    typeof topic.updatedAt === 'string'
  );
}

function getStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function readTopicRecords(): SyllabusTopic[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const serialized = storage.getItem(STORAGE_KEY);
    if (!serialized) return [];
    const parsed: unknown = JSON.parse(serialized);
    return Array.isArray(parsed) ? parsed.filter(isSyllabusTopic) : [];
  } catch {
    return [];
  }
}

export function writeTopicRecords(topics: SyllabusTopic[]): void {
  const storage = getStorage();
  if (!storage)
    throw new Error('Browser storage is unavailable. Syllabus topics could not be saved.');
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(topics));
  } catch {
    throw new Error(
      'Syllabus topic changes could not be saved. Check browser storage and try again.',
    );
  }
}
