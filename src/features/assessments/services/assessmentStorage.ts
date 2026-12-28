import { readComponentRecords } from '@/features/subject-components/services/componentRecords';
import { readSubjectRecords } from '@/features/subjects/services/subjectRecords';
import { readTopicRecords } from '@/features/syllabus/services/topicRecords';
import { readUnitRecords } from '@/features/syllabus/services/unitRecords';
import {
  readAcademicAssessmentRecords,
  writeAcademicAssessmentRecords,
} from '@/features/assessments/services/assessmentRecords';
import type {
  AcademicAssessment,
  AcademicAssessmentInput,
} from '@/features/assessments/types/academicAssessment';
import { validateAcademicAssessmentInput } from '@/features/assessments/utils/assessmentValidation';

function createAssessmentId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `academic-assessment-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function sortAssessments(assessments: AcademicAssessment[]): AcademicAssessment[] {
  return [...assessments].sort((left, right) => {
    const dateOrder = (left.assessmentDate ?? '9999-12-31').localeCompare(
      right.assessmentDate ?? '9999-12-31',
    );
    return dateOrder || right.createdAt.localeCompare(left.createdAt);
  });
}

function normalizeInput(input: AcademicAssessmentInput): AcademicAssessmentInput {
  return {
    ...input,
    subjectId: input.subjectId.trim(),
    componentId: input.componentId || undefined,
    syllabusUnitId: input.syllabusUnitId || undefined,
    syllabusTopicId: input.syllabusTopicId || undefined,
    title: input.title.trim(),
    description: input.description?.trim() || undefined,
    customCategory:
      input.category === 'other' ? input.customCategory?.trim() || undefined : undefined,
    assessmentDate: input.assessmentDate || undefined,
  };
}

export class AcademicAssessmentValidationError extends Error {
  constructor(public readonly errors: ReturnType<typeof validateAcademicAssessmentInput>) {
    super('Please correct the assessment details.');
    this.name = 'AcademicAssessmentValidationError';
  }
}

function validateOrThrow(semesterId: string, input: AcademicAssessmentInput): void {
  const errors = validateAcademicAssessmentInput(
    semesterId,
    input,
    readSubjectRecords(),
    readComponentRecords(),
    readUnitRecords(),
    readTopicRecords(),
  );
  if (Object.keys(errors).length > 0) throw new AcademicAssessmentValidationError(errors);
}

export function getAcademicAssessments(semesterId: string): AcademicAssessment[] {
  return sortAssessments(
    readAcademicAssessmentRecords().filter((assessment) => assessment.semesterId === semesterId),
  );
}

export function getAcademicAssessmentsForSubject(
  semesterId: string,
  subjectId: string,
): AcademicAssessment[] {
  return sortAssessments(
    readAcademicAssessmentRecords().filter(
      (assessment) => assessment.semesterId === semesterId && assessment.subjectId === subjectId,
    ),
  );
}

export function getAcademicAssessmentsForComponent(
  semesterId: string,
  subjectId: string,
  componentId: string,
): AcademicAssessment[] {
  return sortAssessments(
    readAcademicAssessmentRecords().filter(
      (assessment) =>
        assessment.semesterId === semesterId &&
        assessment.subjectId === subjectId &&
        assessment.componentId === componentId,
    ),
  );
}

export function getAcademicAssessmentById(
  semesterId: string,
  assessmentId: string,
): AcademicAssessment | undefined {
  return readAcademicAssessmentRecords().find(
    (assessment) => assessment.semesterId === semesterId && assessment.id === assessmentId,
  );
}

export function createAcademicAssessment(
  semesterId: string,
  input: AcademicAssessmentInput,
): AcademicAssessment {
  const values = normalizeInput(input);
  validateOrThrow(semesterId, values);
  const timestamp = new Date().toISOString();
  const assessment: AcademicAssessment = {
    ...values,
    id: createAssessmentId(),
    semesterId,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  writeAcademicAssessmentRecords([...readAcademicAssessmentRecords(), assessment]);
  return assessment;
}

export function updateAcademicAssessment(
  semesterId: string,
  assessmentId: string,
  input: AcademicAssessmentInput,
): AcademicAssessment | undefined {
  const assessments = readAcademicAssessmentRecords();
  const existing = assessments.find(
    (assessment) => assessment.semesterId === semesterId && assessment.id === assessmentId,
  );
  if (!existing) return undefined;
  const values = normalizeInput(input);
  validateOrThrow(semesterId, values);
  const updated: AcademicAssessment = {
    ...existing,
    ...values,
    updatedAt: new Date().toISOString(),
  };
  writeAcademicAssessmentRecords(
    assessments.map((assessment) => (assessment.id === assessmentId ? updated : assessment)),
  );
  return updated;
}

export function updateAcademicAssessmentMarks(
  semesterId: string,
  assessmentId: string,
  obtainedMarks: number | undefined,
): AcademicAssessment | undefined {
  const assessments = readAcademicAssessmentRecords();
  const existing = assessments.find(
    (assessment) => assessment.semesterId === semesterId && assessment.id === assessmentId,
  );
  if (!existing) return undefined;
  if (
    obtainedMarks !== undefined &&
    (!Number.isFinite(obtainedMarks) || obtainedMarks < 0 || obtainedMarks > existing.maxMarks)
  ) {
    throw new AcademicAssessmentValidationError({
      obtainedMarks:
        obtainedMarks > existing.maxMarks
          ? 'Obtained marks cannot exceed maximum marks.'
          : 'Obtained marks must be a finite number that is zero or greater.',
    });
  }
  const updated = { ...existing, obtainedMarks, updatedAt: new Date().toISOString() };
  writeAcademicAssessmentRecords(
    assessments.map((assessment) => (assessment.id === assessmentId ? updated : assessment)),
  );
  return updated;
}

export function deleteAcademicAssessment(semesterId: string, assessmentId: string): boolean {
  const assessments = readAcademicAssessmentRecords();
  if (
    !assessments.some(
      (assessment) => assessment.semesterId === semesterId && assessment.id === assessmentId,
    )
  ) {
    return false;
  }
  writeAcademicAssessmentRecords(
    assessments.filter(
      (assessment) => !(assessment.semesterId === semesterId && assessment.id === assessmentId),
    ),
  );
  return true;
}

export function deleteAcademicAssessmentsForSubject(semesterId: string, subjectId: string): void {
  const assessments = readAcademicAssessmentRecords();
  const remaining = assessments.filter(
    (assessment) => !(assessment.semesterId === semesterId && assessment.subjectId === subjectId),
  );
  if (remaining.length !== assessments.length) writeAcademicAssessmentRecords(remaining);
}

export function deleteAcademicAssessmentsForSemester(semesterId: string): void {
  const assessments = readAcademicAssessmentRecords();
  const remaining = assessments.filter((assessment) => assessment.semesterId !== semesterId);
  if (remaining.length !== assessments.length) writeAcademicAssessmentRecords(remaining);
}

export function clearAcademicAssessmentReferencesForComponent(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitIds: string[],
  topicIds: string[],
): void {
  const unitIdSet = new Set(unitIds);
  const topicIdSet = new Set(topicIds);
  let changed = false;
  const assessments = readAcademicAssessmentRecords().map((assessment) => {
    if (assessment.semesterId !== semesterId || assessment.subjectId !== subjectId)
      return assessment;
    const removesComponent = assessment.componentId === componentId;
    if (
      !removesComponent &&
      !unitIdSet.has(assessment.syllabusUnitId ?? '') &&
      !topicIdSet.has(assessment.syllabusTopicId ?? '')
    )
      return assessment;
    changed = true;
    return {
      ...assessment,
      componentId: removesComponent ? undefined : assessment.componentId,
      syllabusUnitId:
        removesComponent || unitIdSet.has(assessment.syllabusUnitId ?? '')
          ? undefined
          : assessment.syllabusUnitId,
      syllabusTopicId:
        removesComponent || topicIdSet.has(assessment.syllabusTopicId ?? '')
          ? undefined
          : assessment.syllabusTopicId,
      updatedAt: new Date().toISOString(),
    };
  });
  if (changed) writeAcademicAssessmentRecords(assessments);
}

export function clearAcademicAssessmentReferencesForUnit(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
  topicIds: string[],
): void {
  const topicIdSet = new Set(topicIds);
  let changed = false;
  const assessments = readAcademicAssessmentRecords().map((assessment) => {
    if (assessment.semesterId !== semesterId || assessment.subjectId !== subjectId)
      return assessment;
    const removesUnit =
      assessment.componentId === componentId && assessment.syllabusUnitId === unitId;
    const removesTopic =
      topicIdSet.has(assessment.syllabusTopicId ?? '') &&
      (assessment.componentId === componentId || assessment.syllabusUnitId === unitId);
    if (!removesUnit && !removesTopic) return assessment;
    changed = true;
    return {
      ...assessment,
      syllabusUnitId: removesUnit ? undefined : assessment.syllabusUnitId,
      syllabusTopicId: removesUnit || removesTopic ? undefined : assessment.syllabusTopicId,
      updatedAt: new Date().toISOString(),
    };
  });
  if (changed) writeAcademicAssessmentRecords(assessments);
}

export function clearAcademicAssessmentReferenceForTopic(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
  topicId: string,
): void {
  let changed = false;
  const assessments = readAcademicAssessmentRecords().map((assessment) => {
    if (
      assessment.semesterId !== semesterId ||
      assessment.subjectId !== subjectId ||
      assessment.componentId !== componentId ||
      assessment.syllabusUnitId !== unitId ||
      assessment.syllabusTopicId !== topicId
    )
      return assessment;
    changed = true;
    return { ...assessment, syllabusTopicId: undefined, updatedAt: new Date().toISOString() };
  });
  if (changed) writeAcademicAssessmentRecords(assessments);
}
