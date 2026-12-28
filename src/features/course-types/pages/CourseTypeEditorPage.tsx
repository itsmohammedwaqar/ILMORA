import { ArrowLeft, Tags } from 'lucide-react';
import { useLoaderData, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { CourseTypeForm } from '@/features/course-types/components/CourseTypeForm';
import {
  createCourseType,
  updateCourseType,
} from '@/features/course-types/services/courseTypeStorage';
import type {
  CourseType,
  CourseTypeInput,
  SemesterCourseTypesRouteData,
} from '@/features/course-types/types/courseType';

export function CourseTypeEditorPage() {
  const data = useLoaderData() as SemesterCourseTypesRouteData | null;
  const navigate = useNavigate();
  const { courseTypeId } = useParams();
  const editing = Boolean(courseTypeId);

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
            icon={<Tags className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const semester = data.semester;
  const courseTypes = data.courseTypes;
  const courseType = courseTypeId
    ? courseTypes.find((item) => item.id === courseTypeId)
    : undefined;
  const courseTypeListPath = `/semesters/${semester.id}/course-types`;

  if (editing && !courseType) {
    return (
      <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
        <div className="mx-auto w-full max-w-page">
          <EmptyState
            action={
              <Button onClick={() => navigate(courseTypeListPath)} variant="outline">
                <ArrowLeft aria-hidden="true" className="size-4" />
                Back to course types
              </Button>
            }
            description="This course type may have been deleted from this semester. Return to the list to choose another one."
            heading="Course type not found"
            icon={<Tags className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  function handleSubmit(values: CourseTypeInput) {
    if (courseTypeId) {
      const updated = updateCourseType(semester.id, courseTypeId, values);
      if (!updated)
        throw new Error('This course type could not be found. Return to the list and try again.');
    } else {
      createCourseType(semester.id, values);
    }
    navigate(courseTypeListPath);
  }

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <Button className="mb-6 -ml-3" onClick={() => navigate(courseTypeListPath)} variant="ghost">
          <ArrowLeft aria-hidden="true" className="size-4" />
          All course types
        </Button>
        <PageHeader
          description={
            editing
              ? 'Update the reusable settings for this course type.'
              : 'Create a reusable template for a category of subject in this semester.'
          }
          title={editing ? 'Edit course type' : 'Add course type'}
        />
        {courseType?.isSystemDefault && (
          <div className="mt-4">
            <Badge variant="information">System default</Badge>
          </div>
        )}
        <Card className="mt-8" contentClassName="p-5 sm:p-7">
          <CourseTypeForm
            key={courseType?.id ?? 'new-course-type'}
            courseType={courseType as CourseType | undefined}
            courseTypes={courseTypes}
            onCancel={() => navigate(courseTypeListPath)}
            onSubmit={handleSubmit}
            submitLabel={editing ? 'Save changes' : 'Save course type'}
          />
        </Card>
      </div>
    </AppShell>
  );
}
