import { TopicCard } from '@/features/syllabus/components/TopicCard';
import type { SyllabusTopic, SyllabusTopicStatus } from '@/features/syllabus/types/syllabusTopic';

interface TopicListProps {
  topics: SyllabusTopic[];
  onStatusChange: (topic: SyllabusTopic, status: SyllabusTopicStatus) => void;
  onEdit: (topic: SyllabusTopic) => void;
  onDelete: (topic: SyllabusTopic) => void;
  onMove: (topic: SyllabusTopic, direction: 'up' | 'down') => void;
}

export function TopicList({ topics, onStatusChange, onEdit, onDelete, onMove }: TopicListProps) {
  return (
    <ol aria-label="Topics" className="space-y-3">
      {topics.map((topic, index) => (
        <li key={topic.id}>
          <TopicCard
            count={topics.length}
            index={index}
            onDelete={onDelete}
            onEdit={onEdit}
            onMove={onMove}
            onStatusChange={onStatusChange}
            topic={topic}
          />
        </li>
      ))}
    </ol>
  );
}
