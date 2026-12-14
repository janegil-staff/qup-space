// apps/web/src/components/views/ViewSwitcher.js
'use client';

import clsx from 'clsx';
import { CalendarDays, Columns3, List } from 'lucide-react';

export const VIEWS = [
  { id: 'board', label: 'Board', icon: Columns3 },
  { id: 'list', label: 'List', icon: List },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
];

export const isView = (v) => VIEWS.some((x) => x.id === v);

/** Board · List · Calendar segmented control for the project header. */
export function ViewSwitcher({ value, onChange }) {
  return (
    <div
      role="tablist"
      aria-label="Project view"
      className="inline-flex rounded-lg bg-white/[.04] p-0.5 ring-1 ring-inset ring-line"
    >
      {VIEWS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={clsx(
            'inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium transition-colors',
            value === id
              ? 'bg-raised text-fg shadow-lift ring-1 ring-line-strong'
              : 'text-fg-3 hover:text-fg-2',
          )}
        >
          <Icon className="h-4 w-4" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
