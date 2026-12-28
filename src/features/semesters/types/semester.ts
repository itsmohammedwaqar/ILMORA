export type SemesterStatus = 'active' | 'archived';

export interface Semester {
  id: string;
  name: string;
  academicYear: string;
  semesterNumber?: number;
  startDate: string;
  endDate: string;
  description?: string;
  createdAt: string;
  status: SemesterStatus;
}

export interface SemesterInput {
  name: string;
  academicYear: string;
  semesterNumber?: number;
  startDate: string;
  endDate: string;
  description?: string;
}
