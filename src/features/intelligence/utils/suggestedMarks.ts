import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';
import {
  calculateRvceBreakdown,
  finalPointsPerRawMark,
  inferRvceComponent,
  isRvceSubject,
} from '@/features/performance/utils/rvceScheme';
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
 * RVCE subjects: suggestions respect component caps and best-2-of-3 rules —
 * secured final points come from the RVCE breakdown (raw -> scaled), the
 * remaining need is distributed over pending components in proportion to
 * the final points each can still contribute, and a pending CIE/quiz that
 * must beat an already-counted score to count is suggested above that bar.
 * Legacy subjects keep the proportional distribution. Difficulty eases the
 * bar slightly for harder subjects. Recalculates as actuals land.
 */
export function calculateSuggestedMarks(
  assessments: AcademicAssessment[], subjects: Subject[], targetSgpa: number,
): Map<string, SuggestedMark> {
  const result = new Map<string, SuggestedMark>();
  const req = requiredPercent(targetSgpa) / 100;
  for (const subject of subjects) {
    const mine = assessments.filter((a) => a.subjectId === subject.id && a.status !== 'cancelled');
    if (!mine.length) continue;
    const difficulty = subject.difficulty ?? 3;
    const ease = 1 + (3 - difficulty) * 0.03;

    if (isRvceSubject(subject)) {
      const breakdown = calculateRvceBreakdown(subject, mine);
      const pending = mine.filter((a) => a.obtainedMarks === undefined);
      if (!pending.length) continue;
      // Final points each pending assessment can still add.
      const capacity = new Map<string, number>();
      for (const a of pending) {
        const component = inferRvceComponent(a);
        const line = breakdown.lines.find((l) => l.component === component);
        if (!line || line.complete) continue;
        const perMark = finalPointsPerRawMark(subject, component, a.maxMarks);
        const headroom = Math.max(0, line.scaledMax - line.scaledObtained);
        capacity.set(a.id, Math.min(a.maxMarks * perMark, headroom));
      }
      const totalCapacity = [...capacity.values()].reduce((s, v) => s + v, 0);
      if (totalCapacity <= 0) continue;
      const stillNeeded = Math.max(0, req * 100 - breakdown.secured);
      for (const a of pending) {
        const cap = capacity.get(a.id);
        if (cap === undefined) continue;
        const component = inferRvceComponent(a);
        const perMark = finalPointsPerRawMark(subject, component, a.maxMarks);
        if (perMark <= 0) continue;
        const shareFinal = (stillNeeded * (cap / totalCapacity)) * ease;
        let raw = shareFinal / perMark;
        // Best-2: to count at all, a pending CIE/quiz must beat the lowest
        // counted score in its group (when two are already counted).
        if (component === 'cie' || component === 'quiz') {
          const counted = mine.filter(
            (x) => inferRvceComponent(x) === component && x.obtainedMarks !== undefined,
          ).sort((x, y) => (y.obtainedMarks! / y.maxMarks) - (x.obtainedMarks! / x.maxMarks));
          if (counted.length >= 2) {
            const bar = (counted[1].obtainedMarks! / counted[1].maxMarks) * a.maxMarks;
            if (raw <= bar) raw = bar + 0.5;
          }
        }
        const suggested = Math.min(a.maxMarks, Math.ceil(raw * 2) / 2);
        result.set(a.id, { assessmentId: a.id, suggested, feasible: raw <= a.maxMarks && stillNeeded <= totalCapacity });
      }
      continue;
    }

    const totalMax = mine.reduce((s, a) => s + a.maxMarks, 0);
    const obtained = mine.reduce((s, a) => s + (a.obtainedMarks ?? 0), 0);
    const pending = mine.filter((a) => a.obtainedMarks === undefined);
    const pendingMax = pending.reduce((s, a) => s + a.maxMarks, 0);
    if (!pending.length || pendingMax === 0) continue;
    const stillNeeded = Math.max(0, req * totalMax - obtained);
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
