import { Badge } from '@/components/ui';
import type { SubjectComponentStatus } from '@/features/subject-components/types/subjectComponent';

const statusLabels: Record<SubjectComponentStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};

const statusVariants = {
  not_started: 'neutral',
  in_progress: 'information',
  completed: 'success',
} as const;

interface ComponentStatusBadgeProps {
  status: SubjectComponentStatus;
}

export function ComponentStatusBadge({ status }: ComponentStatusBadgeProps) {
  return <Badge variant={statusVariants[status]}>{statusLabels[status]}</Badge>;
}
