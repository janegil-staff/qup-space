// apps/web/src/components/ui/Menu.js
'use client';

import clsx from 'clsx';
import { useEffect, useRef, useState } from 'react';

/** Minimal dropdown: `trigger` is a render prop receiving { open, toggle }. Closes on outside click / Escape. */
export function Menu({ trigger, children, align = 'left', className, dark = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div
          className={clsx(
            'absolute z-40 mt-1.5 min-w-[220px] rounded-xl p-1.5 shadow-float',
            dark ? 'bg-raised ring-1 ring-white/10' : 'bg-panel ring-1 ring-line',
            align === 'right' ? 'right-0' : 'left-0',
            className,
          )}
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ children, onClick, icon: Icon, active, dark = false, danger = false }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
        dark
          ? 'text-fg-2 hover:bg-white/5 hover:text-white'
          : danger
            ? 'text-red-400 hover:bg-red-500/10'
            : 'text-fg-2 hover:bg-white/[.06]',
        active && (dark ? 'bg-white/5 text-white' : 'bg-white/[.06]'),
      )}
    >
      {Icon && <Icon className="h-4 w-4 shrink-0 opacity-70" />}
      {children}
    </button>
  );
}
