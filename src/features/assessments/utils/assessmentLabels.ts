import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';

const categoryLabels: Record<AcademicAssessment['category'], string> = {
  internal_test: 'CIE / Internal Test',
  quiz: 'Quiz',
  assignment: 'Assignment',
  practical: 'Laboratory / Practical',
  project: 'Project',
  external_exam: 'SEE / External Examination',
  other: 'Other',
};

export function getAssessmentCategoryLabel(assessment: AcademicAssessment): string {
  return assessment.category === 'other' && assessment.customCategory
    ? assessment.customCategory
    : categoryLabels[assessment.category];
}
