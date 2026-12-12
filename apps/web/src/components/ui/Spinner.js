// apps/web/src/components/ui/Spinner.js
import clsx from 'clsx';

export function Spinner({ className }) {
  return (
    <svg
      className={clsx('animate-spin', className ?? 'h-5 w-5')}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function PageSpinner() {
  return (
    <div className="flex h-full min-h-[50vh] items-center justify-center text-slate-400">
      <Spinner className="h-6 w-6" />
    </div>
  );
}
