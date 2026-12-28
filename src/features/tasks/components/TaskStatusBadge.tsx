import { Badge } from '@/components/ui';
import type { AcademicTaskStatus } from '@/features/tasks/types/academicTask';

const labels: Record<AcademicTaskStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};

const variants = {
  not_started: 'neutral',
  in_progress: 'information',
  completed: 'success',
} as const;

export function TaskStatusBadge({ status }: { status: AcademicTaskStatus }) {
  return <Badge variant={variants[status]}>{labels[status]}</Badge>;
}
