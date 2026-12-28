import type {
  GradeBand,
  GradingProfile,
  GradingProfileDraft,
  GpaDisplayMode,
  RoundingMethod,
} from '@/features/performance/types/grading';

const roundingMethods = new Set<RoundingMethod>(['half_up', 'half_even', 'truncate']);
const displayModes = new Set<GpaDisplayMode>(['rounded', 'unrounded']);

export interface GradeBandValidation {
  errors: string[];
  coverageIssues: string[];
}

export interface GradingProfileValidation {
  errors: string[];
  coverageIssues: string[];
}

export type ReadyGradingProfile = GradingProfile &
  Required<
    Pick<
      GradingProfile,
      | 'minimumOverallPercentage'
      | 'failedSubjectGradePointsZero'
      | 'excludeNonCreditSubjects'
      | 'percentageDecimalPlaces'
      | 'gpaDecimalPlaces'
      | 'roundingMethod'
      | 'gpaDisplayMode'
    >
  >;

export function validateGradeBands(bands: GradeBand[]): GradeBandValidation {
  const errors: string[] = [];
  const ids = new Set<string>();
  const ordered = [...bands].sort(
    (left, right) => left.minimumPercentage - right.minimumPercentage,
  );

  bands.forEach((band, index) => {
    const label = `Grade band ${index + 1}`;
    if (!band.id.trim() || ids.has(band.id)) errors.push(`${label} needs a unique ID.`);
    ids.add(band.id);
    if (!band.letterGrade.trim()) errors.push(`${label} needs a letter grade.`);
    if (
      !Number.isFinite(band.minimumPercentage) ||
      band.minimumPercentage < 0 ||
      band.minimumPercentage >= 100
    ) {
      errors.push(`${label} minimum must be at least 0 and less than 100.`);
    }
    if (
      !Number.isFinite(band.maximumPercentage) ||
      band.maximumPercentage <= 0 ||
      band.maximumPercentage > 100
    ) {
      errors.push(`${label} maximum must be greater than 0 and no more than 100.`);
    }
    if (
      Number.isFinite(band.minimumPercentage) &&
      Number.isFinite(band.maximumPercentage) &&
      band.minimumPercentage >= band.maximumPercentage
    ) {
      errors.push(`${label} maximum must be greater than its minimum.`);
    }
    if (!Number.isFinite(band.gradePoint) || band.gradePoint < 0) {
      errors.push(`${label} needs a valid grade point of 0 or greater.`);
    }
  });

  ordered.forEach((band, index) => {
    if (index > 0) {
      const previous = ordered[index - 1];
      if (band.minimumPercentage < previous.maximumPercentage) {
        errors.push(`Grade bands ${index} and ${index + 1} overlap.`);
      }
    }
  });

  const coverageIssues: string[] = [];
  if (ordered.length === 0) {
    coverageIssues.push('Add grade bands that cover the full range from 0 to 100%.');
  } else {
    if (ordered[0].minimumPercentage !== 0) {
      coverageIssues.push('The first grade band must start at 0%.');
    }
    for (let index = 1; index < ordered.length; index += 1) {
      const previous = ordered[index - 1];
      const current = ordered[index];
      if (current.minimumPercentage > previous.maximumPercentage) {
        coverageIssues.push(
          `A gap remains between ${previous.maximumPercentage}% and ${current.minimumPercentage}%.`,
        );
      }
    }
    if (ordered[ordered.length - 1].maximumPercentage !== 100) {
      coverageIssues.push('The final grade band must reach 100%.');
    }
  }

  return { errors, coverageIssues };
}

export function validateGradingProfileDraft(
  profile: GradingProfileDraft,
): GradingProfileValidation {
  const errors: string[] = [];
  const bands = validateGradeBands(profile.gradeBands);
  errors.push(...bands.errors);

  if (
    !Number.isFinite(profile.minimumOverallPercentage) ||
    profile.minimumOverallPercentage === undefined ||
    profile.minimumOverallPercentage < 0 ||
    profile.minimumOverallPercentage > 100
  ) {
    errors.push('Set a minimum overall subject percentage between 0 and 100.');
  }
  if (
    profile.minimumAssessmentPercentage !== undefined &&
    (!Number.isFinite(profile.minimumAssessmentPercentage) ||
      profile.minimumAssessmentPercentage < 0 ||
      profile.minimumAssessmentPercentage > 100)
  ) {
    errors.push('The per-assessment passing percentage must be between 0 and 100.');
  }
  if (profile.failedSubjectGradePointsZero === undefined) {
    errors.push('Choose whether failed subjects receive zero grade points.');
  }
  if (profile.excludeNonCreditSubjects === undefined) {
    errors.push('Choose whether non-credit subjects are excluded from SGPA.');
  }
  if (!isValidPrecision(profile.percentageDecimalPlaces)) {
    errors.push('Choose percentage precision from 0 to 6 decimal places.');
  }
  if (!isValidPrecision(profile.gpaDecimalPlaces)) {
    errors.push('Choose SGPA and CGPA precision from 0 to 6 decimal places.');
  }
  if (!profile.roundingMethod || !roundingMethods.has(profile.roundingMethod)) {
    errors.push('Choose a rounding method.');
  }
  if (!profile.gpaDisplayMode || !displayModes.has(profile.gpaDisplayMode)) {
    errors.push('Choose whether SGPA and CGPA use rounded or unrounded display values.');
  }

  return { errors, coverageIssues: bands.coverageIssues };
}

export function getGradingConfigurationIssues(profile: GradingProfile | undefined): string[] {
  if (!profile) return ['Create a grading profile before calculating academic results.'];
  const validation = validateGradingProfileDraft(profile);
  return [...validation.errors, ...validation.coverageIssues];
}

export function isGradingProfileReady(
  profile: GradingProfile | undefined,
): profile is ReadyGradingProfile {
  return profile !== undefined && getGradingConfigurationIssues(profile).length === 0;
}

function isValidPrecision(value: number | undefined): value is number {
  return Number.isInteger(value) && value !== undefined && value >= 0 && value <= 6;
}
