import { CalendarDays, PencilLine, Trash2 } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import type { AcademicTask, AcademicTaskStatus } from '@/features/tasks/types/academicTask';
import { TaskPriorityBadge } from '@/features/tasks/components/TaskPriorityBadge';
import { TaskStatusBadge } from '@/features/tasks/components/TaskStatusBadge';
import {
  formatTaskDate,
  getLocalDateKey,
  isAcademicTaskDueToday,
  isAcademicTaskOverdue,
} from '@/features/tasks/utils/taskAnalytics';

interface TaskCardProps {
  task: AcademicTask;
  subjectName: string;
  componentName?: string;
  unitName?: string;
  topicName?: string;
  onStatusChange: (task: AcademicTask, status: AcademicTaskStatus) => void;
  onEdit?: (task: AcademicTask) => void;
  onDelete?: (task: AcademicTask) => void;
  today?: string;
}

export function TaskCard({
  task,
  subjectName,
  componentName,
  unitName,
  topicName,
  onStatusChange,
  onEdit,
  onDelete,
  today = getLocalDateKey(),
}: TaskCardProps) {
  const overdue = isAcademicTaskOverdue(task, today);
  const dueToday = isAcademicTaskDueToday(task, today);

  return (
    <Card className="min-w-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-words font-semibold text-ink">{task.title}</h3>
            <TaskPriorityBadge priority={task.priority} />
            {overdue && <Badge variant="danger">Overdue</Badge>}
            {!overdue && dueToday && <Badge variant="warning">Due today</Badge>}
          </div>
          {task.description && (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">
              {task.description}
            </p>
          )}
          <p className="mt-3 text-sm text-muted">
            {subjectName}
            {componentName ? ` · ${componentName}` : ''}
            {unitName ? ` · ${unitName}` : ''}
            {topicName ? ` · ${topicName}` : ''}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays aria-hidden="true" className="size-3.5" />
              {task.dueDate ? formatTaskDate(task.dueDate) : 'No due date'}
            </span>
            <Badge variant="neutral">
              {task.category[0].toUpperCase() + task.category.slice(1)}
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <label className="sr-only" htmlFor={`task-status-${task.id}`}>
            Status for {task.title}
          </label>
          <select
            className="h-control rounded-control border border-line-strong bg-surface px-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-focus"
            id={`task-status-${task.id}`}
            onChange={(event) => onStatusChange(task, event.target.value as AcademicTaskStatus)}
            value={task.status}
          >
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
          <TaskStatusBadge status={task.status} />
          {onEdit && (
            <Button aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)} variant="ghost">
              <PencilLine aria-hidden="true" className="size-4" />
              <span className="sr-only sm:not-sr-only">Edit</span>
            </Button>
          )}
          {onDelete && (
            <Button
              aria-label={`Delete ${task.title}`}
              className="text-danger hover:bg-danger-surface"
              onClick={() => onDelete(task)}
              variant="ghost"
            >
              <Trash2 aria-hidden="true" className="size-4" />
              <span className="sr-only sm:not-sr-only">Delete</span>
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
