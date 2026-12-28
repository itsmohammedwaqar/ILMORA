import { useLoaderData, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChartNoAxesColumnIncreasing, SlidersHorizontal } from 'lucide-react';
import { AppShell } from '@/components/layout';
import { Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { CumulativeSummary } from '@/features/performance/components/CumulativeSummary';
import { PerformanceMetrics } from '@/features/performance/components/PerformanceMetrics';
import { SubjectResultTable } from '@/features/performance/components/SubjectResultTable';
import type { SemesterPerformanceRouteData } from '@/features/performance/pages/semesterPerformanceLoader';
import { getGradingProfile } from '@/features/performance/services/gradingStorage';
import {
  calculateCumulativePerformance,
  calculateSemesterPerformance,
} from '@/features/performance/utils/performanceEngine';

export function SemesterPerformancePage() {
  const data = useLoaderData() as SemesterPerformanceRouteData | null;
  const navigate = useNavigate();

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
            icon={<ChartNoAxesColumnIncreasing className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const semester = data.semester;
  const profile = getGradingProfile();
  const semesterPerformance = calculateSemesterPerformance(
    semester.id,
    data.subjects,
    data.assessments,
    profile,
  );
  const cumulativePerformance = calculateCumulativePerformance(
    data.semesters,
    data.subjects,
    data.assessments,
    profile,
  );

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
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => navigate(`/semesters/${semester.id}/assessments`)}
                variant="outline"
              >
                Review assessments
              </Button>
              <Button onClick={() => navigate('/settings/grading')} variant="outline">
                <SlidersHorizontal aria-hidden="true" className="size-4" />
                Grading settings
              </Button>
            </div>
          }
          description={`${semester.academicYear} · Results are derived from this semester’s subjects, assessment marks, and grading profile.`}
          title="Academic performance"
        />

        {!profile && (
          <Card className="mt-6 border-warning/30 bg-warning-surface">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold text-ink">Set up your grading rules</h2>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                  ILMORA has no default university scale. Configure grade bands, pass thresholds,
                  and calculation precision to enable subject results and GPA calculations.
                </p>
              </div>
              <Button className="shrink-0" onClick={() => navigate('/settings/grading')}>
                <SlidersHorizontal aria-hidden="true" className="size-4" />
                Configure grading
              </Button>
            </div>
          </Card>
        )}

        <PerformanceMetrics performance={semesterPerformance} profile={profile} />
        {semesterPerformance.configurationIssues.length > 0 && profile && (
          <Card className="mt-5 border-warning/30 bg-warning-surface">
            <h2 className="font-semibold text-ink">Calculations are disabled</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              The saved profile has missing settings or incomplete grade band coverage. No subject
              grade, SGPA, or CGPA is finalized until the profile is complete.
            </p>
            <Button
              className="mt-4"
              onClick={() => navigate('/settings/grading')}
              variant="outline"
            >
              Review grading settings
            </Button>
          </Card>
        )}

        <section aria-label="Subject performance" className="mt-9">
          <PageHeader
            description="Results show eligible assessment counts, configured calculation method, grade, grade point, pass status, and credit treatment."
            title="Subject performance"
          />
          <SubjectResultTable
            profile={profile}
            results={semesterPerformance.subjects}
            semesterId={semester.id}
          />
        </section>

        <section aria-label="Cumulative performance" className="mt-9">
          <CumulativeSummary performance={cumulativePerformance} profile={profile} />
        </section>

        <p className="mt-5 text-xs leading-relaxed text-subtle">
          Assessment totals include every non-cancelled assessment linked to a subject. Scheduled
          assessments with entered marks participate; missing marks never count as zero. Weighted
          and total-marks methods are kept separate for each subject.
        </p>
      </div>
    </AppShell>
  );
}
