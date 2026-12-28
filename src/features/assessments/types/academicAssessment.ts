export type AcademicAssessmentCategory =
  'internal_test' | 'quiz' | 'assignment' | 'practical' | 'project' | 'external_exam' | 'other';

export type AcademicAssessmentStatus = 'scheduled' | 'completed' | 'cancelled';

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
  form?: string;
}
