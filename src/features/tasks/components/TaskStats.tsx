import { Card, ProgressBar } from '@/components/ui';
import type { SubjectTaskSummary } from '@/features/tasks/utils/taskAnalytics';
import type { AcademicTaskAnalytics } from '@/features/tasks/utils/taskAnalytics';

interface TaskStatsProps {
  analytics: AcademicTaskAnalytics;
  subjects: SubjectTaskSummary[];
}

const summaryItems: Array<{ key: keyof AcademicTaskAnalytics; label: string; tone: string }> = [
  { key: 'total', label: 'Total tasks', tone: 'text-ink' },
  { key: 'pending', label: 'Pending', tone: 'text-muted' },
  { key: 'inProgress', label: 'In progress', tone: 'text-info' },
  { key: 'completed', label: 'Completed', tone: 'text-success' },
  { key: 'overdue', label: 'Overdue', tone: 'text-danger' },
  { key: 'dueToday', label: 'Due today', tone: 'text-warning' },
  { key: 'upcoming', label: 'Upcoming', tone: 'text-accent' },
];

export function TaskStats({ analytics, subjects }: TaskStatsProps) {
  return (
    <div className="mt-7 space-y-4">
      <Card>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryItems.map((item) => (
            <div className="rounded-control bg-surface-muted px-4 py-3" key={item.key}>
              <p className="text-xs font-medium uppercase tracking-wide text-subtle">
                {item.label}
              </p>
              <p className={`mt-1 text-2xl font-semibold ${item.tone}`}>{analytics[item.key]}</p>
            </div>
          ))}
        </div>
        <ProgressBar
          className="mt-6"
          label="Task completion"
          value={analytics.completionPercentage}
        />
      </Card>
      {subjects.length > 0 && (
        <Card header={<h2 className="font-semibold text-ink">Subject task summaries</h2>}>
          <ul className="divide-y divide-line">
            {subjects.map((subject) => (
              <li
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                key={subject.subjectId}
              >
                <span className="font-medium text-ink">{subject.subjectName}</span>
                <span className="text-sm text-muted">
                  {subject.total} total · {subject.pending} pending · {subject.inProgress} in
                  progress · {subject.completed} completed · {subject.overdue} overdue
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
