import type { Subject } from '@/features/subjects/types/subject';
import type { CourseType } from '@/features/course-types/types/courseType';

export function suggestCreditsForCourseType(courseType?: CourseType): number | undefined {
  if (!courseType) return undefined;
  return courseType.creditApplicable ? courseType.defaultCredits : 0;
}

export function filterSubjects(
  subjects: Subject[],
  query: string,
  courseTypeId: string,
): Subject[] {
  const normalizedQuery = query.trim().toLowerCase();

  return subjects.filter((subject) => {
    const matchesQuery =
      !normalizedQuery ||
      subject.name.toLowerCase().includes(normalizedQuery) ||
      Boolean(subject.subjectCode?.toLowerCase().includes(normalizedQuery));
    const matchesCourseType = !courseTypeId || subject.courseTypeId === courseTypeId;
    return matchesQuery && matchesCourseType;
  });
}

export interface SemesterSubjectStats {
  totalSubjects: number;
  totalCredits: number;
  courseTypesInUse: number;
}

export function calculateSubjectStats(subjects: Subject[]): SemesterSubjectStats {
  return {
    totalSubjects: subjects.length,
    totalCredits: subjects.reduce((total, subject) => total + subject.credits, 0),
    courseTypesInUse: new Set(subjects.map((subject) => subject.courseTypeId)).size,
  };
}
