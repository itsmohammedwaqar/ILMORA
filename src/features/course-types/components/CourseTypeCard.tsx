import { BookOpen, Coins, PencilLine, Trash2 } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import type { CourseType } from '@/features/course-types/types/courseType';

interface CourseTypeCardProps {
  courseType: CourseType;
  onEdit: (courseType: CourseType) => void;
  onDelete: (courseType: CourseType) => void;
}

export function CourseTypeCard({ courseType, onEdit, onDelete }: CourseTypeCardProps) {
  return (
    <Card className="flex h-full flex-col" contentClassName="flex flex-1 flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-control bg-accent-soft text-accent">
          <BookOpen aria-hidden="true" className="size-5" />
        </div>
        <Badge variant={courseType.isSystemDefault ? 'information' : 'neutral'}>
          {courseType.isSystemDefault ? 'System default' : 'Custom'}
        </Badge>
      </div>

      <div className="mt-5 flex-1">
        <h3 className="text-base font-semibold tracking-tight text-ink">{courseType.name}</h3>
        <p className="mt-1.5 min-h-10 text-sm leading-relaxed text-muted">
          {courseType.description || 'No description added.'}
        </p>

        <dl className="mt-5 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
          <div className="flex items-start gap-2">
            <Coins aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-subtle" />
            <div>
              <dt className="text-xs text-subtle">Credits</dt>
              <dd className="mt-0.5 text-sm font-medium text-ink">
                {courseType.creditApplicable ? 'Applicable' : 'Not applicable'}
              </dd>
            </div>
          </div>
          {courseType.defaultCredits !== undefined && (
            <div>
              <dt className="text-xs text-subtle">Default credits</dt>
              <dd className="mt-0.5 text-sm font-medium text-ink">{courseType.defaultCredits}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="mt-5 flex gap-2 border-t border-line pt-4">
        <Button className="flex-1" onClick={() => onEdit(courseType)} variant="outline">
          <PencilLine aria-hidden="true" className="size-4" />
          Edit
        </Button>
        {!courseType.isSystemDefault && (
          <Button
            aria-label={`Delete ${courseType.name}`}
            onClick={() => onDelete(courseType)}
            title="Delete course type"
            variant="ghost"
          >
            <Trash2 aria-hidden="true" className="size-4" />
          </Button>
        )}
      </div>
    </Card>
  );
}
