import type { AcademicAssessment } from '@/features/assessments/types/academicAssessment';
import type { Semester } from '@/features/semesters/types/semester';
import type { Subject } from '@/features/subjects/types/subject';
import type { GradingProfile } from '@/features/performance/types/grading';
import type { ReadyGradingProfile } from '@/features/performance/utils/gradingValidation';
import { isGradingProfileReady } from '@/features/performance/utils/gradingValidation';
import { roundValue } from '@/features/performance/utils/rounding';
import {
  calculateRvceBreakdown,
  isRvceSubject,
  type RvceBreakdown,
} from '@/features/performance/utils/rvceScheme';

export type SubjectCalculationStatus =
  | 'awaiting-assessments'
  | 'awaiting-marks'
  | 'incomplete-grading-configuration'
  | 'invalid-assessment-data'
  | 'calculated';

export type SubjectOutcome = 'passed' | 'failed';

export interface SubjectPerformanceResult {
  subjectId: string;
  semesterId: string;
  subjectName: string;
  credits: number;
  calculationMethod?: Subject['calculationMethod'];
  eligibleAssessmentCount: number;
  completedAssessmentCount: number;
  pendingResultCount: number;
  calculationStatus: SubjectCalculationStatus;
  reasons: string[];
  percentage?: number;
  letterGrade?: string;
  gradePoint?: number;
  outcome?: SubjectOutcome;
  includedInSgpa: boolean;
  /** RVCE scheme breakdown (raw -> scaled per component) when applicable. */
  rvce?: RvceBreakdown;
}

export type SemesterPerformanceStatus =
  | 'finalized'
  | 'provisional'
  | 'awaiting-results'
  | 'configuration-incomplete'
  | 'no-eligible-credits';

export interface SemesterPerformance {
  semesterId: string;
  subjects: SubjectPerformanceResult[];
  totalSubjects: number;
  calculatedSubjects: number;
  awaitingSubjects: number;
  passedSubjects: number;
  failedSubjects: number;
  eligibleSubjectCount: number;
  totalEligibleCredits: number;
  calculatedCredits: number;
  earnedGradePoints: number;
  sgpa?: number;
  status: SemesterPerformanceStatus;
  excludedIncompleteSubjects: string[];
  configurationIssues: string[];
}

export type CumulativePerformanceStatus =
  'finalized' | 'provisional' | 'awaiting-semesters' | 'configuration-incomplete';

export interface SemesterCumulativeResult {
  semesterId: string;
  semesterName: string;
  academicYear: string;
  credits: number;
  sgpa?: number;
  status: 'included' | 'excluded';
  explanation?: string;
}

export interface CumulativePerformance {
  cgpa?: number;
  totalEligibleCredits: number;
  totalEarnedGradePoints: number;
  status: CumulativePerformanceStatus;
  semesters: SemesterCumulativeResult[];
}

