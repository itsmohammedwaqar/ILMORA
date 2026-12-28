import { Button, Input } from '@/components/ui';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import type { Subject } from '@/features/subjects/types/subject';
import type {
  AcademicAssessmentCategory,
  AcademicAssessmentStatus,
} from '@/features/assessments/types/academicAssessment';
import type {
  AcademicAssessmentFilters,
  AssessmentResultFilter,
  AssessmentSortOrder,
} from '@/features/assessments/utils/assessmentFiltering';

interface AssessmentFiltersProps {
  filters: AcademicAssessmentFilters;
  subjects: Subject[];
  components: SubjectComponent[];
  onChange: (updates: Partial<AcademicAssessmentFilters>) => void;
  onClear: () => void;
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-ink">
      {label}
      <select
        className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AssessmentFilters({
  filters,
  subjects,
  components,
  onChange,
  onClear,
}: AssessmentFiltersProps) {
  const visibleComponents = components.filter(
    (component) => filters.subjectId === 'all' || component.subjectId === filters.subjectId,
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          label="Search assessments"
          onChange={(event) => onChange({ query: event.target.value })}
          placeholder="Title, description, or subject"
          type="search"
          value={filters.query}
        />
        <SelectField
          label="Subject"
          onChange={(subjectId) => onChange({ subjectId, componentId: 'all' })}
          options={[
            { value: 'all', label: 'All subjects' },
            ...subjects.map((subject) => ({ value: subject.id, label: subject.name })),
          ]}
          value={filters.subjectId}
        />
        <SelectField
          label="Component"
          onChange={(componentId) => onChange({ componentId })}
          options={[
            { value: 'all', label: 'All components' },
            ...visibleComponents.map((component) => ({
              value: component.id,
              label: component.name,
            })),
          ]}
          value={filters.componentId}
        />
        <SelectField
          label="Category"
          onChange={(category) =>
            onChange({ category: category as AcademicAssessmentCategory | 'all' })
          }
          options={[
            { value: 'all', label: 'All categories' },
            { value: 'internal_test', label: 'CIE / Internal Test' },
            { value: 'quiz', label: 'Quiz' },
            { value: 'assignment', label: 'Assignment' },
            { value: 'practical', label: 'Laboratory / Practical' },
            { value: 'project', label: 'Project' },
            { value: 'external_exam', label: 'SEE / External Examination' },
            { value: 'other', label: 'Other' },
          ]}
          value={filters.category}
        />
        <SelectField
          label="Assessment status"
          onChange={(status) => onChange({ status: status as AcademicAssessmentStatus | 'all' })}
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'scheduled', label: 'Scheduled' },
            { value: 'completed', label: 'Completed' },
            { value: 'cancelled', label: 'Cancelled' },
          ]}
          value={filters.status}
        />
        <SelectField
          label="Result status"
          onChange={(result) => onChange({ result: result as AssessmentResultFilter })}
          options={[
            { value: 'all', label: 'All results' },
            { value: 'pending', label: 'Result pending' },
            { value: 'entered', label: 'Marks entered' },
          ]}
          value={filters.result}
        />
        <SelectField
          label="Sort by"
          onChange={(sort) => onChange({ sort: sort as AssessmentSortOrder })}
          options={[
            { value: 'assessment_date', label: 'Assessment date' },
            { value: 'created_at', label: 'Creation date' },
            { value: 'title', label: 'Assessment title' },
            { value: 'category', label: 'Category' },
            { value: 'max_marks', label: 'Maximum marks' },
          ]}
          value={filters.sort}
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Input
          label="Date from"
          onChange={(event) => onChange({ dateFrom: event.target.value })}
          type="date"
          value={filters.dateFrom}
        />
        <Input
          label="Date to"
          onChange={(event) => onChange({ dateTo: event.target.value })}
          type="date"
          value={filters.dateTo}
        />
        <Button onClick={onClear} variant="outline">
          Clear filters
        </Button>
      </div>
    </div>
  );
}
