import { ArrowLeft, BookOpen } from 'lucide-react';
import { useLoaderData, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { SubjectForm } from '@/features/subjects/components/SubjectForm';
import { createSubject, updateSubject } from '@/features/subjects/services/subjectStorage';
import type { SemesterSubjectsRouteData } from '@/features/subjects/pages/semesterSubjectsLoader';
import type { SubjectInput } from '@/features/subjects/types/subject';

export function SubjectEditorPage() {
  const data = useLoaderData() as SemesterSubjectsRouteData | null;
  const navigate = useNavigate();
  const { subjectId } = useParams();
  const editing = Boolean(subjectId);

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

  const semester = data.semester;
  const courseTypes = data.courseTypes;
  const subjects = data.subjects;
  const subject = subjectId ? subjects.find((item) => item.id === subjectId) : undefined;
  const workspacePath = `/semesters/${semester.id}`;

  if (editing && !subject) {
    return (
      <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
        <div className="mx-auto w-full max-w-page">
          <EmptyState
            action={
              <Button onClick={() => navigate(workspacePath)} variant="outline">
                <ArrowLeft aria-hidden="true" className="size-4" />
                Back to semester
              </Button>
            }
            description="This subject may have been deleted from this semester. Return to the workspace to choose another one."
            heading="Subject not found"
            icon={<BookOpen className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  function handleSubmit(values: SubjectInput) {
    if (subjectId) {
      const updated = updateSubject(semester.id, subjectId, values);
      if (!updated)
        throw new Error('This subject could not be found. Return to the workspace and try again.');
    } else {
      createSubject(semester.id, values);
    }
    navigate(workspacePath);
  }

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <Button className="mb-6 -ml-3" onClick={() => navigate(workspacePath)} variant="ghost">
          <ArrowLeft aria-hidden="true" className="size-4" />
          {semester.name}
        </Button>
        <PageHeader
          description={`${semester.name} · ${semester.academicYear}`}
          title={editing ? 'Edit subject' : 'Add subject'}
        />
        <Card className="mt-8" contentClassName="p-5 sm:p-7">
          <SubjectForm
            key={subject?.id ?? 'new-subject'}
            courseTypes={courseTypes}
            existingSubjects={subjects}
            onCancel={() => navigate(workspacePath)}
            onSubmit={handleSubmit}
            subject={subject}
            submitLabel={editing ? 'Save changes' : 'Save subject'}
          />
        </Card>
      </div>
    </AppShell>
  );
}
