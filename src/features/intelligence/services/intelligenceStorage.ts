import { track } from '@/lib/analytics';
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
  track('target_sgpa_changed', { target_sgpa: targetSgpa });
}
export const loadEvents = () => readCollection<KeyEvent>('ilmora.events.v1');
export const saveEvents = (events: KeyEvent[]) => write('ilmora.events.v1', events);
export const loadMatters = (): MatterAttribute[] => {
  const saved = readCollection<MatterAttribute>('ilmora.matters.v1');
  return saved.length ? saved : DEFAULT_MATTERS;
};
export const saveMatters = (m: MatterAttribute[]) => { write('ilmora.matters.v1', m); track('matters_checkin_saved', { attributes: m.length }); };

/** One-click realistic demo semester so first open is never an empty shell. */
export function seedDemoSemester() {
  const now = new Date().toISOString();
  const semId = crypto.randomUUID();
  const semesters = readCollection<Record<string, unknown>>('ilmora.semesters.v1');
  semesters.push({ id: semId, name: 'Semester 4', academicYear: '2026-27', semesterNumber: 4, startDate: '2027-02-01', endDate: '2027-06-15', status: 'active', createdAt: now });
  write('ilmora.semesters.v1', semesters);
  const defs = [
    { name: 'Design & Analysis of Algorithms', code: 'DAA', credits: 4, difficulty: 5, dependencies: 'DSA', kind: 'theory_lab_4cr' },
    { name: 'Discrete Mathematical Structures', code: 'DMS', credits: 4, difficulty: 4, dependencies: 'Maths', kind: 'theory_4cr' },
    { name: 'Embedded Systems', code: 'ES', credits: 3, difficulty: 3, dependencies: 'ADLD', kind: 'theory_3cr' },
    { name: 'Computer Networks', code: 'CN', credits: 3, difficulty: 3, dependencies: 'OS', kind: 'theory_3cr' },
    { name: 'Design Thinking Lab', code: 'DTL', credits: 1, difficulty: 2, dependencies: '', kind: 'one_credit_50' },
  ];
  const subjects = readCollection<Record<string, unknown>>('ilmora.subjects.v1');
  const assessments = readCollection<Record<string, unknown>>('ilmora.academicAssessments.v1');
  const add = (sid: string, title: string, category: string, rvceComponent: string, maxMarks: number, obtainedMarks?: number) =>
    assessments.push({ id: crypto.randomUUID(), semesterId: semId, subjectId: sid, title, category, rvceComponent, maxMarks, obtainedMarks, status: obtainedMarks === undefined ? 'scheduled' : 'completed', createdAt: now, updatedAt: now });
  for (const d of defs) {
    const sid = crypto.randomUUID();
    subjects.push({ id: sid, semesterId: semId, courseTypeId: '', name: d.name, subjectCode: d.code, credits: d.credits, difficulty: d.difficulty, dependencies: d.dependencies, calculationMethod: 'rvce', rvceCourseKind: d.kind, theoryWeightPercent: 50, createdAt: now, updatedAt: now });
    if (d.kind === 'one_credit_50') {
      add(sid, `${d.code} total`, 'practical', 'one_credit', 50);
      continue;
    }
    // Real RVCE scheme: 3 CIEs (best 2 -> 40), 3 quizzes (best 2 -> 20), EL 40, SEE 100.
    add(sid, `${d.code} CIE-1`, 'internal_test', 'cie', 50, 42);
    add(sid, `${d.code} CIE-2`, 'internal_test', 'cie', 50, 38);
    add(sid, `${d.code} CIE-3`, 'internal_test', 'cie', 50, 45);
    add(sid, `${d.code} Quiz-1`, 'quiz', 'quiz', 10, 8);
    add(sid, `${d.code} Quiz-2`, 'quiz', 'quiz', 10, 9);
    add(sid, `${d.code} Quiz-3`, 'quiz', 'quiz', 10);
    add(sid, `${d.code} EL project`, 'project', 'el', 40);
    add(sid, `${d.code} SEE`, 'external_exam', 'see', 100);
    if (d.kind === 'theory_lab_4cr') {
      add(sid, `${d.code} Lab CIE`, 'practical', 'lab_cie', 10, 9);
      add(sid, `${d.code} Lab record`, 'practical', 'lab_record', 20);
      add(sid, `${d.code} PBL internal`, 'project', 'pbl_internal', 20);
      add(sid, `${d.code} Lab SEE — PBL presentation`, 'external_exam', 'lab_see_pbl', 50);
    }
  }
  write('ilmora.subjects.v1', subjects);
  write('ilmora.academicAssessments.v1', assessments);
  saveTarget(semId, 9.2);
}
