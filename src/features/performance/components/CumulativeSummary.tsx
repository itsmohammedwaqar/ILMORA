import { Badge, Card } from '@/components/ui';
import type { GradingProfile } from '@/features/performance/types/grading';
import type { CumulativePerformance } from '@/features/performance/utils/performanceEngine';
import { formatGpa } from '@/features/performance/utils/rounding';

interface CumulativeSummaryProps {
  performance: CumulativePerformance;
  profile: GradingProfile | undefined;
}

function statusLabel(status: CumulativePerformance['status']): string {
  switch (status) {
    case 'finalized':
      return 'Finalized';
    case 'provisional':
      return 'Provisional';
    case 'awaiting-semesters':
      return 'Awaiting finalized semesters';
    case 'configuration-incomplete':
      return 'Configuration incomplete';
  }
}

export function CumulativeSummary({ performance, profile }: CumulativeSummaryProps) {
  const includedCount = performance.semesters.filter(
    (semester) => semester.status === 'included',
  ).length;
  const variant =
    performance.status === 'finalized'
      ? 'success'
      : performance.status === 'provisional'
        ? 'information'
        : 'warning';

  return (
    <Card
      className="mt-5"
      header={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-ink">Cumulative performance</h2>
            <p className="mt-1 text-sm text-muted">
              Only finalized semester results contribute to CGPA.
            </p>
          </div>
          <Badge variant={variant}>{statusLabel(performance.status)}</Badge>
        </div>
      }
    >
      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-subtle">CGPA</p>
          <p className="mt-1 text-3xl font-semibold text-ink">
            {formatGpa(
              performance.cgpa,
              profile?.gpaDecimalPlaces,
              profile?.gpaDisplayMode,
              profile?.roundingMethod,
            )}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-subtle">
            Included credits
          </p>
          <p className="mt-1 text-lg font-semibold text-ink">{performance.totalEligibleCredits}</p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-subtle">
            Earned grade points
          </p>
          <p className="mt-1 text-lg font-semibold text-ink">
            {performance.totalEarnedGradePoints.toString()}
          </p>
        </div>
      </div>
      {includedCount === 1 && (
        <p className="mt-4 text-sm text-muted">
          Based on the one semester with a finalized result. No historical semester result is
          available yet.
        </p>
      )}
      {performance.status === 'provisional' && (
        <p className="mt-4 rounded-control bg-info-surface px-4 py-3 text-sm leading-relaxed text-info">
          This CGPA uses the finalized semesters listed below. Incomplete semesters are excluded and
          will be included after their results are finalized.
        </p>
      )}
      <div className="mt-5 overflow-x-auto border-t border-line pt-4">
        <table className="w-full min-w-[520px] text-left text-sm">
          <caption className="sr-only">
            Semesters included in or excluded from cumulative performance
          </caption>
          <thead className="text-xs uppercase tracking-wide text-subtle">
            <tr>
              <th className="py-2 pr-4 font-medium">Semester</th>
              <th className="py-2 pr-4 font-medium">Credits</th>
              <th className="py-2 pr-4 font-medium">SGPA</th>
              <th className="py-2 font-medium">In CGPA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {performance.semesters.map((semester) => (
              <tr key={semester.semesterId}>
                <td className="py-3 pr-4">
                  <span className="font-medium text-ink">{semester.semesterName}</span>
                  <span className="ml-2 text-xs text-muted">{semester.academicYear}</span>
                  {semester.explanation && (
                    <p className="mt-1 text-xs text-muted">{semester.explanation}</p>
                  )}
                </td>
                <td className="py-3 pr-4">{semester.credits}</td>
                <td className="py-3 pr-4">
                  {formatGpa(
                    semester.sgpa,
                    profile?.gpaDecimalPlaces,
                    profile?.gpaDisplayMode,
                    profile?.roundingMethod,
                  )}
                </td>
                <td className="py-3">
                  <Badge variant={semester.status === 'included' ? 'success' : 'neutral'}>
                    {semester.status === 'included' ? 'Included' : 'Excluded'}
                  </Badge>
                </td>
              </tr>
            ))}
            {performance.semesters.length === 0 && (
              <tr>
                <td className="py-3 text-muted" colSpan={4}>
                  No semester records are available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
