export interface ProgressBarProps {
  value: number;
  label?: string;
  showValue?: boolean;
  className?: string;
}

export function ProgressBar({ value, label, showValue = true, className = '' }: ProgressBarProps) {
  const progress = Math.min(100, Math.max(0, value));
  const roundedProgress = Math.round(progress);

  return (
    <div className={`space-y-2 ${className}`}>
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-4 text-sm">
          {label ? <span className="font-medium text-ink">{label}</span> : <span />}
          {showValue && <span className="text-muted">{roundedProgress}%</span>}
        </div>
      )}
      <div
        aria-label={label ?? 'Progress'}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={roundedProgress}
        aria-valuetext={`${roundedProgress}%`}
        className="h-2 overflow-hidden rounded-full bg-surface-muted"
        role="progressbar"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] ease-standard"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
