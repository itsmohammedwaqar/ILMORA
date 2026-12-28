import type { SubjectCalculationMethod } from '@/features/subjects/types/subject';

export type RoundingMethod = 'half_up' | 'half_even' | 'truncate';
export type GpaDisplayMode = 'rounded' | 'unrounded';

export interface GradeBand {
  id: string;
  minimumPercentage: number;
  maximumPercentage: number;
  letterGrade: string;
  gradePoint: number;
}

export interface GradingProfile {
  id: 'global';
  gradeBands: GradeBand[];
  minimumOverallPercentage?: number;
  minimumAssessmentPercentage?: number;
  failedSubjectGradePointsZero?: boolean;
  excludeNonCreditSubjects?: boolean;
  percentageDecimalPlaces?: number;
  gpaDecimalPlaces?: number;
  roundingMethod?: RoundingMethod;
  gpaDisplayMode?: GpaDisplayMode;
  updatedAt: string;
}

export type GradingProfileDraft = Omit<GradingProfile, 'id' | 'updatedAt'>;

export type SubjectCalculationMethodOption = {
  value: SubjectCalculationMethod;
  label: string;
  description: string;
};
