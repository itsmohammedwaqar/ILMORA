import type {
  AcademicAssessment,
  AcademicAssessmentCategory,
  AcademicAssessmentStatus,
} from '@/features/assessments/types/academicAssessment';
import { isValidLocalDate } from '@/features/tasks/utils/taskValidation';

export const ACADEMIC_ASSESSMENTS_STORAGE_KEY = 'ilmora.academicAssessments.v1';
const categories = new Set<AcademicAssessmentCategory>([
  'internal_test',
  'quiz',
  'assignment',
  'practical',
  'project',
  'external_exam',
  'other',
]);
const statuses = new Set<AcademicAssessmentStatus>(['scheduled', 'completed', 'cancelled']);

function isAcademicAssessment(value: unknown): value is AcademicAssessment {
  if (typeof value !== 'object' || value === null) return false;
  const assessment = value as Partial<AcademicAssessment>;
  return (
    typeof assessment.id === 'string' &&
    typeof assessment.semesterId === 'string' &&
    typeof assessment.subjectId === 'string' &&
    (assessment.componentId === undefined || typeof assessment.componentId === 'string') &&
    (assessment.syllabusUnitId === undefined || typeof assessment.syllabusUnitId === 'string') &&
    (assessment.syllabusTopicId === undefined || typeof assessment.syllabusTopicId === 'string') &&
    typeof assessment.title === 'string' &&
    (assessment.description === undefined || typeof assessment.description === 'string') &&
    typeof assessment.category === 'string' &&
    categories.has(assessment.category) &&
    (assessment.customCategory === undefined || typeof assessment.customCategory === 'string') &&
    (assessment.assessmentDate === undefined ||
      (typeof assessment.assessmentDate === 'string' &&
        isValidLocalDate(assessment.assessmentDate))) &&
    typeof assessment.maxMarks === 'number' &&
    Number.isFinite(assessment.maxMarks) &&
    assessment.maxMarks > 0 &&
    (assessment.obtainedMarks === undefined ||
      (typeof assessment.obtainedMarks === 'number' &&
        Number.isFinite(assessment.obtainedMarks) &&
        assessment.obtainedMarks >= 0 &&
        assessment.obtainedMarks <= assessment.maxMarks)) &&
    (assessment.weightagePercent === undefined ||
      (typeof assessment.weightagePercent === 'number' &&
        Number.isFinite(assessment.weightagePercent) &&
        assessment.weightagePercent >= 0 &&
        assessment.weightagePercent <= 100)) &&
    (assessment.rvceComponent === undefined ||
      [
        'cie', 'quiz', 'el', 'see', 'lab_cie', 'lab_record',
        'pbl_internal', 'lab_see_pbl', 'one_credit', 'other',
      ].includes(assessment.rvceComponent)) &&
    typeof assessment.status === 'string' &&
    statuses.has(assessment.status) &&
    typeof assessment.createdAt === 'string' &&
    typeof assessment.updatedAt === 'string'
  );
}

function getStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function readAcademicAssessmentRecords(): AcademicAssessment[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const serialized = storage.getItem(ACADEMIC_ASSESSMENTS_STORAGE_KEY);
    if (!serialized) return [];
    const parsed: unknown = JSON.parse(serialized);
    return Array.isArray(parsed) ? parsed.filter(isAcademicAssessment) : [];
  } catch {
    return [];
  }
}

export function writeAcademicAssessmentRecords(assessments: AcademicAssessment[]): void {
  const storage = getStorage();
  if (!storage) {
    throw new Error('Browser storage is unavailable. Assessments could not be saved.');
  }
  try {
    storage.setItem(ACADEMIC_ASSESSMENTS_STORAGE_KEY, JSON.stringify(assessments));
  } catch {
    throw new Error('Assessments could not be saved. Check your browser storage and try again.');
  }
}
