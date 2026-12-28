import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Input } from '@/components/ui';
import type {
  SubjectComponent,
  SubjectComponentInput,
  SubjectComponentStatus,
  SubjectComponentValidationErrors,
} from '@/features/subject-components/types/subjectComponent';
import { validateSubjectComponent } from '@/features/subject-components/utils/componentValidation';

interface ComponentFormProps {
  component?: SubjectComponent;
  existingComponents: SubjectComponent[];
  onCancel: () => void;
  onSubmit: (input: SubjectComponentInput) => void;
  submitLabel: string;
}

const statuses: Array<{ value: SubjectComponentStatus; label: string }> = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
];

export function ComponentForm({
  component,
  existingComponents,
  onCancel,
  onSubmit,
  submitLabel,
}: ComponentFormProps) {
  const [values, setValues] = useState({
    name: component?.name ?? '',
    description: component?.description ?? '',
    importanceNotes: component?.importanceNotes ?? '',
    completionCriteria: component?.completionCriteria ?? '',
    weightage: component?.weightage === undefined ? '' : String(component.weightage),
    status: component?.status ?? 'not_started',
  });
  const [errors, setErrors] = useState<SubjectComponentValidationErrors>({});
  const [formError, setFormError] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input: SubjectComponentInput = {
      name: values.name,
      description: values.description,
      importanceNotes: values.importanceNotes,
      completionCriteria: values.completionCriteria,
      weightage: values.weightage.trim() ? Number(values.weightage) : undefined,
      status: values.status as SubjectComponentStatus,
    };
    const validationErrors = validateSubjectComponent(input, existingComponents, component?.id);
    setErrors(validationErrors);
    setFormError('');
    if (Object.keys(validationErrors).length > 0) return;

    try {
      onSubmit(input);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Component could not be saved.');
    }
  }

  return (
    <form className="space-y-5" noValidate onSubmit={handleSubmit}>
      <Input
        autoComplete="off"
        error={errors.name}
        label="Component name"
        maxLength={100}
        onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
        placeholder="e.g. Theory, Laboratory, or Quiz"
        required
        value={values.name}
      />
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="component-description">
          Description <span className="font-normal text-subtle">(optional)</span>
        </label>
        <textarea
          className="min-h-24 w-full rounded-control border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-focus"
          id="component-description"
          maxLength={1000}
          onChange={(event) =>
            setValues((current) => ({ ...current, description: event.target.value }))
          }
          placeholder="A short description of this component"
          value={values.description}
        />
      </div>
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="component-importance">
          Importance notes <span className="font-normal text-subtle">(optional)</span>
        </label>
        <textarea
          className="min-h-24 w-full rounded-control border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-focus"
          id="component-importance"
          maxLength={1000}
          onChange={(event) =>
            setValues((current) => ({ ...current, importanceNotes: event.target.value }))
          }
          placeholder="Why this component matters"
          value={values.importanceNotes}
        />
      </div>
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="component-criteria">
          Completion criteria <span className="font-normal text-subtle">(optional)</span>
        </label>
        <textarea
          className="min-h-24 w-full rounded-control border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-focus"
          id="component-criteria"
          maxLength={1000}
          onChange={(event) =>
            setValues((current) => ({ ...current, completionCriteria: event.target.value }))
          }
          placeholder="What you consider complete"
          value={values.completionCriteria}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          error={errors.weightage}
          label="Weightage (%)"
          max="100"
          min="0"
          onChange={(event) =>
            setValues((current) => ({ ...current, weightage: event.target.value }))
          }
          placeholder="Optional"
          step="any"
          type="number"
          value={values.weightage}
        />
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink" htmlFor="component-status">
            Initial status
          </label>
          <select
            className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-focus"
            id="component-status"
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                status: event.target.value as SubjectComponentStatus,
              }))
            }
            value={values.status}
          >
            {statuses.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </div>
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
