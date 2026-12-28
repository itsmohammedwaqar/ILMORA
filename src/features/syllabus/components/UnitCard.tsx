import { useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, PencilLine, Plus, Trash2 } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui';
import { SyllabusProgress } from '@/features/syllabus/components/SyllabusProgress';
import { TopicList } from '@/features/syllabus/components/TopicList';
import type { SyllabusTopic, SyllabusTopicStatus } from '@/features/syllabus/types/syllabusTopic';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';
import { calculateUnitSyllabusAnalytics } from '@/features/syllabus/utils/syllabusAnalytics';

interface UnitCardProps {
  unit: SyllabusUnit;
  topics: SyllabusTopic[];
  index: number;
  count: number;
  topicForm?: ReactNode;
  onAddTopic: () => void;
  onEdit: (unit: SyllabusUnit) => void;
  onDelete: (unit: SyllabusUnit) => void;
  onMove: (unit: SyllabusUnit, direction: 'up' | 'down') => void;
  onTopicStatusChange: (topic: SyllabusTopic, status: SyllabusTopicStatus) => void;
  onTopicEdit: (topic: SyllabusTopic) => void;
  onTopicDelete: (topic: SyllabusTopic) => void;
  onTopicMove: (topic: SyllabusTopic, direction: 'up' | 'down') => void;
}

export function UnitCard({
  unit,
  topics,
  index,
  count,
  topicForm,
  onAddTopic,
  onEdit,
  onDelete,
  onMove,
  onTopicStatusChange,
  onTopicEdit,
  onTopicDelete,
  onTopicMove,
}: UnitCardProps) {
  const [expanded, setExpanded] = useState(true);
  const analytics = calculateUnitSyllabusAnalytics(topics);
  const contentId = `unit-content-${unit.id}`;

  return (
    <Card
      className="min-w-0"
      header={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <button
            aria-controls={contentId}
            aria-expanded={expanded}
            className="flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-2 focus-visible:outline-focus"
            onClick={() => setExpanded((value) => !value)}
            type="button"
          >
            <ChevronDown
              aria-hidden="true"
              className={`mt-0.5 size-5 shrink-0 text-subtle transition-transform ${expanded ? '' : '-rotate-90'}`}
            />
            <span className="min-w-0">
              <span className="block break-words font-semibold text-ink">{unit.name}</span>
              <span className="mt-1 block text-sm text-muted">
                {analytics.topicCount} {analytics.topicCount === 1 ? 'topic' : 'topics'} ·{' '}
                {analytics.completedTopics} completed · {analytics.completionPercentage}%
              </span>
            </span>
          </button>
          <div
            aria-label={`Actions for ${unit.name}`}
            className="flex shrink-0 flex-wrap items-center gap-1"
          >
            <Button
              aria-label={`Move ${unit.name} up`}
              disabled={index === 0}
              onClick={() => onMove(unit, 'up')}
              variant="ghost"
            >
              <ArrowUp aria-hidden="true" className="size-4" />
            </Button>
            <Button
              aria-label={`Move ${unit.name} down`}
              disabled={index === count - 1}
              onClick={() => onMove(unit, 'down')}
              variant="ghost"
            >
              <ArrowDown aria-hidden="true" className="size-4" />
            </Button>
            <Button aria-label={`Edit ${unit.name}`} onClick={() => onEdit(unit)} variant="outline">
              <PencilLine aria-hidden="true" className="size-4" />
              <span className="sr-only sm:not-sr-only">Edit</span>
            </Button>
            <Button
              aria-label={`Delete ${unit.name}`}
              className="text-danger hover:bg-danger-surface"
              onClick={() => onDelete(unit)}
              variant="ghost"
            >
              <Trash2 aria-hidden="true" className="size-4" />
              <span className="sr-only sm:not-sr-only">Delete</span>
            </Button>
          </div>
        </div>
      }
    >
      <div aria-hidden={!expanded} className={expanded ? '' : 'hidden'} id={contentId}>
        <div className="space-y-5">
          {unit.description && (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">
              {unit.description}
            </p>
          )}
          {analytics.topicCount > 0 && (
            <SyllabusProgress label="Unit completion" value={analytics.completionPercentage} />
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-medium text-ink">Topics</h3>
            <Button onClick={onAddTopic} variant="outline">
              <Plus aria-hidden="true" className="size-4" />
              Add topic
            </Button>
          </div>
          {topicForm}
          {topics.length === 0 ? (
            <div className="rounded-card border border-dashed border-line-strong px-4 py-8">
              <EmptyState
                action={
                  <Button onClick={onAddTopic} variant="outline">
                    <Plus aria-hidden="true" className="size-4" />
                    Add first topic
                  </Button>
                }
                description="Add topics to build out this unit and track your progress."
                heading="No topics in this unit"
                icon={<Plus className="size-5" />}
              />
            </div>
          ) : (
            <TopicList
              onDelete={onTopicDelete}
              onEdit={onTopicEdit}
              onMove={onTopicMove}
              onStatusChange={onTopicStatusChange}
              topics={topics}
            />
          )}
        </div>
      </div>
    </Card>
  );
}
