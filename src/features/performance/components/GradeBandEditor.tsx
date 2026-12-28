import { Plus, Trash2 } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import type { GradeBand } from '@/features/performance/types/grading';

interface GradeBandEditorProps {
  bands: GradeBand[];
  errors: string[];
  coverageIssues: string[];
  onChange: (bands: GradeBand[]) => void;
}

function createBandId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `grade-band-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function GradeBandEditor({ bands, errors, coverageIssues, onChange }: GradeBandEditorProps) {
  function updateBand(id: string, updates: Partial<GradeBand>) {
    onChange(bands.map((band) => (band.id === id ? { ...band, ...updates } : band)));
  }

  function updateNumber(
    id: string,
    field: 'minimumPercentage' | 'maximumPercentage' | 'gradePoint',
    value: string,
  ) {
    updateBand(id, { [field]: value === '' ? Number.NaN : Number(value) });
  }

  function addBand() {
    onChange([
      ...bands,
      {
        id: createBandId(),
        minimumPercentage: Number.NaN,
        maximumPercentage: Number.NaN,
        letterGrade: '',
        gradePoint: Number.NaN,
      },
    ]);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-muted">
        Bands use an inclusive minimum and exclusive maximum. The band ending at 100% includes 100%.
        Adjacent bands can share a boundary without overlapping.
      </p>
      {bands.length > 0 ? (
        <div className="space-y-3">
          {bands.map((band, index) => (
            <div
              className="grid gap-3 rounded-control border border-line bg-surface-muted p-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.2fr_1fr_auto] lg:items-end"
              key={band.id}
            >
              <Input
                aria-label={`Grade band ${index + 1} minimum percentage`}
                label="Minimum %"
                max={99.999999}
                min={0}
                onChange={(event) => updateNumber(band.id, 'minimumPercentage', event.target.value)}
                step="any"
                type="number"
                value={Number.isFinite(band.minimumPercentage) ? band.minimumPercentage : ''}
              />
              <Input
                aria-label={`Grade band ${index + 1} maximum percentage`}
                label="Maximum %"
                max={100}
                min={0.000001}
                onChange={(event) => updateNumber(band.id, 'maximumPercentage', event.target.value)}
                step="any"
                type="number"
                value={Number.isFinite(band.maximumPercentage) ? band.maximumPercentage : ''}
              />
              <Input
                aria-label={`Grade band ${index + 1} letter grade`}
                label="Letter grade"
                maxLength={12}
                onChange={(event) => updateBand(band.id, { letterGrade: event.target.value })}
                placeholder="e.g. A"
                value={band.letterGrade}
              />
              <Input
                aria-label={`Grade band ${index + 1} grade point`}
                label="Grade point"
                min={0}
                onChange={(event) => updateNumber(band.id, 'gradePoint', event.target.value)}
                step="any"
                type="number"
                value={Number.isFinite(band.gradePoint) ? band.gradePoint : ''}
              />
              <Button
                aria-label={`Remove grade band ${index + 1}`}
                className="w-full sm:col-span-2 lg:col-span-1"
                onClick={() => onChange(bands.filter((item) => item.id !== band.id))}
                variant="outline"
              >
                <Trash2 aria-hidden="true" className="size-4" />
                <span className="lg:sr-only">Remove</span>
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-control border border-dashed border-line-strong px-4 py-5 text-sm text-muted">
          No grade bands have been configured. Calculations stay disabled until the full 0–100%
          range is covered.
        </p>
      )}
      {errors.length > 0 && (
        <ul className="space-y-1 text-sm text-danger" aria-label="Grade band errors">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
      {coverageIssues.length > 0 && (
        <ul
          className="space-y-1 rounded-control bg-warning-surface px-4 py-3 text-sm text-warning"
          aria-label="Grade range coverage"
        >
          {coverageIssues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}
      <Button onClick={addBand} variant="outline">
        <Plus aria-hidden="true" className="size-4" />
        Add grade band
      </Button>
    </div>
  );
}
