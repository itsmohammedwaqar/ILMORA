import { useState } from 'react';
import { Button, Input } from '@/components/ui';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import type { Subject } from '@/features/subjects/types/subject';
import type { SyllabusTopic } from '@/features/syllabus/types/syllabusTopic';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';
import type {
  AcademicTask,
  AcademicTaskCategory,
  AcademicTaskInput,
  AcademicTaskPriority,
  AcademicTaskStatus,
  AcademicTaskValidationErrors,
} from '@/features/tasks/types/academicTask';
import { AcademicTaskValidationError } from '@/features/tasks/services/taskStorage';

interface TaskFormProps {
  subjects: Subject[];
  components: SubjectComponent[];
  units: SyllabusUnit[];
  topics: SyllabusTopic[];
  task?: AcademicTask;
  initialSubjectId?: string;
  initialComponentId?: string;
  onSubmit: (input: AcademicTaskInput) => void;
  onCancel: () => void;
  submitLabel: string;
}

const categories: Array<{ value: AcademicTaskCategory; label: string }> = [
  { value: 'assignment', label: 'Assignment' },
  { value: 'study', label: 'Study' },
  { value: 'practical', label: 'Practical' },
  { value: 'project', label: 'Project' },
  { value: 'revision', label: 'Revision' },
  { value: 'other', label: 'Other' },
];

const priorities: Array<{ value: AcademicTaskPriority; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

const statuses: Array<{ value: AcademicTaskStatus; label: string }> = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
];

function firstSubjectForComponent(
  componentId: string | undefined,
  components: SubjectComponent[],
): string {
  return components.find((component) => component.id === componentId)?.subjectId ?? '';
}

