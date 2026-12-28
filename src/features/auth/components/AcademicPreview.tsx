import { BookOpen, CalendarDays, Check, ListChecks } from 'lucide-react';
import type { ReactNode } from 'react';

interface AcademicPreviewProps {
  className?: string;
}

export function AcademicPreview({ className = '' }: AcademicPreviewProps) {
  return (
    <div aria-hidden="true" className={`relative mx-auto w-full max-w-md ${className}`}>
      <div className="absolute -left-3 top-10 size-16 rounded-panel bg-accent-soft sm:-left-5" />
      <div className="absolute -right-2 bottom-8 size-20 rounded-full bg-info-surface" />

      <div className="relative rounded-panel border border-line bg-surface p-5 shadow-raised sm:p-6">
        <div className="flex items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-control bg-accent-soft text-accent">
            <BookOpen className="size-5" strokeWidth={1.8} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="h-2.5 w-32 max-w-full rounded-full bg-ink/80" />
            <div className="mt-2 h-2 w-24 max-w-full rounded-full bg-line-strong" />
          </div>
          <div className="grid size-8 shrink-0 place-items-center rounded-full bg-success-surface text-success">
            <Check className="size-4" strokeWidth={2.2} />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2.5 sm:gap-3">
          <PreviewTile icon={<BookOpen className="size-4" />} tone="bg-accent-soft text-accent" />
          <PreviewTile
            icon={<CalendarDays className="size-4" />}
            tone="bg-info-surface text-info"
          />
          <PreviewTile
            icon={<ListChecks className="size-4" />}
            tone="bg-success-surface text-success"
          />
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-card bg-surface-muted p-3.5">
          <div className="grid size-8 shrink-0 place-items-center rounded-control bg-surface text-accent shadow-card">
            <Check className="size-4" strokeWidth={2.2} />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-2 w-36 max-w-full rounded-full bg-line-strong" />
            <div className="h-2 w-24 max-w-full rounded-full bg-line" />
          </div>
          <div className="h-1.5 w-10 shrink-0 rounded-full bg-accent/60" />
        </div>
      </div>
    </div>
  );
}

interface PreviewTileProps {
  icon: ReactNode;
  tone: string;
}

function PreviewTile({ icon, tone }: PreviewTileProps) {
  return (
    <div className="rounded-control border border-line bg-surface p-2.5 sm:p-3">
      <div className={`grid size-7 place-items-center rounded-badge ${tone}`}>{icon}</div>
      <div className="mt-4 h-1.5 w-full rounded-full bg-line" />
      <div className="mt-2 h-1.5 w-2/3 rounded-full bg-line" />
    </div>
  );
}
