import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';
import type { Subject } from '@/features/subjects/types/subject';

/** Percentage needed in a subject to be on track for the target SGPA.
 *  Grade bands are roughly 10 points of percentage per grade point (90+ = 10),
 *  so target 9.2 needs about 90% with a small safety margin. */
export function requiredPercent(targetSgpa: number): number {
  return Math.min(98, Math.max(40, Math.round((targetSgpa * 10 - 2) * 10) / 10));
}

export interface SuggestedMark { assessmentId: string; suggested: number; feasible: boolean; }

/**
 * Suggested marks for every pending assessment in a semester.
 * Per subject: total needed = required% of all max marks; subtract marks
 * already obtained (Actually Got, constant); distribute the remainder over
 * pending assessments proportional to max marks, eased for harder subjects
 * (difficulty 1-5: harder subjects get a slightly lower per-test bar, easier
 * subjects carry more of the load). Recalculates dynamically as actuals land.
 */
export function calculateSuggestedMarks(
  assessments: AcademicAssessment[], subjects: Subject[], targetSgpa: number,
): Map<string, SuggestedMark> {
  const result = new Map<string, SuggestedMark>();
  const req = requiredPercent(targetSgpa) / 100;
  for (const subject of subjects) {
    const mine = assessments.filter((a) => a.subjectId === subject.id && a.status !== 'cancelled');
    if (!mine.length) continue;
    const totalMax = mine.reduce((s, a) => s + a.maxMarks, 0);
    const obtained = mine.reduce((s, a) => s + (a.obtainedMarks ?? 0), 0);
    const pending = mine.filter((a) => a.obtainedMarks === undefined);
    const pendingMax = pending.reduce((s, a) => s + a.maxMarks, 0);
    if (!pending.length || pendingMax === 0) continue;
    const stillNeeded = Math.max(0, req * totalMax - obtained);
    const difficulty = subject.difficulty ?? 3;
    const ease = 1 + (3 - difficulty) * 0.03; // easier subject: aim a touch higher
    for (const a of pending) {
      const raw = (stillNeeded * (a.maxMarks / pendingMax)) * ease;
      const suggested = Math.min(a.maxMarks, Math.ceil(raw * 2) / 2);
      result.set(a.id, { assessmentId: a.id, suggested, feasible: raw <= a.maxMarks });
    }
  }
  return result;
}

export function daysUntil(dateIso: string): number {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = new Date(`${dateIso}T00:00:00`);
  return Math.round((d.getTime() - today.getTime()) / 86400000);
}
