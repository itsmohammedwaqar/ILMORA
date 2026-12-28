import { useState } from 'react';
import { ArrowLeft, BookOpen, Layers3, PencilLine, Plus } from 'lucide-react';
import { useLoaderData, useNavigate, useParams, useRevalidator } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { ComponentList } from '@/features/subject-components/components/ComponentList';
import { ComponentStats } from '@/features/subject-components/components/ComponentStats';
import { DeleteComponentDialog } from '@/features/subject-components/components/DeleteComponentDialog';
import {
  deleteSubjectComponent,
  moveSubjectComponent,
  setSubjectComponentStatus,
} from '@/features/subject-components/services/componentStorage';
import type {
  SubjectComponent,
  SubjectComponentStatus,
} from '@/features/subject-components/types/subjectComponent';
import type { SubjectComponentsRouteData } from '@/features/subject-components/pages/subjectComponentsLoader';
import { calculateComponentAnalytics } from '@/features/subject-components/utils/componentAnalytics';
import { TaskWorkspaceSection } from '@/features/tasks/components/TaskWorkspaceSection';
import { AssessmentWorkspaceSection } from '@/features/assessments/components/AssessmentWorkspaceSection';

export function SubjectWorkspacePage() {
  const data = useLoaderData() as SubjectComponentsRouteData | null;
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const { subjectId } = useParams();
  const [componentToDelete, setComponentToDelete] = useState<SubjectComponent | null>(null);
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
            icon={<BookOpen className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const subject = data.subjects.find((item) => item.id === subjectId);
  const semesterPath = `/semesters/${data.semester.id}`;
  const subjectPath = subject ? `${semesterPath}/subjects/${subject.id}` : semesterPath;

  if (!subject) {
    return (
      <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
        <div className="mx-auto w-full max-w-page">
          <EmptyState
            action={
              <Button onClick={() => navigate(semesterPath)} variant="outline">
                <ArrowLeft aria-hidden="true" className="size-4" />
                Back to subjects
              </Button>
            }
            description="This subject may have been removed from this browser. Return to the semester to choose another one."
            heading="Subject not found"
            icon={<BookOpen className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const routeData = data;
  const currentSubject = subject;
  const components = routeData.components;
  const courseType = routeData.courseTypes.find((item) => item.id === currentSubject.courseTypeId);
  const analytics = calculateComponentAnalytics(components);

  async function handleDeleteComponent() {
    if (!componentToDelete) return;
    try {
      const deleted = await deleteSubjectComponent(
        routeData.semester.id,
        currentSubject.id,
        componentToDelete.id,
      );
      setNotice(
        deleted
          ? `${componentToDelete.name} was deleted.`
          : 'This component could not be found. Refresh and try again.',
      );
      setComponentToDelete(null);
      revalidator.revalidate();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Component could not be deleted.');
      setComponentToDelete(null);
    }
  }

  function handleStatusChange(component: SubjectComponent, status: SubjectComponentStatus) {
    try {
      const updated = setSubjectComponentStatus(
        routeData.semester.id,
        currentSubject.id,
        component.id,
        status,
      );
      setNotice(
        updated ? `${component.name} status updated.` : 'This component could not be found.',
      );
      revalidator.revalidate();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Component status could not be updated.');
    }
  }

  function handleMove(component: SubjectComponent, direction: 'up' | 'down') {
    try {
      if (
        !moveSubjectComponent(routeData.semester.id, currentSubject.id, component.id, direction)
      ) {
        setNotice('This component could not be moved.');
      } else {
        setNotice('Component order updated.');
      }
      revalidator.revalidate();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Component order could not be updated.');
    }
  }

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-page">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
        >
          <Button className="-ml-3" onClick={() => navigate('/semesters')} variant="ghost">
            All semesters
          </Button>
          <span aria-hidden="true" className="text-subtle">
            /
          </span>
          <Button className="-ml-3" onClick={() => navigate(semesterPath)} variant="ghost">
            {data.semester.name}
          </Button>
        </nav>
        <PageHeader
          action={
            <Button onClick={() => navigate(`${subjectPath}/edit`)} variant="outline">
              <PencilLine aria-hidden="true" className="size-4" />
              Edit subject
            </Button>
          }
          description={`${data.semester.name} · ${data.semester.academicYear}`}
          title={subject.name}
        />

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.8fr)]">
          <Card header={<h2 className="font-semibold text-ink">Subject information</h2>}>
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                  Course type
                </dt>
                <dd className="mt-2">
                  <Badge variant={courseType ? 'neutral' : 'warning'}>
                    {courseType?.name ?? 'Unavailable course type'}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">Credits</dt>
                <dd className="mt-2 text-sm font-medium text-ink">{subject.credits}</dd>
              </div>
              {subject.subjectCode && (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                    Subject code
                  </dt>
                  <dd className="mt-2 text-sm font-medium text-ink">{subject.subjectCode}</dd>
                </div>
              )}
              {subject.description && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                    Description
                  </dt>
                  <dd className="mt-2 text-sm leading-relaxed text-muted">{subject.description}</dd>
                </div>
              )}
            </dl>
          </Card>

          <Card className="h-fit bg-surface-muted" contentClassName="p-6 sm:p-7">
            <div className="grid size-10 place-items-center rounded-control bg-accent-soft text-accent">
              <Layers3 aria-hidden="true" className="size-5" />
            </div>
            <h2 className="mt-5 text-lg font-semibold text-ink">Subject components</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Organize this subject into the academic areas that matter to you and track their
              progress.
            </p>
            <p className="mt-4 text-sm font-medium text-ink">
              {analytics.total} {analytics.total === 1 ? 'component' : 'components'}
            </p>
          </Card>
        </div>

        <ComponentStats stats={analytics} />

        <section aria-labelledby="subject-components-heading" className="mt-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2
                className="text-2xl font-semibold tracking-tight text-ink"
                id="subject-components-heading"
              >
                Components
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-muted">
                Break this subject into components and keep their status up to date.
              </p>
            </div>
            <div className="shrink-0 sm:pt-1">
              <Button onClick={() => navigate(`${subjectPath}/components/new`)}>
                <Plus aria-hidden="true" className="size-4" />
                Add component
              </Button>
            </div>
          </div>
          {notice && (
            <p aria-live="polite" className="mt-4 text-sm text-muted" role="status">
              {notice}
            </p>
          )}
          <div className="mt-6">
            {components.length === 0 ? (
              <Card contentClassName="px-5 py-10 sm:px-8 sm:py-12">
                <EmptyState
                  action={
                    <Button onClick={() => navigate(`${subjectPath}/components/new`)}>
                      <Plus aria-hidden="true" className="size-4" />
                      Add your first component
                    </Button>
                  }
                  description="Add components such as theory, laboratory, or other areas that make up this subject."
                  heading="No components yet"
                  icon={<Layers3 className="size-5" />}
                />
              </Card>
            ) : (
              <ComponentList
                components={components}
                onDelete={setComponentToDelete}
                onEdit={(component) => navigate(`${subjectPath}/components/${component.id}/edit`)}
                onMove={handleMove}
                onOpen={(component) => navigate(`${subjectPath}/components/${component.id}`)}
                onStatusChange={handleStatusChange}
              />
            )}
          </div>
        </section>
        <TaskWorkspaceSection
          components={components}
          semesterId={data.semester.id}
          subject={subject}
        />
        <AssessmentWorkspaceSection
          components={components}
          semesterId={data.semester.id}
          subject={subject}
        />
      </div>
      <DeleteComponentDialog
        component={componentToDelete}
        onCancel={() => setComponentToDelete(null)}
        onConfirm={handleDeleteComponent}
      />
    </AppShell>
  );
}
