export type AcademicAssessmentCategory =
  'internal_test' | 'quiz' | 'assignment' | 'practical' | 'project' | 'external_exam' | 'other';

export type AcademicAssessmentStatus = 'scheduled' | 'completed' | 'cancelled';

/** Which RVCE scheme component an assessment feeds. Inferred from
 *  category/title for older records that do not carry it. */
export type RvceComponent =
  | 'cie' // one of 3 CIEs, best 2 count, each /50
  | 'quiz' // one of 3 quizzes, best 2 count, each /10
  | 'el' // EL project /40
  | 'see' // theory SEE /100
  | 'lab_cie' // lab internal CIE /10
  | 'lab_record' // lab record /20
  | 'pbl_internal' // PBL internal /20
  | 'lab_see_pbl' // lab SEE: PBL presentation /50
  | 'one_credit' // 1-credit course total /50
  | 'other';

export const RVCE_COMPONENTS: Array<{ value: RvceComponent; label: string; defaultMax: number }> = [
  { value: 'cie', label: 'CIE (best 2 of 3)', defaultMax: 50 },
  { value: 'quiz', label: 'Quiz (best 2 of 3)', defaultMax: 10 },
  { value: 'el', label: 'EL project', defaultMax: 40 },
  { value: 'see', label: 'SEE (theory)', defaultMax: 100 },
  { value: 'lab_cie', label: 'Lab CIE (internal)', defaultMax: 10 },
  { value: 'lab_record', label: 'Lab record', defaultMax: 20 },
  { value: 'pbl_internal', label: 'PBL (internal)', defaultMax: 20 },
  { value: 'lab_see_pbl', label: 'Lab SEE — PBL presentation', defaultMax: 50 },
  { value: 'one_credit', label: '1-credit total', defaultMax: 50 },
  { value: 'other', label: 'Other / not in RVCE scheme', defaultMax: 50 },
];

export interface AcademicAssessment {
  id: string;
  semesterId: string;
  subjectId: string;
  componentId?: string;
  syllabusUnitId?: string;
  syllabusTopicId?: string;
  title: string;
  description?: string;
  category: AcademicAssessmentCategory;
  customCategory?: string;
  assessmentDate?: string;
  maxMarks: number;
  obtainedMarks?: number;
  weightagePercent?: number;
  rvceComponent?: RvceComponent;
  status: AcademicAssessmentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AcademicAssessmentInput {
  subjectId: string;
  componentId?: string;
  syllabusUnitId?: string;
  syllabusTopicId?: string;
  title: string;
  description?: string;
  category: AcademicAssessmentCategory;
  customCategory?: string;
  assessmentDate?: string;
  maxMarks: number;
  obtainedMarks?: number;
  weightagePercent?: number;
  rvceComponent?: RvceComponent;
  status: AcademicAssessmentStatus;
}

export interface AcademicAssessmentValidationErrors {
  title?: string;
  subjectId?: string;
  componentId?: string;
  syllabusUnitId?: string;
  syllabusTopicId?: string;
  category?: string;
  customCategory?: string;
  assessmentDate?: string;
  maxMarks?: string;
  obtainedMarks?: string;
  weightagePercent?: string;
  rvceComponent?: string;
  form?: string;
}
