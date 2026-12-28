import { useState } from 'react';
import { ArrowRight, Briefcase, CalendarClock, GraduationCap, Heart, Plus, Target, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Badge, Button, Card, EmptyState, Input, PageHeader, ProgressBar } from '@/components/ui';
import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';
import type { Semester } from '@/features/semesters/types/semester';
import type { Subject } from '@/features/subjects/types/subject';
import type { AcademicTask } from '@/features/tasks/types/academicTask';
import { loadEvents, loadMatters, loadTargets, readCollection, saveEvents, saveTarget, seedDemoSemester } from '../services/intelligenceStorage';
import type { KeyEvent } from '../types/intelligence';
import { calculateSuggestedMarks, daysUntil, requiredPercent } from '../utils/suggestedMarks';
import { RvceBreakdownView } from '@/features/performance/components/RvceBreakdownView';
import { calculateRvceBreakdown, isRvceSubject } from '@/features/performance/utils/rvceScheme';

interface DeadlineItem { id: string; title: string; date: string; kind: string; world: 'academics' | 'actual-work'; path?: string; }

export function DashboardPage() {
  const navigate = useNavigate();
  const semesters = readCollection<Semester>('ilmora.semesters.v1');
  const subjects = readCollection<Subject>('ilmora.subjects.v1');
  const tasks = readCollection<AcademicTask>('ilmora.academicTasks.v1');
  const assessments = readCollection<AcademicAssessment>('ilmora.academicAssessments.v1');
  const matters = loadMatters();
  const [events, setEvents] = useState<KeyEvent[]>(loadEvents);
  const [targets, setTargets] = useState(loadTargets);
  const [semesterId, setSemesterId] = useState(semesters.find((s) => s.status === 'active')?.id ?? semesters[0]?.id ?? '');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventWorld, setEventWorld] = useState<'academics' | 'actual-work'>('academics');

  const semester = semesters.find((s) => s.id === semesterId);
  const target = targets.find((t) => t.semesterId === semesterId)?.targetSgpa ?? 9.2;
  const semSubjects = subjects.filter((s) => s.semesterId === semesterId);
  const semAssessments = assessments.filter((a) => a.semesterId === semesterId);
  const suggested = calculateSuggestedMarks(semAssessments, semSubjects, target);

  const deadlines: DeadlineItem[] = [
    ...tasks.filter((t) => t.status !== 'completed' && t.dueDate).map((t) => ({ id: t.id, title: t.title, date: t.dueDate!, kind: 'Task', world: 'academics' as const, path: `/semesters/${t.semesterId}/tasks` })),
    ...assessments.filter((a) => a.obtainedMarks === undefined && a.assessmentDate && a.status === 'scheduled').map((a) => ({ id: a.id, title: a.title, date: a.assessmentDate!, kind: 'Assessment', world: 'academics' as const, path: `/semesters/${a.semesterId}/assessments` })),
    ...events.filter((e) => !e.done).map((e) => ({ id: e.id, title: e.title, date: e.deadline, kind: 'Key event', world: e.world })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const next = deadlines[0];
  const openTasks = tasks.filter((t) => t.status !== 'completed').length;
  const doneTasks = tasks.filter((t) => t.status === 'completed').length;
  const scored = semAssessments.filter((a) => a.obtainedMarks !== undefined);
  const avgPct = scored.length ? Math.round((scored.reduce((s, a) => s + (a.obtainedMarks! / a.maxMarks) * 100, 0) / scored.length) * 10) / 10 : null;
  const matterAvg = matters.length ? matters.reduce((s, m) => s + (m.checkIns.at(-1)?.score ?? 0), 0) / matters.length : 0;

  function addEvent() {
    if (!eventTitle.trim() || !eventDate) return;
    const nextEvents = [...events, { id: crypto.randomUUID(), title: eventTitle.trim(), deadline: eventDate, world: eventWorld, createdAt: new Date().toISOString() }];
    setEvents(nextEvents); saveEvents(nextEvents); setEventTitle(''); setEventDate('');
  }

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-page space-y-8">
        {semesters.length === 0 && (
          <Card className="border-accent/40 bg-accent-soft/50">
            <h2 className="font-semibold text-ink">Start with a demo semester</h2>
            <p className="mt-1 text-sm text-muted">Semester 4 subjects on the real RVCE scheme (best-2 CIE/quizzes, EL, SEE, lab + PBL), target SGPA 9.2. Edit or delete anything.</p>
            <Button className="mt-4" onClick={() => { seedDemoSemester(); window.location.reload(); }}>Load demo semester</Button>
          </Card>
        )}
        <PageHeader title="Dashboard" description="Two worlds, one operating system. Enter the world you want to work in." />

        {next && (
          <Card className="border-accent/40 bg-accent-soft/50">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wide text-accent uppercase">Work on this next · shortest deadline</p>
                <p className="mt-1 text-lg font-semibold text-ink">{next.title}</p>
                <p className="text-sm text-muted">{next.kind} · {daysUntil(next.date) < 0 ? `${-daysUntil(next.date)}d overdue` : daysUntil(next.date) === 0 ? 'due today' : `in ${daysUntil(next.date)}d`} · {next.date}</p>
              </div>
              {next.path && <Button onClick={() => navigate(next.path!)}>Open <ArrowRight aria-hidden className="size-4" /></Button>}
            </div>
          </Card>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <div className="flex items-center gap-2"><GraduationCap aria-hidden className="size-5 text-accent" /><h2 className="text-lg font-semibold text-ink">Academics</h2></div>
            <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div><dt className="text-xs text-muted">Subjects</dt><dd className="text-2xl font-semibold text-ink">{semSubjects.length}</dd></div>
              <div><dt className="text-xs text-muted">Open tasks</dt><dd className="text-2xl font-semibold text-ink">{openTasks}</dd></div>
              <div><dt className="text-xs text-muted">Avg scored</dt><dd className="text-2xl font-semibold text-ink">{avgPct === null ? '—' : `${avgPct}%`}</dd></div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={() => navigate(semester ? `/semesters/${semester.id}` : '/semesters')}>Enter academics <ArrowRight aria-hidden className="size-4" /></Button>
              <Button onClick={() => navigate('/semesters')} variant="outline">All semesters</Button>
              <Button onClick={() => navigate('/drive')} variant="outline">Drive folders</Button>
              <Button onClick={() => navigate('/journal')} variant="outline">Daily Notes</Button>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-2"><Briefcase aria-hidden className="size-5 text-accent" /><h2 className="text-lg font-semibold text-ink">Actual Work</h2></div>
            <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div><dt className="text-xs text-muted">Key events</dt><dd className="text-2xl font-semibold text-ink">{events.filter((e) => !e.done).length}</dd></div>
              <div><dt className="text-xs text-muted">Tasks done</dt><dd className="text-2xl font-semibold text-ink">{doneTasks}</dd></div>
              <div><dt className="text-xs text-muted">Matters avg</dt><dd className="text-2xl font-semibold text-ink">{matterAvg ? `${matterAvg.toFixed(1)}/5` : '—'}</dd></div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={() => navigate('/roadmap')}><Briefcase aria-hidden className="size-4" /> Employability roadmap</Button>
              <Button onClick={() => navigate('/matters')} variant="outline"><Heart aria-hidden className="size-4" /> What really matters</Button>
            </div>
          </Card>
        </div>

        <Card>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-ink"><Target aria-hidden className="size-5 text-accent" /> Target SGPA intelligence</h2>
              <p className="mt-1 text-sm text-muted">Suggested marks respect RVCE component caps and best-2-of-3 CIE/quiz rules, recalculate from every Actually Got you enter, and are weighted by subject difficulty.</p>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              {semesters.length > 1 && (
                <label className="text-sm text-muted">Semester
                  <select className="ml-2 h-control rounded-control border border-line-strong bg-surface px-3 text-sm text-ink" onChange={(e) => setSemesterId(e.target.value)} value={semesterId}>
                    {semesters.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </label>
              )}
              <label className="text-sm text-muted">Target SGPA
                <input className="ml-2 h-control w-24 rounded-control border border-line-strong bg-surface px-3 text-sm text-ink" max={10} min={5} onChange={(e) => { const v = Number(e.target.value); if (semesterId && v >= 5 && v <= 10) { saveTarget(semesterId, v); setTargets(loadTargets()); } }} step={0.1} type="number" value={target} />
              </label>
            </div>
          </div>
          <p className="mt-3 text-sm text-muted">On-track subject percentage for {target.toFixed(1)} SGPA: <strong className="text-ink">{requiredPercent(target)}%</strong></p>
          {semAssessments.length === 0 ? (
            <EmptyState icon={<Target className="size-5" />} heading="No assessments yet" description="Add assessments in a semester and suggested marks will appear here and beside every test." />
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead><tr className="border-b border-line text-muted"><th className="py-2 pr-3 font-medium">Assessment</th><th className="py-2 pr-3 font-medium">Subject</th><th className="py-2 pr-3 font-medium">Suggested</th><th className="py-2 font-medium">Actually got</th></tr></thead>
                <tbody>
                  {semAssessments.map((a) => (
                    <tr className="border-b border-line/60" key={a.id}>
                      <td className="py-2.5 pr-3 font-medium text-ink">{a.title}</td>
                      <td className="py-2.5 pr-3 text-muted">{semSubjects.find((s) => s.id === a.subjectId)?.name ?? '—'}</td>
                      <td className="py-2.5 pr-3">{a.obtainedMarks !== undefined ? <span className="text-muted">done</span> : <Badge variant={suggested.get(a.id)?.feasible === false ? 'danger' : 'information'}>{suggested.get(a.id)?.suggested ?? '—'} / {a.maxMarks}</Badge>}</td>
                      <td className="py-2.5">{a.obtainedMarks === undefined ? <Link className="text-accent underline" to={`/semesters/${a.semesterId}/assessments`}>Enter marks</Link> : `${a.obtainedMarks} / ${a.maxMarks}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {semSubjects.filter(isRvceSubject).length > 0 && (
            <div className="mt-6 space-y-4">
              <h3 className="text-sm font-semibold text-ink">RVCE marks breakdown by subject</h3>
              {semSubjects.filter(isRvceSubject).map((subject) => (
                <details className="rounded-control border border-line p-3" key={subject.id}>
                  <summary className="cursor-pointer text-sm font-medium text-ink">
                    {subject.name} · {subject.credits} credits
                  </summary>
                  <div className="mt-3">
                    <RvceBreakdownView
                      breakdown={calculateRvceBreakdown(subject, semAssessments)}
                      targetPercent={requiredPercent(target)}
                    />
                  </div>
                </details>
              ))}
            </div>
          )}
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink"><CalendarClock aria-hidden className="size-5 text-accent" /> Key events & deadlines</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
              <Input label="Event" onChange={(e) => setEventTitle(e.target.value)} placeholder="e.g. Hackathon submission" value={eventTitle} />
              <Input label="Deadline" onChange={(e) => setEventDate(e.target.value)} type="date" value={eventDate} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <select aria-label="World" className="h-control rounded-control border border-line-strong bg-surface px-3 text-sm text-ink" onChange={(e) => setEventWorld(e.target.value as KeyEvent['world'])} value={eventWorld}>
                <option value="academics">Academics</option><option value="actual-work">Actual Work</option>
              </select>
              <Button onClick={addEvent}><Plus aria-hidden className="size-4" /> Add event</Button>
            </div>
            <ul className="mt-4 space-y-2">
              {deadlines.slice(0, 8).map((d) => (
                <li className="flex items-center justify-between gap-3 rounded-control border border-line px-3 py-2 text-sm" key={`${d.kind}-${d.id}`}>
                  <span className="min-w-0"><span className="font-medium text-ink">{d.title}</span> <span className="text-muted">· {d.kind} · {d.date}</span></span>
                  <Badge variant={daysUntil(d.date) < 0 ? 'danger' : daysUntil(d.date) <= 2 ? 'warning' : 'neutral'}>{daysUntil(d.date) < 0 ? 'overdue' : `${daysUntil(d.date)}d`}</Badge>
                </li>
              ))}
              {deadlines.length === 0 && <li className="text-sm text-muted">No deadlines yet. Add a key event, task or assessment.</li>}
            </ul>
            {events.length > 0 && (
              <ul className="mt-3 space-y-1">
                {events.map((e) => (
                  <li className="flex items-center justify-between text-sm text-muted" key={e.id}>
                    <span>{e.title} · {e.deadline}</span>
                    <button aria-label={`Delete ${e.title}`} className="rounded p-1 hover:text-danger" onClick={() => { const n = events.filter((x) => x.id !== e.id); setEvents(n); saveEvents(n); }} type="button"><Trash2 aria-hidden className="size-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <h2 className="text-lg font-semibold text-ink">What really matters</h2>
            <p className="mt-1 text-sm text-muted">Engagement by attribute, latest check-in.</p>
            <ul className="mt-4 space-y-3">
              {matters.map((m) => (
                <li key={m.id}>
                  <div className="flex justify-between text-sm"><span className="font-medium text-ink">{m.name}</span><span className="text-muted">{m.checkIns.at(-1)?.score ?? 0}/5</span></div>
                  <ProgressBar value={(m.checkIns.at(-1)?.score ?? 0) * 20} />
                </li>
              ))}
            </ul>
            <Button className="mt-5" onClick={() => navigate('/matters')} variant="outline">Open check-ins</Button>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
