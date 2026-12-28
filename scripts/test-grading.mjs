import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { stdout } from 'node:process';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });

try {
  const engine = await server.ssrLoadModule('/src/features/performance/utils/performanceEngine.ts');
  const validation = await server.ssrLoadModule(
    '/src/features/performance/utils/gradingValidation.ts',
  );
  const rounding = await server.ssrLoadModule('/src/features/performance/utils/rounding.ts');
  const storage = await server.ssrLoadModule(
    '/src/features/performance/services/gradingStorage.ts',
  );
  const rvce = await server.ssrLoadModule('/src/features/performance/utils/rvceScheme.ts');
  const suggested = await server.ssrLoadModule(
    '/src/features/intelligence/utils/suggestedMarks.ts',
  );

  const profile = {
    id: 'global',
    gradeBands: [
      {
        id: 'band-f',
        minimumPercentage: 0,
        maximumPercentage: 50,
        letterGrade: 'F',
        gradePoint: 1,
      },
      {
        id: 'band-p',
        minimumPercentage: 50,
        maximumPercentage: 70,
        letterGrade: 'P',
        gradePoint: 1,
      },
      {
        id: 'band-b',
        minimumPercentage: 70,
        maximumPercentage: 85,
        letterGrade: 'B',
        gradePoint: 2,
      },
      {
        id: 'band-a',
        minimumPercentage: 85,
        maximumPercentage: 100,
        letterGrade: 'A',
        gradePoint: 3,
      },
    ],
    minimumOverallPercentage: 50,
    minimumAssessmentPercentage: undefined,
    failedSubjectGradePointsZero: true,
    excludeNonCreditSubjects: true,
    percentageDecimalPlaces: 2,
    gpaDecimalPlaces: 2,
    roundingMethod: 'half_up',
    gpaDisplayMode: 'rounded',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const subject = (id, semesterId = 'sem-1', credits = 3, calculationMethod = 'total_marks') => ({
    id,
    semesterId,
    courseTypeId: 'type-1',
    name: id,
    credits,
    calculationMethod,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  });
  const assessment = (id, subjectId, obtainedMarks, maxMarks = 100, options = {}) => ({
    id,
    semesterId: options.semesterId ?? 'sem-1',
    subjectId,
    title: id,
    category: 'quiz',
    maxMarks,
    obtainedMarks,
    weightagePercent: options.weightagePercent,
    status: options.status ?? 'completed',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  });
  const calculate = (subjectRecord, records, configured = profile) =>
    engine.calculateSubjectResult(subjectRecord, records, configured);

  // Grade-band completeness, overlap protection, and inclusive/exclusive boundaries.
  assert.deepEqual(validation.validateGradeBands(profile.gradeBands), {
    errors: [],
    coverageIssues: [],
  });
  assert.ok(validation.validateGradeBands([]).coverageIssues.length > 0);
  assert.ok(
    validation
      .validateGradeBands([
        { ...profile.gradeBands[0], maximumPercentage: 51 },
        { ...profile.gradeBands[1], minimumPercentage: 50 },
      ])
      .errors.some((error) => error.includes('overlap')),
  );
  assert.ok(
    validation
      .validateGradeBands([
        profile.gradeBands[0],
        { ...profile.gradeBands[1], minimumPercentage: 51 },
        ...profile.gradeBands.slice(2),
      ])
      .coverageIssues.some((issue) => issue.includes('gap')),
  );
  for (const [percentage, grade] of [
    [0, 'F'],
    [49.99, 'F'],
    [50, 'P'],
    [50.01, 'P'],
    [69.99, 'P'],
    [70, 'B'],
    [70.01, 'B'],
    [84.99, 'B'],
    [85, 'A'],
    [100, 'A'],
  ]) {
    const result = calculate(subject(`boundary-${percentage}`), [
      assessment(`assessment-${percentage}`, `boundary-${percentage}`, percentage),
    ]);
    assert.equal(result.letterGrade, grade, `grade at ${percentage}%`);
  }

  // Weighted calculation, weightage checks, cancelled records, missing marks, and 0 / max marks.
  const weightedSubject = subject('weighted', 'sem-1', 3, 'weighted');
  const weighted = calculate(weightedSubject, [
    assessment('w1', 'weighted', 16, 20, { weightagePercent: 50 }),
    assessment('w2', 'weighted', 30, 50, { weightagePercent: 50 }),
  ]);
  assert.equal(weighted.percentage, 70);
  assert.equal(weighted.letterGrade, 'B');
  assert.equal(weighted.outcome, 'passed');
  assert.equal(
    calculate(weightedSubject, [
      assessment('wrong-1', 'weighted', 10, 20, { weightagePercent: 40 }),
      assessment('wrong-2', 'weighted', 10, 20, { weightagePercent: 40 }),
    ]).calculationStatus,
    'incomplete-grading-configuration',
  );
  assert.equal(
    calculate(weightedSubject, [assessment('missing-weight', 'weighted', 10, 20)])
      .calculationStatus,
    'incomplete-grading-configuration',
  );
  const awaitingMarks = calculate(weightedSubject, [
    assessment('marked', 'weighted', 10, 20, { weightagePercent: 50 }),
    assessment('pending', 'weighted', undefined, 20, { weightagePercent: 50 }),
  ]);
  assert.equal(awaitingMarks.calculationStatus, 'awaiting-marks');
  assert.equal(awaitingMarks.pendingResultCount, 1);
  assert.equal(
    calculate(weightedSubject, [
      assessment('live', 'weighted', 4, 10, { weightagePercent: 100 }),
      assessment('cancelled', 'weighted', undefined, 10, { status: 'cancelled' }),
    ]).percentage,
    40,
  );
  const zeroScore = calculate(subject('zero'), [assessment('zero-score', 'zero', 0)]);
  assert.equal(zeroScore.percentage, 0);
  assert.equal(zeroScore.gradePoint, 0);
  assert.equal(zeroScore.outcome, 'failed');
  const fullScore = calculate(subject('maximum'), [assessment('max-score', 'maximum', 100)]);
  assert.equal(fullScore.percentage, 100);
  assert.equal(fullScore.outcome, 'passed');
  assert.equal(
    calculate(subject('invalid-max'), [assessment('invalid-max-a', 'invalid-max', 0, 0)])
      .calculationStatus,
    'invalid-assessment-data',
  );

  // Raw total marks, pending and cancelled results, and the zero-denominator guard.
  const raw = calculate(subject('raw'), [
    assessment('raw-1', 'raw', 10, 20),
    assessment('raw-2', 'raw', 15, 30),
    assessment('raw-cancelled', 'raw', 100, 100, { status: 'cancelled' }),
  ]);
  assert.equal(raw.percentage, 50);
  assert.equal(
    calculate(subject('raw-pending'), [assessment('raw-missing', 'raw-pending', undefined, 10)])
      .calculationStatus,
    'awaiting-marks',
  );
  assert.equal(calculate(subject('no-assessments'), []).calculationStatus, 'awaiting-assessments');
  assert.equal(
    calculate(subject('invalid-raw'), [assessment('raw-zero-max', 'invalid-raw', 0, 0)])
      .calculationStatus,
    'invalid-assessment-data',
  );
  assert.equal(
    calculate({ ...subject('needs-method'), calculationMethod: undefined }, [
      assessment('no-method-a', 'needs-method', 100),
    ]).calculationStatus,
    'incomplete-grading-configuration',
  );

  // Pass thresholds, per-assessment hurdle, and all rounding modes.
  const belowPass = calculate(subject('below'), [assessment('below-a', 'below', 49.99)]);
  assert.equal(belowPass.outcome, 'failed');
  assert.equal(belowPass.gradePoint, 0);
  const hurdleProfile = { ...profile, minimumAssessmentPercentage: 30 };
  const failedHurdle = calculate(
    subject('hurdle', 'sem-1', 3, 'weighted'),
    [
      assessment('hurdle-high', 'hurdle', 90, 100, { weightagePercent: 50 }),
      assessment('hurdle-low', 'hurdle', 20, 100, { weightagePercent: 50 }),
    ],
    hurdleProfile,
  );
  assert.equal(failedHurdle.percentage, 55);
  assert.equal(failedHurdle.outcome, 'failed');
  assert.equal(rounding.roundValue(1.005, 2, 'half_up'), 1.01);
  assert.equal(rounding.roundValue(2.345, 2, 'half_even'), 2.34);
  assert.equal(rounding.roundValue(2.355, 2, 'half_even'), 2.36);
  assert.equal(rounding.roundValue(2.359, 2, 'truncate'), 2.35);
  const roundedProfile = { ...profile, percentageDecimalPlaces: 2 };
  assert.equal(
    calculate(
      subject('rounded-pass'),
      [assessment('rounded-pass-a', 'rounded-pass', 49.995)],
      roundedProfile,
    ).outcome,
    'passed',
  );

  // SGPA: one and multiple subjects, failed result weighting, non-credit treatment, pending, and no credits.
  const semOne = [subject('one', 'sem-1', 3)];
  const oneResult = engine.calculateSemesterPerformance(
    'sem-1',
    semOne,
    [assessment('one-a', 'one', 100)],
    profile,
  );
  assert.equal(oneResult.status, 'finalized');
  assert.equal(oneResult.sgpa, 3);
  const multiSubjects = [subject('high-credit', 'sem-1', 3), subject('low-credit', 'sem-1', 1)];
  const multiResult = engine.calculateSemesterPerformance(
    'sem-1',
    multiSubjects,
    [assessment('high-a', 'high-credit', 100), assessment('low-a', 'low-credit', 50)],
    profile,
  );
  assert.equal(multiResult.sgpa, 2.5);
  const failedAndNonCredit = [
    subject('passed-3', 'sem-1', 3),
    subject('failed-2', 'sem-1', 2),
    subject('non-credit', 'sem-1', 0),
  ];
  const failedAndNonCreditResult = engine.calculateSemesterPerformance(
    'sem-1',
    failedAndNonCredit,
    [
      assessment('passed-a', 'passed-3', 100),
      assessment('failed-a', 'failed-2', 40),
      assessment('non-credit-a', 'non-credit', 100),
    ],
    profile,
  );
  assert.equal(failedAndNonCreditResult.sgpa, 1.8);
  assert.equal(
    failedAndNonCreditResult.subjects.find((item) => item.subjectId === 'failed-2').outcome,
    'failed',
  );
  assert.equal(
    failedAndNonCreditResult.subjects.find((item) => item.subjectId === 'non-credit')
      .includedInSgpa,
    false,
  );
  const provisional = engine.calculateSemesterPerformance(
    'sem-1',
    [subject('done', 'sem-1', 3), subject('pending-subject', 'sem-1', 2)],
    [assessment('done-a', 'done', 100), assessment('pending-a', 'pending-subject', undefined)],
    profile,
  );
  assert.equal(provisional.status, 'provisional');
  assert.equal(provisional.excludedIncompleteSubjects[0], 'pending-subject');
  const allComplete = engine.calculateSemesterPerformance(
    'sem-1',
    multiSubjects,
    [assessment('all-a', 'high-credit', 100), assessment('all-b', 'low-credit', 50)],
    profile,
  );
  assert.equal(allComplete.status, 'finalized');
  assert.equal(
    engine.calculateSemesterPerformance(
      'sem-1',
      [subject('zero-credit', 'sem-1', 0)],
      [assessment('zero-credit-a', 'zero-credit', 100)],
      profile,
    ).status,
    'no-eligible-credits',
  );
  assert.equal(
    engine.calculateSemesterPerformance('sem-1', [], [], profile).status,
    'no-eligible-credits',
  );

  // CGPA: credit weighting across finalized semesters, exclusions, missing data, and no history.
  const semesters = [
    { id: 'sem-1', name: 'First', academicYear: 'Year 1' },
    { id: 'sem-2', name: 'Second', academicYear: 'Year 1' },
  ];
  const cgpaSubjects = [subject('s1', 'sem-1', 3), subject('s2', 'sem-2', 1)];
  const cgpaResult = engine.calculateCumulativePerformance(
    semesters,
    cgpaSubjects,
    [
      assessment('s1-a', 's1', 100, 100, { semesterId: 'sem-1' }),
      assessment('s2-a', 's2', 50, 100, { semesterId: 'sem-2' }),
    ],
    profile,
  );
  assert.equal(cgpaResult.status, 'finalized');
  assert.equal(cgpaResult.cgpa, 2.5);
  assert.equal(cgpaResult.totalEligibleCredits, 4);
  const incompleteCgpa = engine.calculateCumulativePerformance(
    [...semesters, { id: 'sem-3', name: 'Third', academicYear: 'Year 2' }],
    [...cgpaSubjects, subject('pending-s3', 'sem-3', 4)],
    [
      assessment('s1-b', 's1', 100, 100, { semesterId: 'sem-1' }),
      assessment('s2-b', 's2', 50, 100, { semesterId: 'sem-2' }),
    ],
    profile,
  );
  assert.equal(incompleteCgpa.status, 'provisional');
  assert.equal(incompleteCgpa.semesters.filter((item) => item.status === 'included').length, 2);
  assert.equal(incompleteCgpa.semesters.filter((item) => item.status === 'excluded').length, 1);
  assert.equal(
    engine.calculateCumulativePerformance(semesters, [], [], profile).status,
    'awaiting-semesters',
  );
  assert.equal(
    engine.calculateCumulativePerformance([], [], [], profile).status,
    'awaiting-semesters',
  );
  const nonCreditCgpa = engine.calculateCumulativePerformance(
    [{ id: 'sem-nc', name: 'Non-credit', academicYear: 'Year' }],
    [subject('nc', 'sem-nc', 0)],
    [assessment('nc-a', 'nc', 100, 100, { semesterId: 'sem-nc' })],
    profile,
  );
  assert.equal(nonCreditCgpa.status, 'awaiting-semesters');

  // Grading configuration persistence uses one stable profile record, without result caches.
  const values = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
  };
  const saved = storage.saveGradingProfile(profile);
  assert.equal(saved.id, 'global');
  assert.deepEqual(storage.getGradingProfile(), JSON.parse(JSON.stringify(saved)));
  assert.equal(JSON.parse(values.get('ilmora.gradingProfiles.v1')).id, 'global');
  assert.ok(validation.getGradingConfigurationIssues(undefined).length > 0);


  // ---- RVCE marks-distribution scheme (28 Dec 2026 spec) ----
  const rvceSubject = (id, kind, credits, extra = {}) => ({
    ...subject(id, 'sem-1', credits, 'rvce'),
    rvceCourseKind: kind,
    theoryWeightPercent: 50,
    ...extra,
  });
  const ra = (id, subjectId, rvceComponent, obtainedMarks, maxMarks) => ({
    ...assessment(id, subjectId, obtainedMarks, maxMarks, {
      status: obtainedMarks === undefined ? 'scheduled' : 'completed',
    }),
    rvceComponent,
    category: 'other',
  });
  const theoryMarks = (sid, see = 80) => [
    ra(`${sid}-cie1`, sid, 'cie', 40, 50),
    ra(`${sid}-cie2`, sid, 'cie', 30, 50),
    ra(`${sid}-cie3`, sid, 'cie', 45, 50),
    ra(`${sid}-q1`, sid, 'quiz', 8, 10),
    ra(`${sid}-q2`, sid, 'quiz', 6, 10),
    ra(`${sid}-q3`, sid, 'quiz', 9, 10),
    ra(`${sid}-el`, sid, 'el', 36, 40),
    ra(`${sid}-see`, sid, 'see', see, 100),
  ];

  // Theory 3cr: best-2 CIE (45+40=85/100 -> 34/40, CIE-2 dropped),
  // best-2 quiz (9+8=17/20, Quiz-2 dropped), EL 36/40.
  // Internal raw 34+17+36=87 -> scaled 43.5/50. SEE 80 -> 40/50. Total 83.5.
  const theory = rvceSubject('rvce-theory', 'theory_3cr', 3);
  const theoryBreakdown = rvce.calculateRvceBreakdown(theory, theoryMarks('rvce-theory'));
  const lineOf = (b, c) => b.lines.find((l) => l.component === c);
  assert.equal(lineOf(theoryBreakdown, 'cie').rawObtained, 34);
  assert.deepEqual(lineOf(theoryBreakdown, 'cie').droppedIds, ['rvce-theory-cie2']);
  assert.equal(lineOf(theoryBreakdown, 'quiz').rawObtained, 17);
  assert.deepEqual(lineOf(theoryBreakdown, 'quiz').droppedIds, ['rvce-theory-q2']);
  assert.equal(lineOf(theoryBreakdown, 'el').rawObtained, 36);
  assert.equal(theoryBreakdown.internalRaw, 87);
  assert.equal(theoryBreakdown.internalScaled, 43.5);
  assert.equal(theoryBreakdown.seeScaled, 40);
  assert.equal(theoryBreakdown.secured, 83.5);
  assert.equal(theoryBreakdown.complete, true);
  const theoryResult = calculate(theory, theoryMarks('rvce-theory'));
  assert.equal(theoryResult.calculationStatus, 'calculated');
  assert.equal(theoryResult.percentage, 83.5);

  // Perfect theory course = 100 (internal 100 -> 50, SEE 100 -> 50).
  const perfect = theoryMarks('rvce-theory', 100).map((a) => ({ ...a, obtainedMarks: a.maxMarks }));
  assert.equal(rvce.calculateRvceBreakdown(theory, perfect).secured, 100);

  // Maths-type 4cr theory-only: identical structure, 4 credits.
  const maths = rvceSubject('rvce-maths', 'theory_4cr', 4);
  const mathsBreakdown = rvce.calculateRvceBreakdown(maths, theoryMarks('rvce-maths'));
  assert.equal(mathsBreakdown.secured, 83.5);
  assert.equal(maths.credits, 4);
  assert.equal(mathsBreakdown.labInternal, undefined);

  // Theory+lab 4cr: theory 83.5 + lab (9+18+16+42=85) = 168.5/200 -> 84.25.
  // PBL raw = 16 internal + 42 lab SEE = 58 of 70.
  const labSubject = rvceSubject('rvce-lab', 'theory_lab_4cr', 4);
  const labMarks = [
    ...theoryMarks('rvce-lab'),
    ra('rvce-lab-labcie', 'rvce-lab', 'lab_cie', 9, 10),
    ra('rvce-lab-record', 'rvce-lab', 'lab_record', 18, 20),
    ra('rvce-lab-pbl', 'rvce-lab', 'pbl_internal', 16, 20),
    ra('rvce-lab-labsee', 'rvce-lab', 'lab_see_pbl', 42, 50),
  ];
  const labBreakdown = rvce.calculateRvceBreakdown(labSubject, labMarks);
  assert.equal(labBreakdown.labInternal, 43);
  assert.equal(labBreakdown.labSee, 42);
  assert.equal(labBreakdown.pblRawTotal, 58);
  assert.equal(labBreakdown.pblRawMax, 70);
  assert.equal(labBreakdown.secured, 84.25);
  assert.equal(calculate(labSubject, labMarks).percentage, 84.25);
  // Configurable weighting: theory 60% / lab 40%.
  const weightedLab = rvce.calculateRvceBreakdown(
    rvceSubject('rvce-lab', 'theory_lab_4cr', 4, { theoryWeightPercent: 60 }),
    labMarks,
  );
  assert.equal(weightedLab.secured, 84.1);

  // 1-credit: 42/50 -> 84%.
  const oneCredit = rvceSubject('rvce-1cr', 'one_credit_50', 1);
  const oneBreakdown = rvce.calculateRvceBreakdown(oneCredit, [
    ra('rvce-1cr-total', 'rvce-1cr', 'one_credit', 42, 50),
  ]);
  assert.equal(oneBreakdown.secured, 84);
  assert.equal(
    calculate(oneCredit, [ra('rvce-1cr-total', 'rvce-1cr', 'one_credit', 42, 50)]).percentage,
    84,
  );

  // Pending SEE: secured/maxPossible range + SEE needed for 90%.
  const pendingSee = theoryMarks('rvce-theory').map((a) =>
    a.rvceComponent === 'see' ? { ...a, obtainedMarks: undefined, status: 'scheduled' } : a,
  );
  const pendingBreakdown = rvce.calculateRvceBreakdown(theory, pendingSee);
  assert.equal(pendingBreakdown.complete, false);
  assert.equal(pendingBreakdown.secured, 43.5);
  assert.equal(pendingBreakdown.maxPossible, 93.5);
  assert.deepEqual(rvce.seeMarksNeeded(pendingBreakdown, 90), { needed: 93, feasible: true });
  assert.equal(rvce.seeMarksNeeded(pendingBreakdown, 98).feasible, false);
  assert.equal(calculate(theory, pendingSee).calculationStatus, 'awaiting-marks');

  // Legacy records without rvceComponent are inferred, never crash.
  const legacy = theoryMarks('rvce-theory').map((a) => ({
    ...a,
    rvceComponent: undefined,
    category:
      a.rvceComponent === 'cie'
        ? 'internal_test'
        : a.rvceComponent === 'see'
          ? 'external_exam'
          : a.rvceComponent === 'el'
            ? 'project'
            : 'quiz',
    title: a.id,
  }));
  assert.equal(rvce.calculateRvceBreakdown(theory, legacy).secured, 83.5);

  // Suggested marks respect caps and the best-2 bar: pending CIE-3 must
  // beat the lowest counted CIE (40/50) to count at all.
  const suggestionInput = [
    ra('s-cie1', 'rvce-theory', 'cie', 45, 50),
    ra('s-cie2', 'rvce-theory', 'cie', 40, 50),
    ra('s-cie3', 'rvce-theory', 'cie', undefined, 50),
    ra('s-see', 'rvce-theory', 'see', undefined, 100),
  ];
  const suggestions = suggested.calculateSuggestedMarks(suggestionInput, [theory], 9.2);
  assert.ok(suggestions.get('s-cie3').suggested > 40, 'pending CIE suggested above best-2 bar');
  assert.ok(suggestions.get('s-cie3').suggested <= 50, 'CIE suggestion within cap');
  assert.ok(suggestions.get('s-see').suggested <= 100, 'SEE suggestion within cap');

  stdout.write('Grading engine numerical and persistence assertions passed.\n');
} finally {
  await server.close();
}
