import { ArrowLeft, ClipboardCheck } from 'lucide-react';
import { useLoaderData, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { AssessmentForm } from '@/features/assessments/components/AssessmentForm';
import type { SemesterAssessmentsRouteData } from '@/features/assessments/pages/semesterAssessmentsLoader';
import {
  createAcademicAssessment,
  updateAcademicAssessment,
} from '@/features/assessments/services/assessmentStorage';
import type { AcademicAssessmentInput } from '@/features/assessments/types/academicAssessment';

export function AssessmentEditorPage() {
  const data = useLoaderData() as SemesterAssessmentsRouteData | null;
  const navigate = useNavigate();
  const { semesterId = '', assessmentId } = useParams();
  const [searchParams] = useSearchParams();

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
            description="This semester may have been removed from this browser. Return to your workspace to choose another one."
            heading="Semester not found"
            icon={<ClipboardCheck className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const assessment = assessmentId
    ? data.assessments.find((item) => item.id === assessmentId)
    : undefined;
  const isEditing = Boolean(assessmentId);
  const assessmentsPath = `/semesters/${semesterId}/assessments`;

  if (isEditing && !assessment) {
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

  function handleSubmit(input: AcademicAssessmentInput) {
    if (assessmentId) {
      if (!updateAcademicAssessment(semesterId, assessmentId, input)) {
        throw new Error('This assessment could not be found. Refresh and try again.');
      }
      navigate(`${assessmentsPath}/${assessmentId}`);
    } else {
      const created = createAcademicAssessment(semesterId, input);
      navigate(`${assessmentsPath}/${created.id}`);
    }
  }

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <Button className="mb-6 -ml-3" onClick={() => navigate(assessmentsPath)} variant="ghost">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to assessments
        </Button>
        <PageHeader
          description={`${data.semester.name} · ${data.semester.academicYear}`}
          title={isEditing ? 'Edit assessment' : 'Create an assessment'}
        />
        <Card className="mt-8" contentClassName="p-5 sm:p-7">
          <AssessmentForm
            assessment={assessment}
            components={data.components}
            initialComponentId={searchParams.get('componentId') ?? undefined}
            initialSubjectId={searchParams.get('subjectId') ?? undefined}
            onCancel={() => navigate(assessmentsPath)}
            onSubmit={handleSubmit}
            submitLabel={isEditing ? 'Save changes' : 'Create assessment'}
            subjects={data.subjects}
            topics={data.topics}
            units={data.units}
          />
        </Card>
      </div>
    </AppShell>
  );
}
