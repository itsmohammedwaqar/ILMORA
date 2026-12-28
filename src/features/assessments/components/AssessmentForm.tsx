import { useState } from 'react';
import { Button, Input } from '@/components/ui';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import type { Subject } from '@/features/subjects/types/subject';
import type { SyllabusTopic } from '@/features/syllabus/types/syllabusTopic';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';
import { AcademicAssessmentValidationError } from '@/features/assessments/services/assessmentStorage';
import {
  RVCE_COMPONENTS,
  type AcademicAssessment,
  type AcademicAssessmentCategory,
  type AcademicAssessmentInput,
  type AcademicAssessmentStatus,
  type AcademicAssessmentValidationErrors,
  type RvceComponent,
} from '@/features/assessments/types/academicAssessment';

interface AssessmentFormProps {
  subjects: Subject[];
  components: SubjectComponent[];
  units: SyllabusUnit[];
  topics: SyllabusTopic[];
  assessment?: AcademicAssessment;
  initialSubjectId?: string;
  initialComponentId?: string;
  onSubmit: (input: AcademicAssessmentInput) => void;
  onCancel: () => void;
  submitLabel: string;
}

const categories: Array<{ value: AcademicAssessmentCategory; label: string }> = [
  { value: 'internal_test', label: 'CIE / Internal Test' },
  { value: 'quiz', label: 'Quiz' },
  { value: 'assignment', label: 'Assignment' },
  { value: 'practical', label: 'Laboratory / Practical' },
  { value: 'project', label: 'Project' },
  { value: 'external_exam', label: 'SEE / External Examination' },
  { value: 'other', label: 'Other' },
];

