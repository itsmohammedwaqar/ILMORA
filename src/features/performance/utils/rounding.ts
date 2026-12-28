import type { RoundingMethod } from '@/features/performance/types/grading';

export function roundValue(value: number, decimalPlaces: number, method: RoundingMethod): number {
  if (!Number.isFinite(value) || !Number.isInteger(decimalPlaces) || decimalPlaces < 0) {
    return Number.NaN;
  }

  const factor = 10 ** decimalPlaces;
  const scaled = Math.abs(value) * factor;
  const lower = Math.floor(scaled);
  const remainder = scaled - lower;
  const tolerance = Number.EPSILON * Math.max(1, scaled) * 4;
  let roundedMagnitude: number;

  if (method === 'truncate') {
    roundedMagnitude = lower;
  } else if (remainder > 0.5 + tolerance) {
    roundedMagnitude = lower + 1;
  } else if (remainder < 0.5 - tolerance) {
    roundedMagnitude = lower;
  } else if (method === 'half_up') {
    roundedMagnitude = lower + 1;
  } else {
    roundedMagnitude = lower % 2 === 0 ? lower : lower + 1;
  }

  const rounded = (Math.sign(value) * roundedMagnitude) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatPercentage(
  value: number | undefined,
  decimalPlaces: number | undefined,
): string {
  return value === undefined || !Number.isFinite(value) || decimalPlaces === undefined
    ? '—'
    : `${value.toFixed(decimalPlaces)}%`;
}

export function formatGradePoint(value: number | undefined): string {
  return value === undefined || !Number.isFinite(value) ? '—' : String(value);
}

export function formatGpa(
  value: number | undefined,
  decimalPlaces: number | undefined,
  displayMode: 'rounded' | 'unrounded' | undefined,
  roundingMethod: RoundingMethod | undefined,
): string {
  if (
    value === undefined ||
    !Number.isFinite(value) ||
    decimalPlaces === undefined ||
    displayMode === undefined ||
    roundingMethod === undefined
  )
    return '—';
  return displayMode === 'rounded'
    ? roundValue(value, decimalPlaces, roundingMethod).toFixed(decimalPlaces)
    : String(value);
}
