// apps/web/src/components/TryDemoButton.js
'use client';

import clsx from 'clsx';
import { Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Spinner } from './ui/Spinner';
import { useAuth } from '@/lib/auth';
import { DEMO_ENABLED } from '@/lib/site';

/**
 * Logs in as the shared demo user and opens the app. Renders nothing unless
 * NEXT_PUBLIC_DEMO_ENABLED is on.
 */
export function TryDemoButton({ className, children = 'Try the demo' }) {
  const router = useRouter();
  const { loginDemo } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!DEMO_ENABLED) return null;

  const start = async () => {
    setBusy(true);
    try {
      await loginDemo();
      router.push('/app');
    } catch (err) {
      toast.error(err.status === 404 ? 'The demo isn’t available right now.' : err.message);
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={start}
      disabled={busy}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold text-paper ring-1 ring-inset ring-white/20 transition-colors hover:bg-white/[.06] hover:ring-white/30 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-iris-soft disabled:opacity-60',
        className,
      )}
    >
      {busy ? <Spinner className="h-4 w-4" /> : <Sparkles className="h-4 w-4 text-iris-soft" />}
      {children}
    </button>
  );
}
