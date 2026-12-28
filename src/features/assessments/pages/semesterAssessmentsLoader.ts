import type { LoaderFunctionArgs } from 'react-router-dom';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import { readComponentRecords } from '@/features/subject-components/services/componentRecords';
import { semesterSubjectsLoader } from '@/features/subjects/pages/semesterSubjectsLoader';
import type { SemesterSubjectsRouteData } from '@/features/subjects/pages/semesterSubjectsLoader';
import { readTopicRecords } from '@/features/syllabus/services/topicRecords';
import type { SyllabusTopic } from '@/features/syllabus/types/syllabusTopic';
import { readUnitRecords } from '@/features/syllabus/services/unitRecords';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';
import { getAcademicAssessments } from '@/features/assessments/services/assessmentStorage';
import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';

export interface SemesterAssessmentsRouteData extends SemesterSubjectsRouteData {
  assessments: AcademicAssessment[];
  components: SubjectComponent[];
  units: SyllabusUnit[];
  topics: SyllabusTopic[];
}

export function semesterAssessmentsLoader(
  args: LoaderFunctionArgs,
): SemesterAssessmentsRouteData | null {
  const semesterData = semesterSubjectsLoader(args);
  if (!semesterData) return null;
  const semesterId = semesterData.semester.id;
  return {
    ...semesterData,
    assessments: getAcademicAssessments(semesterId),
    components: readComponentRecords().filter((item) => item.semesterId === semesterId),
    units: readUnitRecords().filter((item) => item.semesterId === semesterId),
    topics: readTopicRecords().filter((item) => item.semesterId === semesterId),
  };
}
