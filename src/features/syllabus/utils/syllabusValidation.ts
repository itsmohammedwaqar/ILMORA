import type {
  SyllabusTopic,
  SyllabusTopicInput,
  SyllabusTopicValidationErrors,
} from '@/features/syllabus/types/syllabusTopic';
import type {
  SyllabusUnitInput,
  SyllabusUnitValidationErrors,
} from '@/features/syllabus/types/syllabusUnit';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';

function normalizeName(name: string): string {
  return name.trim().normalize('NFKC').toLowerCase();
}

export function validateSyllabusUnit(
  input: SyllabusUnitInput,
  existingUnits: SyllabusUnit[] = [],
  excludeId?: string,
): SyllabusUnitValidationErrors {
  const errors: SyllabusUnitValidationErrors = {};
  const name = normalizeName(input.name);
  if (!name) errors.name = 'Unit name is required.';
  else if (
    existingUnits.some((unit) => unit.id !== excludeId && normalizeName(unit.name) === name)
  ) {
    errors.name = 'A unit with this name already exists in this component.';
  }
  return errors;
}

export function validateSyllabusTopic(
  input: SyllabusTopicInput,
  existingTopics: SyllabusTopic[],
  excludeId?: string,
): SyllabusTopicValidationErrors {
  const errors: SyllabusTopicValidationErrors = {};
  const name = normalizeName(input.name);
  if (!name) errors.name = 'Topic name is required.';
  else if (
    existingTopics.some((topic) => topic.id !== excludeId && normalizeName(topic.name) === name)
  ) {
    errors.name = 'A topic with this name already exists in this unit.';
  }
  return errors;
}
