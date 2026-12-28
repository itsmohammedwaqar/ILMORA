export type SyllabusTopicStatus = 'not_started' | 'in_progress' | 'completed';

export interface SyllabusTopic {
  id: string;
  semesterId: string;
  subjectId: string;
  componentId: string;
  unitId: string;
  name: string;
  description?: string;
  status: SyllabusTopicStatus;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface SyllabusTopicInput {
  name: string;
  description?: string;
  status: SyllabusTopicStatus;
}

export interface SyllabusTopicValidationErrors {
  name?: string;
}
