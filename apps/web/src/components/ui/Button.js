// apps/web/src/components/ui/Button.js
'use client';

import clsx from 'clsx';
import { Spinner } from './Spinner';
import { useNight } from './Surface';

const variants = {
  primary: 'bg-brand-600 text-white shadow-sm hover:bg-brand-700 disabled:bg-brand-600/60',
  secondary:
    'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 shadow-sm hover:bg-slate-50 disabled:text-slate-400',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700',
  dark: 'bg-white/5 text-ink-300 hover:bg-white/10 hover:text-white',
};

// The same variants on the night background of the public and auth pages.
const nightVariants = {
  primary:
    'bg-iris text-white shadow-[0_10px_30px_-12px_rgba(109,94,252,.9)] hover:bg-[#7d70ff] disabled:bg-iris/50 disabled:shadow-none',
  secondary:
    'bg-white/[.04] text-paper ring-1 ring-inset ring-white/15 hover:bg-white/[.08] disabled:text-haze-dim',
  ghost: 'text-haze hover:bg-white/5 hover:text-paper',
  danger: 'bg-red-500 text-white hover:bg-red-400',
  dark: variants.dark,
};

const sizes = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
  lg: 'h-11 px-5 text-[15px] gap-2',
  icon: 'h-8 w-8 justify-center',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...props
}) {
  const night = useNight();
  return (
    <button
      className={clsx(
        'inline-flex items-center rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed',
        night
          ? 'rounded-xl font-semibold focus-visible:outline-iris-soft'
          : 'focus-visible:outline-brand-500',
        (night ? nightVariants : variants)[variant],
        sizes[size],
        night && size === 'lg' && 'h-12',
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}
