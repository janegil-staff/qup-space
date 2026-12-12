// apps/web/src/app/(auth)/confirm-email/page.js
'use client';

import { CheckCircle2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { AuthHeading } from '@/components/AuthHeading';
import { Spinner } from '@/components/ui/Spinner';
import { post } from '@/lib/api';
import { useAuth } from '@/lib/auth';

/** Opened from the "confirm your new email" link. Works whether or not you're logged in. */
function Confirm() {
  const token = useSearchParams().get('token');
  const { status: authStatus, reloadUser } = useAuth();
  const [state, setState] = useState({
    status: token ? 'working' : 'error',
    message: 'This link is missing its token.',
  });
  const sent = useRef(false);

  useEffect(() => {
    if (!token || sent.current) return;
    sent.current = true;
    post('/auth/confirm-email', { token })
      .then((data) => setState({ status: 'done', email: data.email }))
      .catch((err) => setState({ status: 'error', message: err.message }));
  }, [token]);

  // Show the new address in the app straight away if this browser is logged in.
  useEffect(() => {
    if (state.status === 'done' && authStatus === 'authenticated') reloadUser().catch(() => {});
  }, [state.status, authStatus, reloadUser]);

  if (state.status === 'working') {
    return (
      <div className="flex items-center gap-3 text-slate-500">
        <Spinner /> Confirming your new email…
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
        title={ok ? 'Email changed' : 'Could not change email'}
        subtitle={ok ? `From now on, log in with ${state.email}.` : state.message}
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

export default function ConfirmEmailPage() {
  return (
    <Suspense>
      <Confirm />
    </Suspense>
  );
}
