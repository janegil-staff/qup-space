// apps/web/src/components/ui/Input.js
import clsx from 'clsx';
import { forwardRef } from 'react';

const base =
  'block rounded-lg border-0 bg-white px-3 text-sm text-slate-900 shadow-sm ring-1 ring-inset placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:outline-none transition-shadow';

export const Input = forwardRef(function Input({ className, invalid, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={clsx(
        base,
        'h-10 w-full',
        invalid ? 'ring-red-300 focus:ring-red-500' : 'ring-slate-200 focus:ring-brand-500',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
});

export const Textarea = forwardRef(function Textarea({ className, invalid, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={clsx(
        base,
        'w-full py-2.5',
        invalid ? 'ring-red-300 focus:ring-red-500' : 'ring-slate-200 focus:ring-brand-500',
        className,
      )}
      {...props}
    />
  );
});

export function Select({ className, children, ...props }) {
  return (
    <select
      className={clsx(
        base,
        'h-9 appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 20 20%27 fill=%27%2394a3b8%27%3E%3Cpath d=%27M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z%27/%3E%3C/svg%3E")] bg-[length:1.1rem] bg-[right_0.5rem_center] bg-no-repeat pr-8 ring-slate-200 focus:ring-brand-500',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Field({ label, error, hint, htmlFor, children, action }) {
  return (
    <div className="space-y-1.5">
      {(label || action) && (
        <div className="flex items-center justify-between">
          {label && (
            <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700">
              {label}
            </label>
          )}
          {action}
        </div>
      )}
      {children}
      {error ? (
        <p className="text-[13px] text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-[13px] text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
