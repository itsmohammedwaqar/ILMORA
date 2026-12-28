import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckSquare2,
  ClipboardCheck,
  ChartNoAxesColumnIncreasing,
  Layers3,
  PencilLine,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { useLoaderData, useNavigate, useRevalidator } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { DeleteSubjectDialog } from '@/features/subjects/components/DeleteSubjectDialog';
import { SubjectFilters } from '@/features/subjects/components/SubjectFilters';
import { SubjectList } from '@/features/subjects/components/SubjectList';
import { SubjectStats } from '@/features/subjects/components/SubjectStats';
import type { SemesterSubjectsRouteData } from '@/features/subjects/pages/semesterSubjectsLoader';
import { deleteSubject } from '@/features/subjects/services/subjectStorage';
import type { Subject } from '@/features/subjects/types/subject';
import { calculateSubjectStats, filterSubjects } from '@/features/subjects/utils/subjectQueries';
import { formatSemesterDate } from '@/features/semesters/utils/formatSemesterDate';

export function SemesterWorkspacePage() {
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const data = useLoaderData() as SemesterSubjectsRouteData | null;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourseTypeId, setSelectedCourseTypeId] = useState('');
  const [subjectToDelete, setSubjectToDelete] = useState<Subject | null>(null);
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
            icon={<CalendarDays className="size-5" />}
          />
        </div>
      </AppShell>
    );
  }

  const semester = data.semester;
  const courseTypes = data.courseTypes;
  const subjects = data.subjects;
  const workspacePath = `/semesters/${semester.id}`;
  const visibleSubjects = filterSubjects(subjects, searchQuery, selectedCourseTypeId);
  const stats = calculateSubjectStats(subjects);

  async function handleDeleteSubject() {
    if (!subjectToDelete) return;

    try {
      const deleted = await deleteSubject(semester.id, subjectToDelete.id);
      setNotice(
        deleted
          ? `${subjectToDelete.name} was deleted.`
          : 'This subject could not be found. Refresh the workspace and try again.',
      );
      setSubjectToDelete(null);
      revalidator.revalidate();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Subject could not be deleted.');
      setSubjectToDelete(null);
    }
  }

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-page">
        <Button className="mb-6 -ml-3" onClick={() => navigate('/semesters')} variant="ghost">
          <ArrowLeft aria-hidden="true" className="size-4" />
          All semesters
        </Button>
        <PageHeader
          action={
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => navigate(`/semesters/${semester.id}/tasks`)} variant="outline">
                <CheckSquare2 aria-hidden="true" className="size-4" />
                Academic tasks
              </Button>
              <Button
                onClick={() => navigate(`/semesters/${semester.id}/assessments`)}
                variant="outline"
              >
                <ClipboardCheck aria-hidden="true" className="size-4" />
                Assessments
              </Button>
              <Button
                onClick={() => navigate(`/semesters/${semester.id}/performance`)}
                variant="outline"
              >
                <ChartNoAxesColumnIncreasing aria-hidden="true" className="size-4" />
                Performance
              </Button>
              <Button onClick={() => navigate('/settings/grading')} variant="outline">
                <SlidersHorizontal aria-hidden="true" className="size-4" />
                Grading settings
              </Button>
              <Button onClick={() => navigate(`/semesters/${semester.id}/edit`)} variant="outline">
                <PencilLine aria-hidden="true" className="size-4" />
                Edit details
              </Button>
            </div>
          }
          description={semester.academicYear}
          title={semester.name}
        />

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.8fr)]">
          <Card header={<h2 className="font-semibold text-ink">Semester information</h2>}>
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">Status</dt>
                <dd className="mt-2">
                  <Badge variant={semester.status === 'archived' ? 'neutral' : 'success'}>
                    {semester.status === 'archived' ? 'Archived' : 'Active'}
                  </Badge>
                </dd>
              </div>
              {semester.semesterNumber !== undefined && (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                    Semester number
                  </dt>
                  <dd className="mt-2 text-sm font-medium text-ink">{semester.semesterNumber}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                  Start date
                </dt>
                <dd className="mt-2 text-sm font-medium text-ink">
                  {formatSemesterDate(semester.startDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                  End date
                </dt>
                <dd className="mt-2 text-sm font-medium text-ink">
                  {formatSemesterDate(semester.endDate)}
                </dd>
              </div>
              {semester.description && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-wide text-subtle">
                    Description
                  </dt>
                  <dd className="mt-2 text-sm leading-relaxed text-muted">
                    {semester.description}
                  </dd>
                </div>
              )}
            </dl>
          </Card>

          <Card className="h-fit" header={<h2 className="font-semibold text-ink">Course types</h2>}>
            <div className="flex items-start gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-control bg-accent-soft text-accent">
                <Layers3 aria-hidden="true" className="size-5" />
              </div>
              <div>
                <p className="font-medium text-ink">Reusable subject templates</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  Define course categories and their credit defaults for this semester.
                </p>
                <p className="mt-2 text-xs text-subtle">
                  {data?.courseTypes.length ?? 0} course types available
                </p>
              </div>
            </div>
            <Button
              className="mt-5 w-full sm:w-auto"
              onClick={() => navigate(`/semesters/${semester.id}/course-types`)}
            >
              <BookOpen aria-hidden="true" className="size-4" />
              Manage course types
            </Button>
            <div className="mt-6 border-t border-line pt-5">
              <div className="grid size-9 place-items-center rounded-control bg-surface-muted text-muted">
                <CalendarDays aria-hidden="true" className="size-4" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-ink">Your semester workspace</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Manage the subjects and academic tasks that belong to this semester from one
                workspace.
              </p>
            </div>
          </Card>
        </div>

        <section aria-label="Semester subjects" className="mt-10">
          <PageHeader
            action={
              <Button onClick={() => navigate(`${workspacePath}/subjects/new`)}>
                <Plus aria-hidden="true" className="size-4" />
                Add subject
              </Button>
            }
            description="Organize the subjects in this semester by course type."
            title="Subjects"
          />
          <SubjectStats stats={stats} />

          <Card className="mt-6" contentClassName="p-4 sm:p-5">
            <SubjectFilters
              courseTypes={courseTypes}
              onCourseTypeChange={setSelectedCourseTypeId}
              onQueryChange={setSearchQuery}
              query={searchQuery}
              selectedCourseTypeId={selectedCourseTypeId}
            />
          </Card>

          {notice && (
            <p aria-live="polite" className="mt-4 text-sm text-muted" role="status">
              {notice}
            </p>
          )}

          <div className="mt-6">
            <SubjectList
              allSubjectCount={subjects.length}
              courseTypes={courseTypes}
              onAdd={() => navigate(`${workspacePath}/subjects/new`)}
              onDelete={setSubjectToDelete}
              onEdit={(subject) => navigate(`${workspacePath}/subjects/${subject.id}/edit`)}
              subjects={visibleSubjects}
            />
          </div>
        </section>
      </div>
      <DeleteSubjectDialog
        onCancel={() => setSubjectToDelete(null)}
        onConfirm={handleDeleteSubject}
        subject={subjectToDelete}
      />
    </AppShell>
  );
}
