// apps/web/src/components/ui/Priority.js
import clsx from 'clsx';

export const PRIORITY_META = {
  urgent: { label: 'Urgent', className: 'text-red-600', bars: 4 },
  high: { label: 'High', className: 'text-orange-500', bars: 3 },
  medium: { label: 'Medium', className: 'text-amber-500', bars: 2 },
  low: { label: 'Low', className: 'text-sky-500', bars: 1 },
  none: { label: 'No priority', className: 'text-slate-300', bars: 0 },
};

/** Signal-strength style priority icon; urgent is a filled alert square. */
export function PriorityIcon({ priority = 'none', className }) {
  const meta = PRIORITY_META[priority] ?? PRIORITY_META.none;
  if (priority === 'urgent') {
    return (
      <svg
        viewBox="0 0 16 16"
        className={clsx('h-4 w-4', meta.className, className)}
        aria-label={meta.label}
      >
        <rect x="1" y="1" width="14" height="14" rx="3.5" fill="currentColor" />
        <rect x="7.1" y="4" width="1.8" height="5" rx="0.9" fill="#fff" />
        <circle cx="8" cy="11.5" r="1" fill="#fff" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 16 16"
      className={clsx('h-4 w-4', meta.className, className)}
      aria-label={meta.label}
    >
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={2 + i * 4.5}
          y={10 - i * 3.5}
          width="3"
          height={4 + i * 3.5}
          rx="1"
          fill="currentColor"
          opacity={i < meta.bars ? 1 : 0.25}
          className={i < meta.bars ? undefined : 'text-slate-300'}
        />
      ))}
    </svg>
  );
}
