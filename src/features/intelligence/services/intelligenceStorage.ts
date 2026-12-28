import { DEFAULT_MATTERS, type KeyEvent, type MatterAttribute, type SemesterTarget } from '../types/intelligence';
function read<T>(key: string, fallback: T): T {
  try { const raw = window.localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
}
function write(key: string, value: unknown) { try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } }
export function readCollection<T>(key: string): T[] { const v = read<unknown>(key, []); return Array.isArray(v) ? (v as T[]) : []; }
export const loadTargets = () => readCollection<SemesterTarget>('ilmora.targets.v1');
export function saveTarget(semesterId: string, targetSgpa: number) {
  const all = loadTargets().filter((t) => t.semesterId !== semesterId);
  all.push({ semesterId, targetSgpa, updatedAt: new Date().toISOString() });
  write('ilmora.targets.v1', all);
}
export const loadEvents = () => readCollection<KeyEvent>('ilmora.events.v1');
export const saveEvents = (events: KeyEvent[]) => write('ilmora.events.v1', events);
export const loadMatters = (): MatterAttribute[] => {
  const saved = readCollection<MatterAttribute>('ilmora.matters.v1');
  return saved.length ? saved : DEFAULT_MATTERS;
};
export const saveMatters = (m: MatterAttribute[]) => write('ilmora.matters.v1', m);

/** One-click realistic demo semester so first open is never an empty shell. */
export function seedDemoSemester() {
  const now = new Date().toISOString();
  const semId = crypto.randomUUID();
  const semesters = readCollection<Record<string, unknown>>('ilmora.semesters.v1');
  semesters.push({ id: semId, name: 'Semester 4', academicYear: '2026-27', semesterNumber: 4, startDate: '2027-02-01', endDate: '2027-06-15', status: 'active', createdAt: now });
  write('ilmora.semesters.v1', semesters);
  const defs = [
    { name: 'Design & Analysis of Algorithms', code: 'DAA', credits: 4, difficulty: 5, dependencies: 'DSA' },
    { name: 'Discrete Mathematical Structures', code: 'DMS', credits: 4, difficulty: 4, dependencies: 'Maths' },
    { name: 'Embedded Systems', code: 'ES', credits: 3, difficulty: 3, dependencies: 'ADLD' },
    { name: 'Computer Networks', code: 'CN', credits: 3, difficulty: 3, dependencies: 'OS' },
  ];
  const subjects = readCollection<Record<string, unknown>>('ilmora.subjects.v1');
  const assessments = readCollection<Record<string, unknown>>('ilmora.academicAssessments.v1');
  for (const d of defs) {
    const sid = crypto.randomUUID();
    subjects.push({ id: sid, semesterId: semId, courseTypeId: '', name: d.name, subjectCode: d.code, credits: d.credits, difficulty: d.difficulty, dependencies: d.dependencies, createdAt: now, updatedAt: now });
    assessments.push(
      { id: crypto.randomUUID(), semesterId: semId, subjectId: sid, title: `${d.code} CIE-1`, category: 'internal_test', maxMarks: 50, status: 'scheduled', createdAt: now, updatedAt: now },
      { id: crypto.randomUUID(), semesterId: semId, subjectId: sid, title: `${d.code} CIE-2`, category: 'internal_test', maxMarks: 50, status: 'scheduled', createdAt: now, updatedAt: now },
      { id: crypto.randomUUID(), semesterId: semId, subjectId: sid, title: `${d.code} SEE`, category: 'external_exam', maxMarks: 100, status: 'scheduled', createdAt: now, updatedAt: now },
    );
  }
  write('ilmora.subjects.v1', subjects);
  write('ilmora.academicAssessments.v1', assessments);
  saveTarget(semId, 9.2);
}
