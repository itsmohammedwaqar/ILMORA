import { useMemo, useState } from 'react';
import { Briefcase, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/layout';
import { Badge, Button, Card, Input, PageHeader, ProgressBar } from '@/components/ui';

/**
 * Actual Work roadmap: what the real job market needs from a CS engineer in
 * the AI era, beside CGPA. Curated domains are seeded once (only if empty);
 * Mohammed's edits are never overwritten. Stored in ilmora.roadmap.v1
 * (synced via Supabase).
 */

export interface RoadmapAction {
  id: string;
  text: string;
  done: boolean;
}

export interface RoadmapDomain {
  id: string;
  name: string;
  why: string;
  subSkills: string[];
  weight: number; // relative importance for readiness %
  targetLevel: number; // 0-5
  currentLevel: number; // 0-5
  actions: RoadmapAction[];
  resources: string;
  lastWorkedAt?: string; // YYYY-MM-DD
  custom?: boolean;
}

const STORAGE_KEY = 'ilmora.roadmap.v1';

function seed(): RoadmapDomain[] {
  const make = (
    name: string,
    why: string,
    subSkills: string[],
    weight: number,
    targetLevel: number,
    actions: string[],
  ): RoadmapDomain => ({
    id: crypto.randomUUID(),
    name,
    why,
    subSkills,
    weight,
    targetLevel,
    currentLevel: 0,
    actions: actions.map((text) => ({ id: crypto.randomUUID(), text, done: false })),
    resources: '',
  });
  return [
    make('DSA & Problem Solving', 'Still the first filter in almost every product-company interview, AI era or not. Pattern fluency beats memorised solutions.', ['Arrays & strings', 'Linked lists, stacks, queues', 'Trees & graphs', 'DP', 'Binary search, two pointers, sliding window'], 5, 4, ['Solve 3 problems a week, timed', 'Revise one pattern every Sunday', 'Track solved count + weak patterns']),
    make('Core CS Fundamentals', 'OS, DBMS, networks and OOP are asked in interviews and decide whether you understand the systems you build on.', ['Operating systems', 'DBMS & normalisation', 'Computer networks', 'OOP & design principles'], 4, 4, ['One core subject deep-dive per month', 'Write one-page revision notes per topic']),
    make('Development (Web / Full-stack)', 'Employers hire people who can ship. One stack, end to end, with real projects beats five half-learned frameworks.', ['HTML/CSS/JS depth', 'React + TypeScript', 'APIs & auth', 'Deployment'], 5, 4, ['Ship one real project per semester', 'Keep ILMORA as the flagship build']),
    make('System Design Basics', 'Even for freshers, explaining how a system scales separates candidates. Grows in importance every year of your career.', ['Load balancing & caching', 'Database choices', 'Queues & async', 'API design'], 3, 3, ['One design case study a month', 'Draw the architecture of every project you build']),
    make('AI / ML & Using AI Tools', 'In 2026 the skill is building with AI and judging its output, not competing with it. Prompting, APIs, and verification are job skills now.', ['LLM APIs & prompting', 'RAG basics', 'ML fundamentals', 'Verifying AI output'], 4, 3, ['Add one AI feature to a project', 'Learn embeddings + vector search basics']),
    make('Databases & SQL', 'Every real product stores data. SQL fluency is tested directly and used daily.', ['SQL queries & joins', 'Indexing', 'Postgres / Supabase', 'Transactions'], 4, 4, ['20 SQL problems', 'Design a schema for one project properly']),
    make('Cloud & DevOps Basics', 'Shipping is part of the job: Git workflows, CI, hosting, environment variables, logs.', ['Git & GitHub workflows', 'CI/CD basics', 'Vercel / cloud hosting', 'Linux basics'], 3, 3, ['Auto-deploy every project', 'Learn 20 essential Linux commands']),
    make('Git, GitHub & Open Source', 'Your GitHub is your public proof of work. Consistent, clean history reads as employable.', ['Clean commits & READMEs', 'Issues & PRs', 'One open-source contribution'], 3, 3, ['Push every ILMORA step', 'One external PR this year']),
    make('Communication & English', 'Interviews, standups, and writing decide offers between equal coders. Explaining clearly is a trainable skill.', ['Spoken English fluency', 'Technical writing', 'Presenting projects', 'LinkedIn presence'], 4, 4, ['Explain one topic aloud daily', 'Write project READMEs like documentation']),
    make('Aptitude & Interview Prep', 'Campus placement rounds still start with aptitude and HR screens. Cheap marks if prepared, fatal if ignored.', ['Quantitative aptitude', 'Logical reasoning', 'HR questions', 'Mock interviews'], 3, 4, ['Weekly aptitude set', 'One mock interview a month']),
    make('Projects & Portfolio', 'Proof beats claims. Two deep, deployed, documented projects outweigh ten tutorial clones.', ['Flagship project (ILMORA)', 'Second domain project', 'Portfolio site', 'Demo videos'], 5, 4, ['Keep ILMORA live and improving', 'Record a 2-minute demo per project']),
    make('Internships & Placement Prep', 'Internships convert to offers and de-risk placements. Applications are a numbers + targeting game.', ['Resume (one page, quantified)', 'Target company list', 'Referrals & networking', 'Application tracker'], 4, 4, ['Resume v1 ready', 'Apply to 5 internships a month in season']),
  ];
}

function loadDomains(): RoadmapDomain[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      const seeded = seed();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RoadmapDomain[]) : [];
  } catch {
    return [];
  }
}

