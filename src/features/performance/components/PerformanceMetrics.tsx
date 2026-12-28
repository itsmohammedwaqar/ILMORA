import { Badge, Card } from '@/components/ui';
import type { BadgeVariant } from '@/components/ui';
import type { GradingProfile } from '@/features/performance/types/grading';
import type { SemesterPerformance } from '@/features/performance/utils/performanceEngine';
import { formatGpa } from '@/features/performance/utils/rounding';

interface PerformanceMetricsProps {
  performance: SemesterPerformance;
  profile: GradingProfile | undefined;
}

function getStatus(status: SemesterPerformance['status']): {
  label: string;
  variant: BadgeVariant;
} {
  switch (status) {
    case 'finalized':
      return { label: 'Finalized', variant: 'success' };
    case 'provisional':
      return { label: 'Provisional', variant: 'information' };
    case 'awaiting-results':
      return { label: 'Awaiting results', variant: 'warning' };
    case 'configuration-incomplete':
      return { label: 'Configuration incomplete', variant: 'warning' };
    case 'no-eligible-credits':
      return { label: 'No eligible credits', variant: 'neutral' };
  }
}

export function PerformanceMetrics({ performance, profile }: PerformanceMetricsProps) {
  const status = getStatus(performance.status);
  const metrics = [
    { label: 'Subjects', value: performance.totalSubjects },
    { label: 'Calculated results', value: performance.calculatedSubjects },
    { label: 'Awaiting results', value: performance.awaitingSubjects },
    { label: 'Passed', value: performance.passedSubjects },
    { label: 'Failed', value: performance.failedSubjects },
    { label: 'Eligible credits', value: performance.totalEligibleCredits },
  ];

  return (
    <div className="mt-7 space-y-4">
      <Card className="border-accent/20 bg-accent-soft/40">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-muted">Semester SGPA</p>
            <p className="mt-1 text-4xl font-semibold tracking-tight text-ink">
              {formatGpa(
                performance.sgpa,
                profile?.gpaDecimalPlaces,
                profile?.gpaDisplayMode,
                profile?.roundingMethod,
              )}
            </p>
          </div>
          <Badge variant={status.variant}>{status.label}</Badge>
        </div>
        <div className="mt-5 grid gap-4 border-t border-line/80 pt-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-subtle">
              Total eligible credits
            </p>
            <p className="mt-1 text-lg font-semibold text-ink">
              {performance.totalEligibleCredits}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-subtle">
              Earned grade points
            </p>
            <p className="mt-1 text-lg font-semibold text-ink">
              {performance.earnedGradePoints.toString()}
            </p>
          </div>
        </div>
        {performance.status === 'provisional' && (
          <p className="mt-4 rounded-control bg-surface px-4 py-3 text-sm leading-relaxed text-muted">
            Provisional SGPA uses completed, eligible subjects only. Pending subjects excluded from
            this value: {performance.excludedIncompleteSubjects.join(', ')}.
          </p>
        )}
        {performance.status === 'awaiting-results' && (
          <p className="mt-4 rounded-control bg-warning-surface px-4 py-3 text-sm leading-relaxed text-warning">
            No completed eligible subject results are available yet. Missing marks and assessments
            are not treated as zero.
          </p>
        )}
        {performance.status === 'no-eligible-credits' && (
          <p className="mt-4 rounded-control bg-surface px-4 py-3 text-sm leading-relaxed text-muted">
            SGPA cannot be calculated because there are no eligible credits to use as the
            denominator.
          </p>
        )}
      </Card>
      <Card>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map((metric) => (
            <div className="rounded-control bg-surface-muted px-4 py-3" key={metric.label}>
              <p className="text-xs font-medium uppercase tracking-wide text-subtle">
                {metric.label}
              </p>
              <p className="mt-1 text-2xl font-semibold text-ink">{metric.value}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
