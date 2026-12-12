// apps/web/src/app/(auth)/verify-email/page.js
'use client';

import { CheckCircle2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { AuthHeading } from '@/components/AuthHeading';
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
      <div className="flex items-center gap-3 text-slate-500">
        <Spinner /> Verifying your email…
      </div>
    );
  }

  const ok = state.status === 'done';
  return (
    <div className="text-center">
      <span
        className={`mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl ${ok ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}
      >
        {ok ? <CheckCircle2 className="h-6 w-6" /> : <XCircle className="h-6 w-6" />}
      </span>
      <AuthHeading
        title={ok ? 'Email verified' : 'Could not verify'}
        subtitle={ok ? 'Thanks! Your email address is confirmed.' : state.message}
      />
      <Link
        href={authStatus === 'authenticated' ? '/app' : '/login'}
        className="text-sm font-medium text-brand-600 hover:text-brand-700"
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
