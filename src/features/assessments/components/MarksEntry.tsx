import { useState } from 'react';
import { Button, Input } from '@/components/ui';
import { AcademicAssessmentValidationError } from '@/features/assessments/services/assessmentStorage';
import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';

interface MarksEntryProps {
  assessment: AcademicAssessment;
  onSave: (marks: number | undefined) => void;
}

export function MarksEntry({ assessment, onSave }: MarksEntryProps) {
  const [value, setValue] = useState(
    assessment.obtainedMarks === undefined ? '' : String(assessment.obtainedMarks),
  );
  const [error, setError] = useState('');

  function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!value.trim()) {
      setError('Enter marks or use Remove marks to return to a pending result.');
      return;
    }
    try {
      onSave(Number(value));
    } catch (saveError) {
      if (saveError instanceof AcademicAssessmentValidationError) {
        setError(saveError.errors.obtainedMarks ?? saveError.message);
      } else {
        setError(saveError instanceof Error ? saveError.message : 'Marks could not be saved.');
      }
    }
  }

  function handleRemove() {
    setError('');
    try {
      onSave(undefined);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Marks could not be removed.');
    }
  }

  return (
    <form className="space-y-4" noValidate onSubmit={handleSave}>
      <p className="text-sm text-muted">
        Maximum marks: <span className="font-medium text-ink">{assessment.maxMarks}</span>
      </p>
      <Input
        error={error}
        label="Obtained marks"
        max={assessment.maxMarks}
        min="0"
        onChange={(event) => setValue(event.target.value)}
        placeholder="Leave blank until results are available"
        step="any"
        type="number"
        value={value}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit">Save marks</Button>
        {assessment.obtainedMarks !== undefined && (
          <Button onClick={handleRemove} type="button" variant="outline">
            Remove marks
          </Button>
        )}
      </div>
    </form>
  );
}
