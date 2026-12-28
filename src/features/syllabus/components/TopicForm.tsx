import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Input } from '@/components/ui';
import type {
  SyllabusTopic,
  SyllabusTopicInput,
  SyllabusTopicStatus,
} from '@/features/syllabus/types/syllabusTopic';
import { validateSyllabusTopic } from '@/features/syllabus/utils/syllabusValidation';

interface TopicFormProps {
  topic?: SyllabusTopic;
  existingTopics: SyllabusTopic[];
  onCancel: () => void;
  onSubmit: (input: SyllabusTopicInput) => void;
  submitLabel: string;
}

const statuses: Array<{ value: SyllabusTopicStatus; label: string }> = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
];

export function TopicForm({
  topic,
  existingTopics,
  onCancel,
  onSubmit,
  submitLabel,
}: TopicFormProps) {
  const [name, setName] = useState(topic?.name ?? '');
  const [description, setDescription] = useState(topic?.description ?? '');
  const [status, setStatus] = useState<SyllabusTopicStatus>(topic?.status ?? 'not_started');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input: SyllabusTopicInput = { name, description, status };
    const errors = validateSyllabusTopic(input, existingTopics, topic?.id);
    setError(errors.name ?? '');
    setFormError('');
    if (errors.name) return;
    try {
      onSubmit(input);
    } catch (submitError) {
      setFormError(
        submitError instanceof Error ? submitError.message : 'Topic could not be saved.',
      );
    }
  }

  return (
    <form className="space-y-4" noValidate onSubmit={handleSubmit}>
      <Input
        autoComplete="off"
        error={error}
        label="Topic name"
        maxLength={160}
        onChange={(event) => setName(event.target.value)}
        placeholder="Enter a topic name"
        required
        value={name}
      />
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="topic-description">
          Description <span className="font-normal text-subtle">(optional)</span>
        </label>
        <textarea
          className="min-h-20 w-full rounded-control border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-focus"
          id="topic-description"
          maxLength={1000}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Add context or study notes for this topic"
          value={description}
        />
      </div>
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="topic-initial-status">
          Status
        </label>
        <select
          className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-focus"
          id="topic-initial-status"
          onChange={(event) => setStatus(event.target.value as SyllabusTopicStatus)}
          value={status}
        >
          {statuses.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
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
