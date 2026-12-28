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

  if (input.calculationMethod !== 'weighted' && input.calculationMethod !== 'total_marks') {
    errors.calculationMethod = 'Choose how assessments are combined for this subject.';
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
