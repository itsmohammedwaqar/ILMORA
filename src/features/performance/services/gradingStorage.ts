import type {
  GradeBand,
  GradingProfile,
  GradingProfileDraft,
} from '@/features/performance/types/grading';
import { validateGradingProfileDraft } from '@/features/performance/utils/gradingValidation';

export const GRADING_PROFILE_STORAGE_KEY = 'ilmora.gradingProfiles.v1';

function isGradeBand(value: unknown): value is GradeBand {
  if (typeof value !== 'object' || value === null) return false;
  const band = value as Partial<GradeBand>;
  return (
    typeof band.id === 'string' &&
    typeof band.minimumPercentage === 'number' &&
    typeof band.maximumPercentage === 'number' &&
    typeof band.letterGrade === 'string' &&
    typeof band.gradePoint === 'number'
  );
}

function isGradingProfile(value: unknown): value is GradingProfile {
  if (typeof value !== 'object' || value === null) return false;
  const profile = value as Partial<GradingProfile>;
  return (
    profile.id === 'global' &&
    Array.isArray(profile.gradeBands) &&
    profile.gradeBands.every(isGradeBand) &&
    (profile.minimumOverallPercentage === undefined ||
      typeof profile.minimumOverallPercentage === 'number') &&
    (profile.minimumAssessmentPercentage === undefined ||
      typeof profile.minimumAssessmentPercentage === 'number') &&
    (profile.failedSubjectGradePointsZero === undefined ||
      typeof profile.failedSubjectGradePointsZero === 'boolean') &&
    (profile.excludeNonCreditSubjects === undefined ||
      typeof profile.excludeNonCreditSubjects === 'boolean') &&
    (profile.percentageDecimalPlaces === undefined ||
      typeof profile.percentageDecimalPlaces === 'number') &&
    (profile.gpaDecimalPlaces === undefined || typeof profile.gpaDecimalPlaces === 'number') &&
    (profile.roundingMethod === undefined ||
      ['half_up', 'half_even', 'truncate'].includes(profile.roundingMethod)) &&
    (profile.gpaDisplayMode === undefined ||
      ['rounded', 'unrounded'].includes(profile.gpaDisplayMode)) &&
    typeof profile.updatedAt === 'string'
  );
}

function getStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function getGradingProfile(): GradingProfile | undefined {
  const storage = getStorage();
  if (!storage) return undefined;
  try {
    const serialized = storage.getItem(GRADING_PROFILE_STORAGE_KEY);
    if (!serialized) return undefined;
    const parsed: unknown = JSON.parse(serialized);
    return isGradingProfile(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function saveGradingProfile(draft: GradingProfileDraft): GradingProfile {
  const validation = validateGradingProfileDraft(draft);
  if (validation.errors.length > 0) {
    throw new GradingProfileValidationError(validation.errors);
  }

  const profile: GradingProfile = {
    ...draft,
    id: 'global',
    gradeBands: draft.gradeBands.map((band) => ({
      ...band,
      letterGrade: band.letterGrade.trim(),
    })),
    updatedAt: new Date().toISOString(),
  };
  const storage = getStorage();
  if (!storage) throw new Error('Browser storage is unavailable. Grading settings were not saved.');
  try {
    storage.setItem(GRADING_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    throw new Error(
      'Grading settings could not be saved. Check your browser storage and try again.',
    );
  }
  return profile;
}

export class GradingProfileValidationError extends Error {
  constructor(public readonly errors: string[]) {
    super('Please correct the grading settings.');
    this.name = 'GradingProfileValidationError';
  }
}
