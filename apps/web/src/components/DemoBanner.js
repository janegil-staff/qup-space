// apps/web/src/components/DemoBanner.js
'use client';

import { Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';

/** Shown across the app while you're in the shared demo account. */
export function DemoBanner() {
  const router = useRouter();
  const { user, logout } = useAuth();
  if (!user?.demo) return null;

  const createOwn = async () => {
    await logout();
    router.push('/register');
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-iris/25 bg-iris/15 px-4 py-2 text-[13px] text-fg-2 lg:px-6">
      <Sparkles className="h-4 w-4 shrink-0 text-iris-soft" />
      <span className="min-w-0 flex-1">
        <span className="font-semibold text-fg">You’re in the demo.</span> Click around and change
        anything; it all resets every night.
      </span>
      <button
        onClick={createOwn}
        className="rounded-lg bg-iris px-3 py-1 text-[13px] font-semibold text-white transition-colors hover:bg-[#7d70ff]"
      >
        Create your own workspace
      </button>
    </div>
  );
}