function makeSubjectResult(
  subject: Subject,
  assessments: AcademicAssessment[],
  profile: GradingProfile | undefined,
): SubjectPerformanceResult {
  const eligible = assessments.filter(
    (assessment) =>
      assessment.semesterId === subject.semesterId &&
      assessment.subjectId === subject.id &&
      assessment.status !== 'cancelled',
  );
  const completedAssessmentCount = eligible.filter(
    (assessment) => assessment.status === 'completed',
  ).length;
  const pendingResultCount = eligible.filter(
    (assessment) => assessment.obtainedMarks === undefined,
  ).length;
  const includedInSgpa = !(subject.credits === 0 && profile?.excludeNonCreditSubjects === true);
  const base: SubjectPerformanceResult = {
    subjectId: subject.id,
    semesterId: subject.semesterId,
    subjectName: subject.name,
    credits: subject.credits,
    calculationMethod: subject.calculationMethod,
    eligibleAssessmentCount: eligible.length,
    completedAssessmentCount,
    pendingResultCount,
    calculationStatus: 'incomplete-grading-configuration',
    reasons: [],
    includedInSgpa,
    rvce: isRvceSubject(subject) ? calculateRvceBreakdown(subject, eligible) : undefined,
  };

  if (eligible.length === 0) {
    return {
      ...base,
      calculationStatus: 'awaiting-assessments',
      reasons: ['Add at least one non-cancelled assessment for this subject.'],
    };
  }

  if (!subject.calculationMethod && !isRvceSubject(subject)) {
    return {
      ...base,
      reasons: ['Choose an RVCE course kind, weighted assessment or total marks in the subject settings.'],
    };
  }
  if (!isGradingProfileReady(profile)) {
    return {
      ...base,
      reasons: ['Complete the grading profile and cover the full 0–100% range.'],
    };
  }
  const readyProfile: ReadyGradingProfile = profile;

  for (const assessment of eligible) {
    if (!Number.isFinite(assessment.maxMarks) || assessment.maxMarks <= 0) {
      return {
        ...base,
        calculationStatus: 'invalid-assessment-data',
        reasons: [`“${assessment.title}” has an invalid maximum mark value.`],
      };
    }
    if (
      assessment.obtainedMarks !== undefined &&
      (!Number.isFinite(assessment.obtainedMarks) ||
        assessment.obtainedMarks < 0 ||
        assessment.obtainedMarks > assessment.maxMarks)
    ) {
      return {
        ...base,
        calculationStatus: 'invalid-assessment-data',
        reasons: [`“${assessment.title}” has marks outside its valid range.`],
      };
    }
  }

  if (subject.calculationMethod === 'weighted') {
    const missingWeightages = eligible.filter(
      (assessment) => assessment.weightagePercent === undefined,
    );
    if (missingWeightages.length > 0) {
      return {
        ...base,
        reasons: [
          `Set a weightage for every non-cancelled assessment (${missingWeightages.length} missing).`,
        ],
      };
    }
    const weightages = eligible.map((assessment) => assessment.weightagePercent ?? Number.NaN);
    if (
      weightages.some(
        (weightage) => !Number.isFinite(weightage) || weightage < 0 || weightage > 100,
      )
    ) {
      return { ...base, reasons: ['Assessment weightages must be between 0% and 100%.'] };
    }
    const weightageTotal = weightages.reduce((total, weightage) => total + weightage, 0);
    if (Math.abs(weightageTotal - 100) > 1e-8) {
      return {
        ...base,
        reasons: [`Assessment weightages total ${weightageTotal}%; they must total 100%.`],
      };
    }
  }

  if (base.rvce) {
    if (!base.rvce.complete) {
      const missing = base.rvce.lines.filter((l) => !l.complete).map((l) => l.label);
      return {
        ...base,
        calculationStatus: 'awaiting-marks',
        reasons: [
          `RVCE scheme: ${base.rvce.secured}/100 secured, up to ${base.rvce.maxPossible}/100 possible. Still open: ${missing.join('; ')}.`,
        ],
      };
    }
    const counted = new Set(base.rvce.lines.flatMap((l) => l.countedIds));
    return finishWithPercentage(
      base,
      base.rvce.secured,
      eligible.filter((a) => counted.has(a.id)),
      readyProfile,
    );
  }

  if (pendingResultCount > 0) {
    return {
      ...base,
      calculationStatus: 'awaiting-marks',
      reasons: [
        `Enter marks for ${pendingResultCount} eligible assessment${pendingResultCount === 1 ? '' : 's'}.`,
      ],
    };
  }

  let rawPercentage: number;
  if (subject.calculationMethod === 'weighted') {
    rawPercentage = eligible.reduce((total, assessment) => {
      const assessmentPercentage = ((assessment.obtainedMarks ?? 0) / assessment.maxMarks) * 100;
      return total + assessmentPercentage * ((assessment.weightagePercent ?? 0) / 100);
    }, 0);
  } else {
    const totalMaximumMarks = eligible.reduce(
      (total, assessment) => total + assessment.maxMarks,
      0,
    );
    if (!Number.isFinite(totalMaximumMarks) || totalMaximumMarks <= 0) {
      return {
        ...base,
        calculationStatus: 'invalid-assessment-data',
        reasons: ['Total maximum marks must be greater than zero.'],
      };
    }
    const totalObtainedMarks = eligible.reduce(
      (total, assessment) => total + (assessment.obtainedMarks ?? 0),
      0,
    );
    rawPercentage = (totalObtainedMarks / totalMaximumMarks) * 100;
  }

  if (!Number.isFinite(rawPercentage)) {
    return {
      ...base,
      calculationStatus: 'invalid-assessment-data',
      reasons: ['The assessment marks could not produce a valid percentage.'],
    };
  }

  return finishWithPercentage(base, rawPercentage, eligible, readyProfile);
}

function finishWithPercentage(
  base: SubjectPerformanceResult,
  rawPercentage: number,
  hurdleAssessments: AcademicAssessment[],
  readyProfile: ReadyGradingProfile,
): SubjectPerformanceResult {
  const percentage = roundValue(
    rawPercentage,
    readyProfile.percentageDecimalPlaces,
    readyProfile.roundingMethod,
  );
  const band = readyProfile.gradeBands.find(
    (gradeBand) =>
      percentage >= gradeBand.minimumPercentage &&
      (percentage < gradeBand.maximumPercentage ||
        (gradeBand.maximumPercentage === 100 && percentage <= 100)),
  );
  if (!band) {
    return {
      ...base,
      reasons: ['No configured grade band covers the calculated percentage.'],
    };
  }

  const failedOverall = percentage < readyProfile.minimumOverallPercentage;
  const minimumAssessmentPercentage = readyProfile.minimumAssessmentPercentage;
  const failedAssessment =
    minimumAssessmentPercentage !== undefined &&
    hurdleAssessments.some((assessment) => {
      const assessmentPercentage = roundValue(
        ((assessment.obtainedMarks ?? 0) / assessment.maxMarks) * 100,
        readyProfile.percentageDecimalPlaces,
        readyProfile.roundingMethod,
      );
      return assessmentPercentage < minimumAssessmentPercentage;
    });
  const outcome: SubjectOutcome = failedOverall || failedAssessment ? 'failed' : 'passed';

  return {
    ...base,
    calculationStatus: 'calculated',
    reasons: [],
    percentage,
    letterGrade: band.letterGrade,
    gradePoint:
      outcome === 'failed' && readyProfile.failedSubjectGradePointsZero ? 0 : band.gradePoint,
    outcome,
  };
}

