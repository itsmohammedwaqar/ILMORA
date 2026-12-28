import { useState } from 'react';
import { ArrowUpRight, CheckSquare2, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, EmptyState } from '@/components/ui';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import type { Subject } from '@/features/subjects/types/subject';
import { TaskList } from '@/features/tasks/components/TaskList';
import {
  getAcademicTasksForSubject,
  setAcademicTaskStatus,
} from '@/features/tasks/services/taskStorage';
import type { AcademicTask } from '@/features/tasks/types/academicTask';

interface TaskWorkspaceSectionProps {
  semesterId: string;
  subject: Subject;
  components: SubjectComponent[];
  componentId?: string;
}

export function TaskWorkspaceSection({
  semesterId,
  subject,
  components,
  componentId,
}: TaskWorkspaceSectionProps) {
  const navigate = useNavigate();
  const semesterPath = `/semesters/${semesterId}`;
  const tasksPath = `${semesterPath}/tasks?subjectId=${encodeURIComponent(subject.id)}${componentId ? `&componentId=${encodeURIComponent(componentId)}` : ''}`;
  const [tasks, setTasks] = useState<AcademicTask[]>(() =>
    getAcademicTasksForSubject(semesterId, subject.id),
  );
  const [notice, setNotice] = useState('');
  const visibleTasks = tasks
    .filter((task) => !componentId || task.componentId === componentId)
    .slice(0, 3);

  function handleStatusChange(task: AcademicTask, status: AcademicTask['status']) {
    try {
      setAcademicTaskStatus(semesterId, task.id, status);
      setTasks(getAcademicTasksForSubject(semesterId, subject.id));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Task status could not be updated.');
    }
  }

  return (
    <section aria-labelledby="academic-tasks-heading" className="mt-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2
            className="text-2xl font-semibold tracking-tight text-ink"
            id="academic-tasks-heading"
          >
            Academic tasks
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Keep assignments, study sessions, and deadlines connected to this subject.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() =>
              navigate(
                `${semesterPath}/tasks/new?subjectId=${encodeURIComponent(subject.id)}${componentId ? `&componentId=${encodeURIComponent(componentId)}` : ''}`,
              )
            }
          >
            <Plus aria-hidden="true" className="size-4" />
            Add task
          </Button>
          <Button onClick={() => navigate(tasksPath)} variant="outline">
            <ArrowUpRight aria-hidden="true" className="size-4" />
            View all tasks
          </Button>
        </div>
      </div>
      {notice && (
        <p aria-live="polite" className="mt-4 text-sm text-muted" role="status">
          {notice}
        </p>
      )}
      <div className="mt-5">
        {visibleTasks.length > 0 ? (
          <TaskList
            components={components}
            onEdit={(task) => navigate(`${semesterPath}/tasks/${task.id}/edit`)}
            onStatusChange={handleStatusChange}
            subjects={[subject]}
            tasks={visibleTasks}
            topics={[]}
            units={[]}
          />
        ) : (
          <Card>
            <EmptyState
              action={
                <Button
                  onClick={() =>
                    navigate(
                      `${semesterPath}/tasks/new?subjectId=${encodeURIComponent(subject.id)}${componentId ? `&componentId=${encodeURIComponent(componentId)}` : ''}`,
                    )
                  }
                >
                  <Plus aria-hidden="true" className="size-4" />
                  Add a task
                </Button>
              }
              description="Tasks created for this subject will appear here."
              heading="No tasks yet"
              icon={<CheckSquare2 className="size-5" />}
            />
          </Card>
        )}
      </div>
    </section>
  );
}
