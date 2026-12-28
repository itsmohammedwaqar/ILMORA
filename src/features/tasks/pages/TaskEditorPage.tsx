import { ArrowLeft, CheckSquare2 } from 'lucide-react';
import { useLoaderData, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { TaskForm } from '@/features/tasks/components/TaskForm';
import type { SemesterTasksRouteData } from '@/features/tasks/pages/semesterTasksLoader';
import { createAcademicTask, updateAcademicTask } from '@/features/tasks/services/taskStorage';
import type { AcademicTaskInput } from '@/features/tasks/types/academicTask';

export function TaskEditorPage() {
  const data = useLoaderData() as SemesterTasksRouteData | null;
  const navigate = useNavigate();
  const { semesterId = '', taskId } = useParams();
  const [searchParams] = useSearchParams();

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

  const task = taskId ? data.tasks.find((item) => item.id === taskId) : undefined;
  const isEditing = Boolean(taskId);
  const tasksPath = `/semesters/${semesterId}/tasks`;

  if (isEditing && !task) {
    return (
      <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
        <div className="mx-auto w-full max-w-page">
          <EmptyState
            action={
              <Button onClick={() => navigate(tasksPath)} variant="outline">
                <ArrowLeft aria-hidden="true" className="size-4" />
                Back to tasks
              </Button>
            }
            description="This task may have been removed. Return to the semester task list to choose another one."
            heading="Task not found"
            icon={<CheckSquare2 className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  function handleSubmit(input: AcademicTaskInput) {
    if (taskId) {
      if (!updateAcademicTask(semesterId, taskId, input))
        throw new Error('This task could not be found. Refresh and try again.');
    } else {
      createAcademicTask(semesterId, input);
    }
    const query = new URLSearchParams();
    if (input.subjectId) query.set('subjectId', input.subjectId);
    if (input.componentId) query.set('componentId', input.componentId);
    navigate(`${tasksPath}${query.size ? `?${query.toString()}` : ''}`);
  }

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <Button className="mb-6 -ml-3" onClick={() => navigate(tasksPath)} variant="ghost">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to tasks
        </Button>
        <PageHeader
          description={`${data.semester.name} · ${data.semester.academicYear}`}
          title={isEditing ? 'Edit task' : 'Create a task'}
        />
        <Card className="mt-8" contentClassName="p-5 sm:p-7">
          <TaskForm
            components={data.components}
            initialComponentId={searchParams.get('componentId') ?? undefined}
            initialSubjectId={searchParams.get('subjectId') ?? undefined}
            onCancel={() => navigate(tasksPath)}
            onSubmit={handleSubmit}
            submitLabel={isEditing ? 'Save changes' : 'Create task'}
            subjects={data.subjects}
            task={task}
            topics={data.topics}
            units={data.units}
          />
        </Card>
      </div>
    </AppShell>
  );
}
