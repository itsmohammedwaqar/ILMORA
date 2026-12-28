import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Input } from '@/components/ui';
import type { SemesterInput } from '@/features/semesters/types/semester';

interface SemesterFormProps {
  initialValues?: SemesterInput;
  submitLabel: string;
  onCancel: () => void;
  onSubmit: (values: SemesterInput) => void;
}

interface FormErrors {
  name?: string;
  academicYear?: string;
  semesterNumber?: string;
  startDate?: string;
  endDate?: string;
}

const blankValues: SemesterInput = {
  name: '',
  academicYear: '',
  startDate: '',
  endDate: '',
  description: '',
};

export function SemesterForm({
  initialValues = blankValues,
  submitLabel,
  onCancel,
  onSubmit,
}: SemesterFormProps) {
  const [values, setValues] = useState<SemesterInput>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState('');

  function update<K extends keyof SemesterInput>(key: K, value: SemesterInput[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError('');
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    const name = values.name.trim();
    const academicYear = values.academicYear.trim();

    if (!name) nextErrors.name = 'Semester name is required.';
    if (!academicYear) nextErrors.academicYear = 'Academic year is required.';
    if (!values.startDate) nextErrors.startDate = 'Start date is required.';
    if (!values.endDate) nextErrors.endDate = 'End date is required.';
    if (values.startDate && values.endDate && values.endDate < values.startDate) {
      nextErrors.endDate = 'End date cannot be before the start date.';
    }

    const semesterNumber = values.semesterNumber;
    if (semesterNumber !== undefined && (!Number.isInteger(semesterNumber) || semesterNumber < 1)) {
      nextErrors.semesterNumber = 'Enter a whole number greater than zero.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      onSubmit({
        ...values,
        name,
        academicYear,
        semesterNumber: semesterNumber || undefined,
        description: values.description?.trim() || undefined,
      });
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Semester could not be saved. Please try again.',
      );
    }
  }

  return (
    <form className="space-y-5" noValidate onSubmit={handleSubmit}>
      <Input
        autoComplete="off"
        error={errors.name}
        label="Semester name"
        onChange={(event) => update('name', event.target.value)}
        placeholder="e.g. Fall semester"
        required
        value={values.name}
      />

      <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
        <Input
          autoComplete="off"
          error={errors.academicYear}
          label="Academic year"
          onChange={(event) => update('academicYear', event.target.value)}
          placeholder="e.g. 2026–2027"
          required
          value={values.academicYear}
        />
        <Input
          error={errors.semesterNumber}
          label="Semester number"
          min={1}
          onChange={(event) =>
            update('semesterNumber', event.target.value ? Number(event.target.value) : undefined)
          }
          placeholder="Optional"
          type="number"
          value={values.semesterNumber ?? ''}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          error={errors.startDate}
          label="Start date"
          onChange={(event) => update('startDate', event.target.value)}
          required
          type="date"
          value={values.startDate}
        />
        <Input
          error={errors.endDate}
          label="End date"
          onChange={(event) => update('endDate', event.target.value)}
          required
          type="date"
          value={values.endDate}
        />
      </div>

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="semester-description">
          Description <span className="font-normal text-subtle">(optional)</span>
        </label>
        <textarea
          className="min-h-28 w-full resize-y rounded-control border border-line-strong bg-surface px-3.5 py-3 text-sm text-ink placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-focus"
          id="semester-description"
          onChange={(event) => update('description', event.target.value)}
          placeholder="Add a short note about this semester"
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
