import type { CourseType } from '@/features/course-types/types/courseType';
import type {
  Subject,
  SubjectInput,
  SubjectValidationErrors,
} from '@/features/subjects/types/subject';

function normalizeSubjectCode(code: string): string {
  return code.trim().normalize('NFKC').toUpperCase();
}

export function validateSubject(
  input: SubjectInput,
  existingSubjects: Subject[],
  courseTypes: CourseType[],
  excludeId?: string,
): SubjectValidationErrors {
  const errors: SubjectValidationErrors = {};

  if (!input.name.trim()) {
    errors.name = 'Subject name is required.';
  }

  const courseType = courseTypes.find((item) => item.id === input.courseTypeId);
  if (!courseType) {
    errors.courseTypeId = 'Choose a course type from this semester.';
  }

  const rvceKinds = ['theory_3cr', 'theory_lab_4cr', 'theory_4cr', 'one_credit_50', 'custom'];
  if (input.rvceCourseKind !== undefined && !rvceKinds.includes(input.rvceCourseKind)) {
    errors.rvceCourseKind = 'Choose a valid RVCE course kind.';
  }
  const isRvce = input.rvceCourseKind !== undefined && input.rvceCourseKind !== 'custom';
  if (
    !isRvce &&
    input.calculationMethod !== 'weighted' &&
    input.calculationMethod !== 'total_marks' &&
    input.calculationMethod !== 'rvce'
  ) {
    errors.calculationMethod = 'Choose how assessments are combined for this subject.';
  }
  if (
    input.theoryWeightPercent !== undefined &&
    (!Number.isFinite(input.theoryWeightPercent) ||
      input.theoryWeightPercent < 0 ||
      input.theoryWeightPercent > 100)
  ) {
    errors.theoryWeightPercent = 'Theory weight must be between 0% and 100%.';
  }

  const normalizedCode = input.subjectCode ? normalizeSubjectCode(input.subjectCode) : '';
  if (
    normalizedCode &&
    existingSubjects.some(
      (subject) =>
        subject.id !== excludeId &&
        subject.subjectCode !== undefined &&
        normalizeSubjectCode(subject.subjectCode) === normalizedCode,
    )
  ) {
    errors.subjectCode = 'This subject code is already used in this semester.';
  }

  if (input.credits === undefined) {
    if (!courseType || courseType.creditApplicable) {
      errors.credits = 'Enter a valid number of credits.';
    }
  } else if (!Number.isFinite(input.credits)) {
    errors.credits = 'Enter a valid number of credits.';
  } else if (input.credits < 0) {
    errors.credits = 'Credits cannot be negative.';
  }

  return errors;
}
