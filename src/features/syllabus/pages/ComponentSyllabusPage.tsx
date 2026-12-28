import { useState } from 'react';
import { ArrowLeft, BookOpen, Layers3, PencilLine, Plus } from 'lucide-react';
import { useLoaderData, useNavigate, useRevalidator } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { DeleteComponentDialog } from '@/features/subject-components/components/DeleteComponentDialog';
import { deleteSubjectComponent } from '@/features/subject-components/services/componentStorage';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import { DeleteTopicDialog } from '@/features/syllabus/components/DeleteTopicDialog';
import { DeleteUnitDialog } from '@/features/syllabus/components/DeleteUnitDialog';
import { SyllabusStats } from '@/features/syllabus/components/SyllabusStats';
import { TopicForm } from '@/features/syllabus/components/TopicForm';
import { UnitForm } from '@/features/syllabus/components/UnitForm';
import { UnitList } from '@/features/syllabus/components/UnitList';
import {
  createSyllabusUnit,
  deleteSyllabusUnit,
  moveSyllabusUnit,
  updateSyllabusUnit,
} from '@/features/syllabus/services/unitStorage';
import {
  createSyllabusTopic,
  deleteSyllabusTopic,
  moveSyllabusTopic,
  setSyllabusTopicStatus,
  updateSyllabusTopic,
} from '@/features/syllabus/services/topicStorage';
import type {
  SyllabusTopic,
  SyllabusTopicInput,
  SyllabusTopicStatus,
} from '@/features/syllabus/types/syllabusTopic';
import type { SyllabusUnit, SyllabusUnitInput } from '@/features/syllabus/types/syllabusUnit';
import type { ComponentSyllabusRouteData } from '@/features/syllabus/pages/componentSyllabusLoader';
import { calculateSyllabusAnalytics } from '@/features/syllabus/utils/syllabusAnalytics';
import { ResourceLibrary } from '@/features/resources/components/ResourceLibrary';
import { TaskWorkspaceSection } from '@/features/tasks/components/TaskWorkspaceSection';
import { AssessmentWorkspaceSection } from '@/features/assessments/components/AssessmentWorkspaceSection';

interface UnitFormState {
  unit?: SyllabusUnit;
}

interface TopicFormState {
  unitId: string;
  topic?: SyllabusTopic;
}

