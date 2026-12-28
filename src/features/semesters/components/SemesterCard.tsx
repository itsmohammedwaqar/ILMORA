import { Archive, ArrowUpRight, CalendarDays, PencilLine } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import type { Semester } from '@/features/semesters/types/semester';
import { formatSemesterDate } from '@/features/semesters/utils/formatSemesterDate';

interface SemesterCardProps {
  semester: Semester;
  onOpen: (semester: Semester) => void;
  onEdit: (semester: Semester) => void;
  onArchive: (semester: Semester) => void;
}

export function SemesterCard({ semester, onOpen, onEdit, onArchive }: SemesterCardProps) {
  const isArchived = semester.status === 'archived';

  return (
    <Card
      className="flex h-full flex-col"
      contentClassName="flex flex-1 flex-col p-5 sm:p-6"
      header={
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-subtle">Academic year</p>
            <p className="mt-1 font-medium text-ink">{semester.academicYear}</p>
          </div>
          <Badge variant={isArchived ? 'neutral' : 'success'}>
            {isArchived ? 'Archived' : 'Active'}
          </Badge>
        </div>
      }
    >
      <div className="flex-1">
        <h2 className="text-lg font-semibold tracking-tight text-ink">{semester.name}</h2>
        {semester.semesterNumber !== undefined && (
          <p className="mt-1 text-sm text-muted">Semester {semester.semesterNumber}</p>
        )}

        <div className="mt-5 flex items-start gap-2.5 text-sm text-muted">
          <CalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-subtle" />
          <p>
            <span className="block text-ink">
              {formatSemesterDate(semester.startDate)} – {formatSemesterDate(semester.endDate)}
            </span>
            <span className="mt-1 block text-xs">Subjects · 0</span>
          </p>
        </div>
        {semester.description && (
          <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-muted">
            {semester.description}
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <Button className="flex-1 sm:flex-none" onClick={() => onOpen(semester)}>
          Open semester <ArrowUpRight aria-hidden="true" className="size-4" />
        </Button>
        <Button
          aria-label={`Edit ${semester.name}`}
          onClick={() => onEdit(semester)}
          variant="outline"
        >
          <PencilLine aria-hidden="true" className="size-4" />
          <span className="sm:sr-only">Edit</span>
        </Button>
        {!isArchived && (
          <Button
            aria-label={`Archive ${semester.name}`}
            onClick={() => onArchive(semester)}
            title="Archive semester"
            variant="ghost"
          >
            <Archive aria-hidden="true" className="size-4" />
            <span className="sm:sr-only">Archive</span>
          </Button>
        )}
      </div>
    </Card>
  );
}
