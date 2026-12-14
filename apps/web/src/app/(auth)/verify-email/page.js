// apps/web/src/app/(auth)/verify-email/page.js
'use client';

import { CheckCircle2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { AuthHeading, authLink, StatusIcon } from '@/components/AuthHeading';
import { Spinner } from '@/components/ui/Spinner';
import { post } from '@/lib/api';
import { useAuth } from '@/lib/auth';

function Verify() {
  const token = useSearchParams().get('token');
  const { status: authStatus, setUser, user } = useAuth();
  const [state, setState] = useState({
    status: token ? 'working' : 'error',
    message: 'This link is missing its token.',
  });
  const sent = useRef(false);

  useEffect(() => {
    if (!token || sent.current) return;
    sent.current = true;
    post('/auth/verify-email', { token })
      .then((data) => {
        setState({ status: 'done' });
        if (user?.id === data.user.id) setUser(data.user);
      })
      .catch((err) => setState({ status: 'error', message: err.message }));
  }, [token, setUser, user]);

  if (state.status === 'working') {
    return (
      <div className="flex items-center justify-center gap-3 text-haze">
        <Spinner /> Verifying your email…
      </div>
    );
  }

  // An old or expired link, but this browser is logged in as someone who is already verified.
  const ok = state.status === 'done' || (authStatus === 'authenticated' && user?.emailVerified);
  return (
    <div className="text-center">
      <StatusIcon icon={ok ? CheckCircle2 : XCircle} tone={ok ? 'ok' : 'error'} />
      <AuthHeading
        title={ok ? 'Email verified' : 'Could not verify'}
        subtitle={ok ? 'Thanks! Your email address is confirmed.' : state.message}
      />
      <Link
        href={authStatus === 'authenticated' ? '/app' : '/login'}
        className={`text-sm ${authLink}`}
      >
        {authStatus === 'authenticated' ? 'Continue to Qup Space' : 'Go to log in'}
      </Link>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <Verify />
    </Suspense>
  );
}
