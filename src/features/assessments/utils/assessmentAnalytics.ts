import type { Subject } from '@/features/subjects/types/subject';
import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';

export interface AssessmentAnalytics {
  total: number;
  scheduled: number;
  completed: number;
  cancelled: number;
  resultsPending: number;
  marksEntered: number;
}

export interface SubjectAssessmentSummary {
  subjectId: string;
  subjectName: string;
  total: number;
  completed: number;
  resultsPending: number;
  marksEntered: number;
}

export function calculateAssessmentAnalytics(
  assessments: AcademicAssessment[],
): AssessmentAnalytics {
  return {
    total: assessments.length,
    scheduled: assessments.filter((assessment) => assessment.status === 'scheduled').length,
    completed: assessments.filter((assessment) => assessment.status === 'completed').length,
    cancelled: assessments.filter((assessment) => assessment.status === 'cancelled').length,
    resultsPending: assessments.filter((assessment) => assessment.obtainedMarks === undefined)
      .length,
    marksEntered: assessments.filter((assessment) => assessment.obtainedMarks !== undefined).length,
  };
}

export function calculateSubjectAssessmentSummaries(
  assessments: AcademicAssessment[],
  subjects: Subject[],
): SubjectAssessmentSummary[] {
  return subjects
    .map((subject) => {
      const related = assessments.filter((assessment) => assessment.subjectId === subject.id);
      const analytics = calculateAssessmentAnalytics(related);
      return {
        subjectId: subject.id,
        subjectName: subject.name,
        total: analytics.total,
        completed: analytics.completed,
        resultsPending: analytics.resultsPending,
        marksEntered: analytics.marksEntered,
      };
    })
    .filter((summary) => summary.total > 0)
    .sort((left, right) => left.subjectName.localeCompare(right.subjectName));
}
