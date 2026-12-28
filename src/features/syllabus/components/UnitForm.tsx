import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Input } from '@/components/ui';
import type {
  SyllabusUnit,
  SyllabusUnitInput,
  SyllabusUnitValidationErrors,
} from '@/features/syllabus/types/syllabusUnit';
import { validateSyllabusUnit } from '@/features/syllabus/utils/syllabusValidation';

interface UnitFormProps {
  unit?: SyllabusUnit;
  existingUnits: SyllabusUnit[];
  onCancel: () => void;
  onSubmit: (input: SyllabusUnitInput) => void;
  submitLabel: string;
}

export function UnitForm({ unit, existingUnits, onCancel, onSubmit, submitLabel }: UnitFormProps) {
  const [name, setName] = useState(unit?.name ?? '');
  const [description, setDescription] = useState(unit?.description ?? '');
  const [errors, setErrors] = useState<SyllabusUnitValidationErrors>({});
  const [formError, setFormError] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = { name, description };
    const validationErrors = validateSyllabusUnit(input, existingUnits, unit?.id);
    setErrors(validationErrors);
    setFormError('');
    if (Object.keys(validationErrors).length > 0) return;
    try {
      onSubmit(input);
    } catch (submitError) {
      setFormError(submitError instanceof Error ? submitError.message : 'Unit could not be saved.');
    }
  }

  return (
    <form className="space-y-4" noValidate onSubmit={handleSubmit}>
      <Input
        autoComplete="off"
        error={errors.name}
        label="Unit name"
        maxLength={120}
        onChange={(event) => setName(event.target.value)}
        placeholder="e.g. Introduction and fundamentals"
        required
        value={name}
      />
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="unit-description">
          Description <span className="font-normal text-subtle">(optional)</span>
        </label>
        <textarea
          className="min-h-20 w-full rounded-control border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-focus"
          id="unit-description"
          maxLength={1000}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Add a short overview of this unit"
          value={description}
        />
      </div>
      {formError && (
        <p aria-live="polite" className="text-sm text-danger" role="alert">
          {formError}
        </p>
      )}
      <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:justify-end">
        <Button onClick={onCancel} variant="outline">
          Cancel
        </Button>
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}
