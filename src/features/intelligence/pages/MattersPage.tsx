import { useState } from 'react';
import { Plus } from 'lucide-react';
import { AppShell } from '@/components/layout';
import { Button, Card, Input, PageHeader, ProgressBar } from '@/components/ui';
import { loadMatters, saveMatters } from '../services/intelligenceStorage';
import type { MatterAttribute } from '../types/intelligence';

export function MattersPage() {
  const [matters, setMatters] = useState<MatterAttribute[]>(loadMatters);
  const [name, setName] = useState('');
  const [segment, setSegment] = useState('');
  const today = new Date().toISOString().slice(0, 10);

  function update(next: MatterAttribute[]) { setMatters(next); saveMatters(next); }
  function checkIn(id: string, score: number) {
    update(matters.map((m) => m.id === id
      ? { ...m, checkIns: [...m.checkIns.filter((c) => c.date !== today), { date: today, score }] }
      : m));
  }
  function addAttribute() {
    if (!name.trim()) return;
    update([...matters, { id: crypto.randomUUID(), segment: segment.trim() || 'Custom', name: name.trim(), checkIns: [] }]);
    setName(''); setSegment('');
  }

  const segments = [...new Set(matters.map((m) => m.segment))];
  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-page space-y-8">
        <PageHeader title="What really matters" description="Attributes classified into segments. Check in daily and trace engagement and progress over time." />
        {segments.map((seg) => (
          <section key={seg}>
            <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">{seg}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {matters.filter((m) => m.segment === seg).map((m) => {
                const latest = m.checkIns.at(-1);
                const avg = m.checkIns.length ? m.checkIns.reduce((s, c) => s + c.score, 0) / m.checkIns.length : 0;
                return (
                  <Card key={m.id}>
                    <h3 className="font-semibold text-ink">{m.name}</h3>
                    <p className="mt-1 text-sm text-muted">{m.checkIns.length} check-ins · average {avg ? avg.toFixed(1) : '—'}/5</p>
                    <div className="mt-3"><ProgressBar label={`${m.name} latest`} showValue={false} value={(latest?.score ?? 0) * 20} /></div>
                    <p className="mt-3 text-xs font-medium text-muted">Today&apos;s engagement</p>
                    <div className="mt-1.5 flex gap-1.5" role="group" aria-label={`Check in for ${m.name}`}>
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          aria-pressed={latest?.date === today && latest.score === score}
                          className={`h-10 flex-1 rounded-control border text-sm font-medium transition ${latest?.date === today && latest.score === score ? 'border-accent bg-accent text-on-accent' : 'border-line-strong bg-surface text-ink hover:bg-surface-muted'}`}
                          key={score}
                          onClick={() => checkIn(m.id, score)}
                          type="button"
                        >{score}</button>
                      ))}
                    </div>
                    {m.checkIns.length > 1 && (
                      <p className="mt-3 text-xs text-muted">Recent: {m.checkIns.slice(-7).map((c) => c.score).join(' · ')}</p>
                    )}
                  </Card>
                );
              })}
            </div>
          </section>
        ))}
        <Card>
          <h2 className="font-semibold text-ink">Add an attribute</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <Input label="Attribute" onChange={(e) => setName(e.target.value)} placeholder="e.g. Reading" value={name} />
            <Input label="Segment" onChange={(e) => setSegment(e.target.value)} placeholder="e.g. Knowledge" value={segment} />
            <Button onClick={addAttribute}><Plus aria-hidden className="size-4" /> Add</Button>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
