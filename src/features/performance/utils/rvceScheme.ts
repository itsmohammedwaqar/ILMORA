import type {
  AcademicAssessment,
  RvceComponent,
} from '@/features/assessments/types/academicAssessment';
import type { RvceCourseKind, Subject } from '@/features/subjects/types/subject';

/**
 * RVCE marks-distribution scheme (Mohammed's spec, 28 Dec 2026).
 *
 * Theory (3cr, and Maths-type 4cr theory-only):
 *   Internals raw 100 -> scaled 50:
 *     3 CIEs, best 2 count; best-two accumulated out of 100, reduced to 40
 *     3 quizzes, best 2 count, 10 each = 20
 *     EL project = 40
 *   SEE paper 100 -> scaled 50. Course total out of 100 for grade points.
 * Theory + Lab (4cr): theory as above (scaled 100) PLUS lab 100:
 *   lab internal 50 = 10 lab CIE + 20 record + 20 PBL
 *   lab SEE 50 = PBL presentation        => PBL total raw weight = 70
 *   course total theory 100 + lab 100 = 200 -> scaled to 100
 *   (theory/lab share configurable via subject.theoryWeightPercent, default 50/50)
 * 1-credit: 50 marks total; percentage = marks / 50 * 100.
 */

export interface RvceComponentLine {
  component: RvceComponent;
  label: string;
  /** Raw marks counted toward this component (after best-2 selection). */
  rawObtained: number;
  rawMax: number;
  /** Contribution to the final course total out of 100. */
  scaledObtained: number;
  scaledMax: number;
  countedIds: string[];
  droppedIds: string[];
  pendingIds: string[];
  /** True when no more marks can change this line. */
  complete: boolean;
  note?: string;
}

export interface RvceBreakdown {
  kind: Exclude<RvceCourseKind, 'custom'>;
  lines: RvceComponentLine[];
  /** Final course total secured so far, out of 100. */
  secured: number;
  /** Best possible final total if every pending component is maxed. */
  maxPossible: number;
  complete: boolean;
  /** Theory internals raw /100 and scaled /50 (theory kinds only). */
  internalRaw?: number;
  internalScaled?: number;
  seeRaw?: number;
  seeScaled?: number;
  labInternal?: number; // /50
  labSee?: number; // /50
  /** PBL raw total (internal 20 + lab SEE 50) for theory+lab. */
  pblRawTotal?: number;
  pblRawMax?: number;
  /** Assessment ids not feeding the scheme (shown, never silently counted). */
  unmappedIds: string[];
}

const THEORY_COMPONENTS: RvceComponent[] = ['cie', 'quiz', 'el', 'see'];
const LAB_COMPONENTS: RvceComponent[] = ['lab_cie', 'lab_record', 'pbl_internal', 'lab_see_pbl'];

export function isRvceSubject(subject: Pick<Subject, 'calculationMethod' | 'rvceCourseKind'>): boolean {
  return (
    subject.calculationMethod === 'rvce' ||
    (subject.rvceCourseKind !== undefined && subject.rvceCourseKind !== 'custom')
  );
}

export function rvceKindOf(
  subject: Pick<Subject, 'credits' | 'rvceCourseKind'>,
): Exclude<RvceCourseKind, 'custom'> {
  if (subject.rvceCourseKind && subject.rvceCourseKind !== 'custom') return subject.rvceCourseKind;
  // Legacy subject switched to rvce method without a kind: infer from credits.
  if (subject.credits === 1) return 'one_credit_50';
  if (subject.credits >= 4) return 'theory_4cr';
  return 'theory_3cr';
}

/** Infer the scheme component for records saved before rvceComponent existed. */
export function inferRvceComponent(assessment: AcademicAssessment): RvceComponent {
  if (assessment.rvceComponent) return assessment.rvceComponent;
  const title = assessment.title.toLowerCase();
  if (title.includes('pbl') && (title.includes('see') || title.includes('present') || title.includes('external'))) return 'lab_see_pbl';
  if (title.includes('pbl')) return 'pbl_internal';
  if (title.includes('record')) return 'lab_record';
  if (title.includes('lab') && title.includes('cie')) return 'lab_cie';
  if (/\bel\b|experiential/.test(title)) return 'el';
  switch (assessment.category) {
    case 'internal_test':
      return 'cie';
    case 'quiz':
      return 'quiz';
    case 'external_exam':
      return title.includes('lab') ? 'lab_see_pbl' : 'see';
    case 'project':
      return 'el';
    case 'practical':
      return 'lab_cie';
    default:
      return 'other';
  }
}

function norm(assessment: AcademicAssessment, cap: number): number {
  if (assessment.obtainedMarks === undefined || assessment.maxMarks <= 0) return 0;
  return Math.min(cap, (assessment.obtainedMarks / assessment.maxMarks) * cap);
}

