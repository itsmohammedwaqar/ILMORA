import type { LoaderFunctionArgs } from 'react-router-dom';
import { getSemesters } from '@/features/semesters/services/semesterStorage';
import { semesterAssessmentsLoader } from '@/features/assessments/pages/semesterAssessmentsLoader';
import type { SemesterAssessmentsRouteData } from '@/features/assessments/pages/semesterAssessmentsLoader';
import type { Semester } from '@/features/semesters/types/semester';

export interface SemesterPerformanceRouteData extends SemesterAssessmentsRouteData {
  semesters: Semester[];
}

export function semesterPerformanceLoader(
  args: LoaderFunctionArgs,
): SemesterPerformanceRouteData | null {
  const semesterData = semesterAssessmentsLoader(args);
  if (!semesterData) return null;
  return { ...semesterData, semesters: getSemesters() };
}
