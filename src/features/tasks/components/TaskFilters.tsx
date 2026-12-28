import { Button, Input } from '@/components/ui';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import type { Subject } from '@/features/subjects/types/subject';
import type {
  AcademicTaskCategory,
  AcademicTaskPriority,
  AcademicTaskStatus,
} from '@/features/tasks/types/academicTask';
import type {
  AcademicTaskFilters,
  TaskSortOrder,
  TaskViewFilter,
} from '@/features/tasks/utils/taskFiltering';

interface TaskFiltersProps {
  filters: AcademicTaskFilters;
  subjects: Subject[];
  components: SubjectComponent[];
  onChange: (updates: Partial<AcademicTaskFilters>) => void;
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

export function TaskFilters({
  filters,
  subjects,
  components,
  onChange,
  onClear,
}: TaskFiltersProps) {
  const visibleComponents = components.filter(
    (component) => filters.subjectId === 'all' || component.subjectId === filters.subjectId,
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          label="Search tasks"
          onChange={(event) => onChange({ query: event.target.value })}
          placeholder="Title or description"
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
          onChange={(category) => onChange({ category: category as AcademicTaskCategory | 'all' })}
          options={[
            { value: 'all', label: 'All categories' },
            { value: 'assignment', label: 'Assignment' },
            { value: 'study', label: 'Study' },
            { value: 'practical', label: 'Practical' },
            { value: 'project', label: 'Project' },
            { value: 'revision', label: 'Revision' },
            { value: 'other', label: 'Other' },
          ]}
          value={filters.category}
        />
        <SelectField
          label="Priority"
          onChange={(priority) => onChange({ priority: priority as AcademicTaskPriority | 'all' })}
          options={[
            { value: 'all', label: 'All priorities' },
            { value: 'critical', label: 'Critical' },
            { value: 'high', label: 'High' },
            { value: 'medium', label: 'Medium' },
            { value: 'low', label: 'Low' },
          ]}
          value={filters.priority}
        />
        <SelectField
          label="Status"
          onChange={(status) => onChange({ status: status as AcademicTaskStatus | 'all' })}
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'not_started', label: 'Not started' },
            { value: 'in_progress', label: 'In progress' },
            { value: 'completed', label: 'Completed' },
          ]}
          value={filters.status}
        />
        <SelectField
          label="Quick view"
          onChange={(view) => onChange({ view: view as TaskViewFilter })}
          options={[
            { value: 'all', label: 'All tasks' },
            { value: 'pending', label: 'Pending' },
            { value: 'in_progress', label: 'In progress' },
            { value: 'completed', label: 'Completed' },
            { value: 'overdue', label: 'Overdue' },
            { value: 'today', label: 'Due today' },
            { value: 'upcoming', label: 'Upcoming' },
          ]}
          value={filters.view}
        />
        <SelectField
          label="Sort by"
          onChange={(sort) => onChange({ sort: sort as TaskSortOrder })}
          options={[
            { value: 'due_date', label: 'Due date' },
            { value: 'priority', label: 'Priority' },
            { value: 'created_at', label: 'Creation date' },
            { value: 'alphabetical', label: 'Alphabetical' },
          ]}
          value={filters.sort}
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Input
          label="Due from"
          onChange={(event) => onChange({ dueFrom: event.target.value })}
          type="date"
          value={filters.dueFrom}
        />
        <Input
          label="Due to"
          onChange={(event) => onChange({ dueTo: event.target.value })}
          type="date"
          value={filters.dueTo}
        />
        <Button onClick={onClear} variant="outline">
          Clear all filters
        </Button>
      </div>
    </div>
  );
}
