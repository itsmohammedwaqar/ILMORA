import { ArrowDown, ArrowUp, PencilLine, Trash2 } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { TopicStatusBadge } from '@/features/syllabus/components/TopicStatusBadge';
import type { SyllabusTopic, SyllabusTopicStatus } from '@/features/syllabus/types/syllabusTopic';

interface TopicCardProps {
  topic: SyllabusTopic;
  index: number;
  count: number;
  onStatusChange: (topic: SyllabusTopic, status: SyllabusTopicStatus) => void;
  onEdit: (topic: SyllabusTopic) => void;
  onDelete: (topic: SyllabusTopic) => void;
  onMove: (topic: SyllabusTopic, direction: 'up' | 'down') => void;
}

const statuses: Array<{ value: SyllabusTopicStatus; label: string }> = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
];

export function TopicCard({
  topic,
  index,
  count,
  onStatusChange,
  onEdit,
  onDelete,
  onMove,
}: TopicCardProps) {
  return (
    <Card className="min-w-0" contentClassName="p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h4 className="break-words font-medium text-ink">{topic.name}</h4>
            <TopicStatusBadge status={topic.status} />
          </div>
          {topic.description && (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">
              {topic.description}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <label className="mr-2 flex items-center gap-2 text-sm text-muted">
            <span>Status</span>
            <select
              aria-label={`Status for ${topic.name}`}
              className="h-9 rounded-control border border-line-strong bg-surface px-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-focus"
              onChange={(event) => onStatusChange(topic, event.target.value as SyllabusTopicStatus)}
              value={topic.status}
            >
              {statuses.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </label>
          <Button
            aria-label={`Move ${topic.name} up`}
            disabled={index === 0}
            onClick={() => onMove(topic, 'up')}
            variant="ghost"
          >
            <ArrowUp aria-hidden="true" className="size-4" />
          </Button>
          <Button
            aria-label={`Move ${topic.name} down`}
            disabled={index === count - 1}
            onClick={() => onMove(topic, 'down')}
            variant="ghost"
          >
            <ArrowDown aria-hidden="true" className="size-4" />
          </Button>
          <Button aria-label={`Edit ${topic.name}`} onClick={() => onEdit(topic)} variant="outline">
            <PencilLine aria-hidden="true" className="size-4" />
            <span className="sr-only sm:not-sr-only">Edit</span>
          </Button>
          <Button
            aria-label={`Delete ${topic.name}`}
            className="text-danger hover:bg-danger-surface"
            onClick={() => onDelete(topic)}
            variant="ghost"
          >
            <Trash2 aria-hidden="true" className="size-4" />
            <span className="sr-only sm:not-sr-only">Delete</span>
          </Button>
        </div>
      </div>
    </Card>
  );
}
