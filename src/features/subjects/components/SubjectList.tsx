import { Plus, Search } from 'lucide-react';
import { Button, EmptyState } from '@/components/ui';
import { SubjectCard } from '@/features/subjects/components/SubjectCard';
import type { Subject } from '@/features/subjects/types/subject';
import type { CourseType } from '@/features/course-types/types/courseType';

interface SubjectListProps {
  allSubjectCount: number;
  courseTypes: CourseType[];
  subjects: Subject[];
  onAdd: () => void;
  onEdit: (subject: Subject) => void;
  onDelete: (subject: Subject) => void;
}

interface SubjectGroup {
  id: string;
  name: string;
  subjects: Subject[];
}

export function SubjectList({
  allSubjectCount,
  courseTypes,
  subjects,
  onAdd,
  onEdit,
  onDelete,
}: SubjectListProps) {
  if (subjects.length === 0) {
    return (
      <div className="rounded-panel border border-dashed border-line-strong bg-surface px-6 py-10 sm:py-12">
        <EmptyState
          action={
            allSubjectCount === 0 ? (
              <Button onClick={onAdd}>
                <Plus aria-hidden="true" className="size-4" />
                Add your first subject
              </Button>
            ) : undefined
          }
          description={
            allSubjectCount === 0
              ? 'Add the subjects that belong to this semester and organize them by course type.'
              : 'Try another search or choose a different course type filter.'
          }
          heading={allSubjectCount === 0 ? 'No subjects yet' : 'No subjects found'}
          icon={<Search className="size-5" />}
        />
      </div>
    );
  }

  const groups: SubjectGroup[] = courseTypes
    .map((courseType) => ({
      id: courseType.id,
      name: courseType.name,
      subjects: subjects.filter((subject) => subject.courseTypeId === courseType.id),
    }))
    .filter((group) => group.subjects.length > 0);

  const knownCourseTypeIds = new Set(courseTypes.map((courseType) => courseType.id));
  const unavailableSubjects = subjects.filter(
    (subject) => !knownCourseTypeIds.has(subject.courseTypeId),
  );
  if (unavailableSubjects.length > 0) {
    groups.push({
      id: 'unavailable-course-type',
      name: 'Unavailable course type',
      subjects: unavailableSubjects,
    });
  }

  return (
    <div className="space-y-8">
      {groups.map((group, index) => (
        <section aria-labelledby={`subject-group-${index}`} key={group.id}>
          <div className="mb-3 flex items-center gap-3">
            <h3
              className="text-xs font-semibold uppercase tracking-[0.12em] text-muted"
              id={`subject-group-${index}`}
            >
              {group.name}
            </h3>
            <span className="text-xs text-subtle">{group.subjects.length}</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {group.subjects.map((subject) => (
              <SubjectCard
                key={subject.id}
                courseTypeName={group.name}
                onDelete={onDelete}
                onEdit={onEdit}
                subject={subject}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
