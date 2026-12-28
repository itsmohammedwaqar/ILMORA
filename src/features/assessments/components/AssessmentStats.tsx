import { Card } from '@/components/ui';
import type {
  AssessmentAnalytics,
  SubjectAssessmentSummary,
} from '@/features/assessments/utils/assessmentAnalytics';

interface AssessmentStatsProps {
  analytics: AssessmentAnalytics;
  subjects: SubjectAssessmentSummary[];
}

const metricItems: Array<{ key: keyof AssessmentAnalytics; label: string; tone: string }> = [
  { key: 'total', label: 'Total assessments', tone: 'text-ink' },
  { key: 'scheduled', label: 'Scheduled', tone: 'text-info' },
  { key: 'completed', label: 'Completed', tone: 'text-success' },
  { key: 'cancelled', label: 'Cancelled', tone: 'text-muted' },
  { key: 'resultsPending', label: 'Results pending', tone: 'text-warning' },
  { key: 'marksEntered', label: 'Marks entered', tone: 'text-accent' },
];

export function AssessmentStats({ analytics, subjects }: AssessmentStatsProps) {
  return (
    <div className="mt-7 space-y-4">
      <Card>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {metricItems.map((item) => (
            <div className="rounded-control bg-surface-muted px-4 py-3" key={item.key}>
              <p className="text-xs font-medium uppercase tracking-wide text-subtle">
                {item.label}
              </p>
              <p className={`mt-1 text-2xl font-semibold ${item.tone}`}>{analytics[item.key]}</p>
            </div>
          ))}
        </div>
      </Card>
      {subjects.length > 0 && (
        <Card header={<h2 className="font-semibold text-ink">Subject assessment summaries</h2>}>
          <ul className="divide-y divide-line">
            {subjects.map((subject) => (
              <li
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                key={subject.subjectId}
              >
                <span className="font-medium text-ink">{subject.subjectName}</span>
                <span className="text-sm text-muted">
                  {subject.total} total · {subject.completed} completed · {subject.resultsPending}{' '}
                  pending · {subject.marksEntered} with marks
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
