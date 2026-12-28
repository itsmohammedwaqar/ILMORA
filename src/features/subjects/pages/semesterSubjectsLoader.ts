import type { LoaderFunctionArgs } from 'react-router-dom';
import { semesterCourseTypesLoader } from '@/features/course-types/pages/semesterCourseTypesLoader';
import type { SemesterCourseTypesRouteData } from '@/features/course-types/types/courseType';
import { getSubjects } from '@/features/subjects/services/subjectStorage';
import type { Subject } from '@/features/subjects/types/subject';

export interface SemesterSubjectsRouteData extends SemesterCourseTypesRouteData {
  subjects: Subject[];
}

export function semesterSubjectsLoader(args: LoaderFunctionArgs): SemesterSubjectsRouteData | null {
  const courseTypeData = semesterCourseTypesLoader(args);
  if (!courseTypeData) return null;

  return {
    ...courseTypeData,
    subjects: getSubjects(courseTypeData.semester.id),
  };
}
