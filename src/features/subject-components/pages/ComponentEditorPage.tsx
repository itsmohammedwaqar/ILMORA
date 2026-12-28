import { ArrowLeft, Layers3 } from 'lucide-react';
import { useLoaderData, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { ComponentForm } from '@/features/subject-components/components/ComponentForm';
import {
  createSubjectComponent,
  updateSubjectComponent,
} from '@/features/subject-components/services/componentStorage';
import type { SubjectComponentInput } from '@/features/subject-components/types/subjectComponent';
import type { SubjectComponentsRouteData } from '@/features/subject-components/pages/subjectComponentsLoader';

export function ComponentEditorPage() {
  const data = useLoaderData() as SubjectComponentsRouteData | null;
  const navigate = useNavigate();
  const { semesterId, subjectId, componentId } = useParams();
  const editing = Boolean(componentId);

  if (!data || !semesterId || !subjectId) {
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
            icon={<Layers3 className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const selectedSemesterId = semesterId;
  const selectedSubjectId = subjectId;
  const subject = data.subjects.find((item) => item.id === selectedSubjectId);
  const component = componentId
    ? data.components.find((item) => item.id === componentId)
    : undefined;
  const workspacePath = `/semesters/${selectedSemesterId}/subjects/${selectedSubjectId}`;

  if (!subject || (editing && !component)) {
    return (
      <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
        <div className="mx-auto w-full max-w-page">
          <EmptyState
            action={
              <Button onClick={() => navigate(workspacePath)} variant="outline">
                <ArrowLeft aria-hidden="true" className="size-4" />
                Back to subject
              </Button>
            }
            description="This subject or component may have been removed. Return to the subject workspace to continue."
            heading={subject ? 'Component not found' : 'Subject not found'}
            icon={<Layers3 className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  function handleSubmit(input: SubjectComponentInput) {
    if (componentId) {
      const updated = updateSubjectComponent(
        selectedSemesterId,
        selectedSubjectId,
        componentId,
        input,
      );
      if (!updated)
        throw new Error(
          'This component could not be found. Return to the subject workspace and try again.',
        );
    } else {
      createSubjectComponent(selectedSemesterId, selectedSubjectId, input);
    }
    navigate(workspacePath);
  }

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <Button className="mb-6 -ml-3" onClick={() => navigate(workspacePath)} variant="ghost">
          <ArrowLeft aria-hidden="true" className="size-4" />
          {subject.name}
        </Button>
        <PageHeader
          description={`${data.semester.name} · ${data.semester.academicYear} · ${subject.name}`}
          title={editing ? 'Edit component' : 'Add component'}
        />
        <Card className="mt-8" contentClassName="p-5 sm:p-7">
          <ComponentForm
            key={component?.id ?? 'new-component'}
            component={component}
            existingComponents={data.components}
            onCancel={() => navigate(workspacePath)}
            onSubmit={handleSubmit}
            submitLabel={editing ? 'Save changes' : 'Save component'}
          />
        </Card>
      </div>
    </AppShell>
  );
}