interface GroupSpec {
  component: RvceComponent;
  label: string;
  /** Cap each individual assessment is normalised to. */
  perItemCap: number;
  /** Cap for the whole group in raw scheme marks. */
  groupCap: number;
  bestOf?: number;
}

function groupLine(
  spec: GroupSpec,
  items: AcademicAssessment[],
  /** Multiplier from raw group marks to final-total (out of 100) points. */
  rawToFinal: number,
): RvceComponentLine {
  const scored = items.filter((a) => a.obtainedMarks !== undefined);
  const pending = items.filter((a) => a.obtainedMarks === undefined);
  const ranked = [...scored].sort((a, b) => norm(b, spec.perItemCap) - norm(a, spec.perItemCap));
  const keep = spec.bestOf ?? ranked.length;
  const counted = ranked.slice(0, keep);
  const dropped = ranked.slice(keep);
  // CIE: best-two accumulated out of 100 (2 x 50) then reduced to 40 => x0.4.
  const rawObtained = Math.min(
    spec.groupCap,
    counted.reduce((sum, a) => sum + norm(a, spec.perItemCap), 0) *
      (spec.bestOf ? spec.groupCap / (spec.bestOf * spec.perItemCap) : 1),
  );
  const canStillChange =
    pending.length > 0 &&
    // A pending best-of item only matters if it could enter the counted set.
    (!spec.bestOf || counted.length < spec.bestOf || rawObtained < spec.groupCap);
  return {
    component: spec.component,
    label: spec.label,
    rawObtained: round2(rawObtained),
    rawMax: spec.groupCap,
    scaledObtained: round2(rawObtained * rawToFinal),
    scaledMax: round2(spec.groupCap * rawToFinal),
    countedIds: counted.map((a) => a.id),
    droppedIds: dropped.map((a) => a.id),
    pendingIds: pending.map((a) => a.id),
    complete: items.length > 0 && !canStillChange,
    note: spec.bestOf
      ? `Best ${spec.bestOf} of ${Math.max(items.length, spec.bestOf + 1)} count${dropped.length ? ` · dropped: ${dropped.map((a) => a.title).join(', ')}` : ''}`
      : undefined,
  };
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateRvceBreakdown(
  subject: Subject,
  assessments: AcademicAssessment[],
): RvceBreakdown {
  const kind = rvceKindOf(subject);
  const eligible = assessments.filter(
    (a) => a.subjectId === subject.id && a.semesterId === subject.semesterId && a.status !== 'cancelled',
  );
  const byComponent = new Map<RvceComponent, AcademicAssessment[]>();
  for (const a of eligible) {
    const component = inferRvceComponent(a);
    byComponent.set(component, [...(byComponent.get(component) ?? []), a]);
  }
  const get = (c: RvceComponent) => byComponent.get(c) ?? [];

  if (kind === 'one_credit_50') {
    const items = [...get('one_credit'), ...get('other')];
    const line = groupLine(
      { component: 'one_credit', label: 'Course total (50 marks)', perItemCap: 50, groupCap: 50 },
      items,
      2, // /50 -> percentage out of 100
    );
    // Multiple entries: raw is the capped sum of actual marks, not normalised each.
    if (items.length > 1) {
      const raw = Math.min(50, items.reduce((s, a) => s + (a.obtainedMarks ?? 0), 0));
      line.rawObtained = round2(raw);
      line.scaledObtained = round2(raw * 2);
    }
    const mapped = new Set(items.map((a) => a.id));
    return finish(kind, [line], eligible.filter((a) => !mapped.has(a.id)).map((a) => a.id));
  }

  const isLab = kind === 'theory_lab_4cr';
  const theoryShare = isLab ? clampShare(subject.theoryWeightPercent) / 100 : 1;
  const labShare = isLab ? 1 - theoryShare : 0;
  // Theory internals raw 100 -> 50, SEE 100 -> 50; then theory total /100
  // takes theoryShare of the final 100. Lab raw 100 takes labShare.
  const internalToFinal = 0.5 * theoryShare;
  const lines: RvceComponentLine[] = [
    groupLine({ component: 'cie', label: 'CIE — best 2 of 3 (→ 40)', perItemCap: 50, groupCap: 40, bestOf: 2 }, get('cie'), internalToFinal),
    groupLine({ component: 'quiz', label: 'Quizzes — best 2 of 3 (→ 20)', perItemCap: 10, groupCap: 20, bestOf: 2 }, get('quiz'), internalToFinal),
    groupLine({ component: 'el', label: 'EL project (40)', perItemCap: 40, groupCap: 40 }, get('el'), internalToFinal),
    groupLine({ component: 'see', label: 'SEE paper (100 → 50)', perItemCap: 100, groupCap: 100 }, get('see'), 0.5 * theoryShare),
  ];
  if (isLab) {
    lines.push(
      groupLine({ component: 'lab_cie', label: 'Lab CIE (10)', perItemCap: 10, groupCap: 10 }, get('lab_cie'), labShare),
      groupLine({ component: 'lab_record', label: 'Lab record (20)', perItemCap: 20, groupCap: 20 }, get('lab_record'), labShare),
      groupLine({ component: 'pbl_internal', label: 'PBL internal (20)', perItemCap: 20, groupCap: 20 }, get('pbl_internal'), labShare),
      groupLine({ component: 'lab_see_pbl', label: 'Lab SEE — PBL presentation (50)', perItemCap: 50, groupCap: 50 }, get('lab_see_pbl'), labShare),
    );
  }
  const mappedComponents = new Set<RvceComponent>([...THEORY_COMPONENTS, ...(isLab ? LAB_COMPONENTS : [])]);
  const unmappedIds = eligible
    .filter((a) => !mappedComponents.has(inferRvceComponent(a)))
    .map((a) => a.id);

  const line = (c: RvceComponent) => lines.find((l) => l.component === c)!;
  const internalRaw = round2(line('cie').rawObtained + line('quiz').rawObtained + line('el').rawObtained);
  const breakdown = finish(kind, lines, unmappedIds);
  breakdown.internalRaw = internalRaw;
  breakdown.internalScaled = round2(internalRaw / 2);
  breakdown.seeRaw = line('see').rawObtained;
  breakdown.seeScaled = round2(line('see').rawObtained / 2);
  if (isLab) {
    breakdown.labInternal = round2(
      line('lab_cie').rawObtained + line('lab_record').rawObtained + line('pbl_internal').rawObtained,
    );
    breakdown.labSee = line('lab_see_pbl').rawObtained;
    breakdown.pblRawTotal = round2(line('pbl_internal').rawObtained + line('lab_see_pbl').rawObtained);
    breakdown.pblRawMax = 70;
  }
  return breakdown;
}

function clampShare(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return 50;
  return Math.min(100, Math.max(0, value));
}

function finish(
  kind: RvceBreakdown['kind'],
  lines: RvceComponentLine[],
  unmappedIds: string[],
): RvceBreakdown {
  const secured = round2(lines.reduce((s, l) => s + l.scaledObtained, 0));
  const remaining = lines
    .filter((l) => !l.complete)
    .reduce((s, l) => s + Math.max(0, l.scaledMax - l.scaledObtained), 0);
  return {
    kind,
    lines,
    secured,
    maxPossible: round2(Math.min(100, secured + remaining)),
    complete: lines.every((l) => l.complete),
    unmappedIds,
  };
}

/**
 * Raw SEE marks (out of 100) needed to reach targetPercent final total,
 * assuming every other pending component scores as currently secured.
 * Returns undefined when SEE is already scored / not applicable.
 */
export function seeMarksNeeded(
  breakdown: RvceBreakdown,
  targetPercent: number,
): { needed: number; feasible: boolean } | undefined {
  const see = breakdown.lines.find((l) => l.component === 'see');
  if (!see || see.complete || see.scaledMax === 0) return undefined;
  const securedWithoutSee = breakdown.secured - see.scaledObtained;
  const neededScaled = targetPercent - securedWithoutSee;
  const needed = Math.ceil(((neededScaled / see.scaledMax) * 100) * 2) / 2;
  return { needed: Math.max(0, needed), feasible: needed <= 100 };
}

/** Final-total points one raw mark on this assessment is worth (cap-aware). */
export function finalPointsPerRawMark(
  subject: Subject,
  component: RvceComponent,
  maxMarks: number,
): number {
  const kind = rvceKindOf(subject);
  if (maxMarks <= 0) return 0;
  if (kind === 'one_credit_50') return 100 / maxMarks; // full marks -> 50 raw -> 100 final
  const isLab = kind === 'theory_lab_4cr';
  const theoryShare = isLab ? clampShare(subject.theoryWeightPercent) / 100 : 1;
  const labShare = isLab ? 1 - theoryShare : 0;
  switch (component) {
    case 'cie': // normalised to 50, best-two sum x0.4 -> internal raw, /2 scaled
      return ((50 / maxMarks) * 0.4 * 0.5 * theoryShare);
    case 'quiz':
      return (10 / maxMarks) * 0.5 * theoryShare;
    case 'el':
      return (40 / maxMarks) * 0.5 * theoryShare;
    case 'see':
      return (100 / maxMarks) * 0.5 * theoryShare;
    case 'lab_cie':
      return (10 / maxMarks) * labShare;
    case 'lab_record':
    case 'pbl_internal':
      return (20 / maxMarks) * labShare;
    case 'lab_see_pbl':
      return (50 / maxMarks) * labShare;
    default:
      return 0;
  }
}
