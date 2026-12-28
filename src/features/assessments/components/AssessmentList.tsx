import { AssessmentCard } from '@/features/assessments/components/AssessmentCard';
import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';
import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';
import type { Subject } from '@/features/subjects/types/subject';
import { loadTargets, readCollection } from '@/features/intelligence/services/intelligenceStorage';
import { calculateSuggestedMarks } from '@/features/intelligence/utils/suggestedMarks';

interface AssessmentListProps {
  assessments: AcademicAssessment[];
  subjects: Subject[];
  components: SubjectComponent[];
  onView: (assessment: AcademicAssessment) => void;
  onMarks: (assessment: AcademicAssessment) => void;
  onEdit: (assessment: AcademicAssessment) => void;
  onDelete: (assessment: AcademicAssessment) => void;
}

export function AssessmentList({
  assessments,
  subjects,
  components,
  onView,
  onMarks,
  onEdit,
  onDelete,
}: AssessmentListProps) {
  const semesterId = assessments[0]?.semesterId;
  const target = loadTargets().find((t) => t.semesterId === semesterId)?.targetSgpa ?? 9.2;
  const all = readCollection<AcademicAssessment>('ilmora.academicAssessments.v1').filter((a) => a.semesterId === semesterId);
  const suggested = calculateSuggestedMarks(all.length ? all : assessments, subjects, target);
  return (
    <ul aria-label="Assessments" className="space-y-3">
      {assessments.map((assessment) => (
        <li key={assessment.id}>
          <AssessmentCard
            assessment={assessment}
            componentName={components.find((item) => item.id === assessment.componentId)?.name}
            onDelete={onDelete}
            onEdit={onEdit}
            onMarks={onMarks}
            onView={onView}
            suggestedFeasible={suggested.get(assessment.id)?.feasible}
            suggestedMarks={suggested.get(assessment.id)?.suggested}
            subjectName={
              subjects.find((item) => item.id === assessment.subjectId)?.name ??
              'Subject unavailable'
            }
          />
        </li>
      ))}
    </ul>
  );
}
