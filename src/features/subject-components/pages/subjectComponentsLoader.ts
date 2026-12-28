import type { LoaderFunctionArgs } from 'react-router-dom';
import { semesterSubjectsLoader } from '@/features/subjects/pages/semesterSubjectsLoader';
import type { SemesterSubjectsRouteData } from '@/features/subjects/pages/semesterSubjectsLoader';
import { getSubjectComponents } from '@/features/subject-components/services/componentStorage';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';

export interface SubjectComponentsRouteData extends SemesterSubjectsRouteData {
  components: SubjectComponent[];
}

export function subjectComponentsLoader(
  args: LoaderFunctionArgs,
): SubjectComponentsRouteData | null {
  const semesterData = semesterSubjectsLoader(args);
  const { subjectId } = args.params;
  if (!semesterData || !subjectId) return null;

  return {
    ...semesterData,
    components: getSubjectComponents(semesterData.semester.id, subjectId),
  };
}