function saveDomains(domains: RoadmapDomain[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(domains));
}

function domainProgress(d: RoadmapDomain): number {
  const levelPct = d.targetLevel > 0 ? Math.min(100, (d.currentLevel / d.targetLevel) * 100) : 100;
  if (d.actions.length === 0) return Math.round(levelPct);
  const actionPct = (d.actions.filter((a) => a.done).length / d.actions.length) * 100;
  return Math.round(levelPct * 0.7 + actionPct * 0.3);
}

const levelLabel = ['Not started', 'Aware', 'Learning', 'Comfortable', 'Strong', 'Interview-ready'];

export function RoadmapPage() {
  const [domains, setDomains] = useState<RoadmapDomain[]>(loadDomains);
  const [newName, setNewName] = useState('');
  const [newWhy, setNewWhy] = useState('');
  const [actionDrafts, setActionDrafts] = useState<Record<string, string>>({});
  const todayKey = new Date().toISOString().slice(0, 10);

  const readiness = useMemo(() => {
    const totalWeight = domains.reduce((s, d) => s + d.weight, 0);
    if (totalWeight === 0) return 0;
    return Math.round(
      domains.reduce((s, d) => s + domainProgress(d) * d.weight, 0) / totalWeight,
    );
  }, [domains]);

  function persist(next: RoadmapDomain[]) {
    setDomains(next);
    saveDomains(next);
  }

  function patch(id: string, changes: Partial<RoadmapDomain>, touch = true) {
    persist(
      domains.map((d) =>
        d.id === id ? { ...d, ...changes, ...(touch ? { lastWorkedAt: todayKey } : {}) } : d,
      ),
    );
  }

  function addDomain() {
    if (!newName.trim()) return;
    persist([
      ...domains,
      {
        id: crypto.randomUUID(),
        name: newName.trim(),
        why: newWhy.trim(),
        subSkills: [],
        weight: 3,
        targetLevel: 3,
        currentLevel: 0,
        actions: [],
        resources: '',
        custom: true,
      },
    ]);
    setNewName('');
    setNewWhy('');
  }

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-page space-y-8">
        <PageHeader
          title="Actual Work Roadmap"
          description="Besides CGPA: what the real job market needs from a CS engineer in 2026, the AI era. Curate the domains, track your level and next actions in each, and watch overall employability readiness move."
        />

        <Card className="border-accent/40 bg-accent-soft/40">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-sm font-medium text-muted">
                <Briefcase aria-hidden className="size-4 text-accent" /> Employability readiness
              </p>
              <p className="mt-1 text-4xl font-semibold text-ink">{readiness}%</p>
              <p className="mt-1 text-sm text-muted">
                Weighted across {domains.length} domains (level vs target counts 70%, completed
                next actions 30%).
              </p>
            </div>
            <div className="w-full max-w-sm">
              <ProgressBar label="Overall" value={readiness} />
              <p className="mt-2 text-xs text-muted">
                Honest levels only — this number is for you, not for show. Update a domain the day
                you actually work on it.
              </p>
            </div>
          </div>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          {domains.map((domain) => {
            const progress = domainProgress(domain);
            return (
              <Card key={domain.id}>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold text-ink">{domain.name}</h2>
                  <span className="flex shrink-0 items-center gap-2">
                    <Badge variant={progress >= 75 ? 'success' : progress >= 40 ? 'information' : 'neutral'}>
                      {progress}%
                    </Badge>
                    <button
                      aria-label={`Delete ${domain.name}`}
                      className="rounded p-1 text-muted hover:text-danger"
                      onClick={() => persist(domains.filter((d) => d.id !== domain.id))}
                      type="button"
                    >
                      <Trash2 aria-hidden className="size-4" />
                    </button>
                  </span>
                </div>
                {domain.why && <p className="mt-1 text-sm leading-6 text-muted">{domain.why}</p>}
                {domain.subSkills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {domain.subSkills.map((skill) => (
                      <Badge key={skill} variant="neutral">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                )}
                <div className="mt-4">
                  <ProgressBar label="Progress" value={progress} />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <label className="text-sm text-muted">
                    Current level
                    <select
                      className="mt-1 h-control w-full rounded-control border border-line-strong bg-surface px-3 text-sm text-ink"
                      onChange={(e) => patch(domain.id, { currentLevel: Number(e.target.value) })}
                      value={domain.currentLevel}
                    >
                      {levelLabel.map((label, i) => (
                        <option key={label} value={i}>
                          {i} · {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm text-muted">
                    Target level
                    <select
                      className="mt-1 h-control w-full rounded-control border border-line-strong bg-surface px-3 text-sm text-ink"
                      onChange={(e) => patch(domain.id, { targetLevel: Number(e.target.value) }, false)}
                      value={domain.targetLevel}
                    >
                      {[1, 2, 3, 4, 5].map((i) => (
                        <option key={i} value={i}>
                          {i} · {levelLabel[i]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <p className="mt-4 text-sm font-medium text-ink">Next actions</p>
                <ul className="mt-2 space-y-2">
                  {domain.actions.map((action) => (
                    <li className="flex items-center gap-2" key={action.id}>
                      <input
                        checked={action.done}
                        className="size-4 accent-[#4e5aa8]"
                        onChange={() =>
                          patch(domain.id, {
                            actions: domain.actions.map((a) =>
                              a.id === action.id ? { ...a, done: !a.done } : a,
                            ),
                          })
                        }
                        type="checkbox"
                      />
                      <span className={`flex-1 text-sm ${action.done ? 'text-muted line-through' : 'text-ink'}`}>
                        {action.text}
                      </span>
                      <button
                        aria-label={`Remove action ${action.text}`}
                        className="rounded p-1 text-muted hover:text-danger"
                        onClick={() =>
                          patch(
                            domain.id,
                            { actions: domain.actions.filter((a) => a.id !== action.id) },
                            false,
                          )
                        }
                        type="button"
                      >
                        <Trash2 aria-hidden className="size-4" />
                      </button>
                    </li>
                  ))}
                  {domain.actions.length === 0 && (
                    <li className="text-sm text-muted">No next actions yet — add the smallest next step.</li>
                  )}
                </ul>
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = (actionDrafts[domain.id] ?? '').trim();
                    if (!text) return;
                    patch(domain.id, {
                      actions: [...domain.actions, { id: crypto.randomUUID(), text, done: false }],
                    });
                    setActionDrafts((prev) => ({ ...prev, [domain.id]: '' }));
                  }}
                >
                  <input
                    aria-label={`New action for ${domain.name}`}
                    className="h-control flex-1 rounded-control border border-line-strong bg-surface px-3.5 text-sm text-ink placeholder:text-subtle"
                    onChange={(e) =>
                      setActionDrafts((prev) => ({ ...prev, [domain.id]: e.target.value }))
                    }
                    placeholder="Add a next action…"
                    value={actionDrafts[domain.id] ?? ''}
                  />
                  <Button type="submit" variant="secondary">
                    <Plus aria-hidden className="size-4" /> Add
                  </Button>
                </form>

                <label className="mt-4 block">
                  <span className="mb-1.5 block text-sm font-medium text-ink">Resources note</span>
                  <textarea
                    className="w-full rounded-control border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-subtle focus-visible:outline-2"
                    onChange={(e) => patch(domain.id, { resources: e.target.value }, false)}
                    placeholder="Courses, links, mentors, books for this domain…"
                    rows={2}
                    value={domain.resources}
                  />
                </label>
                <p className="mt-2 text-xs text-muted">
                  {domain.lastWorkedAt
                    ? `Last worked on: ${domain.lastWorkedAt}`
                    : 'Not worked on yet — today is a good day to start.'}
                </p>
              </Card>
            );
          })}
        </div>

        <Card>
          <h2 className="text-lg font-semibold text-ink">Add your own domain</h2>
          <p className="mt-1 text-sm text-muted">
            Anything else the market will ask of you — add it and track it the same way.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Input
              label="Domain name"
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Competitive programming"
              value={newName}
            />
            <Input
              label="Why it matters"
              onChange={(e) => setNewWhy(e.target.value)}
              placeholder="One line on why employers care"
              value={newWhy}
            />
          </div>
          <Button className="mt-4" disabled={!newName.trim()} onClick={addDomain}>
            <Plus aria-hidden className="size-4" /> Add domain
          </Button>
        </Card>
      </div>
    </AppShell>
  );
}