const statuses: Array<{ value: AcademicAssessmentStatus; label: string }> = [
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

function subjectForComponent(componentId: string, components: SubjectComponent[]): string {
  return components.find((component) => component.id === componentId)?.subjectId ?? '';
}

function SelectField({
  id,
  label,
  value,
  onChange,
  children,
  disabled = false,
  error,
  required = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
  disabled?: boolean;
  error?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-ink" htmlFor={id}>
        {label} {required && <span className="text-danger">*</span>}
      </label>
      <select
        aria-invalid={Boolean(error)}
        className={`h-control w-full rounded-control border bg-surface px-3.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:bg-surface-muted ${error ? 'border-danger' : 'border-line-strong'}`}
        disabled={disabled}
        id={id}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        value={value}
      >
        {children}
      </select>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

export function AssessmentForm({
  subjects,
  components,
  units,
  topics,
  assessment,
  initialSubjectId,
  initialComponentId,
  onSubmit,
  onCancel,
  submitLabel,
}: AssessmentFormProps) {
  const componentId = assessment?.componentId ?? initialComponentId ?? '';
  const [subjectId, setSubjectId] = useState(
    assessment?.subjectId ?? initialSubjectId ?? subjectForComponent(componentId, components),
  );
  const [selectedComponentId, setSelectedComponentId] = useState(componentId);
  const [unitId, setUnitId] = useState(assessment?.syllabusUnitId ?? '');
  const [topicId, setTopicId] = useState(assessment?.syllabusTopicId ?? '');
  const [title, setTitle] = useState(assessment?.title ?? '');
  const [description, setDescription] = useState(assessment?.description ?? '');
  const [category, setCategory] = useState<AcademicAssessmentCategory>(
    assessment?.category ?? 'internal_test',
  );
  const [customCategory, setCustomCategory] = useState(assessment?.customCategory ?? '');
  const [assessmentDate, setAssessmentDate] = useState(assessment?.assessmentDate ?? '');
  const [maxMarks, setMaxMarks] = useState(assessment ? String(assessment.maxMarks) : '');
  const [obtainedMarks, setObtainedMarks] = useState(
    assessment?.obtainedMarks === undefined ? '' : String(assessment.obtainedMarks),
  );
  const [weightagePercent, setWeightagePercent] = useState(
    assessment?.weightagePercent === undefined ? '' : String(assessment.weightagePercent),
  );
  const [status, setStatus] = useState<AcademicAssessmentStatus>(assessment?.status ?? 'scheduled');
  const [rvceComponent, setRvceComponent] = useState<RvceComponent | ''>(assessment?.rvceComponent ?? '');
  const [errors, setErrors] = useState<AcademicAssessmentValidationErrors>({});
  const [formError, setFormError] = useState('');

  const subjectComponents = components.filter((item) => item.subjectId === subjectId);
  const componentUnits = units.filter((item) => item.componentId === selectedComponentId);
  const unitTopics = topics.filter((item) => item.unitId === unitId);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setFormError('');
    const input: AcademicAssessmentInput = {
      subjectId,
      componentId: selectedComponentId || undefined,
      syllabusUnitId: unitId || undefined,
      syllabusTopicId: topicId || undefined,
      title,
      description,
      category,
      customCategory: category === 'other' ? customCategory : undefined,
      assessmentDate: assessmentDate || undefined,
      maxMarks: maxMarks.trim() ? Number(maxMarks) : Number.NaN,
      obtainedMarks: obtainedMarks.trim() ? Number(obtainedMarks) : undefined,
      weightagePercent: weightagePercent.trim() ? Number(weightagePercent) : undefined,
      rvceComponent: rvceComponent || undefined,
      status,
    };

    try {
      onSubmit(input);
    } catch (error) {
      if (error instanceof AcademicAssessmentValidationError) {
        setErrors(error.errors);
        setFormError('Please check the highlighted assessment details.');
      } else {
        setFormError(error instanceof Error ? error.message : 'Assessment could not be saved.');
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
        label="Assessment title"
        onChange={(event) => setTitle(event.target.value)}
        placeholder="e.g. CIE 1"
        required
        value={title}
      />
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="assessment-description">
          Description <span className="font-normal text-subtle">(optional)</span>
        </label>
        <textarea
          className="min-h-24 w-full rounded-control border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-focus"
          id="assessment-description"
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Add details about this assessment"
          value={description}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          error={errors.subjectId}
          id="assessment-subject"
          label="Subject"
          onChange={(value) => {
            setSubjectId(value);
            setSelectedComponentId('');
            setUnitId('');
            setTopicId('');
          }}
          required
          value={subjectId}
        >
          <option value="">Choose a subject</option>
          {subjects.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          error={errors.componentId}
          id="assessment-component"
          label="Component (optional)"
          disabled={!subjectId}
          onChange={(value) => {
            setSelectedComponentId(value);
            setUnitId('');
            setTopicId('');
          }}
          value={selectedComponentId}
        >
          <option value="">No component</option>
          {subjectComponents.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          error={errors.syllabusUnitId}
          id="assessment-unit"
          label="Syllabus unit (optional)"
          disabled={!selectedComponentId}
          onChange={(value) => {
            setUnitId(value);
            setTopicId('');
          }}
          value={unitId}
        >
          <option value="">No unit</option>
          {componentUnits.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          error={errors.syllabusTopicId}
          id="assessment-topic"
          label="Syllabus topic (optional)"
          disabled={!unitId}
          onChange={setTopicId}
          value={topicId}
        >
          <option value="">No topic</option>
          {unitTopics.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          error={errors.category}
          id="assessment-category"
          label="Category"
          onChange={(value) => {
            const nextCategory = value as AcademicAssessmentCategory;
            setCategory(nextCategory);
            if (nextCategory !== 'other') setCustomCategory('');
          }}
          value={category}
        >
          {categories.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </SelectField>
        {category === 'other' && (
          <Input
            error={errors.customCategory}
            label="Custom category"
            onChange={(event) => setCustomCategory(event.target.value)}
            placeholder="e.g. Oral examination"
            required
            value={customCategory}
          />
        )}
        <SelectField
          error={errors.form}
          id="assessment-status"
          label="Assessment status"
          onChange={(value) => setStatus(value as AcademicAssessmentStatus)}
          value={status}
        >
          {statuses.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </SelectField>
        <Input
          error={errors.assessmentDate}
          label="Assessment date (optional)"
          onChange={(event) => setAssessmentDate(event.target.value)}
          type="date"
          value={assessmentDate}
        />
      </div>
      <SelectField
        error={errors.rvceComponent}
        id="assessment-rvce-component"
        label="RVCE scheme component"
        onChange={(value) => {
          const component = value as RvceComponent | '';
          setRvceComponent(component);
          const preset = RVCE_COMPONENTS.find((item) => item.value === component);
          if (preset && !assessment) setMaxMarks(String(preset.defaultMax));
        }}
        value={rvceComponent}
      >
        <option value="">Auto-detect from category / title</option>
        {RVCE_COMPONENTS.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label} · /{item.defaultMax}
          </option>
        ))}
      </SelectField>
      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          error={errors.maxMarks}
          label="Maximum marks"
          min="0"
          onChange={(event) => setMaxMarks(event.target.value)}
          placeholder="e.g. 50"
          required
          step="any"
          type="number"
          value={maxMarks}
        />
        <Input
          error={errors.obtainedMarks}
          label="Obtained marks (optional)"
          min="0"
          onChange={(event) => setObtainedMarks(event.target.value)}
          placeholder="Leave blank while pending"
          step="any"
          type="number"
          value={obtainedMarks}
        />
        <Input
          error={errors.weightagePercent}
          label="Weightage % (optional)"
          max="100"
          min="0"
          onChange={(event) => setWeightagePercent(event.target.value)}
          placeholder="0–100"
          step="any"
          type="number"
          value={weightagePercent}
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
