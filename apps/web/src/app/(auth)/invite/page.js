// apps/web/src/app/(auth)/invite/page.js
'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { AuthHeading, FormError } from '@/components/AuthHeading';
import { Button } from '@/components/ui/Button';
import { PageSpinner } from '@/components/ui/Spinner';
import { get, post } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { keys } from '@/lib/queries';

function Invite() {
  const token = useSearchParams().get('token') ?? '';
  const router = useRouter();
  const qc = useQueryClient();
  const { status, user, logout } = useAuth();
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState(null);
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    if (!token) return setError('This invite link is missing its token.');
    get(`/invites/${encodeURIComponent(token)}`)
      .then((d) => setInvite(d.invite))
      .catch((err) => setError(err.message));
  }, [token]);

  const accept = async () => {
    setAccepting(true);
    setError(null);
    try {
      const { workspace } = await post('/invites/accept', { token });
      await qc.invalidateQueries({ queryKey: keys.workspaces });
      router.replace(`/w/${workspace.id}`);
    } catch (err) {
      setError(err.message);
      setAccepting(false);
    }
  };

  if (!invite && !error) return <PageSpinner />;
  if (!invite) return <FormError>{error}</FormError>;

  const here = `/invite?token=${encodeURIComponent(token)}`;
  const pending = invite.status === 'pending';
  const wrongUser = status === 'authenticated' && user.email !== invite.email;

  return (
    <div>
      <span
        className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-semibold text-white"
        style={{ background: invite.workspace.color }}
      >
        {invite.workspace.name[0]?.toUpperCase()}
      </span>
      <AuthHeading
        title={`Join ${invite.workspace.name}`}
        subtitle={`${invite.invitedBy.name} invited ${invite.email} to join as ${invite.role === 'admin' ? 'an' : 'a'} ${invite.role}.`}
      />

      {!pending ? (
        <FormError>
          {invite.status === 'accepted'
            ? 'This invite has already been used.'
            : 'This invite has expired or been revoked. Ask for a new one.'}
        </FormError>
      ) : status === 'loading' ? (
        <PageSpinner />
      ) : status === 'anonymous' ? (
        <div className="space-y-3">
          <Link
            href={`/register?next=${encodeURIComponent(here)}&email=${encodeURIComponent(invite.email)}`}
          >
            <Button size="lg" className="w-full justify-center">
              <Users className="h-4 w-4" /> Create account and join
            </Button>
          </Link>
          <Link
            href={`/login?next=${encodeURIComponent(here)}&email=${encodeURIComponent(invite.email)}`}
          >
            <Button variant="secondary" size="lg" className="mt-3 w-full justify-center">
              I already have an account
            </Button>
          </Link>
        </div>
      ) : wrongUser ? (
        <div className="space-y-4">
          <FormError>
            You&apos;re logged in as {user.email}. Log in as {invite.email} to accept this invite.
          </FormError>
          <Button
            variant="secondary"
            className="w-full justify-center"
            onClick={async () => {
              await logout();
              router.replace(
                `/login?next=${encodeURIComponent(here)}&email=${encodeURIComponent(invite.email)}`,
              );
            }}
          >
            Switch account
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <FormError>{error}</FormError>
          <Button size="lg" className="w-full justify-center" loading={accepting} onClick={accept}>
            Accept invite
          </Button>
        </div>
      )}
    </div>
  );
}

export default function InvitePage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Invite />
    </Suspense>
  );
}
