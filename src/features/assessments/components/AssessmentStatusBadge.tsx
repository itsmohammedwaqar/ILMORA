import { Badge } from '@/components/ui';
import type { AcademicAssessmentStatus } from '@/features/assessments/types/academicAssessment';

const statusLabels: Record<AcademicAssessmentStatus, string> = {
  scheduled: 'Scheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const statusVariants = {
  scheduled: 'information',
  completed: 'success',
  cancelled: 'neutral',
} as const;

export function AssessmentStatusBadge({ status }: { status: AcademicAssessmentStatus }) {
  return <Badge variant={statusVariants[status]}>{statusLabels[status]}</Badge>;
}
