import type {
  SubjectComponent,
  SubjectComponentInput,
  SubjectComponentValidationErrors,
} from '@/features/subject-components/types/subjectComponent';

function normalizeComponentName(name: string): string {
  return name.trim().normalize('NFKC').toLowerCase();
}

export function validateSubjectComponent(
  input: SubjectComponentInput,
  existingComponents: SubjectComponent[],
  excludeId?: string,
): SubjectComponentValidationErrors {
  const errors: SubjectComponentValidationErrors = {};
  const normalizedName = normalizeComponentName(input.name);

  if (!normalizedName) {
    errors.name = 'Component name is required.';
  } else if (
    existingComponents.some(
      (component) =>
        component.id !== excludeId && normalizeComponentName(component.name) === normalizedName,
    )
  ) {
    errors.name = 'A component with this name already exists in this subject.';
  }

  if (
    input.weightage !== undefined &&
    (!Number.isFinite(input.weightage) || input.weightage < 0 || input.weightage > 100)
  ) {
    errors.weightage = 'Weightage must be between 0 and 100.';
  }

  return errors;
}
