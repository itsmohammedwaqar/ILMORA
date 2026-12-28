import { getSubjectComponentById } from '@/features/subject-components/services/componentStorage';
import type { SyllabusUnit, SyllabusUnitInput } from '@/features/syllabus/types/syllabusUnit';
import { readTopicRecords, writeTopicRecords } from '@/features/syllabus/services/topicRecords';
import { readUnitRecords, writeUnitRecords } from '@/features/syllabus/services/unitRecords';
import { validateSyllabusUnit } from '@/features/syllabus/utils/syllabusValidation';
import { clearAcademicTaskReferencesForUnit } from '@/features/tasks/services/taskStorage';
import { clearAcademicAssessmentReferencesForUnit } from '@/features/assessments/services/assessmentStorage';
import {
  readAcademicTaskRecords,
  writeAcademicTaskRecords,
} from '@/features/tasks/services/taskRecords';
import {
  readAcademicAssessmentRecords,
  writeAcademicAssessmentRecords,
} from '@/features/assessments/services/assessmentRecords';

function createUnitId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `syllabus-unit-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function sortUnits(units: SyllabusUnit[]): SyllabusUnit[] {
  return [...units].sort(
    (left, right) =>
      left.displayOrder - right.displayOrder || left.createdAt.localeCompare(right.createdAt),
  );
}

function normalizedInput(input: SyllabusUnitInput): SyllabusUnitInput {
  return { ...input, name: input.name.trim(), description: input.description?.trim() || undefined };
}

function validateOrThrow(
  input: SyllabusUnitInput,
  existingUnits: SyllabusUnit[],
  excludeId?: string,
): void {
  const errors = validateSyllabusUnit(input, existingUnits, excludeId);
  if (Object.keys(errors).length > 0) throw new SyllabusUnitValidationError(errors.name!);
}

export class SyllabusUnitValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SyllabusUnitValidationError';
  }
}

export function getSyllabusUnits(
  semesterId: string,
  subjectId: string,
  componentId: string,
): SyllabusUnit[] {
  return sortUnits(
    readUnitRecords().filter(
      (unit) =>
        unit.semesterId === semesterId &&
        unit.subjectId === subjectId &&
        unit.componentId === componentId,
    ),
  );
}

export function getSyllabusUnitById(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
): SyllabusUnit | undefined {
  return getSyllabusUnits(semesterId, subjectId, componentId).find((unit) => unit.id === unitId);
}

export function createSyllabusUnit(
  semesterId: string,
  subjectId: string,
  componentId: string,
  input: SyllabusUnitInput,
): SyllabusUnit {
  if (!getSubjectComponentById(semesterId, subjectId, componentId)) {
    throw new Error('This component could not be found in the selected subject.');
  }

  const allUnits = readUnitRecords();
  const componentUnits = sortUnits(
    allUnits.filter(
      (unit) =>
        unit.semesterId === semesterId &&
        unit.subjectId === subjectId &&
        unit.componentId === componentId,
    ),
  );
  const values = normalizedInput(input);
  validateOrThrow(values, componentUnits);
  const timestamp = new Date().toISOString();
  const unit: SyllabusUnit = {
    ...values,
    id: createUnitId(),
    semesterId,
    subjectId,
    componentId,
    displayOrder:
      componentUnits.length === 0
        ? 0
        : Math.max(...componentUnits.map((item) => item.displayOrder)) + 1,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  writeUnitRecords([...allUnits, unit]);
  return unit;
}

export function updateSyllabusUnit(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
  input: SyllabusUnitInput,
): SyllabusUnit | undefined {
  const allUnits = readUnitRecords();
  const existing = allUnits.find(
    (unit) =>
      unit.id === unitId &&
      unit.semesterId === semesterId &&
      unit.subjectId === subjectId &&
      unit.componentId === componentId,
  );
  if (!existing) return undefined;

  const values = normalizedInput(input);
  const componentUnits = allUnits.filter(
    (unit) =>
      unit.semesterId === semesterId &&
      unit.subjectId === subjectId &&
      unit.componentId === componentId,
  );
  validateOrThrow(values, componentUnits, unitId);
  const updated: SyllabusUnit = { ...existing, ...values, updatedAt: new Date().toISOString() };
  writeUnitRecords(
    allUnits.map((unit) =>
      unit.id === unitId &&
      unit.semesterId === semesterId &&
      unit.subjectId === subjectId &&
      unit.componentId === componentId
        ? updated
        : unit,
    ),
  );
  return updated;
}

export function moveSyllabusUnit(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
  direction: 'up' | 'down',
): boolean {
  const allUnits = readUnitRecords();
  const units = sortUnits(
    allUnits.filter(
      (unit) =>
        unit.semesterId === semesterId &&
        unit.subjectId === subjectId &&
        unit.componentId === componentId,
    ),
  );
  const currentIndex = units.findIndex((unit) => unit.id === unitId);
  if (currentIndex < 0) return false;
  const neighborIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
  if (neighborIndex < 0 || neighborIndex >= units.length) return false;

  const reordered = [...units];
  [reordered[currentIndex], reordered[neighborIndex]] = [
    reordered[neighborIndex],
    reordered[currentIndex],
  ];
  const timestamp = new Date().toISOString();
  const replacements = new Map(
    reordered.map((unit, displayOrder) => [
      unit.id,
      {
        ...unit,
        displayOrder,
        updatedAt: unit.displayOrder === displayOrder ? unit.updatedAt : timestamp,
      },
    ]),
  );
  writeUnitRecords(
    allUnits.map((unit) =>
      unit.semesterId === semesterId &&
      unit.subjectId === subjectId &&
      unit.componentId === componentId
        ? (replacements.get(unit.id) ?? unit)
        : unit,
    ),
  );
  return true;
}

export function deleteSyllabusUnit(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
): boolean {
  const allUnits = readUnitRecords();
  const exists = allUnits.some(
    (unit) =>
      unit.id === unitId &&
      unit.semesterId === semesterId &&
      unit.subjectId === subjectId &&
      unit.componentId === componentId,
  );
  if (!exists) return false;

  const allTopics = readTopicRecords();
  const allTasks = readAcademicTaskRecords();
  const allAssessments = readAcademicAssessmentRecords();
  const remainingTopics = allTopics.filter(
    (topic) =>
      !(
        topic.unitId === unitId &&
        topic.semesterId === semesterId &&
        topic.subjectId === subjectId &&
        topic.componentId === componentId
      ),
  );
  const remainingUnits = allUnits.filter(
    (unit) =>
      !(
        unit.id === unitId &&
        unit.semesterId === semesterId &&
        unit.subjectId === subjectId &&
        unit.componentId === componentId
      ),
  );
  const removedTopicIds = allTopics
    .filter(
      (topic) =>
        topic.unitId === unitId &&
        topic.semesterId === semesterId &&
        topic.subjectId === subjectId &&
        topic.componentId === componentId,
    )
    .map((topic) => topic.id);

  try {
    if (remainingTopics.length !== allTopics.length) writeTopicRecords(remainingTopics);
    const scopedUnits = sortUnits(
      remainingUnits.filter(
        (unit) =>
          unit.semesterId === semesterId &&
          unit.subjectId === subjectId &&
          unit.componentId === componentId,
      ),
    );
    const timestamp = new Date().toISOString();
    const replacements = new Map(
      scopedUnits.map((unit, displayOrder) => [
        unit.id,
        {
          ...unit,
          displayOrder,
          updatedAt: unit.displayOrder === displayOrder ? unit.updatedAt : timestamp,
        },
      ]),
    );
    writeUnitRecords(
      remainingUnits.map((unit) =>
        unit.semesterId === semesterId &&
        unit.subjectId === subjectId &&
        unit.componentId === componentId
          ? (replacements.get(unit.id) ?? unit)
          : unit,
      ),
    );
    clearAcademicAssessmentReferencesForUnit(
      semesterId,
      subjectId,
      componentId,
      unitId,
      removedTopicIds,
    );
    clearAcademicTaskReferencesForUnit(semesterId, subjectId, componentId, unitId, removedTopicIds);
  } catch (error) {
    try {
      writeTopicRecords(allTopics);
      writeUnitRecords(allUnits);
      writeAcademicTaskRecords(allTasks);
      writeAcademicAssessmentRecords(allAssessments);
    } catch {
      // Keep the original storage error while attempting a best-effort cascade rollback.
    }
    throw error;
  }
  return true;
}
