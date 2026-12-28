import { getSyllabusUnitById } from '@/features/syllabus/services/unitStorage';
import type {
  SyllabusTopic,
  SyllabusTopicInput,
  SyllabusTopicStatus,
} from '@/features/syllabus/types/syllabusTopic';
import { readTopicRecords, writeTopicRecords } from '@/features/syllabus/services/topicRecords';
import { validateSyllabusTopic } from '@/features/syllabus/utils/syllabusValidation';
import { clearAcademicTaskReferenceForTopic } from '@/features/tasks/services/taskStorage';
import { clearAcademicAssessmentReferenceForTopic } from '@/features/assessments/services/assessmentStorage';
import {
  readAcademicTaskRecords,
  writeAcademicTaskRecords,
} from '@/features/tasks/services/taskRecords';
import {
  readAcademicAssessmentRecords,
  writeAcademicAssessmentRecords,
} from '@/features/assessments/services/assessmentRecords';

function createTopicId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `syllabus-topic-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function sortTopics(topics: SyllabusTopic[]): SyllabusTopic[] {
  return [...topics].sort(
    (left, right) =>
      left.displayOrder - right.displayOrder || left.createdAt.localeCompare(right.createdAt),
  );
}

function normalizedInput(input: SyllabusTopicInput): SyllabusTopicInput {
  return { ...input, name: input.name.trim(), description: input.description?.trim() || undefined };
}

export class SyllabusTopicValidationError extends Error {
  constructor(public readonly errors: { name?: string }) {
    super('Please correct the topic details.');
    this.name = 'SyllabusTopicValidationError';
  }
}

function validateOrThrow(
  input: SyllabusTopicInput,
  existingTopics: SyllabusTopic[],
  excludeId?: string,
): void {
  const errors = validateSyllabusTopic(input, existingTopics, excludeId);
  if (Object.keys(errors).length > 0) throw new SyllabusTopicValidationError(errors);
}

export function getSyllabusTopics(
  semesterId: string,
  subjectId: string,
  componentId: string,
): SyllabusTopic[] {
  return sortTopics(
    readTopicRecords().filter(
      (topic) =>
        topic.semesterId === semesterId &&
        topic.subjectId === subjectId &&
        topic.componentId === componentId,
    ),
  );
}

export function getSyllabusTopicsForUnit(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
): SyllabusTopic[] {
  return sortTopics(
    getSyllabusTopics(semesterId, subjectId, componentId).filter(
      (topic) => topic.unitId === unitId,
    ),
  );
}

export function createSyllabusTopic(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
  input: SyllabusTopicInput,
): SyllabusTopic {
  if (!getSyllabusUnitById(semesterId, subjectId, componentId, unitId)) {
    throw new Error('This unit could not be found in the selected component.');
  }
  const allTopics = readTopicRecords();
  const unitTopics = sortTopics(
    allTopics.filter(
      (topic) =>
        topic.semesterId === semesterId &&
        topic.subjectId === subjectId &&
        topic.componentId === componentId &&
        topic.unitId === unitId,
    ),
  );
  const values = normalizedInput(input);
  validateOrThrow(values, unitTopics);
  const timestamp = new Date().toISOString();
  const topic: SyllabusTopic = {
    ...values,
    id: createTopicId(),
    semesterId,
    subjectId,
    componentId,
    unitId,
    displayOrder:
      unitTopics.length === 0 ? 0 : Math.max(...unitTopics.map((item) => item.displayOrder)) + 1,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  writeTopicRecords([...allTopics, topic]);
  return topic;
}

export function updateSyllabusTopic(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
  topicId: string,
  input: SyllabusTopicInput,
): SyllabusTopic | undefined {
  const allTopics = readTopicRecords();
  const existing = allTopics.find(
    (topic) =>
      topic.id === topicId &&
      topic.semesterId === semesterId &&
      topic.subjectId === subjectId &&
      topic.componentId === componentId &&
      topic.unitId === unitId,
  );
  if (!existing) return undefined;
  const unitTopics = allTopics.filter(
    (topic) =>
      topic.semesterId === semesterId &&
      topic.subjectId === subjectId &&
      topic.componentId === componentId &&
      topic.unitId === unitId,
  );
  const values = normalizedInput(input);
  validateOrThrow(values, unitTopics, topicId);
  const updated: SyllabusTopic = { ...existing, ...values, updatedAt: new Date().toISOString() };
  writeTopicRecords(
    allTopics.map((topic) =>
      topic.id === topicId &&
      topic.semesterId === semesterId &&
      topic.subjectId === subjectId &&
      topic.componentId === componentId &&
      topic.unitId === unitId
        ? updated
        : topic,
    ),
  );
  return updated;
}

export function setSyllabusTopicStatus(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
  topicId: string,
  status: SyllabusTopicStatus,
): SyllabusTopic | undefined {
  const allTopics = readTopicRecords();
  const existing = allTopics.find(
    (topic) =>
      topic.id === topicId &&
      topic.semesterId === semesterId &&
      topic.subjectId === subjectId &&
      topic.componentId === componentId &&
      topic.unitId === unitId,
  );
  if (!existing) return undefined;
  const updated: SyllabusTopic = { ...existing, status, updatedAt: new Date().toISOString() };
  writeTopicRecords(
    allTopics.map((topic) =>
      topic.id === topicId &&
      topic.semesterId === semesterId &&
      topic.subjectId === subjectId &&
      topic.componentId === componentId &&
      topic.unitId === unitId
        ? updated
        : topic,
    ),
  );
  return updated;
}

export function moveSyllabusTopic(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
  topicId: string,
  direction: 'up' | 'down',
): boolean {
  const allTopics = readTopicRecords();
  const topics = sortTopics(
    allTopics.filter(
      (topic) =>
        topic.semesterId === semesterId &&
        topic.subjectId === subjectId &&
        topic.componentId === componentId &&
        topic.unitId === unitId,
    ),
  );
  const currentIndex = topics.findIndex((topic) => topic.id === topicId);
  if (currentIndex < 0) return false;
  const neighborIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
  if (neighborIndex < 0 || neighborIndex >= topics.length) return false;

  const reordered = [...topics];
  [reordered[currentIndex], reordered[neighborIndex]] = [
    reordered[neighborIndex],
    reordered[currentIndex],
  ];
  const timestamp = new Date().toISOString();
  const replacements = new Map(
    reordered.map((topic, displayOrder) => [
      topic.id,
      {
        ...topic,
        displayOrder,
        updatedAt: topic.displayOrder === displayOrder ? topic.updatedAt : timestamp,
      },
    ]),
  );
  writeTopicRecords(
    allTopics.map((topic) =>
      topic.semesterId === semesterId &&
      topic.subjectId === subjectId &&
      topic.componentId === componentId &&
      topic.unitId === unitId
        ? (replacements.get(topic.id) ?? topic)
        : topic,
    ),
  );
  return true;
}

export function deleteSyllabusTopic(
  semesterId: string,
  subjectId: string,
  componentId: string,
  unitId: string,
  topicId: string,
): boolean {
  const allTopics = readTopicRecords();
  const exists = allTopics.some(
    (topic) =>
      topic.id === topicId &&
      topic.semesterId === semesterId &&
      topic.subjectId === subjectId &&
      topic.componentId === componentId &&
      topic.unitId === unitId,
  );
  if (!exists) return false;
  const allTasks = readAcademicTaskRecords();
  const allAssessments = readAcademicAssessmentRecords();
  const remaining = allTopics.filter(
    (topic) =>
      !(
        topic.id === topicId &&
        topic.semesterId === semesterId &&
        topic.subjectId === subjectId &&
        topic.componentId === componentId &&
        topic.unitId === unitId
      ),
  );
  const unitTopics = sortTopics(
    remaining.filter(
      (topic) =>
        topic.semesterId === semesterId &&
        topic.subjectId === subjectId &&
        topic.componentId === componentId &&
        topic.unitId === unitId,
    ),
  );
  const timestamp = new Date().toISOString();
  const replacements = new Map(
    unitTopics.map((topic, displayOrder) => [
      topic.id,
      {
        ...topic,
        displayOrder,
        updatedAt: topic.displayOrder === displayOrder ? topic.updatedAt : timestamp,
      },
    ]),
  );
  try {
    writeTopicRecords(
      remaining.map((topic) =>
        topic.semesterId === semesterId &&
        topic.subjectId === subjectId &&
        topic.componentId === componentId &&
        topic.unitId === unitId
          ? (replacements.get(topic.id) ?? topic)
          : topic,
      ),
    );
    clearAcademicAssessmentReferenceForTopic(semesterId, subjectId, componentId, unitId, topicId);
    clearAcademicTaskReferenceForTopic(semesterId, subjectId, componentId, unitId, topicId);
  } catch (error) {
    try {
      writeTopicRecords(allTopics);
      writeAcademicTaskRecords(allTasks);
      writeAcademicAssessmentRecords(allAssessments);
    } catch {
      // Keep the original storage error while attempting a best-effort topic rollback.
    }
    throw error;
  }
  return true;
}
