import type { LoaderFunctionArgs } from 'react-router-dom';
import { semesterSubjectsLoader } from '@/features/subjects/pages/semesterSubjectsLoader';
import type { SemesterSubjectsRouteData } from '@/features/subjects/pages/semesterSubjectsLoader';
import { readComponentRecords } from '@/features/subject-components/services/componentRecords';
import { readUnitRecords } from '@/features/syllabus/services/unitRecords';
import { readTopicRecords } from '@/features/syllabus/services/topicRecords';
import { getAcademicTasks } from '@/features/tasks/services/taskStorage';
import type { AcademicTask } from '@/features/tasks/types/academicTask';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';
import type { SyllabusTopic } from '@/features/syllabus/types/syllabusTopic';

export interface SemesterTasksRouteData extends SemesterSubjectsRouteData {
  tasks: AcademicTask[];
  components: SubjectComponent[];
  units: SyllabusUnit[];
  topics: SyllabusTopic[];
}

export function semesterTasksLoader(args: LoaderFunctionArgs): SemesterTasksRouteData | null {
  const semesterData = semesterSubjectsLoader(args);
  if (!semesterData) return null;
  const semesterId = semesterData.semester.id;

  return {
    ...semesterData,
    tasks: getAcademicTasks(semesterId),
    components: readComponentRecords().filter((item) => item.semesterId === semesterId),
    units: readUnitRecords().filter((item) => item.semesterId === semesterId),
    topics: readTopicRecords().filter((item) => item.semesterId === semesterId),
  };
}
