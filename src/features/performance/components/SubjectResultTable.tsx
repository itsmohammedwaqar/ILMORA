import { Link } from 'react-router-dom';
import { Badge, Card } from '@/components/ui';
import type { GradingProfile } from '@/features/performance/types/grading';
import type { SubjectPerformanceResult } from '@/features/performance/utils/performanceEngine';
import { formatGradePoint, formatPercentage } from '@/features/performance/utils/rounding';

interface SubjectResultTableProps {
  semesterId: string;
  results: SubjectPerformanceResult[];
  profile: GradingProfile | undefined;
}

function getResultBadge(result: SubjectPerformanceResult) {
  if (result.calculationStatus === 'calculated') {
    return result.outcome === 'passed'
      ? { label: 'Passed', variant: 'success' as const }
      : { label: 'Failed', variant: 'danger' as const };
  }
  switch (result.calculationStatus) {
    case 'awaiting-assessments':
      return { label: 'Awaiting assessments', variant: 'neutral' as const };
    case 'awaiting-marks':
      return { label: 'Awaiting marks', variant: 'warning' as const };
    case 'incomplete-grading-configuration':
      return { label: 'Incomplete configuration', variant: 'warning' as const };
    case 'invalid-assessment-data':
      return { label: 'Check assessment data', variant: 'danger' as const };
  }
}

function methodLabel(method: SubjectPerformanceResult['calculationMethod']): string {
  if (method === 'weighted') return 'Weighted';
  if (method === 'total_marks') return 'Total marks';
  return 'Not set';
}

export function SubjectResultTable({ semesterId, results, profile }: SubjectResultTableProps) {
  if (results.length === 0) {
    return (
      <Card>
        <p className="text-sm text-muted">
          Add subjects to this semester to see their results here.
        </p>
      </Card>
    );
  }

  return (
    <Card className="mt-5" contentClassName="p-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] border-collapse text-left text-sm">
          <caption className="sr-only">Subject results and SGPA eligibility</caption>
          <thead className="bg-surface-muted text-xs uppercase tracking-wide text-subtle">
            <tr>
              <th className="px-5 py-3 font-medium">Subject</th>
              <th className="px-4 py-3 font-medium">Credits</th>
              <th className="px-4 py-3 font-medium">Method</th>
              <th className="px-4 py-3 font-medium">Percentage</th>
              <th className="px-4 py-3 font-medium">Grade</th>
              <th className="px-4 py-3 font-medium">Grade point</th>
              <th className="px-5 py-3 font-medium">Result</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {results.map((result) => {
              const badge = getResultBadge(result);
              const assessmentLink = `/semesters/${semesterId}/assessments?subjectId=${encodeURIComponent(result.subjectId)}`;
              return (
                <tr key={result.subjectId}>
                  <td className="px-5 py-4 align-top">
                    <Link
                      className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:text-accent"
                      to={assessmentLink}
                    >
                      {result.subjectName}
                    </Link>
                    <p className="mt-1 text-xs text-muted">
                      {result.eligibleAssessmentCount} eligible · {result.completedAssessmentCount}{' '}
                      completed · {result.pendingResultCount} pending marks
                    </p>
                    {!result.includedInSgpa && (
                      <p className="mt-1 text-xs text-subtle">
                        Excluded from SGPA by the non-credit rule
                      </p>
                    )}
                    {result.reasons.map((reason) => (
                      <p
                        className="mt-1 max-w-lg text-xs leading-relaxed text-warning"
                        key={reason}
                      >
                        {reason}
                      </p>
                    ))}
                  </td>
                  <td className="px-4 py-4 align-top">{result.credits}</td>
                  <td className="px-4 py-4 align-top">{methodLabel(result.calculationMethod)}</td>
                  <td className="px-4 py-4 align-top">
                    {formatPercentage(result.percentage, profile?.percentageDecimalPlaces)}
                  </td>
                  <td className="px-4 py-4 align-top">{result.letterGrade ?? '—'}</td>
                  <td className="px-4 py-4 align-top">{formatGradePoint(result.gradePoint)}</td>
                  <td className="px-5 py-4 align-top">
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
