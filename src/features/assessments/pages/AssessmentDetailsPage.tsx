import { useState } from 'react';
import { ArrowLeft, ClipboardCheck, PencilLine } from 'lucide-react';
import { useLoaderData, useNavigate, useParams, useRevalidator } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { AssessmentStatusBadge } from '@/features/assessments/components/AssessmentStatusBadge';
import { DeleteAssessmentDialog } from '@/features/assessments/components/DeleteAssessmentDialog';
import { MarksEntry } from '@/features/assessments/components/MarksEntry';
import type { SemesterAssessmentsRouteData } from '@/features/assessments/pages/semesterAssessmentsLoader';
import {
  deleteAcademicAssessment,
  updateAcademicAssessmentMarks,
} from '@/features/assessments/services/assessmentStorage';
import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';
import {
  calculateAssessmentPercentage,
  formatAssessmentPercentage,
} from '@/features/assessments/utils/assessmentCalculations';
import { getAssessmentCategoryLabel } from '@/features/assessments/utils/assessmentLabels';
import { formatTaskDate } from '@/features/tasks/utils/taskAnalytics';

export function AssessmentDetailsPage() {
  const data = useLoaderData() as SemesterAssessmentsRouteData | null;
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const { semesterId = '', assessmentId = '' } = useParams();
  const [assessmentToDelete, setAssessmentToDelete] = useState<AcademicAssessment | null>(null);
  const [notice, setNotice] = useState('');
  const [savedAssessment, setSavedAssessment] = useState<AcademicAssessment | null>(null);

  if (!data) {
    return (
      <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
        <div className="mx-auto w-full max-w-page">
          <EmptyState
            action={
              <Button onClick={() => navigate('/semesters')} variant="outline">
                <ArrowLeft aria-hidden="true" className="size-4" />
                Back to semesters
              </Button>
            }
            description="This semester may have been removed from this browser."
            heading="Semester not found"
            icon={<ClipboardCheck className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const assessment =
    savedAssessment?.id === assessmentId
      ? savedAssessment
      : data.assessments.find((item) => item.id === assessmentId);
  const assessmentsPath = `/semesters/${semesterId}/assessments`;

  if (!assessment) {
    return (
      <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
        <div className="mx-auto w-full max-w-page">
          <EmptyState
            action={
              <Button onClick={() => navigate(assessmentsPath)} variant="outline">
                <ArrowLeft aria-hidden="true" className="size-4" />
                Back to assessments
              </Button>
            }
            description="This assessment may have been removed from the selected semester."
            heading="Assessment not found"
            icon={<ClipboardCheck className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const currentAssessment = assessment;
  const subject = data.subjects.find((item) => item.id === assessment.subjectId);
  const component = data.components.find((item) => item.id === assessment.componentId);
  const unit = data.units.find((item) => item.id === assessment.syllabusUnitId);
  const topic = data.topics.find((item) => item.id === assessment.syllabusTopicId);
  const percentage = calculateAssessmentPercentage(assessment);

  function handleMarksSave(marks: number | undefined) {
    const updated = updateAcademicAssessmentMarks(semesterId, currentAssessment.id, marks);
    if (!updated) throw new Error('This assessment could not be found. Refresh and try again.');
    setSavedAssessment(updated);
    setNotice(marks === undefined ? 'Marks removed. The result is pending.' : 'Marks saved.');
    revalidator.revalidate();
  }

  function handleDelete() {
    if (!assessmentToDelete) return;
    try {
      const deleted = deleteAcademicAssessment(semesterId, assessmentToDelete.id);
      if (!deleted) throw new Error('This assessment could not be found. Refresh and try again.');
      navigate(assessmentsPath);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Assessment could not be deleted.');
      setAssessmentToDelete(null);
    }
  }

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-page">
        <Button className="mb-6 -ml-3" onClick={() => navigate(assessmentsPath)} variant="ghost">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to assessments
        </Button>
        <PageHeader
          action={
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setAssessmentToDelete(assessment)} variant="outline">
                Delete
              </Button>
              <Button
                onClick={() => navigate(`${assessmentsPath}/${assessment.id}/edit`)}
                variant="outline"
              >
                <PencilLine aria-hidden="true" className="size-4" />
                Edit assessment
              </Button>
            </div>
          }
          description={`${data.semester.name} · ${data.semester.academicYear}`}
          title={assessment.title}
        />
        {notice && (
          <p aria-live="polite" className="mt-4 text-sm text-muted" role="status">
            {notice}
          </p>
        )}
        <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.7fr)]">
          <Card header={<h2 className="font-semibold text-ink">Assessment information</h2>}>
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">Subject</dt>
                <dd className="mt-2 text-sm font-medium text-ink">
                  {subject?.name ?? 'Subject unavailable'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                  Component
                </dt>
                <dd className="mt-2 text-sm font-medium text-ink">
                  {component?.name ?? 'Not associated'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                  Category
                </dt>
                <dd className="mt-2">
                  <Badge variant="neutral">{getAssessmentCategoryLabel(assessment)}</Badge>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">Status</dt>
                <dd className="mt-2">
                  <AssessmentStatusBadge status={assessment.status} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                  Assessment date
                </dt>
                <dd className="mt-2 text-sm font-medium text-ink">
                  {assessment.assessmentDate
                    ? formatTaskDate(assessment.assessmentDate)
                    : 'Not set'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                  Weightage
                </dt>
                <dd className="mt-2 text-sm font-medium text-ink">
                  {assessment.weightagePercent === undefined
                    ? 'Not set'
                    : `${assessment.weightagePercent}%`}
                </dd>
              </div>
              {unit && (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                    Syllabus unit
                  </dt>
                  <dd className="mt-2 text-sm font-medium text-ink">{unit.name}</dd>
                </div>
              )}
              {topic && (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                    Syllabus topic
                  </dt>
                  <dd className="mt-2 text-sm font-medium text-ink">{topic.name}</dd>
                </div>
              )}
              {assessment.description && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                    Description
                  </dt>
                  <dd className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">
                    {assessment.description}
                  </dd>
                </div>
              )}
            </dl>
          </Card>
          <section aria-labelledby="assessment-marks-heading" id="assessment-marks">
            <Card
              header={
                <h2 className="font-semibold text-ink" id="assessment-marks-heading">
                  Marks and result
                </h2>
              }
            >
              <p className="text-sm text-muted">
                {assessment.obtainedMarks === undefined
                  ? `No result entered · ${assessment.maxMarks} maximum marks`
                  : `${assessment.obtainedMarks} / ${assessment.maxMarks} marks`}
              </p>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {formatAssessmentPercentage(percentage)}
              </p>
              <MarksEntry
                assessment={assessment}
                key={`${assessment.id}-${assessment.obtainedMarks ?? 'pending'}`}
                onSave={handleMarksSave}
              />
            </Card>
          </section>
        </div>
      </div>
      <DeleteAssessmentDialog
        assessment={assessmentToDelete}
        onCancel={() => setAssessmentToDelete(null)}
        onConfirm={handleDelete}
      />
    </AppShell>
  );
}
