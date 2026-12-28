export type SubjectCalculationMethod = 'weighted' | 'total_marks';

export interface Subject {
  id: string;
  semesterId: string;
  courseTypeId: string;
  name: string;
  subjectCode?: string;
  credits: number;
  difficulty?: number; // 1 (easy) to 5 (hard), drives suggested-marks weighting
  dependencies?: string;
  calculationMethod?: SubjectCalculationMethod;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubjectInput {
  courseTypeId: string;
  name: string;
  subjectCode?: string;
  credits: number | undefined;
  difficulty?: number;
  dependencies?: string;
  calculationMethod?: SubjectCalculationMethod;
  description?: string;
}

export interface SubjectValidationErrors {
  name?: string;
  courseTypeId?: string;
  subjectCode?: string;
  credits?: string;
  calculationMethod?: string;
}
