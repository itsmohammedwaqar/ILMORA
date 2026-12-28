export type SubjectComponentStatus = 'not_started' | 'in_progress' | 'completed';

export interface SubjectComponent {
  id: string;
  semesterId: string;
  subjectId: string;
  name: string;
  description?: string;
  importanceNotes?: string;
  completionCriteria?: string;
  weightage?: number;
  status: SubjectComponentStatus;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface SubjectComponentInput {
  name: string;
  description?: string;
  importanceNotes?: string;
  completionCriteria?: string;
  weightage?: number;
  status: SubjectComponentStatus;
}

export interface SubjectComponentValidationErrors {
  name?: string;
  weightage?: string;
}
