import type { SubjectComponent } from '@/features/subject-components/types/subjectComponent';

export interface SubjectComponentAnalytics {
  total: number;
  completed: number;
  inProgress: number;
  notStarted: number;
  completionPercentage: number;
}

export function calculateComponentAnalytics(
  components: SubjectComponent[],
): SubjectComponentAnalytics {
  const completed = components.filter((component) => component.status === 'completed').length;
  const inProgress = components.filter((component) => component.status === 'in_progress').length;
  const notStarted = components.filter((component) => component.status === 'not_started').length;

  return {
    total: components.length,
    completed,
    inProgress,
    notStarted,
    completionPercentage:
      components.length === 0 ? 0 : Math.round((completed / components.length) * 100),
  };
}
