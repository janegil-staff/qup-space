// apps/web/src/components/ui/Input.js
'use client';

import clsx from 'clsx';
import { forwardRef } from 'react';
import { useNight } from './Surface';

const base =
  'block rounded-lg border-0 px-3 text-sm ring-1 ring-inset focus:ring-2 focus:ring-inset focus:outline-none transition-shadow';

// Light (app) and night (auth pages) looks for the same controls.
const tone = {
  light: {
    field: 'bg-white text-slate-900 shadow-sm placeholder:text-slate-400',
    ok: 'ring-slate-200 focus:ring-brand-500',
    bad: 'ring-red-300 focus:ring-red-500',
  },
  night: {
    field:
      'bg-white/[.04] text-paper placeholder:text-haze-dim/70 [color-scheme:dark] autofill:shadow-[inset_0_0_0_100px_#17143a] autofill:[-webkit-text-fill-color:#f4f3ff]',
    ok: 'ring-white/10 hover:ring-white/20 focus:ring-iris-soft',
    bad: 'ring-red-400/50 focus:ring-red-400',
  },
};

export const Input = forwardRef(function Input({ className, invalid, ...props }, ref) {
  const t = tone[useNight() ? 'night' : 'light'];
  return (
    <input
      ref={ref}
      className={clsx(base, t.field, 'h-10 w-full', invalid ? t.bad : t.ok, className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
});

export const Textarea = forwardRef(function Textarea({ className, invalid, ...props }, ref) {
  const t = tone[useNight() ? 'night' : 'light'];
  return (
    <textarea
      ref={ref}
      className={clsx(base, t.field, 'w-full py-2.5', invalid ? t.bad : t.ok, className)}
      {...props}
    />
  );
});

export function Select({ className, children, ...props }) {
  const night = useNight();
  const t = tone[night ? 'night' : 'light'];
  return (
    <select
      className={clsx(
        base,
        t.field,
        t.ok,
        night && '[&>option]:bg-raised [&>option]:text-fg',
        'h-9 appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 20 20%27 fill=%27%2394a3b8%27%3E%3Cpath d=%27M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z%27/%3E%3C/svg%3E")] bg-[length:1.1rem] bg-[right_0.5rem_center] bg-no-repeat pr-8',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Field({ label, error, hint, htmlFor, children, action }) {
  const night = useNight();
  return (
    <div className="space-y-1.5">
      {(label || action) && (
        <div className="flex items-center justify-between">
          {label && (
            <label
              htmlFor={htmlFor}
              className={clsx('text-sm font-medium', night ? 'text-haze' : 'text-slate-700')}
            >
              {label}
            </label>
          )}
          {action}
        </div>
      )}
      {children}
      {error ? (
        <p className={clsx('text-[13px]', night ? 'text-red-300' : 'text-red-600')}>{error}</p>
      ) : hint ? (
        <p className={clsx('text-[13px]', night ? 'text-haze-dim' : 'text-slate-500')}>{hint}</p>
      ) : null}
    </div>
  );
}
