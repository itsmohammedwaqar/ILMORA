import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { ArrowLeft, SlidersHorizontal } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Badge, Button, Card, Input, PageHeader } from '@/components/ui';
import { GradeBandEditor } from '@/features/performance/components/GradeBandEditor';
import {
  getGradingProfile,
  saveGradingProfile,
} from '@/features/performance/services/gradingStorage';
import type {
  GradingProfile,
  GradingProfileDraft,
  GpaDisplayMode,
  RoundingMethod,
} from '@/features/performance/types/grading';
import { validateGradingProfileDraft } from '@/features/performance/utils/gradingValidation';

function toDraft(profile: GradingProfile | undefined): GradingProfileDraft {
  if (profile) {
    return {
      gradeBands: profile.gradeBands,
      minimumOverallPercentage: profile.minimumOverallPercentage,
      minimumAssessmentPercentage: profile.minimumAssessmentPercentage,
      failedSubjectGradePointsZero: profile.failedSubjectGradePointsZero,
      excludeNonCreditSubjects: profile.excludeNonCreditSubjects,
      percentageDecimalPlaces: profile.percentageDecimalPlaces,
      gpaDecimalPlaces: profile.gpaDecimalPlaces,
      roundingMethod: profile.roundingMethod,
      gpaDisplayMode: profile.gpaDisplayMode,
    };
  }
  return {
    gradeBands: [],
    minimumOverallPercentage: undefined,
    minimumAssessmentPercentage: undefined,
    failedSubjectGradePointsZero: undefined,
    excludeNonCreditSubjects: undefined,
    percentageDecimalPlaces: undefined,
    gpaDecimalPlaces: undefined,
    roundingMethod: undefined,
    gpaDisplayMode: undefined,
  };
}

function numberOrUndefined(value: string): number | undefined {
  return value === '' ? undefined : Number(value);
}

function SelectField({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-ink" htmlFor={id}>
        {label}
      </label>
      <select
        className="h-control w-full rounded-control border border-line-strong bg-surface px-3.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-focus"
        id={id}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {children}
      </select>
    </div>
  );
}

