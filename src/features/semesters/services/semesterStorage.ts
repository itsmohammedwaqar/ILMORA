import type { Semester, SemesterInput } from '@/features/semesters/types/semester';
import {
  deleteCourseTypesForSemester,
  getCourseTypeStorageState,
  restoreCourseTypeStorageState,
} from '@/features/course-types/services/courseTypeStorage';
import { purgeResourceDataForOwner } from '@/features/resources/services/resourceStorage';
import {
  readSubjectRecords,
  writeSubjectRecords,
} from '@/features/subjects/services/subjectRecords';
import {
  readComponentRecords,
  writeComponentRecords,
} from '@/features/subject-components/services/componentRecords';
import { readTopicRecords, writeTopicRecords } from '@/features/syllabus/services/topicRecords';
import { readUnitRecords, writeUnitRecords } from '@/features/syllabus/services/unitRecords';
import { deleteAcademicTasksForSemester } from '@/features/tasks/services/taskStorage';
import { deleteAcademicAssessmentsForSemester } from '@/features/assessments/services/assessmentStorage';
import {
  readAcademicTaskRecords,
  writeAcademicTaskRecords,
} from '@/features/tasks/services/taskRecords';
import {
  readAcademicAssessmentRecords,
  writeAcademicAssessmentRecords,
} from '@/features/assessments/services/assessmentRecords';

const STORAGE_KEY = 'ilmora.semesters.v1';

function isSemester(value: unknown): value is Semester {
  if (typeof value !== 'object' || value === null) return false;

  const semester = value as Partial<Semester>;
  return (
    typeof semester.id === 'string' &&
    typeof semester.name === 'string' &&
    typeof semester.academicYear === 'string' &&
    (semester.semesterNumber === undefined ||
      (Number.isInteger(semester.semesterNumber) && semester.semesterNumber > 0)) &&
    typeof semester.startDate === 'string' &&
    typeof semester.endDate === 'string' &&
    (semester.description === undefined || typeof semester.description === 'string') &&
    typeof semester.createdAt === 'string' &&
    (semester.status === 'active' || semester.status === 'archived')
  );
}

function getStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

function writeSemesters(semesters: Semester[]): void {
  const storage = getStorage();
  if (!storage) {
    throw new Error('Browser storage is unavailable. Semester changes could not be saved.');
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(semesters));
  } catch {
    throw new Error(
      'Semester changes could not be saved. Check your browser storage and try again.',
    );
  }
}

export function getSemesters(): Semester[] {
  const storage = getStorage();
  if (!storage) return [];

  try {
    const serialized = storage.getItem(STORAGE_KEY);
    if (!serialized) return [];

    const parsed: unknown = JSON.parse(serialized);
    return Array.isArray(parsed) ? parsed.filter(isSemester) : [];
  } catch {
    return [];
  }
}

export function getSemesterById(id: string): Semester | undefined {
  return getSemesters().find((semester) => semester.id === id);
}

function createSemesterId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `semester-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createSemester(input: SemesterInput): Semester {
  const semester: Semester = {
    ...input,
    id: createSemesterId(),
    name: input.name.trim(),
    academicYear: input.academicYear.trim(),
    description: input.description?.trim() || undefined,
    createdAt: new Date().toISOString(),
    status: 'active',
  };

  writeSemesters([semester, ...getSemesters()]);
  return semester;
}

export function updateSemester(id: string, input: SemesterInput): Semester | undefined {
  const semesters = getSemesters();
  const existing = semesters.find((semester) => semester.id === id);
  if (!existing) return undefined;

  const updated: Semester = {
    ...existing,
    ...input,
    name: input.name.trim(),
    academicYear: input.academicYear.trim(),
    description: input.description?.trim() || undefined,
  };

  writeSemesters(semesters.map((semester) => (semester.id === id ? updated : semester)));
  return updated;
}

export function archiveSemester(id: string): Semester | undefined {
  const semesters = getSemesters();
  const existing = semesters.find((semester) => semester.id === id);
  if (!existing) return undefined;

  const archived: Semester = { ...existing, status: 'archived' };
  writeSemesters(semesters.map((semester) => (semester.id === id ? archived : semester)));
  return archived;
}

export async function deleteSemester(id: string): Promise<boolean> {
  return purgeResourceDataForOwner({ semesterId: id }, () => deleteSemesterRecords(id));
}

function deleteSemesterRecords(id: string): boolean {
  const semesters = getSemesters();
  if (!semesters.some((semester) => semester.id === id)) return false;
  const allTopics = readTopicRecords();
  const allUnits = readUnitRecords();
  const allComponents = readComponentRecords();
  const allSubjects = readSubjectRecords();
  const allCourseTypes = getCourseTypeStorageState();
  const allTasks = readAcademicTaskRecords();
  const allAssessments = readAcademicAssessmentRecords();

  try {
    writeTopicRecords(allTopics.filter((topic) => topic.semesterId !== id));
    writeUnitRecords(allUnits.filter((unit) => unit.semesterId !== id));
    writeComponentRecords(allComponents.filter((component) => component.semesterId !== id));
    writeSubjectRecords(allSubjects.filter((subject) => subject.semesterId !== id));
    deleteCourseTypesForSemester(id);
    writeSemesters(semesters.filter((semester) => semester.id !== id));
    deleteAcademicAssessmentsForSemester(id);
    deleteAcademicTasksForSemester(id);
  } catch (error) {
    try {
      writeTopicRecords(allTopics);
      writeUnitRecords(allUnits);
      writeComponentRecords(allComponents);
      writeSubjectRecords(allSubjects);
      restoreCourseTypeStorageState(allCourseTypes);
      writeSemesters(semesters);
      writeAcademicTaskRecords(allTasks);
      writeAcademicAssessmentRecords(allAssessments);
    } catch {
      // Preserve the original storage error while attempting a best-effort cascade rollback.
    }
    throw error;
  }
  return true;
}
