import { ProgressBar } from '@/components/ui';

interface SyllabusProgressProps {
  value: number;
  label: string;
  className?: string;
}

export function SyllabusProgress({ value, label, className = '' }: SyllabusProgressProps) {
  return <ProgressBar className={className} label={label} value={value} />;
}
