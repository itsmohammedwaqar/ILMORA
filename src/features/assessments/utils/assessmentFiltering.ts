import type { Subject } from '@/features/subjects/types/subject';
import type {
  AcademicAssessment,
  AcademicAssessmentCategory,
  AcademicAssessmentStatus,
} from '@/features/assessments/types/academicAssessment';

export type AssessmentResultFilter = 'all' | 'pending' | 'entered';
export type AssessmentSortOrder =
  'assessment_date' | 'created_at' | 'title' | 'category' | 'max_marks';

export interface AcademicAssessmentFilters {
  query: string;
  subjectId: string;
  componentId: string;
  category: AcademicAssessmentCategory | 'all';
  status: AcademicAssessmentStatus | 'all';
  result: AssessmentResultFilter;
  dateFrom: string;
  dateTo: string;
  sort: AssessmentSortOrder;
}

export function defaultAcademicAssessmentFilters(): AcademicAssessmentFilters {
  return {
    query: '',
    subjectId: 'all',
    componentId: 'all',
    category: 'all',
    status: 'all',
    result: 'all',
    dateFrom: '',
    dateTo: '',
    sort: 'assessment_date',
  };
}

export function filterAndSortAcademicAssessments(
  assessments: AcademicAssessment[],
  subjects: Subject[],
  filters: AcademicAssessmentFilters,
): AcademicAssessment[] {
  const query = filters.query.trim().toLocaleLowerCase();
  return assessments
    .filter((assessment) => {
      const subjectName =
        subjects.find((subject) => subject.id === assessment.subjectId)?.name ?? '';
      if (
        query &&
        !`${assessment.title} ${assessment.description ?? ''} ${subjectName}`
          .toLocaleLowerCase()
          .includes(query)
      )
        return false;
      if (filters.subjectId !== 'all' && assessment.subjectId !== filters.subjectId) return false;
      if (filters.componentId !== 'all' && assessment.componentId !== filters.componentId)
        return false;
      if (filters.category !== 'all' && assessment.category !== filters.category) return false;
      if (filters.status !== 'all' && assessment.status !== filters.status) return false;
      if (filters.result === 'pending' && assessment.obtainedMarks !== undefined) return false;
      if (filters.result === 'entered' && assessment.obtainedMarks === undefined) return false;
      if (
        filters.dateFrom &&
        (!assessment.assessmentDate || assessment.assessmentDate < filters.dateFrom)
      )
        return false;
      if (
        filters.dateTo &&
        (!assessment.assessmentDate || assessment.assessmentDate > filters.dateTo)
      )
        return false;
      return true;
    })
    .sort((left, right) => {
      if (filters.sort === 'created_at') return right.createdAt.localeCompare(left.createdAt);
      if (filters.sort === 'title') return left.title.localeCompare(right.title);
      if (filters.sort === 'category') return left.category.localeCompare(right.category);
      if (filters.sort === 'max_marks') return right.maxMarks - left.maxMarks;
      return (left.assessmentDate ?? '9999-12-31').localeCompare(
        right.assessmentDate ?? '9999-12-31',
      );
    });
}
