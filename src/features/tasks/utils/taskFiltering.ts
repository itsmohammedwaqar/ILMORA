import type {
  AcademicTask,
  AcademicTaskCategory,
  AcademicTaskPriority,
  AcademicTaskStatus,
} from '@/features/tasks/types/academicTask';
import {
  getLocalDateKey,
  isAcademicTaskDueToday,
  isAcademicTaskOverdue,
  isAcademicTaskUpcoming,
} from '@/features/tasks/utils/taskAnalytics';

export type TaskViewFilter =
  'all' | 'pending' | 'in_progress' | 'completed' | 'overdue' | 'today' | 'upcoming';
export type TaskSortOrder = 'due_date' | 'priority' | 'created_at' | 'alphabetical';

export interface AcademicTaskFilters {
  query: string;
  subjectId: string;
  componentId: string;
  category: AcademicTaskCategory | 'all';
  priority: AcademicTaskPriority | 'all';
  status: AcademicTaskStatus | 'all';
  dueFrom: string;
  dueTo: string;
  view: TaskViewFilter;
  sort: TaskSortOrder;
}

const priorityOrder: Record<AcademicTaskPriority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export function defaultAcademicTaskFilters(): AcademicTaskFilters {
  return {
    query: '',
    subjectId: 'all',
    componentId: 'all',
    category: 'all',
    priority: 'all',
    status: 'all',
    dueFrom: '',
    dueTo: '',
    view: 'all',
    sort: 'due_date',
  };
}

export function filterAndSortAcademicTasks(
  tasks: AcademicTask[],
  filters: AcademicTaskFilters,
  today = getLocalDateKey(),
): AcademicTask[] {
  const query = filters.query.trim().toLocaleLowerCase();
  return tasks
    .filter((task) => {
      if (query && !`${task.title} ${task.description ?? ''}`.toLocaleLowerCase().includes(query))
        return false;
      if (filters.subjectId !== 'all' && task.subjectId !== filters.subjectId) return false;
      if (filters.componentId !== 'all' && task.componentId !== filters.componentId) return false;
      if (filters.category !== 'all' && task.category !== filters.category) return false;
      if (filters.priority !== 'all' && task.priority !== filters.priority) return false;
      if (filters.status !== 'all' && task.status !== filters.status) return false;
      if (filters.dueFrom && (!task.dueDate || task.dueDate < filters.dueFrom)) return false;
      if (filters.dueTo && (!task.dueDate || task.dueDate > filters.dueTo)) return false;
      if (filters.view === 'pending' && task.status !== 'not_started') return false;
      if (filters.view === 'in_progress' && task.status !== 'in_progress') return false;
      if (filters.view === 'completed' && task.status !== 'completed') return false;
      if (filters.view === 'overdue' && !isAcademicTaskOverdue(task, today)) return false;
      if (filters.view === 'today' && !isAcademicTaskDueToday(task, today)) return false;
      if (filters.view === 'upcoming' && !isAcademicTaskUpcoming(task, today)) return false;
      return true;
    })
    .sort((left, right) => {
      if (filters.sort === 'alphabetical') return left.title.localeCompare(right.title);
      if (filters.sort === 'priority') {
        return (
          priorityOrder[left.priority] - priorityOrder[right.priority] ||
          left.title.localeCompare(right.title)
        );
      }
      if (filters.sort === 'created_at') return right.createdAt.localeCompare(left.createdAt);
      const dueOrder = (left.dueDate ?? '9999-12-31').localeCompare(right.dueDate ?? '9999-12-31');
      return dueOrder || right.createdAt.localeCompare(left.createdAt);
    });
}
