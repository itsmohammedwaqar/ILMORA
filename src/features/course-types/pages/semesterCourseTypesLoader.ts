import type { LoaderFunctionArgs } from 'react-router-dom';
import { getSemesterById } from '@/features/semesters/services/semesterStorage';
import type { SemesterCourseTypesRouteData } from '@/features/course-types/types/courseType';
import {
  getCourseTypes,
  initializeDefaultCourseTypes,
} from '@/features/course-types/services/courseTypeStorage';

export function semesterCourseTypesLoader({
  params,
}: LoaderFunctionArgs): SemesterCourseTypesRouteData | null {
  const semester = getSemesterById(params.semesterId ?? '');
  if (!semester) return null;

  initializeDefaultCourseTypes(semester.id);
  return { semester, courseTypes: getCourseTypes(semester.id) };
}
