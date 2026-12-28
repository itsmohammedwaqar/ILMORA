import type { ReactNode } from 'react';

export interface CardProps {
  children: ReactNode;
  header?: ReactNode;
  className?: string;
  contentClassName?: string;
}

export function Card({ children, header, className = '', contentClassName = '' }: CardProps) {
  return (
    <div
      className={`overflow-hidden rounded-card border border-line bg-surface shadow-card ${className}`}
    >
      {header !== undefined && (
        <div className="border-b border-line px-5 py-4 sm:px-6">{header}</div>
      )}
      <div className={`p-5 sm:p-6 ${contentClassName}`}>{children}</div>
    </div>
  );
}