export function TaskForm({
  subjects,
  components,
  units,
  topics,
  task,
  initialSubjectId,
  initialComponentId,
  onSubmit,
  onCancel,
  submitLabel,
}: TaskFormProps) {
  const defaultComponentId = task?.componentId ?? initialComponentId ?? '';
  const [subjectId, setSubjectId] = useState(
    task?.subjectId ?? initialSubjectId ?? firstSubjectForComponent(defaultComponentId, components),
  );
  const [componentId, setComponentId] = useState(defaultComponentId);
  const [unitId, setUnitId] = useState(task?.syllabusUnitId ?? '');
  const [topicId, setTopicId] = useState(task?.syllabusTopicId ?? '');
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [category, setCategory] = useState<AcademicTaskCategory>(task?.category ?? 'assignment');
  const [priority, setPriority] = useState<AcademicTaskPriority>(task?.priority ?? 'medium');
  const [status, setStatus] = useState<AcademicTaskStatus>(task?.status ?? 'not_started');
  const [dueDate, setDueDate] = useState(task?.dueDate ?? '');
  const [errors, setErrors] = useState<AcademicTaskValidationErrors>({});
  const [formError, setFormError] = useState('');

  const subjectComponents = components.filter((component) => component.subjectId === subjectId);
  const componentUnits = units.filter((unit) => unit.componentId === componentId);
  const unitTopics = topics.filter((topic) => topic.unitId === unitId);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setFormError('');
    const input: AcademicTaskInput = {
      subjectId,
      title,
      description,
      componentId: componentId || undefined,
      syllabusUnitId: unitId || undefined,
      syllabusTopicId: topicId || undefined,
      category,
      priority,
      status,
      dueDate: dueDate || undefined,
    };
    try {
      onSubmit(input);
    } catch (error) {
      if (error instanceof AcademicTaskValidationError) {
        setErrors(error.errors as AcademicTaskValidationErrors);
        setFormError('Please check the highlighted task details.');
      } else {
        setFormError(error instanceof Error ? error.message : 'Task could not be saved.');
      }
    }
  }

  return (
    <form className="space-y-5" noValidate onSubmit={handleSubmit}>
      {formError && (
        <p
          aria-live="polite"
          className="rounded-control bg-danger-surface px-3 py-2 text-sm text-danger"
          role="alert"
        >
          {formError}
        </p>
      )}
      <Input
        autoFocus
        error={errors.title}
        label="Task title"
        onChange={(event) => setTitle(event.target.value)}
        placeholder="e.g. Review lecture notes"
        required
        value={title}
      />
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="academic-task-description">
          Description <span className="font-normal text-subtle">(optional)</span>
        </label>
        <textarea
          className="min-h-24 w-full rounded-control border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-focus"
          id="academic-task-description"
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Add context or steps for this task"
          value={description}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm font-medium text-ink">
          Subject <span className="text-danger">*</span>
          <select
            aria-invalid={Boolean(errors.subjectId)}
            className={`h-control w-full rounded-control border bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus ${errors.subjectId ? 'border-danger' : 'border-line-strong'}`}
            onChange={(event) => {
              setSubjectId(event.target.value);
              setComponentId('');
              setUnitId('');
              setTopicId('');
            }}
            required
            value={subjectId}
          >
            <option value="">Choose a subject</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
          {errors.subjectId && (
            <span className="block text-sm font-normal text-danger">{errors.subjectId}</span>
          )}
        </label>
        <label className="block space-y-1.5 text-sm font-medium text-ink">
          Component <span className="font-normal text-subtle">(optional)</span>
          <select
            aria-invalid={Boolean(errors.componentId)}
            className={`h-control w-full rounded-control border bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus ${errors.componentId ? 'border-danger' : 'border-line-strong'}`}
            disabled={!subjectId}
            onChange={(event) => {
              setComponentId(event.target.value);
              setUnitId('');
              setTopicId('');
            }}
            value={componentId}
          >
            <option value="">No component</option>
            {subjectComponents.map((component) => (
              <option key={component.id} value={component.id}>
                {component.name}
              </option>
            ))}
          </select>
          {errors.componentId && (
            <span className="block text-sm font-normal text-danger">{errors.componentId}</span>
          )}
        </label>
        <label className="block space-y-1.5 text-sm font-medium text-ink">
          Syllabus unit <span className="font-normal text-subtle">(optional)</span>
          <select
            aria-invalid={Boolean(errors.syllabusUnitId)}
            className={`h-control w-full rounded-control border bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus ${errors.syllabusUnitId ? 'border-danger' : 'border-line-strong'}`}
            disabled={!componentId}
            onChange={(event) => {
              setUnitId(event.target.value);
              setTopicId('');
            }}
            value={unitId}
          >
            <option value="">No unit</option>
            {componentUnits.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
              </option>
            ))}
          </select>
          {errors.syllabusUnitId && (
            <span className="block text-sm font-normal text-danger">{errors.syllabusUnitId}</span>
          )}
        </label>
        <label className="block space-y-1.5 text-sm font-medium text-ink">
          Syllabus topic <span className="font-normal text-subtle">(optional)</span>
          <select
            aria-invalid={Boolean(errors.syllabusTopicId)}
            className={`h-control w-full rounded-control border bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus ${errors.syllabusTopicId ? 'border-danger' : 'border-line-strong'}`}
            disabled={!unitId}
            onChange={(event) => setTopicId(event.target.value)}
            value={topicId}
          >
            <option value="">No topic</option>
            {unitTopics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.name}
              </option>
            ))}
          </select>
          {errors.syllabusTopicId && (
            <span className="block text-sm font-normal text-danger">{errors.syllabusTopicId}</span>
          )}
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm font-medium text-ink">
          Category
          <select
            className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus"
            onChange={(event) => setCategory(event.target.value as AcademicTaskCategory)}
            value={category}
          >
            {categories.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1.5 text-sm font-medium text-ink">
          Priority
          <select
            className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus"
            onChange={(event) => setPriority(event.target.value as AcademicTaskPriority)}
            value={priority}
          >
            {priorities.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1.5 text-sm font-medium text-ink">
          Status
          <select
            className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus"
            onChange={(event) => setStatus(event.target.value as AcademicTaskStatus)}
            value={status}
          >
            {statuses.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <Input
          error={errors.dueDate}
          label="Due date"
          onChange={(event) => setDueDate(event.target.value)}
          type="date"
          value={dueDate}
        />
      </div>
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <Button type="submit">{submitLabel}</Button>
        <Button onClick={onCancel} type="button" variant="outline">
          Cancel
        </Button>
      </div>
    </form>
  );
}
