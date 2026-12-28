import { useState } from 'react';
import { ArrowLeft, Plus, Tags } from 'lucide-react';
import { useLoaderData, useNavigate, useRevalidator } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Badge, Button, EmptyState, PageHeader } from '@/components/ui';
import { CourseTypeList } from '@/features/course-types/components/CourseTypeList';
import { DeleteCourseTypeDialog } from '@/features/course-types/components/DeleteCourseTypeDialog';
import { deleteCourseType } from '@/features/course-types/services/courseTypeStorage';
import type {
  CourseType,
  SemesterCourseTypesRouteData,
} from '@/features/course-types/types/courseType';

export function CourseTypesPage() {
  const data = useLoaderData() as SemesterCourseTypesRouteData | null;
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [courseTypeToDelete, setCourseTypeToDelete] = useState<CourseType | null>(null);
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
            icon={<Tags className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const semester = data.semester;
  const courseTypes = data.courseTypes;
  const systemTypes = courseTypes.filter((courseType) => courseType.isSystemDefault);
  const customTypes = courseTypes.filter((courseType) => !courseType.isSystemDefault);
  const courseTypeListPath = `/semesters/${semester.id}/course-types`;

  function openEditor(courseType?: CourseType) {
    navigate(
      courseType ? `${courseTypeListPath}/${courseType.id}/edit` : `${courseTypeListPath}/new`,
    );
  }

  function handleDelete() {
    if (!courseTypeToDelete) return;

    try {
      const deleted = deleteCourseType(semester.id, courseTypeToDelete.id);
      if (!deleted) {
        setNotice('System default course types cannot be deleted.');
        setCourseTypeToDelete(null);
        return;
      }

      setNotice(`${courseTypeToDelete.name} was deleted.`);
      setCourseTypeToDelete(null);
      revalidator.revalidate();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Course type could not be deleted.');
      setCourseTypeToDelete(null);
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
          {data.semester.name}
        </Button>
        <PageHeader
          action={
            <Button onClick={() => openEditor()}>
              <Plus aria-hidden="true" className="size-4" />
              Add course type
            </Button>
          }
          description={`Reusable templates for subjects in ${semester.name}. Set a type once, then use it when subject creation is introduced.`}
          title="Course types"
        />

        {notice && (
          <p aria-live="polite" className="mt-5 text-sm text-muted" role="status">
            {notice}
          </p>
        )}

        <div className="mt-10 space-y-10">
          <section aria-labelledby="system-course-types-heading">
            <div className="mb-4 flex items-center gap-3">
              <h2 className="text-lg font-semibold text-ink" id="system-course-types-heading">
                System defaults
              </h2>
              <Badge variant="neutral">{systemTypes.length}</Badge>
            </div>
            <CourseTypeList
              courseTypes={systemTypes}
              onDelete={setCourseTypeToDelete}
              onEdit={openEditor}
            />
          </section>

          <section aria-labelledby="custom-course-types-heading">
            <div className="mb-4 flex items-center gap-3">
              <h2 className="text-lg font-semibold text-ink" id="custom-course-types-heading">
                Custom course types
              </h2>
              <Badge variant="neutral">{customTypes.length}</Badge>
            </div>
            {customTypes.length > 0 ? (
              <CourseTypeList
                courseTypes={customTypes}
                onDelete={setCourseTypeToDelete}
                onEdit={openEditor}
              />
            ) : (
              <div className="rounded-panel border border-dashed border-line-strong bg-surface px-6 py-10 sm:py-12">
                <EmptyState
                  action={
                    <Button onClick={() => openEditor()} variant="outline">
                      <Plus aria-hidden="true" className="size-4" />
                      Add a custom type
                    </Button>
                  }
                  description="Create a reusable category that fits the way you organize your subjects."
                  heading="No custom types yet"
                  icon={<Tags className="size-5" />}
                />
              </div>
            )}
          </section>
        </div>
      </div>

      <DeleteCourseTypeDialog
        courseType={courseTypeToDelete}
        onCancel={() => setCourseTypeToDelete(null)}
        onConfirm={handleDelete}
      />
    </AppShell>
  );
}
