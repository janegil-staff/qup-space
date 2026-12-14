// apps/web/src/components/ui/Logo.js
import clsx from 'clsx';
import { useId } from 'react';

export function LogoMark({ className }) {
  const id = `qs-g-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 32 32" className={clsx('h-8 w-8', className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7d70ff" />
          <stop offset="1" stopColor="#5a4be8" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id})`} />
      <rect
        x="9"
        y="9"
        width="14"
        height="14"
        rx="3.5"
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
      />
      <path d="M19.5 19.5 23.5 23.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ dark = false, className }) {
  return (
    <span className={clsx('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span
        className={clsx(
          'text-[17px] font-semibold tracking-tight',
          dark ? 'text-white' : 'text-slate-900',
        )}
      >
        Qup <span className="text-brand-500">Space</span>
      </span>
    </span>
  );
}
