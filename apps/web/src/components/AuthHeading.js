// apps/web/src/components/AuthHeading.js
'use client';

import clsx from 'clsx';
import { useNight } from './ui/Surface';

/** Text links on the auth pages (night background). */
export const authLink =
  'font-medium text-iris-soft underline-offset-4 transition-colors hover:text-paper hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris-soft rounded';

export function AuthHeading({ title, subtitle, center = false }) {
  const night = useNight();
  return (
    <div className={clsx('mb-8', center && 'text-center')}>
      <h1
        className={clsx(
          night
            ? 'display text-[34px] font-semibold text-paper sm:text-[40px]'
            : 'text-2xl font-semibold tracking-tight text-slate-900',
        )}
      >
        {title}
      </h1>
      {subtitle && (
        <p
          className={clsx(
            'mt-3 leading-relaxed',
            night ? 'text-[15px] text-haze' : 'text-sm text-slate-500',
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function FormError({ children }) {
  const night = useNight();
  if (!children) return null;
  return (
    <div
      role="alert"
      className={clsx(
        'rounded-lg px-3 py-2.5 text-sm ring-1 ring-inset',
        night
          ? 'bg-red-500/10 text-red-200 ring-red-400/25'
          : 'bg-red-50 text-red-700 ring-red-200',
      )}
    >
      {children}
    </div>
  );
}

const statusTones = {
  ok: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/25',
  error: 'bg-red-400/10 text-red-300 ring-red-400/25',
  info: 'bg-iris/15 text-iris-soft ring-iris/30',
};

/** Round icon above a result heading ("Email verified", "Check your email", …). */
export function StatusIcon({ icon: Icon, tone = 'info' }) {
  return (
    <span
      className={clsx(
        'mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl ring-1 ring-inset',
        statusTones[tone],
      )}
    >
      <Icon className="h-6 w-6" strokeWidth={1.9} />
    </span>
  );
}
