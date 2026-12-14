// apps/web/src/app/app/page.js
'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { PageSpinner } from '@/components/ui/Spinner';
import { NightSurface } from '@/components/ui/Surface';
import { useAuth } from '@/lib/auth';
import { LAST_WORKSPACE_KEY, useWorkspaces } from '@/lib/queries';

/** Sends you to your last workspace, or to log in. */
export default function Home() {
  const router = useRouter();
  const { status } = useAuth();
  const { data: workspaces } = useWorkspaces({ enabled: status === 'authenticated' });

  useEffect(() => {
    if (status === 'anonymous') router.replace('/login');
  }, [status, router]);

  useEffect(() => {
    if (status !== 'authenticated' || !workspaces?.length) return;
    let last = null;
    try {
      last = localStorage.getItem(LAST_WORKSPACE_KEY);
    } catch {}
    const target = workspaces.find((w) => w.id === last) ?? workspaces[0];
    router.replace(`/w/${target.id}`);
  }, [status, workspaces, router]);

  return (
    <div className="app-night h-screen bg-surface">
      <NightSurface>
        <PageSpinner />
      </NightSurface>
    </div>
  );
}
