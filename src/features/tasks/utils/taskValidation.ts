import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import type { Subject } from '@/features/subjects/types/subject';
import type { SyllabusTopic } from '@/features/syllabus/types/syllabusTopic';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';
import type {
  AcademicTaskInput,
  AcademicTaskValidationErrors,
} from '@/features/tasks/types/academicTask';

const categories = new Set(['assignment', 'study', 'practical', 'project', 'revision', 'other']);
const priorities = new Set(['low', 'medium', 'high', 'critical']);
const statuses = new Set(['not_started', 'in_progress', 'completed']);

export function isValidLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function validateAcademicTaskInput(
  semesterId: string,
  input: AcademicTaskInput,
  subjects: Subject[],
  components: SubjectComponent[],
  units: SyllabusUnit[],
  topics: SyllabusTopic[],
): AcademicTaskValidationErrors {
  const errors: AcademicTaskValidationErrors = {};
  if (!input.title.trim()) errors.title = 'Task title is required.';
  const subject = subjects.find(
    (item) => item.id === input.subjectId && item.semesterId === semesterId,
  );
  if (!subject) errors.subjectId = 'Choose a subject in this semester.';

  let component: SubjectComponent | undefined;
  if (input.componentId) {
    component = components.find(
      (item) =>
        item.id === input.componentId &&
        item.semesterId === semesterId &&
        item.subjectId === input.subjectId,
    );
    if (!component) errors.componentId = 'Choose a component in the selected subject.';
  }

  let unit: SyllabusUnit | undefined;
  if (input.syllabusUnitId) {
    unit = units.find(
      (item) =>
        item.id === input.syllabusUnitId &&
        item.semesterId === semesterId &&
        item.subjectId === input.subjectId &&
        item.componentId === input.componentId,
    );
    if (!input.componentId || !unit) {
      errors.syllabusUnitId = 'Choose a syllabus unit in the selected component.';
    }
  }

  if (input.syllabusTopicId) {
    const topic = topics.find(
      (item) =>
        item.id === input.syllabusTopicId &&
        item.semesterId === semesterId &&
        item.subjectId === input.subjectId &&
        item.componentId === input.componentId &&
        item.unitId === input.syllabusUnitId,
    );
    if (!input.syllabusUnitId || !topic) {
      errors.syllabusTopicId = 'Choose a topic in the selected unit.';
    }
  }

  if (!categories.has(input.category)) errors.category = 'Choose a valid category.';
  if (!priorities.has(input.priority)) errors.priority = 'Choose a valid priority.';
  if (!statuses.has(input.status)) errors.status = 'Choose a valid status.';
  if (input.dueDate && !isValidLocalDate(input.dueDate)) {
    errors.dueDate = 'Enter a valid due date.';
  }
  return errors;
}