export function calculateSubjectResult(
  subject: Subject,
  assessments: AcademicAssessment[],
  profile: GradingProfile | undefined,
): SubjectPerformanceResult {
  return makeSubjectResult(subject, assessments, profile);
}

export function calculateSemesterPerformance(
  semesterId: string,
  subjects: Subject[],
  assessments: AcademicAssessment[],
  profile: GradingProfile | undefined,
): SemesterPerformance {
  const semesterSubjects = subjects.filter((subject) => subject.semesterId === semesterId);
  const results = semesterSubjects.map((subject) =>
    makeSubjectResult(subject, assessments, profile),
  );
  const configurationIssues = isGradingProfileReady(profile)
    ? []
    : ['Grading settings are incomplete or the grade bands do not cover 0–100%.'];
  const eligibleResults = results.filter((result) => result.includedInSgpa);
  const contributingResults = eligibleResults.filter((result) => result.credits > 0);
  const completedContributors = contributingResults.filter(
    (result) => result.calculationStatus === 'calculated',
  );
  const incompleteContributors = contributingResults.filter(
    (result) => result.calculationStatus !== 'calculated',
  );
  const totalEligibleCredits = contributingResults.reduce(
    (total, result) => total + result.credits,
    0,
  );
  const calculatedCredits = completedContributors.reduce(
    (total, result) => total + result.credits,
    0,
  );
  const earnedGradePoints = completedContributors.reduce(
    (total, result) => total + result.credits * (result.gradePoint ?? 0),
    0,
  );
  const sgpa = calculatedCredits > 0 ? earnedGradePoints / calculatedCredits : undefined;
  let status: SemesterPerformanceStatus;

  if (configurationIssues.length > 0) {
    status = 'configuration-incomplete';
  } else if (totalEligibleCredits <= 0) {
    status = 'no-eligible-credits';
  } else if (incompleteContributors.length === 0) {
    status = 'finalized';
  } else if (sgpa !== undefined) {
    status = 'provisional';
  } else {
    status = 'awaiting-results';
  }

  return {
    semesterId,
    subjects: results,
    totalSubjects: results.length,
    calculatedSubjects: results.filter((result) => result.calculationStatus === 'calculated')
      .length,
    awaitingSubjects: results.filter((result) => result.calculationStatus !== 'calculated').length,
    passedSubjects: results.filter((result) => result.outcome === 'passed').length,
    failedSubjects: results.filter((result) => result.outcome === 'failed').length,
    eligibleSubjectCount: eligibleResults.length,
    totalEligibleCredits,
    calculatedCredits,
    earnedGradePoints,
    sgpa,
    status,
    excludedIncompleteSubjects: incompleteContributors.map((result) => result.subjectName),
    configurationIssues,
  };
}

export function calculateCumulativePerformance(
  semesters: Semester[],
  subjects: Subject[],
  assessments: AcademicAssessment[],
  profile: GradingProfile | undefined,
): CumulativePerformance {
  let totalEligibleCredits = 0;
  let totalEarnedGradePoints = 0;
  const profileReady = isGradingProfileReady(profile);

  const semesterResults = semesters.map((semester) => {
    const performance = calculateSemesterPerformance(semester.id, subjects, assessments, profile);
    if (performance.status === 'finalized' && performance.sgpa !== undefined) {
      totalEligibleCredits += performance.totalEligibleCredits;
      totalEarnedGradePoints += performance.earnedGradePoints;
      return {
        semesterId: semester.id,
        semesterName: semester.name,
        academicYear: semester.academicYear,
        credits: performance.totalEligibleCredits,
        sgpa: performance.sgpa,
        status: 'included' as const,
      };
    }
    return {
      semesterId: semester.id,
      semesterName: semester.name,
      academicYear: semester.academicYear,
      credits: performance.totalEligibleCredits,
      status: 'excluded' as const,
      explanation:
        performance.status === 'configuration-incomplete'
          ? 'Grading configuration is incomplete.'
          : performance.status === 'no-eligible-credits'
            ? 'There are no eligible credits.'
            : 'Semester results are not finalized.',
    };
  });

  const hasIncludedSemester = semesterResults.some((semester) => semester.status === 'included');
  const hasExcludedSemester = semesterResults.some((semester) => semester.status === 'excluded');
  let status: CumulativePerformanceStatus;
  if (!profileReady) status = 'configuration-incomplete';
  else if (!hasIncludedSemester || totalEligibleCredits <= 0) status = 'awaiting-semesters';
  else if (hasExcludedSemester) status = 'provisional';
  else status = 'finalized';

  const cgpa = totalEligibleCredits > 0 ? totalEarnedGradePoints / totalEligibleCredits : undefined;
  return {
    cgpa,
    totalEligibleCredits,
    totalEarnedGradePoints,
    status,
    semesters: semesterResults,
  };
}
