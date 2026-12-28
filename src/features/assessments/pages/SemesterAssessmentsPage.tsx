import { useState } from 'react';
import { ArrowLeft, ClipboardCheck, Plus } from 'lucide-react';
import {
  useLoaderData,
  useNavigate,
  useParams,
  useRevalidator,
  useSearchParams,
} from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { AssessmentFilters } from '@/features/assessments/components/AssessmentFilters';
import { AssessmentList } from '@/features/assessments/components/AssessmentList';
import { AssessmentStats } from '@/features/assessments/components/AssessmentStats';
import { DeleteAssessmentDialog } from '@/features/assessments/components/DeleteAssessmentDialog';
import type { SemesterAssessmentsRouteData } from '@/features/assessments/pages/semesterAssessmentsLoader';
import { deleteAcademicAssessment } from '@/features/assessments/services/assessmentStorage';
import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';
import {
  calculateAssessmentAnalytics,
  calculateSubjectAssessmentSummaries,
} from '@/features/assessments/utils/assessmentAnalytics';
import {
  defaultAcademicAssessmentFilters,
  filterAndSortAcademicAssessments,
} from '@/features/assessments/utils/assessmentFiltering';

export function SemesterAssessmentsPage() {
  const data = useLoaderData() as SemesterAssessmentsRouteData | null;
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const { semesterId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    ...defaultAcademicAssessmentFilters(),
    subjectId: searchParams.get('subjectId') ?? 'all',
    componentId: searchParams.get('componentId') ?? 'all',
  }));
  const [assessments, setAssessments] = useState<AcademicAssessment[]>(
    () => data?.assessments ?? [],
  );
  const [assessmentToDelete, setAssessmentToDelete] = useState<AcademicAssessment | null>(null);
  const [notice, setNotice] = useState('');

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

  const semester = data.semester;
  const assessmentsPath = `/semesters/${semester.id}/assessments`;
  const visibleAssessments = filterAndSortAcademicAssessments(assessments, data.subjects, filters);
  const analytics = calculateAssessmentAnalytics(assessments);
  const subjectSummaries = calculateSubjectAssessmentSummaries(assessments, data.subjects);

  function handleDelete() {
    if (!assessmentToDelete) return;
    try {
      const deleted = deleteAcademicAssessment(semesterId, assessmentToDelete.id);
      if (!deleted) throw new Error('This assessment could not be found. Refresh and try again.');
      setAssessments((current) => current.filter((item) => item.id !== assessmentToDelete.id));
      setNotice(`${assessmentToDelete.title} was deleted.`);
      setAssessmentToDelete(null);
      revalidator.revalidate();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Assessment could not be deleted.');
      setAssessmentToDelete(null);
    }
  }

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-page">
        <Button
          className="mb-6 -ml-3"
          onClick={() => navigate(`/semesters/${semester.id}`)}
          variant="ghost"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {semester.name}
        </Button>
        <PageHeader
          action={
            <Button onClick={() => navigate(`${assessmentsPath}/new`)}>
              <Plus aria-hidden="true" className="size-4" />
              Add assessment
            </Button>
          }
          description={`${semester.academicYear} · Assessments and results for this semester.`}
          title="Assessments"
        />
        <AssessmentStats analytics={analytics} subjects={subjectSummaries} />
        <Card className="mt-6" contentClassName="p-4 sm:p-5">
          <AssessmentFilters
            components={data.components}
            filters={filters}
            onChange={(updates) => setFilters((current) => ({ ...current, ...updates }))}
            onClear={() => setFilters(defaultAcademicAssessmentFilters())}
            subjects={data.subjects}
          />
        </Card>
        {notice && (
          <p aria-live="polite" className="mt-4 text-sm text-muted" role="status">
            {notice}
          </p>
        )}
        <section aria-label="Filtered assessments" className="mt-6">
          {visibleAssessments.length > 0 ? (
            <AssessmentList
              assessments={visibleAssessments}
              components={data.components}
              onDelete={setAssessmentToDelete}
              onEdit={(assessment) => navigate(`${assessmentsPath}/${assessment.id}/edit`)}
              onMarks={(assessment) =>
                navigate(`${assessmentsPath}/${assessment.id}#assessment-marks`)
              }
              onView={(assessment) => navigate(`${assessmentsPath}/${assessment.id}`)}
              subjects={data.subjects}
            />
          ) : (
            <Card contentClassName="px-5 py-10 sm:px-8 sm:py-12">
              <EmptyState
                action={
                  assessments.length === 0 ? (
                    <Button onClick={() => navigate(`${assessmentsPath}/new`)}>
                      <Plus aria-hidden="true" className="size-4" />
                      Create your first assessment
                    </Button>
                  ) : undefined
                }
                description={
                  assessments.length === 0
                    ? 'Add an assessment to keep its schedule, status, and marks together.'
                    : 'Change or clear the selected filters to see other assessments.'
                }
                heading={
                  assessments.length === 0 ? 'No assessments yet' : 'No matching assessments'
                }
                icon={<ClipboardCheck className="size-5" />}
              />
            </Card>
          )}
        </section>
      </div>
      <DeleteAssessmentDialog
        assessment={assessmentToDelete}
        onCancel={() => setAssessmentToDelete(null)}
        onConfirm={handleDelete}
      />
    </AppShell>
  );
}
