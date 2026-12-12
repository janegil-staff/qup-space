// apps/web/src/app/w/[workspaceId]/layout.js
'use client';

import { MailWarning, Menu as MenuIcon } from 'lucide-react';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Sidebar } from '@/components/Sidebar';
import { LogoMark } from '@/components/ui/Logo';
import { PageSpinner } from '@/components/ui/Spinner';
import { post } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { LAST_WORKSPACE_KEY, useWorkspace } from '@/lib/queries';
import { RealtimeProvider } from '@/lib/realtime';

function VerifyBanner() {
  const [sent, setSent] = useState(false);
  return (
    <div className="flex items-center gap-3 border-b border-amber-200 bg-amber-50 px-6 py-2 text-[13px] text-amber-900">
      <MailWarning className="h-4 w-4 shrink-0" />
      <span className="flex-1">Please confirm your email address — we sent you a link.</span>
      <button
        disabled={sent}
        onClick={() =>
          post('/auth/resend-verification')
            .then(() => {
              setSent(true);
              toast.success('Verification email sent');
            })
            .catch((e) => toast.error(e.message))
        }
        className="font-medium underline-offset-2 hover:underline disabled:opacity-50"
      >
        {sent ? 'Sent' : 'Resend'}
      </button>
    </div>
  );
}

export default function WorkspaceLayout({ children }) {
  const { workspaceId } = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const { status, user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: workspace, error } = useWorkspace(status === 'authenticated' ? workspaceId : null);

  useEffect(() => {
    if (status === 'anonymous') router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname]);

  useEffect(() => {
    if (workspace) {
      try {
        localStorage.setItem(LAST_WORKSPACE_KEY, workspace.id);
      } catch {}
    }
  }, [workspace]);

  useEffect(() => {
    if (error?.status === 404) {
      try {
        localStorage.removeItem(LAST_WORKSPACE_KEY);
      } catch {}
      router.replace('/app');
    }
  }, [error, router]);

  if (status !== 'authenticated') return <PageSpinner />;

  return (
    <RealtimeProvider workspaceId={workspaceId}>
      <div className="flex h-screen overflow-hidden">
        <div className="hidden lg:block">
          <Sidebar workspaceId={workspaceId} />
        </div>

        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div
              className="absolute inset-0 bg-slate-900/50"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative h-full w-64">
              <Sidebar workspaceId={workspaceId} onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2.5 lg:hidden">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <LogoMark className="h-6 w-6" />
            <span className="truncate text-sm font-semibold">{workspace?.name}</span>
          </div>
          {user && !user.emailVerified && <VerifyBanner />}
          <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
        </div>
      </div>
    </RealtimeProvider>
  );
}
