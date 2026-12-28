import { TaskCard } from '@/features/tasks/components/TaskCard';
import type { AcademicTask, AcademicTaskStatus } from '@/features/tasks/types/academicTask';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import type { Subject } from '@/features/subjects/types/subject';
import type { SyllabusTopic } from '@/features/syllabus/types/syllabusTopic';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';

interface TaskListProps {
  tasks: AcademicTask[];
  subjects: Subject[];
  components: SubjectComponent[];
  units: SyllabusUnit[];
  topics: SyllabusTopic[];
  onStatusChange: (task: AcademicTask, status: AcademicTaskStatus) => void;
  onEdit?: (task: AcademicTask) => void;
  onDelete?: (task: AcademicTask) => void;
  today?: string;
}

export function TaskList({
  tasks,
  subjects,
  components,
  units,
  topics,
  onStatusChange,
  onEdit,
  onDelete,
  today,
}: TaskListProps) {
  return (
    <ul aria-label="Academic tasks" className="space-y-3">
      {tasks.map((task) => (
        <li key={task.id}>
          <TaskCard
            componentName={components.find((item) => item.id === task.componentId)?.name}
            onDelete={onDelete}
            onEdit={onEdit}
            onStatusChange={onStatusChange}
            subjectName={
              subjects.find((item) => item.id === task.subjectId)?.name ?? 'Subject unavailable'
            }
            task={task}
            today={today}
            topicName={topics.find((item) => item.id === task.syllabusTopicId)?.name}
            unitName={units.find((item) => item.id === task.syllabusUnitId)?.name}
          />
        </li>
      ))}
    </ul>
  );
}
