import { ArrowDown, ArrowUp, BookOpen, Check, PencilLine, Trash2 } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { ComponentStatusBadge } from '@/features/subject-components/components/ComponentStatusBadge';
import type {
  SubjectComponent,
  SubjectComponentStatus,
} from '@/features/subject-components/types/subjectComponent';

interface ComponentCardProps {
  component: SubjectComponent;
  index: number;
  count: number;
  onOpen: (component: SubjectComponent) => void;
  onEdit: (component: SubjectComponent) => void;
  onDelete: (component: SubjectComponent) => void;
  onStatusChange: (component: SubjectComponent, status: SubjectComponentStatus) => void;
  onMove: (component: SubjectComponent, direction: 'up' | 'down') => void;
}

const statuses: SubjectComponentStatus[] = ['not_started', 'in_progress', 'completed'];
const statusLabels: Record<SubjectComponentStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};

export function ComponentCard({
  component,
  index,
  count,
  onOpen,
  onEdit,
  onDelete,
  onStatusChange,
  onMove,
}: ComponentCardProps) {
  return (
    <Card
      className="min-w-0"
      header={
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="break-words font-semibold text-ink">{component.name}</h3>
            {component.weightage !== undefined && (
              <p className="mt-1 text-sm text-muted">{component.weightage}% weightage</p>
            )}
          </div>
          <ComponentStatusBadge status={component.status} />
        </div>
      }
    >
      <div className="space-y-4">
        {component.description && (
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">
            {component.description}
          </p>
        )}
        {(component.importanceNotes || component.completionCriteria) && (
          <dl className="grid gap-4 sm:grid-cols-2">
            {component.importanceNotes && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                  Importance
                </dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted">
                  {component.importanceNotes}
                </dd>
              </div>
            )}
            {component.completionCriteria && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                  Completion criteria
                </dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted">
                  {component.completionCriteria}
                </dd>
              </div>
            )}
          </dl>
        )}

        <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-center gap-2 text-sm text-muted">
            <span>Status</span>
            <select
              aria-label={`Status for ${component.name}`}
              className="h-9 rounded-control border border-line-strong bg-surface px-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-focus"
              onChange={(event) =>
                onStatusChange(component, event.target.value as SubjectComponentStatus)
              }
              value={component.status}
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {statusLabels[status]}
                </option>
              ))}
            </select>
            {component.status === 'completed' && (
              <Check aria-hidden="true" className="size-4 text-success" />
            )}
          </label>

          <div className="flex flex-wrap items-center gap-1">
            <span
              className="mr-1 text-xs text-subtle"
              aria-label={`Position ${index + 1} of ${count}`}
            >
              {index + 1} / {count}
            </span>
            <Button
              aria-label={`Move ${component.name} up`}
              disabled={index === 0}
              onClick={() => onMove(component, 'up')}
              variant="ghost"
            >
              <ArrowUp aria-hidden="true" className="size-4" />
            </Button>
            <Button
              aria-label={`Move ${component.name} down`}
              disabled={index === count - 1}
              onClick={() => onMove(component, 'down')}
              variant="ghost"
            >
              <ArrowDown aria-hidden="true" className="size-4" />
            </Button>
            <Button onClick={() => onOpen(component)} variant="secondary">
              <BookOpen aria-hidden="true" className="size-4" />
              Open component workspace
            </Button>
            <Button onClick={() => onEdit(component)} variant="outline">
              <PencilLine aria-hidden="true" className="size-4" />
              <span className="sr-only sm:not-sr-only">Edit</span>
            </Button>
            <Button
              aria-label={`Delete ${component.name}`}
              className="text-danger hover:bg-danger-surface"
              onClick={() => onDelete(component)}
              variant="ghost"
            >
              <Trash2 aria-hidden="true" className="size-4" />
              <span className="sr-only sm:not-sr-only">Delete</span>
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
