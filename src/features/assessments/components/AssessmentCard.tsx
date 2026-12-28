import { CalendarDays, PencilLine, Trash2 } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';
import { AssessmentStatusBadge } from '@/features/assessments/components/AssessmentStatusBadge';
import { formatTaskDate } from '@/features/tasks/utils/taskAnalytics';
import {
  calculateAssessmentPercentage,
  formatAssessmentPercentage,
} from '@/features/assessments/utils/assessmentCalculations';
import { getAssessmentCategoryLabel, getRvceComponentLabel } from '@/features/assessments/utils/assessmentLabels';

interface AssessmentCardProps {
  assessment: AcademicAssessment;
  subjectName: string;
  componentName?: string;
  onView: (assessment: AcademicAssessment) => void;
  onMarks: (assessment: AcademicAssessment) => void;
  onEdit: (assessment: AcademicAssessment) => void;
  onDelete: (assessment: AcademicAssessment) => void;
  suggestedMarks?: number;
  suggestedFeasible?: boolean;
}

export function AssessmentCard({
  assessment,
  subjectName,
  componentName,
  onView,
  onMarks,
  onEdit,
  onDelete,
  suggestedMarks,
  suggestedFeasible,
}: AssessmentCardProps) {
  const percentage = calculateAssessmentPercentage(assessment);
  return (
    <Card className="min-w-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-words font-semibold text-ink">{assessment.title}</h3>
            <AssessmentStatusBadge status={assessment.status} />
            <Badge variant="neutral">{getAssessmentCategoryLabel(assessment)}</Badge>
            {getRvceComponentLabel(assessment) && (
              <Badge variant="information">{getRvceComponentLabel(assessment)}</Badge>
            )}
          </div>
          {assessment.description && (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">
              {assessment.description}
            </p>
          )}
          <p className="mt-3 text-sm text-muted">
            {subjectName}
            {componentName ? ` · ${componentName}` : ''}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays aria-hidden="true" className="size-4" />
              {assessment.assessmentDate
                ? formatTaskDate(assessment.assessmentDate)
                : 'Date not set'}
            </span>
            <span className="font-medium text-ink">
              {assessment.obtainedMarks === undefined
                ? `Result pending · ${assessment.maxMarks} max marks`
                : `${assessment.obtainedMarks} / ${assessment.maxMarks} marks · ${formatAssessmentPercentage(percentage)}`}
            </span>
            {assessment.weightagePercent !== undefined && (
              <span>{assessment.weightagePercent}% weightage</span>
            )}
            {assessment.obtainedMarks === undefined && suggestedMarks !== undefined && (
              <Badge variant={suggestedFeasible === false ? 'danger' : 'information'}>
                Suggested {suggestedMarks} / {assessment.maxMarks}
              </Badge>
            )}
            {assessment.obtainedMarks !== undefined && (
              <Badge variant="success">Actually got {assessment.obtainedMarks} / {assessment.maxMarks}</Badge>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1 sm:justify-end">
          <Button onClick={() => onView(assessment)} variant="outline">
            View
          </Button>
          <Button onClick={() => onMarks(assessment)} variant="outline">
            {assessment.obtainedMarks === undefined ? 'Enter marks' : 'Update marks'}
          </Button>
          <Button
            aria-label={`Edit ${assessment.title}`}
            onClick={() => onEdit(assessment)}
            variant="ghost"
          >
            <PencilLine aria-hidden="true" className="size-4" />
            <span className="sr-only sm:not-sr-only">Edit</span>
          </Button>
          <Button
            aria-label={`Delete ${assessment.title}`}
            className="text-danger hover:bg-danger-surface"
            onClick={() => onDelete(assessment)}
            variant="ghost"
          >
            <Trash2 aria-hidden="true" className="size-4" />
            <span className="sr-only sm:not-sr-only">Delete</span>
          </Button>
        </div>
      </div>
    </Card>
  );
}
