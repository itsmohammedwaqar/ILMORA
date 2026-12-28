import { BookOpen, Coins, Layers3 } from 'lucide-react';
import { Card } from '@/components/ui';
import type { SemesterSubjectStats } from '@/features/subjects/utils/subjectQueries';

interface SubjectStatsProps {
  stats: SemesterSubjectStats;
}

function formatCredits(value: number): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: 3 });
}

export function SubjectStats({ stats }: SubjectStatsProps) {
  return (
    <Card className="mt-6" contentClassName="p-4 sm:p-6">
      <dl className="grid gap-5 sm:grid-cols-3 sm:gap-6">
        <div className="flex items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-control bg-accent-soft text-accent">
            <BookOpen aria-hidden="true" className="size-4" />
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-subtle">Subjects</dt>
            <dd className="mt-0.5 text-xl font-semibold tracking-tight text-ink">
              {stats.totalSubjects}
            </dd>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-control bg-accent-soft text-accent">
            <Coins aria-hidden="true" className="size-4" />
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
              Semester credits
            </dt>
            <dd className="mt-0.5 text-xl font-semibold tracking-tight text-ink">
              {formatCredits(stats.totalCredits)}
            </dd>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-control bg-accent-soft text-accent">
            <Layers3 aria-hidden="true" className="size-4" />
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
              Course types in use
            </dt>
            <dd className="mt-0.5 text-xl font-semibold tracking-tight text-ink">
              {stats.courseTypesInUse}
            </dd>
          </div>
        </div>
      </dl>
    </Card>
  );
}
