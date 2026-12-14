// apps/web/src/components/ui/Modal.js
'use client';

import clsx from 'clsx';
import { X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';

/** Centered dialog. Closes on Escape and backdrop click. */
export function Modal({ open, onClose, title, description, children, className }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="app-night fixed inset-0 z-50 text-fg-2 flex items-start justify-center overflow-y-auto p-4 pt-[12vh]">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={clsx(
          'relative w-full max-w-md rounded-2xl bg-panel p-6 shadow-float ring-1 ring-line',
          className,
        )}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-md p-1 text-fg-3 hover:bg-white/[.06] hover:text-fg-2"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
        {title && <h2 className="pr-8 text-lg font-semibold text-fg">{title}</h2>}
        {description && <p className="mt-1 text-sm text-fg-3">{description}</p>}
        <div className={clsx(title && 'mt-5')}>{children}</div>
      </div>
    </div>,
    document.body,
  );
}
