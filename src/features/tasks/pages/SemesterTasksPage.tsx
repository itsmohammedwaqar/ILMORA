import { useState } from 'react';
import { ArrowLeft, CheckSquare2, Plus } from 'lucide-react';
import {
  useLoaderData,
  useNavigate,
  useParams,
  useRevalidator,
  useSearchParams,
} from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { DeleteTaskDialog } from '@/features/tasks/components/DeleteTaskDialog';
import { TaskFilters } from '@/features/tasks/components/TaskFilters';
import { TaskList } from '@/features/tasks/components/TaskList';
import { TaskStats } from '@/features/tasks/components/TaskStats';
import type { SemesterTasksRouteData } from '@/features/tasks/pages/semesterTasksLoader';
import { deleteAcademicTask, setAcademicTaskStatus } from '@/features/tasks/services/taskStorage';
import type { AcademicTask, AcademicTaskStatus } from '@/features/tasks/types/academicTask';
import {
  calculateSubjectTaskSummaries,
  calculateTaskAnalytics,
} from '@/features/tasks/utils/taskAnalytics';
import {
  defaultAcademicTaskFilters,
  filterAndSortAcademicTasks,
} from '@/features/tasks/utils/taskFiltering';

export function SemesterTasksPage() {
  const data = useLoaderData() as SemesterTasksRouteData | null;
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const { semesterId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    ...defaultAcademicTaskFilters(),
    subjectId: searchParams.get('subjectId') ?? 'all',
    componentId: searchParams.get('componentId') ?? 'all',
  }));
  const [tasks, setTasks] = useState<AcademicTask[]>(() => data?.tasks ?? []);
  const [taskToDelete, setTaskToDelete] = useState<AcademicTask | null>(null);
  const [notice, setNotice] = useState('');

  if (!data) {
    return (
      <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
        <div className="mx-auto w-full max-w-page">
          <EmptyState
            action={
              <Button onClick={() => navigate('/semesters')} variant="outline">
                <ArrowLeft aria-hidden="true" className="size-4" />
                Back to semesters
              </Button>
            }
            description="This semester may have been removed from this browser. Return to your workspace to choose another one."
            heading="Semester not found"
            icon={<CheckSquare2 className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const semester = data.semester;
  const tasksPath = `/semesters/${semester.id}/tasks`;
  const visibleTasks = filterAndSortAcademicTasks(tasks, filters);
  const analytics = calculateTaskAnalytics(tasks);
  const subjectSummaries = calculateSubjectTaskSummaries(tasks, data.subjects);

  function handleStatusChange(task: AcademicTask, status: AcademicTaskStatus) {
    try {
      const updated = setAcademicTaskStatus(semesterId, task.id, status);
      if (updated)
        setTasks((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Task status could not be updated.');
    }
  }

  function handleDeleteTask() {
    if (!taskToDelete) return;
    try {
      const deleted = deleteAcademicTask(semesterId, taskToDelete.id);
      setNotice(
        deleted
          ? `${taskToDelete.title} was deleted.`
          : 'This task could not be found. Refresh and try again.',
      );
      if (deleted) setTasks((current) => current.filter((task) => task.id !== taskToDelete.id));
      setTaskToDelete(null);
      revalidator.revalidate();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Task could not be deleted.');
      setTaskToDelete(null);
    }
  }

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-page">
        <Button
          className="mb-6 -ml-3"
          onClick={() => navigate(`/semesters/${semester.id}`)}
          variant="ghost"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {semester.name}
        </Button>
        <PageHeader
          action={
            <Button onClick={() => navigate(`${tasksPath}/new`)}>
              <Plus aria-hidden="true" className="size-4" />
              Add task
            </Button>
          }
          description={`${semester.academicYear} · Tasks, deadlines, and study work for this semester.`}
          title="Academic tasks"
        />
        <TaskStats analytics={analytics} subjects={subjectSummaries} />
        <Card className="mt-6" contentClassName="p-4 sm:p-5">
          <TaskFilters
            components={data.components}
            filters={filters}
            onChange={(updates) => setFilters((current) => ({ ...current, ...updates }))}
            onClear={() => setFilters(defaultAcademicTaskFilters())}
            subjects={data.subjects}
          />
        </Card>
        {notice && (
          <p aria-live="polite" className="mt-4 text-sm text-muted" role="status">
            {notice}
          </p>
        )}
        <section aria-label="Filtered academic tasks" className="mt-6">
          {visibleTasks.length > 0 ? (
            <TaskList
              components={data.components}
              onDelete={setTaskToDelete}
              onEdit={(task) => navigate(`${tasksPath}/${task.id}/edit`)}
              onStatusChange={handleStatusChange}
              subjects={data.subjects}
              tasks={visibleTasks}
              topics={data.topics}
              units={data.units}
            />
          ) : (
            <Card contentClassName="px-5 py-10 sm:px-8 sm:py-12">
              <EmptyState
                action={
                  tasks.length === 0 ? (
                    <Button onClick={() => navigate(`${tasksPath}/new`)}>
                      <Plus aria-hidden="true" className="size-4" />
                      Create your first task
                    </Button>
                  ) : undefined
                }
                description={
                  tasks.length === 0
                    ? 'Add a task to keep an assignment, study session, or deadline in view.'
                    : 'Try changing or clearing the selected filters to see other tasks.'
                }
                heading={tasks.length === 0 ? 'No tasks yet' : 'No matching tasks'}
                icon={<CheckSquare2 className="size-5" />}
              />
            </Card>
          )}
        </section>
      </div>
      <DeleteTaskDialog
        onCancel={() => setTaskToDelete(null)}
        onConfirm={handleDeleteTask}
        task={taskToDelete}
      />
    </AppShell>
  );
}
