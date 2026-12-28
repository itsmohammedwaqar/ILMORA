import type { ReactNode } from 'react';
import { UnitCard } from '@/features/syllabus/components/UnitCard';
import type { SyllabusTopic, SyllabusTopicStatus } from '@/features/syllabus/types/syllabusTopic';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';

interface UnitListProps {
  units: SyllabusUnit[];
  topics: SyllabusTopic[];
  topicFormUnitId?: string;
  topicForm?: ReactNode;
  onAddTopic: (unit: SyllabusUnit) => void;
  onEditUnit: (unit: SyllabusUnit) => void;
  onDeleteUnit: (unit: SyllabusUnit) => void;
  onMoveUnit: (unit: SyllabusUnit, direction: 'up' | 'down') => void;
  onTopicStatusChange: (topic: SyllabusTopic, status: SyllabusTopicStatus) => void;
  onEditTopic: (topic: SyllabusTopic) => void;
  onDeleteTopic: (topic: SyllabusTopic) => void;
  onMoveTopic: (topic: SyllabusTopic, direction: 'up' | 'down') => void;
}

export function UnitList({
  units,
  topics,
  topicFormUnitId,
  topicForm,
  onAddTopic,
  onEditUnit,
  onDeleteUnit,
  onMoveUnit,
  onTopicStatusChange,
  onEditTopic,
  onDeleteTopic,
  onMoveTopic,
}: UnitListProps) {
  return (
    <ol aria-label="Syllabus units" className="space-y-4">
      {units.map((unit, index) => (
        <li key={unit.id}>
          <UnitCard
            count={units.length}
            index={index}
            onAddTopic={() => onAddTopic(unit)}
            onDelete={onDeleteUnit}
            onEdit={onEditUnit}
            onMove={onMoveUnit}
            onTopicDelete={onDeleteTopic}
            onTopicEdit={onEditTopic}
            onTopicMove={onMoveTopic}
            onTopicStatusChange={onTopicStatusChange}
            topicForm={topicFormUnitId === unit.id ? topicForm : undefined}
            topics={topics.filter((topic) => topic.unitId === unit.id)}
            unit={unit}
          />
        </li>
      ))}
    </ol>
  );
}
