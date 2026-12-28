import { Badge } from '@/components/ui';
import type { AcademicTaskPriority } from '@/features/tasks/types/academicTask';

const labels: Record<AcademicTaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

const variants = {
  low: 'neutral',
  medium: 'information',
  high: 'warning',
  critical: 'danger',
} as const;

export function TaskPriorityBadge({ priority }: { priority: AcademicTaskPriority }) {
  return <Badge variant={variants[priority]}>{labels[priority]}</Badge>;
}
