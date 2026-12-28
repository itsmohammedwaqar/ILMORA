import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  error?: string;
  endAdornment?: ReactNode;
}

export function Input({
  className = '',
  error,
  endAdornment,
  id: providedId,
  label,
  'aria-describedby': describedBy,
  ...inputProps
}: InputProps) {
  const generatedId = useId();
  const inputId = providedId ?? generatedId;
  const errorId = `${inputId}-error`;
  const describedByIds = [describedBy, error ? errorId : undefined].filter(Boolean).join(' ');

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-ink" htmlFor={inputId}>
        {label}
      </label>
      <div className="relative">
        <input
          {...inputProps}
          className={`h-control w-full rounded-control border bg-surface px-3.5 text-sm text-ink shadow-card placeholder:text-subtle focus-visible:outline-2 ${error ? 'border-danger focus-visible:outline-danger' : 'border-line-strong'} ${endAdornment ? 'pr-12' : ''} ${className}`}
          id={inputId}
          aria-describedby={describedByIds || undefined}
          aria-invalid={error ? true : undefined}
        />
        {endAdornment && (
          <div className="absolute inset-y-0 right-2 flex items-center">{endAdornment}</div>
        )}
      </div>
      {error && (
        <p className="text-sm text-danger" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
