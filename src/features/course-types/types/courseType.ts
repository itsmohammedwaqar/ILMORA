export interface CourseType {
  id: string;
  semesterId: string;
  name: string;
  description?: string;
  creditApplicable: boolean;
  defaultCredits?: number;
  isSystemDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CourseTypeInput {
  name: string;
  description?: string;
  creditApplicable: boolean;
  defaultCredits?: number;
}

export interface CourseTypeValidationErrors {
  name?: string;
  defaultCredits?: string;
}

export interface SemesterCourseTypesRouteData {
  semester: import('@/features/semesters/types/semester').Semester;
  courseTypes: CourseType[];
}
