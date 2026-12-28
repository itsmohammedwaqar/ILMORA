import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';
import type { Semester } from '@/features/semesters/types/semester';
import type { Subject } from '@/features/subjects/types/subject';
import type { AcademicTask } from '@/features/tasks/types/academicTask';
import { readCollection } from '../services/intelligenceStorage';

interface Item { label: string; hint: string; path: string; }

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((v) => !v); }
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { if (open) requestAnimationFrame(() => inputRef.current?.focus()); }, [open ]);

  const items: Item[] = (() => {
    if (!open) return [];
    const semesters = readCollection<Semester>('ilmora.semesters.v1');
    const subjects = readCollection<Subject>('ilmora.subjects.v1');
    const tasks = readCollection<AcademicTask>('ilmora.academicTasks.v1');
    const assessments = readCollection<AcademicAssessment>('ilmora.academicAssessments.v1');
    return [
      { label: 'Dashboard', hint: 'Two worlds', path: '/dashboard' },
      { label: 'What really matters', hint: 'Attributes & check-ins', path: '/matters' },
      { label: 'All semesters', hint: 'Academics', path: '/semesters' },
      { label: 'Grading settings', hint: 'Settings', path: '/settings/grading' },
      ...semesters.map((s) => ({ label: s.name, hint: 'Semester', path: `/semesters/${s.id}` })),
      ...subjects.map((s) => ({ label: s.name, hint: 'Subject', path: `/semesters/${s.semesterId}/subjects/${s.id}` })),
      ...tasks.map((t) => ({ label: t.title, hint: 'Task', path: `/semesters/${t.semesterId}/tasks` })),
      ...assessments.map((a) => ({ label: a.title, hint: 'Assessment', path: `/semesters/${a.semesterId}/assessments` })),
    ];
  })();
  const visible = items.filter((i) => i.label.toLowerCase().includes(query.toLowerCase())).slice(0, 12);
  if (!open) return null;
  return (
    <div aria-modal="true" className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 px-4 pt-24" onClick={() => setOpen(false)} role="dialog">
      <div className="w-full max-w-lg overflow-hidden rounded-panel border border-line bg-surface shadow-raised" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search aria-hidden className="size-4 text-muted" />
          <input aria-label="Search ILMORA" className="h-12 w-full bg-transparent text-sm text-ink outline-none placeholder:text-subtle" onChange={(e) => setQuery(e.target.value)} placeholder="Search subjects, tasks, assessments…" ref={inputRef} value={query} />
          <kbd className="rounded border border-line px-1.5 text-xs text-muted">Esc</kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto p-2">
          {visible.map((item) => (
            <li key={`${item.path}-${item.label}`}>
              <button className="flex w-full items-center justify-between rounded-control px-3 py-2.5 text-left text-sm hover:bg-surface-muted" onClick={() => { setOpen(false); navigate(item.path); }} type="button">
                <span className="font-medium text-ink">{item.label}</span><span className="text-xs text-muted">{item.hint}</span>
              </button>
            </li>
          ))}
          {visible.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">No matches.</li>}
        </ul>
      </div>
    </div>
  );
}
