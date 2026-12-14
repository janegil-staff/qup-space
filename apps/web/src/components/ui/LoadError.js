// apps/web/src/components/ui/LoadError.js
'use client';

import { RefreshCw, TriangleAlert } from 'lucide-react';
import { Button } from './Button';

/** Shown instead of a page when its data could not be loaded. */
export function LoadError({ error, onRetry, title = 'Couldn’t load this page' }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-6">
      <div className="max-w-sm text-center">
        <span className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10 text-red-400 ring-1 ring-inset ring-red-400/25">
          <TriangleAlert className="h-5 w-5" />
        </span>
        <h2 className="text-sm font-semibold text-fg">{title}</h2>
        <p className="mt-1 text-sm text-fg-3">
          {error?.message || 'The server did not answer. Check your connection and try again.'}
        </p>
        {onRetry && (
          <Button variant="secondary" className="mt-5" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" /> Try again
          </Button>
        )}
      </div>
    </div>
  );
}
