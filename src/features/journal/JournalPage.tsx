import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Flame, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/layout';
import { Badge, Button, Card, Input, PageHeader, ProgressBar } from '@/components/ui';
import type { Semester } from '@/features/semesters/types/semester';
import { readCollection } from '@/features/intelligence/services/intelligenceStorage';

/**
 * Daily Note Tracker. One entry per semester per day, preserved forever and
 * navigable. Stored in ilmora.journal.v1 (synced via Supabase).
 * The 7-day summary is extractive and runs on-device from the actual text;
 * set VITE_AI_SUMMARY_ENDPOINT to swap in a real AI summarizer later.
 */

export interface JournalTodo {
  id: string;
  text: string;
  done: boolean;
}

export interface JournalEntry {
  semesterId: string; // 'global' when no semester exists
  date: string; // YYYY-MM-DD (local)
  thoughts: string;
  plans: string;
  ideas: string;
  freeNote: string;
  todos: JournalTodo[];
  updatedAt: string;
}

const STORAGE_KEY = 'ilmora.journal.v1';

function loadEntries(): JournalEntry[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as JournalEntry[]) : [];
  } catch {
    return [];
  }
}

function saveEntries(entries: JournalEntry[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function toDateKey(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function shiftDate(key: string, days: number): string {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

function wordCount(entry: JournalEntry): number {
  const text = `${entry.thoughts} ${entry.plans} ${entry.ideas} ${entry.freeNote} ${entry.todos.map((t) => t.text).join(' ')}`;
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function isWritten(entry: JournalEntry | undefined): boolean {
  return Boolean(entry && wordCount(entry) > 0);
}

const STOPWORDS = new Set(
  'the and for with that this from have will what when then than them they were been also into about after before today tomorrow yesterday just like want need should would could there here your yours mine ours because really very more most some such only over under again once'.split(' '),
);

interface WeekSummary {
  daysWritten: number;
  streak: number;
  themes: Array<{ word: string; count: number }>;
  todosTotal: number;
  todosDone: number;
  ideas: string[];
  narrative: string;
}

function summarizeWeek(entries: JournalEntry[], todayKey: string): WeekSummary {
  const weekKeys = Array.from({ length: 7 }, (_, i) => shiftDate(todayKey, i - 6));
  const week = entries.filter((e) => weekKeys.includes(e.date) && isWritten(e));

  let streak = 0;
  for (let i = 0; ; i += 1) {
    const key = shiftDate(todayKey, -i);
    if (entries.some((e) => e.date === key && isWritten(e))) streak += 1;
    else if (i === 0) continue; // today not written yet doesn't break yesterday's streak
    else break;
    if (i > 365) break;
  }

  const counts = new Map<string, number>();
  for (const entry of week) {
    const words = `${entry.thoughts} ${entry.plans} ${entry.ideas} ${entry.freeNote}`
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !STOPWORDS.has(w));
    for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  const themes = [...counts.entries()]
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word, count]) => ({ word, count }));

  const todos = week.flatMap((e) => e.todos);
  const todosDone = todos.filter((t) => t.done).length;
  const ideas = week
    .flatMap((e) => e.ideas.split('\n').map((s) => s.trim()).filter(Boolean))
    .slice(0, 6);

  const parts: string[] = [];
  if (week.length === 0) {
    parts.push('No entries in the last 7 days yet. Write today’s note and this summary builds itself from your own words.');
  } else {
    parts.push(
      `You wrote on ${week.length} of the last 7 days${streak > 1 ? `, with a ${streak}-day streak going` : ''}.`,
    );
    if (themes.length > 0) {
      parts.push(`What kept coming up: ${themes.map((t) => t.word).join(', ')}.`);
    }
    if (todos.length > 0) {
      parts.push(
        `You set yourself ${todos.length} thing${todos.length === 1 ? '' : 's'} to complete and finished ${todosDone} (${Math.round((todosDone / todos.length) * 100)}%).`,
      );
    }
    if (ideas.length > 0) {
      parts.push(`You captured ${ideas.length} idea${ideas.length === 1 ? '' : 's'} this week — they are listed below so none get lost.`);
    }
    const latest = [...week].sort((a, b) => b.date.localeCompare(a.date))[0];
    const latestLine = (latest.plans || latest.thoughts).split('\n').map((s) => s.trim()).find(Boolean);
    if (latestLine) parts.push(`Most recently on your mind: “${latestLine.slice(0, 140)}”`);
  }

  return {
    daysWritten: week.length,
    streak,
    themes,
    todosTotal: todos.length,
    todosDone,
    ideas,
    narrative: parts.join(' '),
  };
}

const textareaClass =
  'w-full rounded-control border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink shadow-card placeholder:text-subtle focus-visible:outline-2';

export function JournalPage() {
  const semesters = readCollection<Semester>('ilmora.semesters.v1');
  const [semesterId, setSemesterId] = useState(
    semesters.find((s) => s.status === 'active')?.id ?? semesters[0]?.id ?? 'global',
  );
  const todayKey = toDateKey(new Date());
  const [date, setDate] = useState(todayKey);
  const [entries, setEntries] = useState<JournalEntry[]>(loadEntries);
  const [search, setSearch] = useState('');
  const [newTodo, setNewTodo] = useState('');
  const [aiSummary, setAiSummary] = useState<string>('');

  const scoped = useMemo(
    () => entries.filter((e) => e.semesterId === semesterId),
    [entries, semesterId],
  );
  const entry: JournalEntry =
    scoped.find((e) => e.date === date) ?? {
      semesterId,
      date,
      thoughts: '',
      plans: '',
      ideas: '',
      freeNote: '',
      todos: [],
      updatedAt: '',
    };

  function update(patch: Partial<JournalEntry>) {
    const nextEntry: JournalEntry = { ...entry, ...patch, updatedAt: new Date().toISOString() };
    const rest = entries.filter((e) => !(e.semesterId === semesterId && e.date === date));
    const next = isWritten(nextEntry) || nextEntry.todos.length > 0 ? [...rest, nextEntry] : rest;
    setEntries(next);
    saveEntries(next);
  }

  // Optional AI endpoint: POST { entries } -> { summary }. Falls back to local.
  const aiEndpoint = import.meta.env.VITE_AI_SUMMARY_ENDPOINT?.trim();
  useEffect(() => {
    if (!aiEndpoint) return;
    const weekKeys = Array.from({ length: 7 }, (_, i) => shiftDate(todayKey, i - 6));
    const week = scoped.filter((e) => weekKeys.includes(e.date) && isWritten(e));
    if (week.length === 0) return;
    fetch(aiEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entries: week }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: { summary?: string }) => setAiSummary(data.summary ?? ''))
      .catch(() => setAiSummary(''));
    // Run once per semester scope, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [semesterId]);

  const summary = useMemo(() => summarizeWeek(scoped, todayKey), [scoped, todayKey]);
  const past = [...scoped].filter(isWritten).sort((a, b) => b.date.localeCompare(a.date));
  const searchResults = search.trim()
    ? past.filter((e) =>
        `${e.thoughts} ${e.plans} ${e.ideas} ${e.freeNote} ${e.todos.map((t) => t.text).join(' ')}`
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
      )
    : past;

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-page space-y-8">
        <PageHeader
          title="Daily Notes"
          description="Your daily journal — thoughts, plans, ideas, and what to complete. A fresh note every day; previous days are kept and navigable, never forgotten."
          action={
            summary.streak > 0 ? (
              <Badge variant="warning">
                <Flame aria-hidden className="mr-1 size-3.5" /> {summary.streak}-day streak
              </Badge>
            ) : undefined
          }
        />

        <Card>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              {semesters.length > 0 && (
                <label className="text-sm text-muted">
                  Semester
                  <select
                    className="ml-2 h-control rounded-control border border-line-strong bg-surface px-3 text-sm text-ink"
                    onChange={(e) => setSemesterId(e.target.value)}
                    value={semesterId}
                  >
                    {semesters.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="flex items-center gap-1">
                <Button aria-label="Previous day" onClick={() => setDate(shiftDate(date, -1))} variant="outline">
                  <ChevronLeft aria-hidden className="size-4" />
                </Button>
                <input
                  aria-label="Note date"
                  className="h-control rounded-control border border-line-strong bg-surface px-3 text-sm text-ink"
                  max={todayKey}
                  onChange={(e) => e.target.value && setDate(e.target.value)}
                  type="date"
                  value={date}
                />
                <Button
                  aria-label="Next day"
                  disabled={date >= todayKey}
                  onClick={() => setDate(shiftDate(date, 1))}
                  variant="outline"
                >
                  <ChevronRight aria-hidden className="size-4" />
                </Button>
                {date !== todayKey && (
                  <Button onClick={() => setDate(todayKey)} variant="ghost">
                    Today
                  </Button>
                )}
              </div>
            </div>
            <span className="text-sm text-muted">
              {date === todayKey ? 'Today' : new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
              {isWritten(entry) ? ` · ${wordCount(entry)} words · saved` : ' · not written yet'}
            </span>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink">Thoughts</span>
              <textarea
                className={textareaClass}
                onChange={(e) => update({ thoughts: e.target.value })}
                placeholder="What is on your mind today?"
                rows={5}
                value={entry.thoughts}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink">Plans for today</span>
              <textarea
                className={textareaClass}
                onChange={(e) => update({ plans: e.target.value })}
                placeholder="What will today look like, in order?"
                rows={5}
                value={entry.plans}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink">Ideas</span>
              <textarea
                className={textareaClass}
                onChange={(e) => update({ ideas: e.target.value })}
                placeholder="One idea per line — capture before it escapes."
                rows={4}
                value={entry.ideas}
              />
            </label>
            <div>
              <span className="mb-1.5 block text-sm font-medium text-ink">To complete</span>
              <ul className="space-y-2">
                {entry.todos.map((todo) => (
                  <li className="flex items-center gap-2" key={todo.id}>
                    <input
                      checked={todo.done}
                      className="size-4 accent-[#4e5aa8]"
                      onChange={() =>
                        update({
                          todos: entry.todos.map((t) =>
                            t.id === todo.id ? { ...t, done: !t.done } : t,
                          ),
                        })
                      }
                      type="checkbox"
                    />
                    <span className={`flex-1 text-sm ${todo.done ? 'text-muted line-through' : 'text-ink'}`}>
                      {todo.text}
                    </span>
                    <button
                      aria-label={`Remove ${todo.text}`}
                      className="rounded p-1 text-muted hover:text-danger"
                      onClick={() => update({ todos: entry.todos.filter((t) => t.id !== todo.id) })}
                      type="button"
                    >
                      <Trash2 aria-hidden className="size-4" />
                    </button>
                  </li>
                ))}
                {entry.todos.length === 0 && (
                  <li className="text-sm text-muted">Nothing listed yet for this day.</li>
                )}
              </ul>
              <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newTodo.trim()) return;
                  update({
                    todos: [...entry.todos, { id: crypto.randomUUID(), text: newTodo.trim(), done: false }],
                  });
                  setNewTodo('');
                }}
              >
                <input
                  aria-label="New thing to complete"
                  className="h-control flex-1 rounded-control border border-line-strong bg-surface px-3.5 text-sm text-ink placeholder:text-subtle"
                  onChange={(e) => setNewTodo(e.target.value)}
                  placeholder="Add something to complete…"
                  value={newTodo}
                />
                <Button type="submit" variant="secondary">
                  <Plus aria-hidden className="size-4" /> Add
                </Button>
              </form>
            </div>
          </div>
          <label className="mt-5 block">
            <span className="mb-1.5 block text-sm font-medium text-ink">Free note</span>
            <textarea
              className={textareaClass}
              onChange={(e) => update({ freeNote: e.target.value })}
              placeholder="Anything else — journal freely."
              rows={4}
              value={entry.freeNote}
            />
          </label>
          <p className="mt-3 text-xs text-muted">Autosaves as you type. Synced to your account when signed in.</p>
        </Card>

        <Card className="border-accent/40 bg-accent-soft/40">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
            <Sparkles aria-hidden className="size-5 text-accent" /> Last 7 days
            <Badge variant="information">{aiEndpoint ? 'AI summary' : 'On-device summary'}</Badge>
          </h2>
          <p className="mt-2 text-sm leading-6 text-ink">
            {aiSummary || summary.narrative}
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted">Days written</p>
              <p className="text-2xl font-semibold text-ink">{summary.daysWritten}/7</p>
              <ProgressBar showValue={false} value={(summary.daysWritten / 7) * 100} />
            </div>
            <div>
              <p className="text-xs text-muted">To-complete finished</p>
              <p className="text-2xl font-semibold text-ink">
                {summary.todosDone}/{summary.todosTotal}
              </p>
              <ProgressBar
                showValue={false}
                value={summary.todosTotal ? (summary.todosDone / summary.todosTotal) * 100 : 0}
              />
            </div>
            <div>
              <p className="text-xs text-muted">Current streak</p>
              <p className="text-2xl font-semibold text-ink">{summary.streak} days</p>
            </div>
          </div>
          {summary.themes.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {summary.themes.map((t) => (
                <Badge key={t.word} variant="neutral">
                  {t.word} ×{t.count}
                </Badge>
              ))}
            </div>
          )}
          {summary.ideas.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-medium text-ink">Ideas captured this week</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-muted">
                {summary.ideas.map((idea, i) => (
                  <li key={`${idea}-${i}`}>{idea}</li>
                ))}
              </ul>
            </div>
          )}
          {!aiEndpoint && (
            <p className="mt-4 text-xs text-muted">
              Generated on this device from your actual entries — no AI service is connected yet.
              An AI summarizer can replace it later via VITE_AI_SUMMARY_ENDPOINT.
            </p>
          )}
        </Card>

        <Card>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
              <CalendarDays aria-hidden className="size-5 text-accent" /> Previous days
            </h2>
            <div className="w-full max-w-xs">
              <Input
                label="Search past entries"
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search thoughts, plans, ideas…"
                value={search}
              />
            </div>
          </div>
          {searchResults.length === 0 ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-muted">
              <Search aria-hidden className="size-4" />
              {search ? 'No entries match that search.' : 'No previous entries yet — today is day one.'}
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {searchResults.slice(0, 30).map((e) => (
                <li key={e.date}>
                  <button
                    className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-surface-muted"
                    onClick={() => setDate(e.date)}
                    type="button"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-ink">
                        {new Date(`${e.date}T12:00:00`).toLocaleDateString(undefined, {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                        {e.date === todayKey ? ' · Today' : ''}
                      </span>
                      <span className="block truncate text-sm text-muted">
                        {(e.thoughts || e.plans || e.freeNote || e.ideas).split('\n').find(Boolean) ?? ''}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-muted">
                      {wordCount(e)} words
                      {e.todos.length > 0
                        ? ` · ${e.todos.filter((t) => t.done).length}/${e.todos.length} done`
                        : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
