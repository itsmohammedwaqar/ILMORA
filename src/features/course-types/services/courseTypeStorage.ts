import type {
  CourseType,
  CourseTypeInput,
  CourseTypeValidationErrors,
} from '@/features/course-types/types/courseType';
import { validateCourseType } from '@/features/course-types/utils/courseTypeValidation';
import { hasSubjectsForCourseType } from '@/features/subjects/services/subjectRecords';

const STORAGE_KEY = 'ilmora.courseTypes.v1';

export interface CourseTypeStorageState {
  courseTypes: CourseType[];
  initializedSemesterIds: string[];
}

export function getCourseTypeStorageState(): CourseTypeStorageState {
  return readState();
}

export function restoreCourseTypeStorageState(state: CourseTypeStorageState): void {
  writeState(state);
}

const defaultCourseTypeTemplates: Omit<
  CourseType,
  'id' | 'semesterId' | 'createdAt' | 'updatedAt'
>[] = [
  {
    name: 'Theory Course',
    creditApplicable: true,
    isSystemDefault: true,
  },
  {
    name: 'Practical / Laboratory Course',
    creditApplicable: true,
    isSystemDefault: true,
  },
  {
    name: 'Integrated Course',
    creditApplicable: true,
    isSystemDefault: true,
  },
  {
    name: 'Non-credit Course',
    creditApplicable: false,
    defaultCredits: 0,
    isSystemDefault: true,
  },
];

function isCourseType(value: unknown): value is CourseType {
  if (typeof value !== 'object' || value === null) return false;

  const courseType = value as Partial<CourseType>;
  return (
    typeof courseType.id === 'string' &&
    typeof courseType.semesterId === 'string' &&
    typeof courseType.name === 'string' &&
    (courseType.description === undefined || typeof courseType.description === 'string') &&
    typeof courseType.creditApplicable === 'boolean' &&
    (courseType.defaultCredits === undefined ||
      (Number.isFinite(courseType.defaultCredits) && courseType.defaultCredits >= 0)) &&
    typeof courseType.isSystemDefault === 'boolean' &&
    typeof courseType.createdAt === 'string' &&
    typeof courseType.updatedAt === 'string'
  );
}

function getStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

function readState(): CourseTypeStorageState {
  const storage = getStorage();
  if (!storage) return { courseTypes: [], initializedSemesterIds: [] };

  try {
    const serialized = storage.getItem(STORAGE_KEY);
    if (!serialized) return { courseTypes: [], initializedSemesterIds: [] };

    const parsed: unknown = JSON.parse(serialized);
    if (typeof parsed !== 'object' || parsed === null) {
      return { courseTypes: [], initializedSemesterIds: [] };
    }

    const state = parsed as Partial<CourseTypeStorageState>;
    return {
      courseTypes: Array.isArray(state.courseTypes) ? state.courseTypes.filter(isCourseType) : [],
      initializedSemesterIds: Array.isArray(state.initializedSemesterIds)
        ? state.initializedSemesterIds.filter((id): id is string => typeof id === 'string')
        : [],
    };
  } catch {
    return { courseTypes: [], initializedSemesterIds: [] };
  }
}

function writeState(state: CourseTypeStorageState): void {
  const storage = getStorage();
  if (!storage) {
    throw new Error('Browser storage is unavailable. Course type changes could not be saved.');
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    throw new Error(
      'Course type changes could not be saved. Check your browser storage and try again.',
    );
  }
}

function createCourseTypeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `course-type-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatInput(input: CourseTypeInput): CourseTypeInput {
  return {
    ...input,
    name: input.name.trim(),
    description: input.description?.trim() || undefined,
  };
}

function validateOrThrow(
  input: CourseTypeInput,
  courseTypes: CourseType[],
  excludeId?: string,
): void {
  const errors = validateCourseType(input, courseTypes, excludeId);
  if (Object.keys(errors).length > 0) throw new CourseTypeValidationError(errors);
}

export class CourseTypeValidationError extends Error {
  constructor(public readonly errors: CourseTypeValidationErrors) {
    super('Please correct the course type details.');
    this.name = 'CourseTypeValidationError';
  }
}

export function getCourseTypes(semesterId: string): CourseType[] {
  return readState().courseTypes.filter((courseType) => courseType.semesterId === semesterId);
}

export function getCourseTypeById(
  semesterId: string,
  courseTypeId: string,
): CourseType | undefined {
  return getCourseTypes(semesterId).find((courseType) => courseType.id === courseTypeId);
}

export function initializeDefaultCourseTypes(semesterId: string): CourseType[] {
  if (!semesterId.trim()) throw new Error('A semester is required to initialize course types.');

  const state = readState();
  if (state.initializedSemesterIds.includes(semesterId)) {
    return state.courseTypes.filter((courseType) => courseType.semesterId === semesterId);
  }

  const timestamp = new Date().toISOString();
  const defaults: CourseType[] = defaultCourseTypeTemplates.map((template) => ({
    ...template,
    id: createCourseTypeId(),
    semesterId,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));

  const nextState: CourseTypeStorageState = {
    courseTypes: [...state.courseTypes, ...defaults],
    initializedSemesterIds: [...state.initializedSemesterIds, semesterId],
  };
  writeState(nextState);
  return defaults;
}

export function createCourseType(semesterId: string, input: CourseTypeInput): CourseType {
  if (!semesterId.trim()) throw new Error('A semester is required to create a course type.');

  const state = readState();
  const semesterTypes = state.courseTypes.filter(
    (courseType) => courseType.semesterId === semesterId,
  );
  const formattedInput = formatInput(input);
  validateOrThrow(formattedInput, semesterTypes);

  const timestamp = new Date().toISOString();
  const courseType: CourseType = {
    ...formattedInput,
    id: createCourseTypeId(),
    semesterId,
    isSystemDefault: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  writeState({ ...state, courseTypes: [...state.courseTypes, courseType] });
  return courseType;
}

export function updateCourseType(
  semesterId: string,
  courseTypeId: string,
  input: CourseTypeInput,
): CourseType | undefined {
  const state = readState();
  const existing = state.courseTypes.find(
    (courseType) => courseType.id === courseTypeId && courseType.semesterId === semesterId,
  );
  if (!existing) return undefined;

  const semesterTypes = state.courseTypes.filter(
    (courseType) => courseType.semesterId === semesterId,
  );
  const formattedInput = formatInput(input);
  validateOrThrow(formattedInput, semesterTypes, courseTypeId);

  const updated: CourseType = {
    ...existing,
    ...formattedInput,
    updatedAt: new Date().toISOString(),
  };
  writeState({
    ...state,
    courseTypes: state.courseTypes.map((courseType) =>
      courseType.id === courseTypeId && courseType.semesterId === semesterId ? updated : courseType,
    ),
  });
  return updated;
}

export function deleteCourseType(semesterId: string, courseTypeId: string): boolean {
  const state = readState();
  const existing = state.courseTypes.find(
    (courseType) => courseType.id === courseTypeId && courseType.semesterId === semesterId,
  );
  if (!existing || existing.isSystemDefault) return false;
  if (hasSubjectsForCourseType(semesterId, courseTypeId)) {
    throw new Error(
      'This course type is used by existing subjects. Delete or reassign those subjects before deleting the type.',
    );
  }

  writeState({
    ...state,
    courseTypes: state.courseTypes.filter(
      (courseType) => !(courseType.id === courseTypeId && courseType.semesterId === semesterId),
    ),
  });
  return true;
}

export function deleteCourseTypesForSemester(semesterId: string): boolean {
  const state = readState();
  const courseTypes = state.courseTypes.filter(
    (courseType) => courseType.semesterId !== semesterId,
  );
  const initializedSemesterIds = state.initializedSemesterIds.filter((id) => id !== semesterId);
  if (
    courseTypes.length === state.courseTypes.length &&
    initializedSemesterIds.length === state.initializedSemesterIds.length
  ) {
    return false;
  }
  writeState({ courseTypes, initializedSemesterIds });
  return true;
}
