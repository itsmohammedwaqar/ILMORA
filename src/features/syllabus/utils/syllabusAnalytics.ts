import type { SyllabusTopic } from '@/features/syllabus/types/syllabusTopic';
import type { SyllabusUnit } from '@/features/syllabus/types/syllabusUnit';

export interface UnitSyllabusAnalytics {
  topicCount: number;
  completedTopics: number;
  completionPercentage: number;
}

export interface SyllabusAnalytics extends UnitSyllabusAnalytics {
  totalUnits: number;
  inProgressTopics: number;
  pendingTopics: number;
}

export function calculateUnitSyllabusAnalytics(topics: SyllabusTopic[]): UnitSyllabusAnalytics {
  const completedTopics = topics.filter((topic) => topic.status === 'completed').length;
  return {
    topicCount: topics.length,
    completedTopics,
    completionPercentage:
      topics.length === 0 ? 0 : Math.round((completedTopics / topics.length) * 100),
  };
}

export function calculateSyllabusAnalytics(
  units: SyllabusUnit[],
  topics: SyllabusTopic[],
): SyllabusAnalytics {
  const unitStats = calculateUnitSyllabusAnalytics(topics);
  return {
    ...unitStats,
    totalUnits: units.length,
    inProgressTopics: topics.filter((topic) => topic.status === 'in_progress').length,
    pendingTopics: topics.filter((topic) => topic.status === 'not_started').length,
  };
}
