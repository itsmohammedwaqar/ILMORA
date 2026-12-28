import type {
  CourseType,
  CourseTypeInput,
  CourseTypeValidationErrors,
} from '@/features/course-types/types/courseType';

export function normalizeCourseTypeName(name: string): string {
  return name.trim().normalize('NFKC').toLocaleLowerCase();
}

export function validateCourseType(
  input: CourseTypeInput,
  existingTypes: CourseType[],
  excludeId?: string,
): CourseTypeValidationErrors {
  const errors: CourseTypeValidationErrors = {};
  const normalizedName = normalizeCourseTypeName(input.name);

  if (!normalizedName) {
    errors.name = 'Course type name is required.';
  } else if (
    existingTypes.some(
      (courseType) =>
        courseType.id !== excludeId && normalizeCourseTypeName(courseType.name) === normalizedName,
    )
  ) {
    errors.name = 'A course type with this name already exists in this semester.';
  }

  if (
    input.defaultCredits !== undefined &&
    (!Number.isFinite(input.defaultCredits) || input.defaultCredits < 0)
  ) {
    errors.defaultCredits = 'Default credits must be zero or greater.';
  }

  return errors;
}
