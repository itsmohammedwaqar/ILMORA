import { Card } from '@/components/ui';
import { SyllabusProgress } from '@/features/syllabus/components/SyllabusProgress';
import type { SyllabusAnalytics } from '@/features/syllabus/utils/syllabusAnalytics';

interface SyllabusStatsProps {
  stats: SyllabusAnalytics;
}

export function SyllabusStats({ stats }: SyllabusStatsProps) {
  const values = [
    { label: 'Units', value: stats.totalUnits },
    { label: 'Topics', value: stats.topicCount },
    { label: 'Completed', value: stats.completedTopics },
    { label: 'In progress', value: stats.inProgressTopics },
    { label: 'Pending', value: stats.pendingTopics },
  ];

  return (
    <section aria-label="Syllabus progress" className="mt-6">
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        {values.map((item) => (
          <Card key={item.label} contentClassName="p-4 sm:p-5">
            <p className="text-sm text-muted">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{item.value}</p>
          </Card>
        ))}
      </div>
      <Card className="mt-3" contentClassName="p-4 sm:p-5">
        {stats.topicCount > 0 ? (
          <SyllabusProgress
            label="Overall syllabus completion"
            value={stats.completionPercentage}
          />
        ) : (
          <p className="text-sm text-muted">Add topics to start tracking syllabus completion.</p>
        )}
      </Card>
    </section>
  );
}
