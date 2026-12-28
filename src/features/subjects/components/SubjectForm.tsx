import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Input } from '@/components/ui';
import type { CourseType } from '@/features/course-types/types/courseType';
import { SubjectValidationError } from '@/features/subjects/services/subjectStorage';
import {
  RVCE_COURSE_KINDS,
  type RvceCourseKind,
  type Subject,
  type SubjectInput,
  type SubjectValidationErrors,
} from '@/features/subjects/types/subject';
import { validateSubject } from '@/features/subjects/utils/subjectValidation';
import { suggestCreditsForCourseType } from '@/features/subjects/utils/subjectQueries';

interface SubjectFormProps {
  courseTypes: CourseType[];
  existingSubjects: Subject[];
  subject?: Subject;
  onCancel: () => void;
  onSubmit: (values: SubjectInput) => void;
  submitLabel: string;
}

const emptyValues: SubjectInput = {
  name: '',
  courseTypeId: '',
  subjectCode: '',
  calculationMethod: 'rvce',
  rvceCourseKind: 'theory_3cr',
  theoryWeightPercent: 50,
  credits: 3,
  difficulty: 3,
  dependencies: '',
  description: '',
};

export function SubjectForm({
  courseTypes,
  existingSubjects,
  subject,
  onCancel,
  onSubmit,
  submitLabel,
}: SubjectFormProps) {
  const [values, setValues] = useState<SubjectInput>(() => {
    if (!subject) return emptyValues;
    const selectedType = courseTypes.find((courseType) => courseType.id === subject.courseTypeId);
    return {
      name: subject.name,
      courseTypeId: selectedType ? subject.courseTypeId : '',
      subjectCode: subject.subjectCode ?? '',
      credits: selectedType && !selectedType.creditApplicable ? 0 : subject.credits,
      calculationMethod: subject.calculationMethod,
      rvceCourseKind: subject.rvceCourseKind ?? 'custom',
      theoryWeightPercent: subject.theoryWeightPercent ?? 50,
      difficulty: subject.difficulty ?? 3,
      dependencies: subject.dependencies ?? '',
      description: subject.description ?? '',
    };
  });
  const [errors, setErrors] = useState<SubjectValidationErrors>({});
  const [formError, setFormError] = useState('');

  const selectedCourseType = courseTypes.find(
    (courseType) => courseType.id === values.courseTypeId,
  );

  function update<K extends keyof SubjectInput>(key: K, value: SubjectInput[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError('');
  }

  function handleCourseTypeChange(courseTypeId: string) {
    const courseType = courseTypes.find((item) => item.id === courseTypeId);
    setValues((current) => ({
      ...current,
      courseTypeId,
      credits:
        current.rvceCourseKind && current.rvceCourseKind !== 'custom'
          ? RVCE_COURSE_KINDS.find((item) => item.value === current.rvceCourseKind)?.credits
          : suggestCreditsForCourseType(courseType),
    }));
    setErrors((current) => ({ ...current, courseTypeId: undefined, credits: undefined }));
    setFormError('');
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedValues: SubjectInput = {
      ...values,
      name: values.name.trim(),
      subjectCode: values.subjectCode?.trim() || undefined,
      description: values.description?.trim() || undefined,
      dependencies: values.dependencies?.trim() || undefined,
    };
    const nextErrors = validateSubject(
      normalizedValues,
      existingSubjects,
      courseTypes,
      subject?.id,
    );
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      onSubmit(normalizedValues);
    } catch (error) {
      if (error instanceof SubjectValidationError) {
        setErrors(error.errors);
      } else {
        setFormError(
          error instanceof Error ? error.message : 'Subject could not be saved. Please try again.',
        );
      }
    }
  }

  const courseTypeErrorId = 'subject-course-type-error';

  return (
    <form className="space-y-5" noValidate onSubmit={handleSubmit}>
      <Input
        autoComplete="off"
        error={errors.name}
        label="Subject name"
        onChange={(event) => update('name', event.target.value)}
        placeholder="e.g. Data Structures"
        required
        value={values.name}
      />

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="subject-course-type">
          Course type
        </label>
        <select
          aria-describedby={errors.courseTypeId ? courseTypeErrorId : undefined}
          aria-invalid={errors.courseTypeId ? true : undefined}
          className={`h-control w-full rounded-control border bg-surface px-3.5 text-sm text-ink focus-visible:outline-2 ${errors.courseTypeId ? 'border-danger focus-visible:outline-danger' : 'border-line-strong focus-visible:outline-focus'}`}
          id="subject-course-type"
          onChange={(event) => handleCourseTypeChange(event.target.value)}
          required
          value={values.courseTypeId}
        >
          <option value="">Select a course type</option>
          {courseTypes.map((courseType) => (
            <option key={courseType.id} value={courseType.id}>
              {courseType.name}
            </option>
          ))}
        </select>
        {errors.courseTypeId && (
          <p className="text-sm text-danger" id={courseTypeErrorId}>
            {errors.courseTypeId}
          </p>
        )}
        {selectedCourseType && (
          <p className="text-sm leading-relaxed text-muted">
            {selectedCourseType.description || 'No description added to this course type.'}
          </p>
        )}
        {((values.courseTypeId && !selectedCourseType) ||
          (subject && !courseTypes.some((courseType) => courseType.id === subject.courseTypeId))) &&
          !selectedCourseType && (
            <p className="text-sm leading-relaxed text-warning">
              This subject references a course type that is no longer available. Choose another
              type.
            </p>
          )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          autoComplete="off"
          error={errors.subjectCode}
          label="Subject code"
          onChange={(event) => update('subjectCode', event.target.value)}
          placeholder="Optional"
          value={values.subjectCode ?? ''}
        />
        {selectedCourseType && !selectedCourseType.creditApplicable ? (
          <div
            aria-live="polite"
            className="flex items-center rounded-control border border-line bg-surface-muted px-3.5 py-3 text-sm leading-relaxed text-muted"
            role="status"
          >
            Credits do not apply to this type. This subject will be saved with 0 credits.
          </div>
        ) : (
          <Input
            error={errors.credits}
            label="Credits"
            min={0}
            onChange={(event) =>
              update('credits', event.target.value === '' ? undefined : Number(event.target.value))
            }
            placeholder={selectedCourseType ? 'Enter credits' : 'Choose a course type first'}
            required
            step="any"
            type="number"
            value={values.credits ?? ''}
          />
        )}
      </div>

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="subject-rvce-kind">
          RVCE course kind
        </label>
        <select
          className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-focus"
          id="subject-rvce-kind"
          onChange={(event) => {
            const kind = event.target.value as RvceCourseKind;
            const preset = RVCE_COURSE_KINDS.find((item) => item.value === kind);
            setValues((current) => ({
              ...current,
              rvceCourseKind: kind,
              calculationMethod: kind === 'custom' ? current.calculationMethod : 'rvce',
              credits: kind === 'custom' ? current.credits : preset?.credits,
            }));
            setErrors((current) => ({ ...current, rvceCourseKind: undefined, credits: undefined }));
          }}
          value={values.rvceCourseKind ?? 'custom'}
        >
          {RVCE_COURSE_KINDS.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </select>
        <p className="text-sm leading-relaxed text-muted">
          {RVCE_COURSE_KINDS.find((item) => item.value === (values.rvceCourseKind ?? 'custom'))?.description}
        </p>
        {values.rvceCourseKind === 'theory_lab_4cr' && (
          <Input
            error={errors.theoryWeightPercent}
            label="Theory weight % of final total (lab takes the rest)"
            max={100}
            min={0}
            onChange={(event) =>
              update('theoryWeightPercent', event.target.value === '' ? undefined : Number(event.target.value))
            }
            step="any"
            type="number"
            value={values.theoryWeightPercent ?? 50}
          />
        )}
      </div>

      {(!values.rvceCourseKind || values.rvceCourseKind === 'custom') && (
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="subject-calculation-method">
          Assessment calculation method
        </label>
        <select
          aria-describedby={
            errors.calculationMethod ? 'subject-calculation-method-error' : undefined
          }
          aria-invalid={errors.calculationMethod ? true : undefined}
          className={`h-control w-full rounded-control border bg-surface px-3.5 text-sm text-ink focus-visible:outline-2 ${errors.calculationMethod ? 'border-danger focus-visible:outline-danger' : 'border-line-strong focus-visible:outline-focus'}`}
          id="subject-calculation-method"
          onChange={(event) =>
            update(
              'calculationMethod',
              event.target.value === 'weighted' || event.target.value === 'total_marks'
                ? event.target.value
                : undefined,
            )
          }
          required
          value={values.calculationMethod ?? ''}
        >
          <option value="">Choose a calculation method</option>
          <option value="weighted">Weighted assessments</option>
          <option value="total_marks">Total marks</option>
        </select>
        {errors.calculationMethod && (
          <p className="text-sm text-danger" id="subject-calculation-method-error">
            {errors.calculationMethod}
          </p>
        )}
        <p className="text-sm leading-relaxed text-muted">
          Weighted mode requires every non-cancelled assessment to have a weightage, with all
          weightages adding to 100%. Total marks mode combines obtained and maximum marks directly.
        </p>
      </div>

      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink" htmlFor="subject-difficulty">
            Difficulty (1 easy – 5 hard)
          </label>
          <select
            className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-focus"
            id="subject-difficulty"
            onChange={(event) => update('difficulty', Number(event.target.value))}
            value={values.difficulty ?? 3}
          >
            {[1, 2, 3, 4, 5].map((level) => (
              <option key={level} value={level}>{level}</option>
            ))}
          </select>
          <p className="text-xs text-muted">Weights the suggested marks for your target SGPA.</p>
        </div>
        <div>
          <Input
            id="subject-dependencies"
            label="Depends on (optional)"
            onChange={(event) => update('dependencies', event.target.value)}
            placeholder="e.g. DSA, Maths"
            value={values.dependencies ?? ''}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="subject-description">
          Description <span className="font-normal text-subtle">(optional)</span>
        </label>
        <textarea
          className="min-h-28 w-full resize-y rounded-control border border-line-strong bg-surface px-3.5 py-3 text-sm text-ink placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-focus"
          id="subject-description"
          onChange={(event) => update('description', event.target.value)}
          placeholder="Add a short note about this subject"
          value={values.description ?? ''}
        />
      </div>

      {formError && (
        <p aria-live="polite" className="text-sm text-danger" role="alert">
          {formError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
        <Button onClick={onCancel} variant="outline">
          Cancel
        </Button>
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}
