import {
  getCourseTypeById,
  getCourseTypes,
} from '@/features/course-types/services/courseTypeStorage';
import type { CourseType } from '@/features/course-types/types/courseType';
import type {
  Subject,
  SubjectInput,
  SubjectValidationErrors,
} from '@/features/subjects/types/subject';
import {
  readSubjectRecords,
  writeSubjectRecords,
} from '@/features/subjects/services/subjectRecords';
import {
  readComponentRecords,
  writeComponentRecords,
} from '@/features/subject-components/services/componentRecords';
import { readTopicRecords, writeTopicRecords } from '@/features/syllabus/services/topicRecords';
import { purgeResourceDataForOwner } from '@/features/resources/services/resourceStorage';
import { readUnitRecords, writeUnitRecords } from '@/features/syllabus/services/unitRecords';
import { validateSubject } from '@/features/subjects/utils/subjectValidation';
import { deleteAcademicTasksForSubject } from '@/features/tasks/services/taskStorage';
import { deleteAcademicAssessmentsForSubject } from '@/features/assessments/services/assessmentStorage';
import {
  readAcademicTaskRecords,
  writeAcademicTaskRecords,
} from '@/features/tasks/services/taskRecords';
import {
  readAcademicAssessmentRecords,
  writeAcademicAssessmentRecords,
} from '@/features/assessments/services/assessmentRecords';

function createSubjectId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `subject-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeInput(input: SubjectInput): SubjectInput {
  return {
    ...input,
    name: input.name.trim(),
    subjectCode: input.subjectCode?.trim() || undefined,
    description: input.description?.trim() || undefined,
    credits: input.credits,
  };
}

function validateOrThrow(
  input: SubjectInput,
  existingSubjects: Subject[],
  courseTypes: CourseType[],
  excludeId?: string,
): void {
  const errors = validateSubject(input, existingSubjects, courseTypes, excludeId);
  if (Object.keys(errors).length > 0) throw new SubjectValidationError(errors);
}

export class SubjectValidationError extends Error {
  constructor(public readonly errors: SubjectValidationErrors) {
    super('Please correct the subject details.');
    this.name = 'SubjectValidationError';
  }
}

export function getSubjects(semesterId: string): Subject[] {
  return readSubjectRecords().filter((subject) => subject.semesterId === semesterId);
}

export function getSubjectById(semesterId: string, subjectId: string): Subject | undefined {
  return getSubjects(semesterId).find((subject) => subject.id === subjectId);
}

export function createSubject(semesterId: string, input: SubjectInput): Subject {
  if (!semesterId.trim()) throw new Error('A semester is required to create a subject.');

  const allSubjects = readSubjectRecords();
  const existingSubjects = allSubjects.filter((subject) => subject.semesterId === semesterId);
  const courseTypes = getCourseTypes(semesterId);
  const courseType = getCourseTypeById(semesterId, input.courseTypeId);
  const normalizedInput = normalizeInput(input);
  validateOrThrow(normalizedInput, existingSubjects, courseTypes);

  const timestamp = new Date().toISOString();
  const subject: Subject = {
    ...normalizedInput,
    credits: courseType && !courseType.creditApplicable ? 0 : (normalizedInput.credits ?? 0),
    id: createSubjectId(),
    semesterId,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  writeSubjectRecords([...allSubjects, subject]);
  return subject;
}

export function updateSubject(
  semesterId: string,
  subjectId: string,
  input: SubjectInput,
): Subject | undefined {
  const allSubjects = readSubjectRecords();
  const existing = allSubjects.find(
    (subject) => subject.id === subjectId && subject.semesterId === semesterId,
  );
  if (!existing) return undefined;

  const existingSubjects = allSubjects.filter((subject) => subject.semesterId === semesterId);
  const courseTypes = getCourseTypes(semesterId);
  const courseType = getCourseTypeById(semesterId, input.courseTypeId);
  const normalizedInput = normalizeInput(input);
  validateOrThrow(normalizedInput, existingSubjects, courseTypes, subjectId);

  const updated: Subject = {
    ...existing,
    ...normalizedInput,
    credits: courseType && !courseType.creditApplicable ? 0 : (normalizedInput.credits ?? 0),
    updatedAt: new Date().toISOString(),
  };
  writeSubjectRecords(
    allSubjects.map((subject) =>
      subject.id === subjectId && subject.semesterId === semesterId ? updated : subject,
    ),
  );
  return updated;
}

export async function deleteSubject(semesterId: string, subjectId: string): Promise<boolean> {
  return purgeResourceDataForOwner({ semesterId, subjectId }, () =>
    deleteSubjectRecords(semesterId, subjectId),
  );
}

function deleteSubjectRecords(semesterId: string, subjectId: string): boolean {
  const allSubjects = readSubjectRecords();
  const exists = allSubjects.some(
    (subject) => subject.id === subjectId && subject.semesterId === semesterId,
  );
  if (!exists) return false;

  const allComponents = readComponentRecords();
  const allUnits = readUnitRecords();
  const allTopics = readTopicRecords();
  const allTasks = readAcademicTaskRecords();
  const allAssessments = readAcademicAssessmentRecords();
  const remainingComponents = allComponents.filter(
    (component) => !(component.subjectId === subjectId && component.semesterId === semesterId),
  );
  const remainingUnits = allUnits.filter(
    (unit) => !(unit.subjectId === subjectId && unit.semesterId === semesterId),
  );
  const remainingTopics = allTopics.filter(
    (topic) => !(topic.subjectId === subjectId && topic.semesterId === semesterId),
  );
  try {
    if (remainingTopics.length !== allTopics.length) writeTopicRecords(remainingTopics);
    if (remainingUnits.length !== allUnits.length) writeUnitRecords(remainingUnits);
    if (remainingComponents.length !== allComponents.length)
      writeComponentRecords(remainingComponents);
    writeSubjectRecords(
      allSubjects.filter(
        (subject) => !(subject.id === subjectId && subject.semesterId === semesterId),
      ),
    );
    deleteAcademicAssessmentsForSubject(semesterId, subjectId);
    deleteAcademicTasksForSubject(semesterId, subjectId);
  } catch (error) {
    try {
      writeTopicRecords(allTopics);
      writeUnitRecords(allUnits);
      writeComponentRecords(allComponents);
      writeSubjectRecords(allSubjects);
      writeAcademicTaskRecords(allTasks);
      writeAcademicAssessmentRecords(allAssessments);
    } catch {
      // Preserve the subject save error while attempting a best-effort cascade rollback.
    }
    throw error;
  }
  return true;
}
