export type SubjectCalculationMethod = 'weighted' | 'total_marks' | 'rvce';

/** RVCE marks-distribution course kinds (Mohammed's spec, 28 Dec 2026).
 *  Extensible: add a kind here + a scheme entry in rvceScheme.ts when RVCE
 *  confirms weightage for another subject type. */
export type RvceCourseKind =
  | 'theory_3cr' // CIE 50% + SEE 50%, 3 credits
  | 'theory_lab_4cr' // theory 100 + lab 100 -> 100, 4 credits, PBL = 70 raw
  | 'theory_4cr' // Maths-type: same theory structure, 4 credits, no lab
  | 'one_credit_50' // 50 marks total only
  | 'custom'; // legacy weighted / total-marks behaviour

export const RVCE_COURSE_KINDS: Array<{
  value: RvceCourseKind;
  label: string;
  credits: number;
  description: string;
}> = [
  { value: 'theory_3cr', label: 'RVCE Theory (3 credits)', credits: 3, description: 'Internals 100 → 50 (best-2 CIE → 40, best-2 quiz 20, EL 40) + SEE 100 → 50.' },
  { value: 'theory_lab_4cr', label: 'RVCE Theory + Lab (4 credits)', credits: 4, description: 'Theory 100 + Lab 100 → 100. Lab internal 50 (10 CIE + 20 record + 20 PBL), lab SEE 50 (PBL presentation). PBL total = 70 raw marks.' },
  { value: 'theory_4cr', label: 'RVCE Theory-only (4 credits, e.g. Maths)', credits: 4, description: 'Same internals + SEE structure as theory, no lab, 4 credits.' },
  { value: 'one_credit_50', label: 'RVCE 1-credit (50 marks)', credits: 1, description: '50 marks total; grade from marks/50 scaled to 100.' },
  { value: 'custom', label: 'Custom / other', credits: 3, description: 'Legacy weighted or total-marks calculation. Use until RVCE weightage for another type is confirmed.' },
];

export interface Subject {
  id: string;
  semesterId: string;
  courseTypeId: string;
  name: string;
  subjectCode?: string;
  credits: number;
  difficulty?: number; // 1 (easy) to 5 (hard), drives suggested-marks weighting
  dependencies?: string;
  calculationMethod?: SubjectCalculationMethod;
  rvceCourseKind?: RvceCourseKind;
  /** Theory share (%) of final total for theory+lab; lab takes the rest. Default 50 (theory 100 + lab 100 → 100). */
  theoryWeightPercent?: number;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubjectInput {
  courseTypeId: string;
  name: string;
  subjectCode?: string;
  credits: number | undefined;
  difficulty?: number;
  dependencies?: string;
  calculationMethod?: SubjectCalculationMethod;
  rvceCourseKind?: RvceCourseKind;
  theoryWeightPercent?: number;
  description?: string;
}

export interface SubjectValidationErrors {
  name?: string;
  courseTypeId?: string;
  subjectCode?: string;
  credits?: string;
  calculationMethod?: string;
  rvceCourseKind?: string;
  theoryWeightPercent?: string;
}