export function ComponentSyllabusPage() {
  const data = useLoaderData() as ComponentSyllabusRouteData | null;
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [unitForm, setUnitForm] = useState<UnitFormState | null>(null);
  const [topicForm, setTopicForm] = useState<TopicFormState | null>(null);
  const [unitToDelete, setUnitToDelete] = useState<SyllabusUnit | null>(null);
  const [topicToDelete, setTopicToDelete] = useState<SyllabusTopic | null>(null);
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
            description="This subject component may have been removed. Return to the semester workspace to choose another one."
            heading="Component not found"
            icon={<Layers3 className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const routeData = data;
  const component = routeData.component;
  const subject = routeData.subjects.find((item) => item.id === component.subjectId);
  if (!subject) {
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
            description="The subject for this component is no longer available. Return to your semester workspace."
            heading="Subject not found"
            icon={<BookOpen className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const currentSubject = subject;
  const subjectPath = `/semesters/${routeData.semester.id}/subjects/${currentSubject.id}`;
  const componentPath = `${subjectPath}/components/${component.id}`;
  const courseType = routeData.courseTypes.find((item) => item.id === currentSubject.courseTypeId);
  const analytics = calculateSyllabusAnalytics(routeData.units, routeData.topics);

  function handleUnitSubmit(input: SyllabusUnitInput) {
    if (unitForm?.unit) {
      const updated = updateSyllabusUnit(
        routeData.semester.id,
        currentSubject.id,
        component.id,
        unitForm.unit.id,
        input,
      );
      if (!updated) throw new Error('This unit could not be found. Refresh and try again.');
      setNotice(`${updated.name} was updated.`);
    } else {
      const created = createSyllabusUnit(
        routeData.semester.id,
        currentSubject.id,
        component.id,
        input,
      );
      setNotice(`${created.name} was added.`);
    }
    setUnitForm(null);
    revalidator.revalidate();
  }

  function handleTopicSubmit(input: SyllabusTopicInput) {
    if (!topicForm) return;
    if (topicForm.topic) {
      const updated = updateSyllabusTopic(
        routeData.semester.id,
        currentSubject.id,
        component.id,
        topicForm.unitId,
        topicForm.topic.id,
        input,
      );
      if (!updated) throw new Error('This topic could not be found. Refresh and try again.');
      setNotice(`${updated.name} was updated.`);
    } else {
      const created = createSyllabusTopic(
        routeData.semester.id,
        currentSubject.id,
        component.id,
        topicForm.unitId,
        input,
      );
      setNotice(`${created.name} was added.`);
    }
    setTopicForm(null);
    revalidator.revalidate();
  }

  function handleDeleteUnit() {
    if (!unitToDelete) return;
    try {
      const deleted = deleteSyllabusUnit(
        routeData.semester.id,
        currentSubject.id,
        component.id,
        unitToDelete.id,
      );
      setNotice(
        deleted
          ? `${unitToDelete.name} and its topics were deleted.`
          : 'This unit could not be found.',
      );
      setUnitToDelete(null);
      setTopicForm(null);
      revalidator.revalidate();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unit could not be deleted.');
      setUnitToDelete(null);
    }
  }

  function handleDeleteTopic() {
    if (!topicToDelete) return;
    try {
      const deleted = deleteSyllabusTopic(
        routeData.semester.id,
        currentSubject.id,
        component.id,
        topicToDelete.unitId,
        topicToDelete.id,
      );
      setNotice(deleted ? `${topicToDelete.name} was deleted.` : 'This topic could not be found.');
      setTopicToDelete(null);
      revalidator.revalidate();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Topic could not be deleted.');
      setTopicToDelete(null);
    }
  }

  async function handleDeleteComponent() {
    if (!componentToDelete) return;
    try {
      const deleted = await deleteSubjectComponent(
        routeData.semester.id,
        currentSubject.id,
        componentToDelete.id,
      );
      setComponentToDelete(null);
      if (deleted) navigate(subjectPath);
      else setNotice('This component could not be found.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Component could not be deleted.');
      setComponentToDelete(null);
    }
  }

  function handleUnitMove(unit: SyllabusUnit, direction: 'up' | 'down') {
    try {
      const moved = moveSyllabusUnit(
        routeData.semester.id,
        currentSubject.id,
        component.id,
        unit.id,
        direction,
      );
      setNotice(moved ? 'Unit order updated.' : 'This unit could not be moved.');
      revalidator.revalidate();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unit order could not be updated.');
    }
  }

  function handleTopicStatusChange(topic: SyllabusTopic, status: SyllabusTopicStatus) {
    try {
      const updated = setSyllabusTopicStatus(
        routeData.semester.id,
        currentSubject.id,
        component.id,
        topic.unitId,
        topic.id,
        status,
      );
      setNotice(updated ? `${topic.name} status updated.` : 'This topic could not be found.');
      revalidator.revalidate();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Topic status could not be updated.');
    }
  }

  function handleTopicMove(topic: SyllabusTopic, direction: 'up' | 'down') {
    try {
      const moved = moveSyllabusTopic(
        routeData.semester.id,
        currentSubject.id,
        component.id,
        topic.unitId,
        topic.id,
        direction,
      );
      setNotice(moved ? 'Topic order updated.' : 'This topic could not be moved.');
      revalidator.revalidate();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Topic order could not be updated.');
    }
  }

  const activeTopicForm = topicForm ? (
    <Card
      className="border-accent/30"
      header={
        <h4 className="text-sm font-semibold text-ink">
          {topicForm.topic ? 'Edit topic' : 'Add topic'}
        </h4>
      }
      contentClassName="p-4 sm:p-5"
    >
      <TopicForm
        key={topicForm.topic?.id ?? `new-topic-${topicForm.unitId}`}
        existingTopics={routeData.topics.filter((topic) => topic.unitId === topicForm.unitId)}
        onCancel={() => setTopicForm(null)}
        onSubmit={handleTopicSubmit}
        submitLabel={topicForm.topic ? 'Save topic' : 'Add topic'}
        topic={topicForm.topic}
      />
    </Card>
  ) : undefined;

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-page">
        <Button className="mb-6 -ml-3" onClick={() => navigate(subjectPath)} variant="ghost">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to {currentSubject.name}
        </Button>
        <PageHeader
          action={
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setComponentToDelete(component)} variant="outline">
                Delete component
              </Button>
              <Button onClick={() => navigate(`${componentPath}/edit`)} variant="outline">
                <PencilLine aria-hidden="true" className="size-4" />
                Edit component
              </Button>
            </div>
          }
          description={`${routeData.semester.name} · ${currentSubject.name}${courseType ? ` · ${courseType.name}` : ''}`}
          title={component.name}
        />

        <Card
          className="mt-7"
          header={<h2 className="font-semibold text-ink">Component details</h2>}
        >
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-subtle">Subject</dt>
              <dd className="mt-2 text-sm font-medium text-ink">{currentSubject.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-subtle">Status</dt>
              <dd className="mt-2">
                <Badge
                  variant={
                    component.status === 'completed'
                      ? 'success'
                      : component.status === 'in_progress'
                        ? 'information'
                        : 'neutral'
                  }
                >
                  {component.status === 'completed'
                    ? 'Completed'
                    : component.status === 'in_progress'
                      ? 'In progress'
                      : 'Not started'}
                </Badge>
              </dd>
            </div>
            {component.weightage !== undefined && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                  Weightage
                </dt>
                <dd className="mt-2 text-sm font-medium text-ink">{component.weightage}%</dd>
              </div>
            )}
            {component.description && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                  Description
                </dt>
                <dd className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">
                  {component.description}
                </dd>
              </div>
            )}
            {component.importanceNotes && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                  Importance notes
                </dt>
                <dd className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">
                  {component.importanceNotes}
                </dd>
              </div>
            )}
            {component.completionCriteria && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                  Completion criteria
                </dt>
                <dd className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">
                  {component.completionCriteria}
                </dd>
              </div>
            )}
          </dl>
        </Card>

        <SyllabusStats stats={analytics} />

        <section aria-labelledby="syllabus-heading" className="mt-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-ink" id="syllabus-heading">
                Syllabus
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-muted">
                Organize this component into units and track topic completion.
              </p>
            </div>
            <Button onClick={() => setUnitForm({})}>
              <Plus aria-hidden="true" className="size-4" />
              Add unit
            </Button>
          </div>

          {notice && (
            <p aria-live="polite" className="mt-4 text-sm text-muted" role="status">
              {notice}
            </p>
          )}

          {unitForm && (
            <Card
              className="mt-6"
              header={
                <h3 className="font-semibold text-ink">
                  {unitForm.unit ? 'Edit unit' : 'Add unit'}
                </h3>
              }
            >
              <UnitForm
                existingUnits={routeData.units}
                key={unitForm.unit?.id ?? 'new-unit'}
                onCancel={() => setUnitForm(null)}
                onSubmit={handleUnitSubmit}
                submitLabel={unitForm.unit ? 'Save changes' : 'Create unit'}
                unit={unitForm.unit}
              />
            </Card>
          )}

          <div className="mt-6">
            {routeData.units.length === 0 ? (
              <Card contentClassName="px-5 py-10 sm:px-8 sm:py-12">
                <EmptyState
                  action={
                    <Button onClick={() => setUnitForm({})}>
                      <Plus aria-hidden="true" className="size-4" />
                      Create first unit
                    </Button>
                  }
                  description="Start this component syllabus by creating a unit. You can add, order, and track topics within each unit."
                  heading="No units in this syllabus"
                  icon={<Layers3 className="size-5" />}
                />
              </Card>
            ) : (
              <UnitList
                onAddTopic={(unit) => setTopicForm({ unitId: unit.id })}
                onDeleteTopic={setTopicToDelete}
                onDeleteUnit={setUnitToDelete}
                onEditTopic={(topic) => setTopicForm({ unitId: topic.unitId, topic })}
                onEditUnit={(unit) => setUnitForm({ unit })}
                onMoveTopic={handleTopicMove}
                onMoveUnit={handleUnitMove}
                onTopicStatusChange={handleTopicStatusChange}
                topicForm={activeTopicForm}
                topicFormUnitId={topicForm?.unitId}
                topics={routeData.topics}
                units={routeData.units}
              />
            )}
          </div>
        </section>
        <ResourceLibrary
          owner={{
            semesterId: routeData.semester.id,
            subjectId: currentSubject.id,
            componentId: component.id,
          }}
          units={routeData.units}
        />
        <TaskWorkspaceSection
          componentId={component.id}
          components={[component]}
          semesterId={routeData.semester.id}
          subject={currentSubject}
        />
        <AssessmentWorkspaceSection
          componentId={component.id}
          components={[component]}
          semesterId={routeData.semester.id}
          subject={currentSubject}
        />
      </div>
      <DeleteUnitDialog
        onCancel={() => setUnitToDelete(null)}
        onConfirm={handleDeleteUnit}
        unit={unitToDelete}
      />
      <DeleteTopicDialog
        onCancel={() => setTopicToDelete(null)}
        onConfirm={handleDeleteTopic}
        topic={topicToDelete}
      />
      <DeleteComponentDialog
        component={componentToDelete}
        onCancel={() => setComponentToDelete(null)}
        onConfirm={handleDeleteComponent}
      />
    </AppShell>
  );
}
