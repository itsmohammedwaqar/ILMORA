import { getSubjectById } from '@/features/subjects/services/subjectStorage';
import type {
  SubjectComponent,
  SubjectComponentInput,
  SubjectComponentStatus,
  SubjectComponentValidationErrors,
} from '@/features/subject-components/types/subjectComponent';
import {
  readComponentRecords,
  writeComponentRecords,
} from '@/features/subject-components/services/componentRecords';
import { validateSubjectComponent } from '@/features/subject-components/utils/componentValidation';
import { readTopicRecords, writeTopicRecords } from '@/features/syllabus/services/topicRecords';
import { purgeResourceDataForOwner } from '@/features/resources/services/resourceStorage';
import { readUnitRecords, writeUnitRecords } from '@/features/syllabus/services/unitRecords';
import { clearAcademicTaskReferencesForComponent } from '@/features/tasks/services/taskStorage';
import { clearAcademicAssessmentReferencesForComponent } from '@/features/assessments/services/assessmentStorage';
import {
  readAcademicTaskRecords,
  writeAcademicTaskRecords,
} from '@/features/tasks/services/taskRecords';
import {
  readAcademicAssessmentRecords,
  writeAcademicAssessmentRecords,
} from '@/features/assessments/services/assessmentRecords';

function createComponentId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `subject-component-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeInput(input: SubjectComponentInput): SubjectComponentInput {
  return {
    ...input,
    name: input.name.trim(),
    description: input.description?.trim() || undefined,
    importanceNotes: input.importanceNotes?.trim() || undefined,
    completionCriteria: input.completionCriteria?.trim() || undefined,
  };
}

function validateOrThrow(
  input: SubjectComponentInput,
  components: SubjectComponent[],
  excludeId?: string,
): void {
  const errors = validateSubjectComponent(input, components, excludeId);
  if (Object.keys(errors).length > 0) throw new SubjectComponentValidationError(errors);
}

function sortComponents(components: SubjectComponent[]): SubjectComponent[] {
  return [...components].sort(
    (left, right) =>
      left.displayOrder - right.displayOrder || left.createdAt.localeCompare(right.createdAt),
  );
}

export class SubjectComponentValidationError extends Error {
  constructor(public readonly errors: SubjectComponentValidationErrors) {
    super('Please correct the component details.');
    this.name = 'SubjectComponentValidationError';
  }
}

export function getSubjectComponents(semesterId: string, subjectId: string): SubjectComponent[] {
  return sortComponents(
    readComponentRecords().filter(
      (component) => component.semesterId === semesterId && component.subjectId === subjectId,
    ),
  );
}

export function getSubjectComponentById(
  semesterId: string,
  subjectId: string,
  componentId: string,
): SubjectComponent | undefined {
  return getSubjectComponents(semesterId, subjectId).find(
    (component) => component.id === componentId,
  );
}

export function createSubjectComponent(
  semesterId: string,
  subjectId: string,
  input: SubjectComponentInput,
): SubjectComponent {
  if (!getSubjectById(semesterId, subjectId)) {
    throw new Error('This subject could not be found in the selected semester.');
  }

  const allComponents = readComponentRecords();
  const subjectComponents = sortComponents(
    allComponents.filter(
      (component) => component.semesterId === semesterId && component.subjectId === subjectId,
    ),
  );
  const normalizedInput = normalizeInput(input);
  validateOrThrow(normalizedInput, subjectComponents);

  const timestamp = new Date().toISOString();
  const component: SubjectComponent = {
    ...normalizedInput,
    id: createComponentId(),
    semesterId,
    subjectId,
    displayOrder:
      subjectComponents.length === 0
        ? 0
        : Math.max(...subjectComponents.map((item) => item.displayOrder)) + 1,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  writeComponentRecords([...allComponents, component]);
  return component;
}

export function updateSubjectComponent(
  semesterId: string,
  subjectId: string,
  componentId: string,
  input: SubjectComponentInput,
): SubjectComponent | undefined {
  const allComponents = readComponentRecords();
  const existing = allComponents.find(
    (component) =>
      component.id === componentId &&
      component.semesterId === semesterId &&
      component.subjectId === subjectId,
  );
  if (!existing) return undefined;

  const subjectComponents = allComponents.filter(
    (component) => component.semesterId === semesterId && component.subjectId === subjectId,
  );
  const normalizedInput = normalizeInput(input);
  validateOrThrow(normalizedInput, subjectComponents, componentId);

  const updated: SubjectComponent = {
    ...existing,
    ...normalizedInput,
    updatedAt: new Date().toISOString(),
  };
  writeComponentRecords(
    allComponents.map((component) =>
      component.id === componentId &&
      component.semesterId === semesterId &&
      component.subjectId === subjectId
        ? updated
        : component,
    ),
  );
  return updated;
}

export function setSubjectComponentStatus(
  semesterId: string,
  subjectId: string,
  componentId: string,
  status: SubjectComponentStatus,
): SubjectComponent | undefined {
  const allComponents = readComponentRecords();
  const existing = allComponents.find(
    (component) =>
      component.id === componentId &&
      component.semesterId === semesterId &&
      component.subjectId === subjectId,
  );
  if (!existing) return undefined;

  const updated: SubjectComponent = { ...existing, status, updatedAt: new Date().toISOString() };
  writeComponentRecords(
    allComponents.map((component) =>
      component.id === componentId &&
      component.semesterId === semesterId &&
      component.subjectId === subjectId
        ? updated
        : component,
    ),
  );
  return updated;
}

export function moveSubjectComponent(
  semesterId: string,
  subjectId: string,
  componentId: string,
  direction: 'up' | 'down',
): boolean {
  const allComponents = readComponentRecords();
  const subjectComponents = sortComponents(
    allComponents.filter(
      (component) => component.semesterId === semesterId && component.subjectId === subjectId,
    ),
  );
  const currentIndex = subjectComponents.findIndex((component) => component.id === componentId);
  if (currentIndex < 0) return false;

  const neighborIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
  if (neighborIndex < 0 || neighborIndex >= subjectComponents.length) return false;

  const reordered = [...subjectComponents];
  [reordered[currentIndex], reordered[neighborIndex]] = [
    reordered[neighborIndex],
    reordered[currentIndex],
  ];

  const timestamp = new Date().toISOString();
  const reorderedWithUpdatedPositions = reordered.map((component, displayOrder) => ({
    ...component,
    displayOrder,
    updatedAt: component.displayOrder === displayOrder ? component.updatedAt : timestamp,
  }));
  const reorderedById = new Map(
    reorderedWithUpdatedPositions.map((component) => [component.id, component]),
  );
  writeComponentRecords(
    allComponents.map((component) => reorderedById.get(component.id) ?? component),
  );
  return true;
}

export async function deleteSubjectComponent(
  semesterId: string,
  subjectId: string,
  componentId: string,
): Promise<boolean> {
  return purgeResourceDataForOwner({ semesterId, subjectId, componentId }, () =>
    deleteSubjectComponentRecords(semesterId, subjectId, componentId),
  );
}

function deleteSubjectComponentRecords(
  semesterId: string,
  subjectId: string,
  componentId: string,
): boolean {
  const allComponents = readComponentRecords();
  const exists = allComponents.some(
    (component) =>
      component.id === componentId &&
      component.semesterId === semesterId &&
      component.subjectId === subjectId,
  );
  if (!exists) return false;
  const allUnits = readUnitRecords();
  const allTopics = readTopicRecords();
  const allTasks = readAcademicTaskRecords();
  const allAssessments = readAcademicAssessmentRecords();
  const remainingUnits = allUnits.filter(
    (unit) =>
      !(
        unit.componentId === componentId &&
        unit.semesterId === semesterId &&
        unit.subjectId === subjectId
      ),
  );
  const remainingTopics = allTopics.filter(
    (topic) =>
      !(
        topic.componentId === componentId &&
        topic.semesterId === semesterId &&
        topic.subjectId === subjectId
      ),
  );
  const removedUnitIds = allUnits
    .filter(
      (unit) =>
        unit.componentId === componentId &&
        unit.semesterId === semesterId &&
        unit.subjectId === subjectId,
    )
    .map((unit) => unit.id);
  const removedTopicIds = allTopics
    .filter(
      (topic) =>
        topic.componentId === componentId &&
        topic.semesterId === semesterId &&
        topic.subjectId === subjectId,
    )
    .map((topic) => topic.id);
  const remainingComponents = allComponents.filter(
    (component) =>
      !(
        component.id === componentId &&
        component.semesterId === semesterId &&
        component.subjectId === subjectId
      ),
  );

  try {
    if (remainingTopics.length !== allTopics.length) writeTopicRecords(remainingTopics);
    if (remainingUnits.length !== allUnits.length) writeUnitRecords(remainingUnits);
    writeComponentRecords(remainingComponents);
    clearAcademicAssessmentReferencesForComponent(
      semesterId,
      subjectId,
      componentId,
      removedUnitIds,
      removedTopicIds,
    );
    clearAcademicTaskReferencesForComponent(
      semesterId,
      subjectId,
      componentId,
      removedUnitIds,
      removedTopicIds,
    );
  } catch (error) {
    try {
      writeTopicRecords(allTopics);
      writeUnitRecords(allUnits);
      writeComponentRecords(allComponents);
      writeAcademicTaskRecords(allTasks);
      writeAcademicAssessmentRecords(allAssessments);
    } catch {
      // Preserve the original storage error while attempting a best-effort cascade rollback.
    }
    throw error;
  }
  return true;
}