export function GradingSettingsPage() {
  const navigate = useNavigate();
  const storedProfile = getGradingProfile();
  const [draft, setDraft] = useState<GradingProfileDraft>(() => toDraft(storedProfile));
  const [notice, setNotice] = useState('');
  const [saved, setSaved] = useState(false);
  const validation = validateGradingProfileDraft(draft);

  function update<K extends keyof GradingProfileDraft>(key: K, value: GradingProfileDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setNotice('');
    setSaved(false);
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (validation.errors.length > 0) {
      setNotice('Resolve the settings errors before saving.');
      return;
    }
    try {
      const profile = saveGradingProfile(draft);
      setDraft(toDraft(profile));
      setNotice('Grading settings saved.');
      setSaved(true);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Grading settings could not be saved.');
      setSaved(false);
    }
  }

  const gradeBandErrors = validation.errors.filter((error) => error.startsWith('Grade band'));
  const otherErrors = validation.errors.filter((error) => !error.startsWith('Grade band'));
  const isComplete = validation.errors.length === 0 && validation.coverageIssues.length === 0;

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-page">
        <Button className="mb-6 -ml-3" onClick={() => navigate('/semesters')} variant="ghost">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back
        </Button>
        <PageHeader
          description="Set the rules ILMORA uses to calculate subject results, SGPA, and CGPA. These settings are yours to define; no university scale is preselected."
          title="Grading settings"
        />
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Badge variant={isComplete ? 'success' : 'warning'}>
            {isComplete ? 'Ready for calculations' : 'Calculations need a complete profile'}
          </Badge>
          {storedProfile?.updatedAt && (
            <span className="text-sm text-muted">
              Last saved {new Date(storedProfile.updatedAt).toLocaleString()}
            </span>
          )}
        </div>

        <form className="mt-6 space-y-5" onSubmit={handleSave}>
          <Card
            header={
              <div>
                <h2 className="font-semibold text-ink">Grade bands</h2>
                <p className="mt-1 text-sm text-muted">
                  Each percentage must map to one grade. Gaps or overlaps keep all results
                  unfinalized.
                </p>
              </div>
            }
          >
            <GradeBandEditor
              bands={draft.gradeBands}
              coverageIssues={validation.coverageIssues}
              errors={gradeBandErrors}
              onChange={(gradeBands) => update('gradeBands', gradeBands)}
            />
          </Card>

          <Card
            header={
              <div>
                <h2 className="font-semibold text-ink">Passing requirements</h2>
                <p className="mt-1 text-sm text-muted">
                  The overall subject threshold is required. The per-assessment threshold is
                  optional and, when set, every eligible assessment must meet it.
                </p>
                <p className="mt-2 text-xs leading-relaxed text-warning">
                  Component-specific hurdles and absolute mark-count rules are unsupported here.
                  ILMORA will not approximate those rules; use only the overall and uniform
                  per-assessment percentage thresholds this profile represents.
                </p>
              </div>
            }
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Minimum overall subject percentage"
                max={100}
                min={0}
                onChange={(event) =>
                  update('minimumOverallPercentage', numberOrUndefined(event.target.value))
                }
                required
                step="any"
                type="number"
                value={draft.minimumOverallPercentage ?? ''}
              />
              <Input
                label="Optional minimum per-assessment percentage"
                max={100}
                min={0}
                onChange={(event) =>
                  update('minimumAssessmentPercentage', numberOrUndefined(event.target.value))
                }
                placeholder="Not applied"
                step="any"
                type="number"
                value={draft.minimumAssessmentPercentage ?? ''}
              />
              <SelectField
                id="failed-grade-points"
                label="Failed subject grade points"
                onChange={(value) =>
                  update(
                    'failedSubjectGradePointsZero',
                    value === '' ? undefined : value === 'zero',
                  )
                }
                value={
                  draft.failedSubjectGradePointsZero === undefined
                    ? ''
                    : draft.failedSubjectGradePointsZero
                      ? 'zero'
                      : 'band'
                }
              >
                <option value="">Choose a rule</option>
                <option value="zero">Assign zero grade points</option>
                <option value="band">Keep the configured grade-band points</option>
              </SelectField>
              <SelectField
                id="exclude-non-credit"
                label="Non-credit subjects in SGPA"
                onChange={(value) =>
                  update('excludeNonCreditSubjects', value === '' ? undefined : value === 'exclude')
                }
                value={
                  draft.excludeNonCreditSubjects === undefined
                    ? ''
                    : draft.excludeNonCreditSubjects
                      ? 'exclude'
                      : 'include'
                }
              >
                <option value="">Choose a rule</option>
                <option value="exclude">Exclude from SGPA</option>
                <option value="include">Include (their zero credits add no weight)</option>
              </SelectField>
            </div>
          </Card>

          <Card
            header={
              <div>
                <h2 className="font-semibold text-ink">Precision and display</h2>
                <p className="mt-1 text-sm text-muted">
                  Percentage rounding is applied before grade-band and pass-threshold checks. GPA
                  values retain full precision in calculations; this controls their display.
                </p>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  This profile applies across semesters. Half up, half to even, and truncate are
                  supported; institution-specific rules such as intermediate subject-GPA rounding or
                  ceiling are not modeled.
                </p>
              </div>
            }
          >
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <SelectField
                id="percentage-decimals"
                label="Percentage decimal places"
                onChange={(value) => update('percentageDecimalPlaces', numberOrUndefined(value))}
                value={
                  draft.percentageDecimalPlaces === undefined
                    ? ''
                    : String(draft.percentageDecimalPlaces)
                }
              >
                <option value="">Choose precision</option>
                {[0, 1, 2, 3, 4, 5, 6].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </SelectField>
              <SelectField
                id="gpa-decimals"
                label="SGPA / CGPA decimal places"
                onChange={(value) => update('gpaDecimalPlaces', numberOrUndefined(value))}
                value={draft.gpaDecimalPlaces === undefined ? '' : String(draft.gpaDecimalPlaces)}
              >
                <option value="">Choose precision</option>
                {[0, 1, 2, 3, 4, 5, 6].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </SelectField>
              <SelectField
                id="rounding-method"
                label="Rounding method"
                onChange={(value) =>
                  update(
                    'roundingMethod',
                    value === 'half_up' || value === 'half_even' || value === 'truncate'
                      ? (value as RoundingMethod)
                      : undefined,
                  )
                }
                value={draft.roundingMethod ?? ''}
              >
                <option value="">Choose a method</option>
                <option value="half_up">Half up</option>
                <option value="half_even">Half to even</option>
                <option value="truncate">Truncate</option>
              </SelectField>
              <SelectField
                id="gpa-display-mode"
                label="SGPA / CGPA display"
                onChange={(value) =>
                  update(
                    'gpaDisplayMode',
                    value === 'rounded' || value === 'unrounded'
                      ? (value as GpaDisplayMode)
                      : undefined,
                  )
                }
                value={draft.gpaDisplayMode ?? ''}
              >
                <option value="">Choose display</option>
                <option value="rounded">Rounded to selected precision</option>
                <option value="unrounded">Unrounded value</option>
              </SelectField>
            </div>
          </Card>

          {otherErrors.length > 0 && (
            <div
              className="rounded-control border border-danger/20 bg-danger-surface px-4 py-3 text-sm text-danger"
              role="alert"
            >
              <p className="font-medium">Complete these required settings before saving:</p>
              <ul className="mt-1 list-inside list-disc">
                {otherErrors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            </div>
          )}
          {notice && (
            <p aria-live="polite" className="text-sm text-muted" role={saved ? 'status' : 'alert'}>
              {notice}
            </p>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button onClick={() => navigate('/semesters')} variant="outline">
              Back to semesters
            </Button>
            <Button type="submit">
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              Save grading settings
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
