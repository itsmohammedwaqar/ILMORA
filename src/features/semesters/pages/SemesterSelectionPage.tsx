import { useState } from 'react';
import { Archive, Plus, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Badge, Button, EmptyState, PageHeader } from '@/components/ui';
import { SemesterCard } from '@/features/semesters/components/SemesterCard';
import { archiveSemester, getSemesters } from '@/features/semesters/services/semesterStorage';
import type { Semester } from '@/features/semesters/types/semester';

export function SemesterSelectionPage() {
  const navigate = useNavigate();
  const [semesters, setSemesters] = useState<Semester[]>(getSemesters);
  const [notice, setNotice] = useState('');

  function handleArchive(semester: Semester) {
    const confirmed = window.confirm(
      `Archive “${semester.name}”? You can still open and edit it later.`,
    );
    if (!confirmed) return;

    try {
      archiveSemester(semester.id);
      setSemesters(getSemesters());
      setNotice(`${semester.name} was archived.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Semester could not be archived.');
    }
  }

  const activeSemesters = semesters.filter((semester) => semester.status === 'active');
  const archivedSemesters = semesters.filter((semester) => semester.status === 'archived');

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-page">
        <PageHeader
          action={
            <Button onClick={() => navigate('/semesters/new')}>
              <Plus aria-hidden="true" className="size-4" />
              Create new semester
            </Button>
          }
          description="Keep each academic year organized in its own focused workspace. Choose a semester to continue or create one to get started."
          title="Your Academic Workspace"
        />

        {notice && (
          <p aria-live="polite" className="mt-5 text-sm text-muted" role="status">
            {notice}
          </p>
        )}

        {semesters.length === 0 ? (
          <section className="mt-12 rounded-panel border border-dashed border-line-strong bg-surface px-6 py-12 sm:py-16">
            <EmptyState
              action={
                <Button onClick={() => navigate('/semesters/new')}>
                  <Plus aria-hidden="true" className="size-4" />
                  Create your first semester
                </Button>
              }
              description="Create a semester to give your academic work a clear place to live. You can add and organize details as you go."
              heading="Your workspace is ready"
              icon={<Sparkles className="size-5" />}
            />
          </section>
        ) : (
          <div className="mt-10 space-y-10">
            {activeSemesters.length > 0 && (
              <section aria-labelledby="active-semesters-heading">
                <div className="mb-4 flex items-center gap-3">
                  <h2 className="text-lg font-semibold text-ink" id="active-semesters-heading">
                    Active semesters
                  </h2>
                  <Badge variant="neutral">{activeSemesters.length}</Badge>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {activeSemesters.map((semester) => (
                    <SemesterCard
                      key={semester.id}
                      onArchive={handleArchive}
                      onEdit={(item) => navigate(`/semesters/${item.id}/edit`)}
                      onOpen={(item) => navigate(`/semesters/${item.id}`)}
                      semester={semester}
                    />
                  ))}
                </div>
              </section>
            )}

            {archivedSemesters.length > 0 && (
              <section aria-labelledby="archived-semesters-heading">
                <div className="mb-4 flex items-center gap-3">
                  <Archive aria-hidden="true" className="size-4 text-muted" />
                  <h2 className="text-lg font-semibold text-ink" id="archived-semesters-heading">
                    Archived
                  </h2>
                  <Badge variant="neutral">{archivedSemesters.length}</Badge>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {archivedSemesters.map((semester) => (
                    <SemesterCard
                      key={semester.id}
                      onArchive={handleArchive}
                      onEdit={(item) => navigate(`/semesters/${item.id}/edit`)}
                      onOpen={(item) => navigate(`/semesters/${item.id}`)}
                      semester={semester}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
