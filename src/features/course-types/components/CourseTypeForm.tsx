import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Input } from '@/components/ui';
import { CourseTypeValidationError } from '@/features/course-types/services/courseTypeStorage';
import type {
  CourseType,
  CourseTypeInput,
  CourseTypeValidationErrors,
} from '@/features/course-types/types/courseType';
import { validateCourseType } from '@/features/course-types/utils/courseTypeValidation';

interface CourseTypeFormProps {
  courseTypes: CourseType[];
  courseType?: CourseType;
  onCancel: () => void;
  onSubmit: (values: CourseTypeInput) => void;
  submitLabel: string;
}

const emptyValues: CourseTypeInput = {
  name: '',
  description: '',
  creditApplicable: true,
};

export function CourseTypeForm({
  courseTypes,
  courseType,
  onCancel,
  onSubmit,
  submitLabel,
}: CourseTypeFormProps) {
  const [values, setValues] = useState<CourseTypeInput>(() =>
    courseType
      ? {
          name: courseType.name,
          description: courseType.description ?? '',
          creditApplicable: courseType.creditApplicable,
          defaultCredits: courseType.defaultCredits,
        }
      : emptyValues,
  );
  const [errors, setErrors] = useState<CourseTypeValidationErrors>({});
  const [formError, setFormError] = useState('');

  function update<K extends keyof CourseTypeInput>(key: K, value: CourseTypeInput[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError('');
  }

  function handleCreditApplicabilityChange(creditApplicable: boolean) {
    setValues((current) => ({
      ...current,
      creditApplicable,
      defaultCredits:
        !creditApplicable && current.creditApplicable ? undefined : current.defaultCredits,
    }));
    setErrors((current) => ({ ...current, defaultCredits: undefined }));
    setFormError('');
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateCourseType(values, courseTypes, courseType?.id);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      onSubmit({
        ...values,
        name: values.name.trim(),
        description: values.description?.trim() || undefined,
      });
    } catch (error) {
      if (error instanceof CourseTypeValidationError) {
        setErrors(error.errors);
      } else {
        setFormError(
          error instanceof Error
            ? error.message
            : 'Course type could not be saved. Please try again.',
        );
      }
    }
  }

  return (
    <form className="space-y-5" noValidate onSubmit={handleSubmit}>
      <Input
        autoComplete="off"
        error={errors.name}
        label="Course type name"
        onChange={(event) => update('name', event.target.value)}
        placeholder="e.g. Studio course"
        required
        value={values.name}
      />

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="course-type-description">
          Description <span className="font-normal text-subtle">(optional)</span>
        </label>
        <textarea
          className="min-h-28 w-full resize-y rounded-control border border-line-strong bg-surface px-3.5 py-3 text-sm text-ink placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-focus"
          id="course-type-description"
          onChange={(event) => update('description', event.target.value)}
          placeholder="Describe when this reusable type should be used"
          value={values.description ?? ''}
        />
      </div>

      <div className="rounded-control border border-line bg-surface-muted p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <label className="text-sm font-medium text-ink" htmlFor="credit-applicable">
              Credits applicable
            </label>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Enable this when subjects using this type carry academic credits.
            </p>
          </div>
          <span className="relative inline-flex shrink-0">
            <input
              checked={values.creditApplicable}
              className="peer sr-only"
              id="credit-applicable"
              onChange={(event) => handleCreditApplicabilityChange(event.target.checked)}
              role="switch"
              type="checkbox"
            />
            <span
              aria-hidden="true"
              className="h-6 w-11 rounded-full bg-line-strong transition-colors peer-checked:bg-accent after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-surface after:shadow-card after:transition-transform peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-focus peer-focus-visible:outline-offset-2"
            />
          </span>
        </div>
      </div>

      {values.creditApplicable && (
        <Input
          error={errors.defaultCredits}
          label="Default credits"
          min={0}
          onChange={(event) =>
            update(
              'defaultCredits',
              event.target.value === '' ? undefined : Number(event.target.value),
            )
          }
          placeholder="Optional"
          step="any"
          type="number"
          value={values.defaultCredits ?? ''}
        />
      )}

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
