import { Badge } from '@/components/ui';
import type { SyllabusTopicStatus } from '@/features/syllabus/types/syllabusTopic';

const labels: Record<SyllabusTopicStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};

const variants = {
  not_started: 'neutral',
  in_progress: 'information',
  completed: 'success',
} as const;

export function TopicStatusBadge({ status }: { status: SyllabusTopicStatus }) {
  return <Badge variant={variants[status]}>{labels[status]}</Badge>;
}
