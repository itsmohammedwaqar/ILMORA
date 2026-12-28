import type { Subject } from '@/features/subjects/types/subject';

const STORAGE_KEY = 'ilmora.subjects.v1';

function isSubject(value: unknown): value is Subject {
  if (typeof value !== 'object' || value === null) return false;

  const subject = value as Partial<Subject>;
  return (
    typeof subject.id === 'string' &&
    typeof subject.semesterId === 'string' &&
    typeof subject.courseTypeId === 'string' &&
    typeof subject.name === 'string' &&
    (subject.subjectCode === undefined || typeof subject.subjectCode === 'string') &&
    typeof subject.credits === 'number' &&
    Number.isFinite(subject.credits) &&
    subject.credits >= 0 &&
    (subject.calculationMethod === undefined ||
      subject.calculationMethod === 'weighted' ||
      subject.calculationMethod === 'total_marks' ||
      subject.calculationMethod === 'rvce') &&
    (subject.rvceCourseKind === undefined ||
      ['theory_3cr', 'theory_lab_4cr', 'theory_4cr', 'one_credit_50', 'custom'].includes(
        subject.rvceCourseKind,
      )) &&
    (subject.theoryWeightPercent === undefined ||
      (typeof subject.theoryWeightPercent === 'number' &&
        Number.isFinite(subject.theoryWeightPercent))) &&
    (subject.description === undefined || typeof subject.description === 'string') &&
    typeof subject.createdAt === 'string' &&
    typeof subject.updatedAt === 'string'
  );
}

function getStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function readSubjectRecords(): Subject[] {
  const storage = getStorage();
  if (!storage) return [];

  try {
    const serialized = storage.getItem(STORAGE_KEY);
    if (!serialized) return [];

    const parsed: unknown = JSON.parse(serialized);
    return Array.isArray(parsed) ? parsed.filter(isSubject) : [];
  } catch {
    return [];
  }
}

export function writeSubjectRecords(subjects: Subject[]): void {
  const storage = getStorage();
  if (!storage) {
    throw new Error('Browser storage is unavailable. Subject changes could not be saved.');
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(subjects));
  } catch {
    throw new Error(
      'Subject changes could not be saved. Check your browser storage and try again.',
    );
  }
}

export function hasSubjectsForCourseType(semesterId: string, courseTypeId: string): boolean {
  return readSubjectRecords().some(
    (subject) => subject.semesterId === semesterId && subject.courseTypeId === courseTypeId,
  );
}
