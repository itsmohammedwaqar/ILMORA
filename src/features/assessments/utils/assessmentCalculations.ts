import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';

export function calculateAssessmentPercentage(
  assessment: Pick<AcademicAssessment, 'obtainedMarks' | 'maxMarks'>,
): number | undefined {
  if (
    assessment.obtainedMarks === undefined ||
    !Number.isFinite(assessment.maxMarks) ||
    assessment.maxMarks <= 0
  ) {
    return undefined;
  }
  return (assessment.obtainedMarks / assessment.maxMarks) * 100;
}

export function formatAssessmentPercentage(percentage: number | undefined): string {
  return percentage === undefined ? 'Result pending' : `${Number(percentage.toFixed(1))}%`;
}
