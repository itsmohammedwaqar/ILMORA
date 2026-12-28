import { Card, ProgressBar } from '@/components/ui';
import type { SubjectComponentAnalytics } from '@/features/subject-components/utils/componentAnalytics';

interface ComponentStatsProps {
  stats: SubjectComponentAnalytics;
}

export function ComponentStats({ stats }: ComponentStatsProps) {
  const values = [
    { label: 'Total components', value: stats.total },
    { label: 'Completed', value: stats.completed },
    { label: 'In progress', value: stats.inProgress },
    { label: 'Not started', value: stats.notStarted },
  ];

  return (
    <section aria-label="Component completion overview" className="mt-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {values.map((item) => (
          <Card key={item.label} contentClassName="p-4 sm:p-5">
            <p className="text-sm text-muted">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{item.value}</p>
          </Card>
        ))}
      </div>
      {stats.total > 0 && (
        <Card className="mt-3" contentClassName="p-4 sm:p-5">
          <ProgressBar label="Overall completion" value={stats.completionPercentage} />
        </Card>
      )}
    </section>
  );
}
