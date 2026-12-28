export type AcademicTaskCategory =
  'assignment' | 'study' | 'practical' | 'project' | 'revision' | 'other';

export type AcademicTaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type AcademicTaskStatus = 'not_started' | 'in_progress' | 'completed';

export interface AcademicTask {
  id: string;
  semesterId: string;
  subjectId: string;
  title: string;
  description?: string;
  componentId?: string;
  syllabusUnitId?: string;
  syllabusTopicId?: string;
  category: AcademicTaskCategory;
  priority: AcademicTaskPriority;
  status: AcademicTaskStatus;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface AcademicTaskInput {
  subjectId: string;
  title: string;
  description?: string;
  componentId?: string;
  syllabusUnitId?: string;
  syllabusTopicId?: string;
  category: AcademicTaskCategory;
  priority: AcademicTaskPriority;
  status: AcademicTaskStatus;
  dueDate?: string;
}

export interface AcademicTaskValidationErrors {
  title?: string;
  subjectId?: string;
  componentId?: string;
  syllabusUnitId?: string;
  syllabusTopicId?: string;
  category?: string;
  priority?: string;
  status?: string;
  dueDate?: string;
}
