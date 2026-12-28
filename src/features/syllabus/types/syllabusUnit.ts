export interface SyllabusUnit {
  id: string;
  semesterId: string;
  subjectId: string;
  componentId: string;
  name: string;
  description?: string;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface SyllabusUnitInput {
  name: string;
  description?: string;
}

export interface SyllabusUnitValidationErrors {
  name?: string;
}
