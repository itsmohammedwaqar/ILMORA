import { readComponentRecords } from '@/features/subject-components/services/componentRecords';
import { readSubjectRecords } from '@/features/subjects/services/subjectRecords';
import { readTopicRecords } from '@/features/syllabus/services/topicRecords';
import { readUnitRecords } from '@/features/syllabus/services/unitRecords';
import {
  readAcademicTaskRecords,
  writeAcademicTaskRecords,
} from '@/features/tasks/services/taskRecords';
import type {
  AcademicTask,
  AcademicTaskInput,
  AcademicTaskStatus,
  AcademicTaskValidationErrors,
} from '@/features/tasks/types/academicTask';
import { validateAcademicTaskInput } from '@/features/tasks/utils/taskValidation';

function createTaskId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `academic-task-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function sortTasks(tasks: AcademicTask[]): AcademicTask[] {
  return [...tasks].sort((left, right) => {
    const dueDateOrder = (left.dueDate ?? '9999-12-31').localeCompare(
      right.dueDate ?? '9999-12-31',
    );
    return dueDateOrder || right.createdAt.localeCompare(left.createdAt);
  });
}

function normalizeInput(input: AcademicTaskInput): AcademicTaskInput {
  return {
    ...input,
    title: input.title.trim(),
    description: input.description?.trim() || undefined,
    componentId: input.componentId || undefined,
    syllabusUnitId: input.syllabusUnitId || undefined,
    syllabusTopicId: input.syllabusTopicId || undefined,
    dueDate: input.dueDate || undefined,
  };
}

export class AcademicTaskValidationError extends Error {
  constructor(public readonly errors: AcademicTaskValidationErrors) {
    super('Please correct the task details.');
    this.name = 'AcademicTaskValidationError';
  }
}

function validateOrThrow(semesterId: string, input: AcademicTaskInput): void {
  const errors = validateAcademicTaskInput(
    semesterId,
    input,
    readSubjectRecords(),
    readComponentRecords(),
    readUnitRecords(),
    readTopicRecords(),
  );
  if (Object.keys(errors).length > 0) throw new AcademicTaskValidationError(errors);
}

function withCompletionTimestamp(
  status: AcademicTaskStatus,
  current?: AcademicTask,
): { completedAt?: string } {
  if (status !== 'completed') return { completedAt: undefined };
  return { completedAt: current?.completedAt ?? new Date().toISOString() };
}

export function getAcademicTasks(semesterId: string): AcademicTask[] {
  return sortTasks(readAcademicTaskRecords().filter((task) => task.semesterId === semesterId));
}

export function getAcademicTasksForSubject(semesterId: string, subjectId: string): AcademicTask[] {
  return sortTasks(
    readAcademicTaskRecords().filter(
      (task) => task.semesterId === semesterId && task.subjectId === subjectId,
    ),
  );
}

export function getAcademicTasksForComponent(
  semesterId: string,
  subjectId: string,
  componentId: string,
): AcademicTask[] {
  return sortTasks(
    readAcademicTaskRecords().filter(
      (task) =>
        task.semesterId === semesterId &&
        task.subjectId === subjectId &&
        task.componentId === componentId,
    ),
  );
}

export function createAcademicTask(semesterId: string, input: AcademicTaskInput): AcademicTask {
  const values = normalizeInput(input);
  validateOrThrow(semesterId, values);
  const timestamp = new Date().toISOString();
  const task: AcademicTask = {
    ...values,
    id: createTaskId(),
    semesterId,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...withCompletionTimestamp(values.status),
  };
  writeAcademicTaskRecords([...readAcademicTaskRecords(), task]);
  return task;
}

export function updateAcademicTask(
  semesterId: string,
  taskId: string,
  input: AcademicTaskInput,
): AcademicTask | undefined {
  const tasks = readAcademicTaskRecords();
  const existing = tasks.find((task) => task.id === taskId && task.semesterId === semesterId);
  if (!existing) return undefined;
  const values = normalizeInput(input);
  validateOrThrow(semesterId, values);
  const updated: AcademicTask = {
    ...existing,
    ...values,
    updatedAt: new Date().toISOString(),
    ...withCompletionTimestamp(values.status, existing),
  };
  writeAcademicTaskRecords(tasks.map((task) => (task.id === taskId ? updated : task)));
  return updated;
}

export function setAcademicTaskStatus(
  semesterId: string,
  taskId: string,
  status: AcademicTaskStatus,
): AcademicTask | undefined {
  const tasks = readAcademicTaskRecords();
  const existing = tasks.find((task) => task.id === taskId && task.semesterId === semesterId);
  if (!existing) return undefined;
  const updated: AcademicTask = {
    ...existing,
    status,
    updatedAt: new Date().toISOString(),
    ...withCompletionTimestamp(status, existing),
  };
  writeAcademicTaskRecords(tasks.map((task) => (task.id === taskId ? updated : task)));
  return updated;
}

export function deleteAcademicTask(semesterId: string, taskId: string): boolean {
  const tasks = readAcademicTaskRecords();
  if (!tasks.some((task) => task.id === taskId && task.semesterId === semesterId)) return false;
  writeAcademicTaskRecords(
    tasks.filter((task) => !(task.id === taskId && task.semesterId === semesterId)),
  );
  return true;
}

export function deleteAcademicTasksForSubject(semesterId: string, subjectId: string): void {
  const tasks = readAcademicTaskRecords();
  const remaining = tasks.filter(
    (task) => !(task.semesterId === semesterId && task.subjectId === subjectId),
  );
  if (remaining.length !== tasks.length) writeAcademicTaskRecords(remaining);
}

export function deleteAcademicTasksForSemester(semesterId: string): void {
  const tasks = readAcademicTaskRecords();
  const remaining = tasks.filter((task) => task.semesterId !== semesterId);
  if (remaining.length !== tasks.length) writeAcademicTaskRecords(remaining);
}

export function clearAcademicTaskReferencesForComponent(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitIds: string[],
  topicIds: string[],
): void {
  const unitIdSet = new Set(unitIds);
  const topicIdSet = new Set(topicIds);
  let changed = false;
  const tasks = readAcademicTaskRecords().map((task) => {
    if (task.semesterId !== semesterId || task.subjectId !== subjectId) return task;
    if (
      task.componentId !== componentId &&
      !unitIdSet.has(task.syllabusUnitId ?? '') &&
      !topicIdSet.has(task.syllabusTopicId ?? '')
    )
      return task;
    changed = true;
    const isComponentTask = task.componentId === componentId;
    return {
      ...task,
      componentId: isComponentTask ? undefined : task.componentId,
      syllabusUnitId:
        isComponentTask || unitIdSet.has(task.syllabusUnitId ?? '')
          ? undefined
          : task.syllabusUnitId,
      syllabusTopicId:
        isComponentTask || topicIdSet.has(task.syllabusTopicId ?? '')
          ? undefined
          : task.syllabusTopicId,
      updatedAt: new Date().toISOString(),
    };
  });
  if (changed) writeAcademicTaskRecords(tasks);
}

export function clearAcademicTaskReferencesForUnit(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
  topicIds: string[],
): void {
  const topicIdSet = new Set(topicIds);
  let changed = false;
  const tasks = readAcademicTaskRecords().map((task) => {
    if (task.semesterId !== semesterId || task.subjectId !== subjectId) return task;
    const referencesUnit = task.componentId === componentId && task.syllabusUnitId === unitId;
    const referencesTopic =
      topicIdSet.has(task.syllabusTopicId ?? '') &&
      (task.componentId === componentId || task.syllabusUnitId === unitId);
    if (!referencesUnit && !referencesTopic) return task;
    changed = true;
    return {
      ...task,
      syllabusUnitId: task.syllabusUnitId === unitId ? undefined : task.syllabusUnitId,
      syllabusTopicId: topicIdSet.has(task.syllabusTopicId ?? '')
        ? undefined
        : task.syllabusTopicId,
      updatedAt: new Date().toISOString(),
    };
  });
  if (changed) writeAcademicTaskRecords(tasks);
}

export function clearAcademicTaskReferenceForTopic(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
  topicId: string,
): void {
  let changed = false;
  const tasks = readAcademicTaskRecords().map((task) => {
    if (
      task.semesterId !== semesterId ||
      task.subjectId !== subjectId ||
      task.componentId !== componentId ||
      task.syllabusUnitId !== unitId ||
      task.syllabusTopicId !== topicId
    )
      return task;
    changed = true;
    return { ...task, syllabusTopicId: undefined, updatedAt: new Date().toISOString() };
  });
  if (changed) writeAcademicTaskRecords(tasks);
}
