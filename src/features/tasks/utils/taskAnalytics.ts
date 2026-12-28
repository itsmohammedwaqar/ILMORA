import type { Subject } from '@/features/subjects/types/subject';
import type { AcademicTask } from '@/features/tasks/types/academicTask';

export interface AcademicTaskAnalytics {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
  dueToday: number;
  upcoming: number;
  completionPercentage: number;
}

export interface SubjectTaskSummary {
  subjectId: string;
  subjectName: string;
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isAcademicTaskOverdue(task: AcademicTask, today = getLocalDateKey()): boolean {
  return Boolean(task.dueDate && task.dueDate < today && task.status !== 'completed');
}

export function isAcademicTaskDueToday(task: AcademicTask, today = getLocalDateKey()): boolean {
  return Boolean(task.dueDate && task.dueDate === today && task.status !== 'completed');
}

export function isAcademicTaskUpcoming(task: AcademicTask, today = getLocalDateKey()): boolean {
  return Boolean(task.dueDate && task.dueDate > today && task.status !== 'completed');
}

export function formatTaskDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

export function calculateTaskAnalytics(
  tasks: AcademicTask[],
  today = getLocalDateKey(),
): AcademicTaskAnalytics {
  const pending = tasks.filter((task) => task.status === 'not_started').length;
  const inProgress = tasks.filter((task) => task.status === 'in_progress').length;
  const completed = tasks.filter((task) => task.status === 'completed').length;
  return {
    total: tasks.length,
    pending,
    inProgress,
    completed,
    overdue: tasks.filter((task) => isAcademicTaskOverdue(task, today)).length,
    dueToday: tasks.filter((task) => isAcademicTaskDueToday(task, today)).length,
    upcoming: tasks.filter((task) => isAcademicTaskUpcoming(task, today)).length,
    completionPercentage: tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100),
  };
}

export function calculateSubjectTaskSummaries(
  tasks: AcademicTask[],
  subjects: Subject[],
  today = getLocalDateKey(),
): SubjectTaskSummary[] {
  return subjects
    .map((subject) => {
      const subjectTasks = tasks.filter((task) => task.subjectId === subject.id);
      const analytics = calculateTaskAnalytics(subjectTasks, today);
      return {
        subjectId: subject.id,
        subjectName: subject.name,
        total: analytics.total,
        pending: analytics.pending,
        inProgress: analytics.inProgress,
        completed: analytics.completed,
        overdue: analytics.overdue,
      };
    })
    .filter((summary) => summary.total > 0)
    .sort((left, right) => left.subjectName.localeCompare(right.subjectName));
}
