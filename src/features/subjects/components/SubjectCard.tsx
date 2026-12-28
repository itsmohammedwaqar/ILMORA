import { BookOpen, PencilLine, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card } from '@/components/ui';
import type { Subject } from '@/features/subjects/types/subject';

interface SubjectCardProps {
  subject: Subject;
  courseTypeName: string;
  onEdit: (subject: Subject) => void;
  onDelete: (subject: Subject) => void;
}

function formatCredits(credits: number): string {
  const value = Number.isInteger(credits)
    ? credits.toString()
    : credits.toLocaleString(undefined, { maximumFractionDigits: 3 });
  return `${value} ${credits === 1 ? 'credit' : 'credits'}`;
}

export function SubjectCard({ subject, courseTypeName, onEdit, onDelete }: SubjectCardProps) {
  return (
    <Card className="h-full" contentClassName="flex h-full flex-col p-4 sm:p-5">
      <div className="flex flex-1 items-start gap-3">
        <div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-control bg-surface-muted text-muted">
          <BookOpen aria-hidden="true" className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <Link
            className="rounded-sm font-semibold text-ink underline-offset-4 hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-focus"
            to={`/semesters/${subject.semesterId}/subjects/${subject.id}`}
          >
            {subject.name}
          </Link>
          {subject.subjectCode && (
            <p className="mt-1 text-xs font-medium uppercase tracking-wide text-subtle">
              {subject.subjectCode}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{courseTypeName}</Badge>
            <span className="text-sm font-medium text-muted">{formatCredits(subject.credits)}</span>
          </div>
          {subject.description && (
            <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">
              {subject.description}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex justify-end gap-2 border-t border-line pt-3">
        <Button aria-label={`Edit ${subject.name}`} onClick={() => onEdit(subject)} variant="ghost">
          <PencilLine aria-hidden="true" className="size-4" />
          <span className="sr-only">Edit</span>
        </Button>
        <Button
          aria-label={`Delete ${subject.name}`}
          onClick={() => onDelete(subject)}
          variant="ghost"
        >
          <Trash2 aria-hidden="true" className="size-4" />
          <span className="sr-only">Delete</span>
        </Button>
      </div>
    </Card>
  );
}
