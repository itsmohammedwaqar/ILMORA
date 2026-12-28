import { ComponentCard } from '@/features/subject-components/components/ComponentCard';
import type {
  SubjectComponent,
  SubjectComponentStatus,
} from '@/features/subject-components/types/subjectComponent';

interface ComponentListProps {
  components: SubjectComponent[];
  onOpen: (component: SubjectComponent) => void;
  onEdit: (component: SubjectComponent) => void;
  onDelete: (component: SubjectComponent) => void;
  onStatusChange: (component: SubjectComponent, status: SubjectComponentStatus) => void;
  onMove: (component: SubjectComponent, direction: 'up' | 'down') => void;
}

export function ComponentList({
  components,
  onOpen,
  onEdit,
  onDelete,
  onStatusChange,
  onMove,
}: ComponentListProps) {
  return (
    <ol aria-label="Subject components" className="space-y-4">
      {components.map((component, index) => (
        <li key={component.id}>
          <ComponentCard
            component={component}
            count={components.length}
            index={index}
            onOpen={onOpen}
            onDelete={onDelete}
            onEdit={onEdit}
            onMove={onMove}
            onStatusChange={onStatusChange}
          />
        </li>
      ))}
    </ol>
  );
}
