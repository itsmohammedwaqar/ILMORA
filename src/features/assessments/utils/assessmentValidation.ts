import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import type { Subject } from '@/features/subjects/types/subject';
import type { SyllabusTopic } from '@/features/syllabus/types/syllabusTopic';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';
import { isValidLocalDate } from '@/features/tasks/utils/taskValidation';
import type {
  AcademicAssessmentCategory,
  AcademicAssessmentInput,
  AcademicAssessmentStatus,
  AcademicAssessmentValidationErrors,
} from '@/features/assessments/types/academicAssessment';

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

export function validateAcademicAssessmentInput(
  semesterId: string,
  input: AcademicAssessmentInput,
  subjects: Subject[],
  components: SubjectComponent[],
  units: SyllabusUnit[],
  topics: SyllabusTopic[],
): AcademicAssessmentValidationErrors {
  const errors: AcademicAssessmentValidationErrors = {};
  if (!input.title.trim()) errors.title = 'Assessment title is required.';

  const subject = subjects.find(
    (item) => item.id === input.subjectId && item.semesterId === semesterId,
  );
  if (!subject) errors.subjectId = 'Choose a subject in this semester.';

  const component = input.componentId
    ? components.find(
        (item) =>
          item.id === input.componentId &&
          item.semesterId === semesterId &&
          item.subjectId === input.subjectId,
      )
    : undefined;
  if (input.componentId && !component) {
    errors.componentId = 'Choose a component in the selected subject.';
  }

  const unit = input.syllabusUnitId
    ? units.find(
        (item) =>
          item.id === input.syllabusUnitId &&
          item.semesterId === semesterId &&
          item.subjectId === input.subjectId &&
          item.componentId === input.componentId,
      )
    : undefined;
  if (input.syllabusUnitId && (!input.componentId || !unit)) {
    errors.syllabusUnitId = 'Choose a syllabus unit in the selected component.';
  }

  const topic = input.syllabusTopicId
    ? topics.find(
        (item) =>
          item.id === input.syllabusTopicId &&
          item.semesterId === semesterId &&
          item.subjectId === input.subjectId &&
          item.componentId === input.componentId &&
          item.unitId === input.syllabusUnitId,
      )
    : undefined;
  if (input.syllabusTopicId && (!input.syllabusUnitId || !topic)) {
    errors.syllabusTopicId = 'Choose a topic in the selected unit.';
  }

  if (!categories.has(input.category)) errors.category = 'Choose a valid assessment category.';
  if (input.category === 'other' && !input.customCategory?.trim()) {
    errors.customCategory = 'Enter a name for this assessment category.';
  }
  if (!statuses.has(input.status)) errors.form = 'Choose a valid assessment status.';
  if (input.assessmentDate && !isValidLocalDate(input.assessmentDate)) {
    errors.assessmentDate = 'Enter a valid assessment date.';
  }
  if (!Number.isFinite(input.maxMarks) || input.maxMarks <= 0) {
    errors.maxMarks = 'Maximum marks must be a number greater than zero.';
  }
  if (input.obtainedMarks !== undefined) {
    if (!Number.isFinite(input.obtainedMarks) || input.obtainedMarks < 0) {
      errors.obtainedMarks = 'Obtained marks must be zero or greater.';
    } else if (Number.isFinite(input.maxMarks) && input.obtainedMarks > input.maxMarks) {
      errors.obtainedMarks = 'Obtained marks cannot exceed maximum marks.';
    }
  }
  if (
    input.weightagePercent !== undefined &&
    (!Number.isFinite(input.weightagePercent) ||
      input.weightagePercent < 0 ||
      input.weightagePercent > 100)
  ) {
    errors.weightagePercent = 'Weightage must be between 0 and 100.';
  }

  return errors;
}
