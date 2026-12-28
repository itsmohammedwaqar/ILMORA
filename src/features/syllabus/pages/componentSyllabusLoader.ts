import type { LoaderFunctionArgs } from 'react-router-dom';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import { subjectComponentsLoader } from '@/features/subject-components/pages/subjectComponentsLoader';
import type { SubjectComponentsRouteData } from '@/features/subject-components/pages/subjectComponentsLoader';
import { getSyllabusUnits } from '@/features/syllabus/services/unitStorage';
import { getSyllabusTopics } from '@/features/syllabus/services/topicStorage';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';
import type { SyllabusTopic } from '@/features/syllabus/types/syllabusTopic';

export interface ComponentSyllabusRouteData extends SubjectComponentsRouteData {
  component: SubjectComponent;
  units: SyllabusUnit[];
  topics: SyllabusTopic[];
}

export function componentSyllabusLoader(
  args: LoaderFunctionArgs,
): ComponentSyllabusRouteData | null {
  const subjectData = subjectComponentsLoader(args);
  const { semesterId, subjectId, componentId } = args.params;
  if (!subjectData || !semesterId || !subjectId || !componentId) return null;
  if (!subjectData.subjects.some((subject) => subject.id === subjectId)) return null;

  const component = subjectData.components.find((item) => item.id === componentId);
  if (!component) return null;

  return {
    ...subjectData,
    component,
    units: getSyllabusUnits(semesterId, subjectId, componentId),
    topics: getSyllabusTopics(semesterId, subjectId, componentId),
  };
}
