import { useState } from 'react';
import { ArrowUpRight, ClipboardCheck, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, EmptyState } from '@/components/ui';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import type { Subject } from '@/features/subjects/types/subject';
import { AssessmentStatusBadge } from '@/features/assessments/components/AssessmentStatusBadge';
import { getAcademicAssessmentsForSubject } from '@/features/assessments/services/assessmentStorage';
import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';
import { getAssessmentCategoryLabel } from '@/features/assessments/utils/assessmentLabels';

interface AssessmentWorkspaceSectionProps {
  semesterId: string;
  subject: Subject;
  components: SubjectComponent[];
  componentId?: string;
}

export function AssessmentWorkspaceSection({
  semesterId,
  subject,
  components,
  componentId,
}: AssessmentWorkspaceSectionProps) {
  const navigate = useNavigate();
  const semesterPath = `/semesters/${semesterId}`;
  const query = `subjectId=${encodeURIComponent(subject.id)}${componentId ? `&componentId=${encodeURIComponent(componentId)}` : ''}`;
  const [assessments] = useState<AcademicAssessment[]>(() =>
    getAcademicAssessmentsForSubject(semesterId, subject.id),
  );
  const visibleAssessments = assessments
    .filter((assessment) => !componentId || assessment.componentId === componentId)
    .slice(0, 3);

  return (
    <section aria-labelledby="subject-assessments-heading" className="mt-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2
            className="text-2xl font-semibold tracking-tight text-ink"
            id="subject-assessments-heading"
          >
            Assessments
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Review assessment dates and results associated with this subject.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => navigate(`${semesterPath}/assessments/new?${query}`)}>
            <Plus aria-hidden="true" className="size-4" />
            Add assessment
          </Button>
          <Button
            onClick={() => navigate(`${semesterPath}/assessments?${query}`)}
            variant="outline"
          >
            <ArrowUpRight aria-hidden="true" className="size-4" />
            View all
          </Button>
        </div>
      </div>
      <div className="mt-5">
        {visibleAssessments.length === 0 ? (
          <Card>
            <EmptyState
              action={
                <Button onClick={() => navigate(`${semesterPath}/assessments/new?${query}`)}>
                  <Plus aria-hidden="true" className="size-4" />
                  Add an assessment
                </Button>
              }
              description="Assessments created for this subject will be listed here."
              heading="No assessments yet"
              icon={<ClipboardCheck className="size-5" />}
            />
          </Card>
        ) : (
          <ul aria-label="Subject assessments" className="space-y-3">
            {visibleAssessments.map((assessment) => (
              <li key={assessment.id}>
                <Card>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-ink">{assessment.title}</h3>
                        <AssessmentStatusBadge status={assessment.status} />
                        <Badge variant="neutral">{getAssessmentCategoryLabel(assessment)}</Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted">
                        {components.find((item) => item.id === assessment.componentId)?.name ?? ''}
                        {assessment.obtainedMarks === undefined
                          ? `${assessment.componentId ? ' · ' : ''}Result pending`
                          : `${assessment.componentId ? ' · ' : ''}${assessment.obtainedMarks} / ${assessment.maxMarks} marks`}
                      </p>
                    </div>
                    <Button
                      onClick={() => navigate(`${semesterPath}/assessments/${assessment.id}`)}
                      variant="outline"
                    >
                      View assessment
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
