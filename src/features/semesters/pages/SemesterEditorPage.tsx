import { ArrowLeft, CalendarPlus } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { SemesterForm } from '@/features/semesters/components/SemesterForm';
import {
  createSemester,
  getSemesterById,
  updateSemester,
} from '@/features/semesters/services/semesterStorage';
import type { SemesterInput } from '@/features/semesters/types/semester';

export function SemesterEditorPage() {
  const navigate = useNavigate();
  const { semesterId } = useParams();
  const isEditing = Boolean(semesterId);
  const semester = semesterId ? getSemesterById(semesterId) : undefined;

  function handleSubmit(values: SemesterInput) {
    if (semesterId) {
      const updated = updateSemester(semesterId, values);
      if (!updated)
        throw new Error(
          'This semester could not be found. Return to the semester list and try again.',
        );
    } else {
      createSemester(values);
    }
    navigate('/semesters');
  }

  if (isEditing && !semester) {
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
            description="It may have been removed from this browser. Return to your workspace to choose another semester."
            heading="Semester not found"
            icon={<CalendarPlus className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const initialValues: SemesterInput | undefined = semester
    ? {
        name: semester.name,
        academicYear: semester.academicYear,
        semesterNumber: semester.semesterNumber,
        startDate: semester.startDate,
        endDate: semester.endDate,
        description: semester.description,
      }
    : undefined;

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <Button className="mb-6 -ml-3" onClick={() => navigate('/semesters')} variant="ghost">
          <ArrowLeft aria-hidden="true" className="size-4" />
          All semesters
        </Button>
        <PageHeader
          description={
            isEditing
              ? 'Update the dates and details for this academic workspace.'
              : 'Set up the dates and details for a new academic workspace.'
          }
          title={isEditing ? 'Edit semester' : 'Create a semester'}
        />
        <Card className="mt-8" contentClassName="p-5 sm:p-7">
          <SemesterForm
            initialValues={initialValues}
            onCancel={() => navigate('/semesters')}
            onSubmit={handleSubmit}
            submitLabel={isEditing ? 'Save changes' : 'Save semester'}
          />
        </Card>
      </div>
    </AppShell>
  );
}
