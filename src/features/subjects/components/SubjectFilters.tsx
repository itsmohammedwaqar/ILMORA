import { Input } from '@/components/ui';
import type { CourseType } from '@/features/course-types/types/courseType';

interface SubjectFiltersProps {
  courseTypes: CourseType[];
  query: string;
  selectedCourseTypeId: string;
  onQueryChange: (query: string) => void;
  onCourseTypeChange: (courseTypeId: string) => void;
}

export function SubjectFilters({
  courseTypes,
  query,
  selectedCourseTypeId,
  onQueryChange,
  onCourseTypeChange,
}: SubjectFiltersProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Input
        autoComplete="off"
        label="Search subjects"
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Search by name or subject code"
        type="search"
        value={query}
      />
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink" htmlFor="filter-course-type">
          Course type
        </label>
        <select
          className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-focus"
          id="filter-course-type"
          onChange={(event) => onCourseTypeChange(event.target.value)}
          value={selectedCourseTypeId}
        >
          <option value="">All course types</option>
          {courseTypes.map((courseType) => (
            <option key={courseType.id} value={courseType.id}>
              {courseType.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
