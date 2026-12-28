import { CourseTypeCard } from '@/features/course-types/components/CourseTypeCard';
import type { CourseType } from '@/features/course-types/types/courseType';

interface CourseTypeListProps {
  courseTypes: CourseType[];
  onEdit: (courseType: CourseType) => void;
  onDelete: (courseType: CourseType) => void;
}

export function CourseTypeList({ courseTypes, onEdit, onDelete }: CourseTypeListProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {courseTypes.map((courseType) => (
        <CourseTypeCard
          key={courseType.id}
          courseType={courseType}
          onDelete={onDelete}
          onEdit={onEdit}
        />
      ))}
    </div>
  );
}
