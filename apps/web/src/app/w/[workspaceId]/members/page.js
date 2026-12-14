// apps/web/src/app/w/[workspaceId]/members/page.js
'use client';

import { hasRole, inviteMemberSchema } from '@qup-space/shared';
import clsx from 'clsx';
import { Mail, MoreHorizontal, Trash2, UserMinus } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Input';
import { Menu, MenuItem } from '@/components/ui/Menu';
import { LoadError } from '@/components/ui/LoadError';
import { PageSpinner } from '@/components/ui/Spinner';
import { useAuth } from '@/lib/auth';
import { formatDue } from '@/lib/format';
import {
  useInvite,
  useInvites,
  useMembers,
  useRemoveMember,
  useRevokeInvite,
  useUpdateMemberRole,
  useWorkspace,
} from '@/lib/queries';
import { useForm } from '@/lib/useForm';

const ROLE_STYLE = {
  owner: 'bg-iris/15 text-iris-soft ring-iris/30',
  admin: 'bg-violet-500/10 text-violet-300 ring-violet-400/25',
  member: 'bg-white/[.03] text-fg-2 ring-line',
  guest: 'bg-amber-500/10 text-amber-300 ring-amber-400/25',
};

function RoleBadge({ role }) {
  return (
    <span
      className={clsx(
        'rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset',
        ROLE_STYLE[role],
      )}
    >
      {role}
    </span>
  );
}

function InviteForm({ workspaceId, isOwner }) {
  const invite = useInvite(workspaceId);
  const { field, values, setValues, errors, formError, submitting, handleSubmit } = useForm(
    inviteMemberSchema,
    {
      email: '',
      role: 'member',
    },
  );

  const onSubmit = handleSubmit(async (data) => {
    await invite.mutateAsync(data);
    setValues({ email: '', role: data.role });
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-2xl bg-panel p-5 shadow-lift ring-1 ring-line"
    >
      <h2 className="text-sm font-semibold text-fg">Invite people</h2>
      <p className="mt-1 text-sm text-fg-3">
        They&apos;ll get an email with a link to join. Invites expire after 7 days.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1">
          <Field error={errors.email || formError}>
            <Input type="email" placeholder="colleague@company.com" {...field('email')} />
          </Field>
        </div>
        <Select
          value={values.role}
          onChange={(e) => setValues((v) => ({ ...v, role: e.target.value }))}
          className="h-10 w-full sm:w-36"
          aria-label="Role"
        >
          {isOwner && <option value="admin">Admin</option>}
          <option value="member">Member</option>
          <option value="guest">Guest</option>
        </Select>
        <Button type="submit" className="h-10" loading={submitting}>
          <Mail className="h-4 w-4" /> Send invite
        </Button>
      </div>
    </form>
  );
}

export default function MembersPage() {
  const { workspaceId } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { data: workspace } = useWorkspace(workspaceId);
  const { data: members, isLoading, error, refetch } = useMembers(workspaceId);
  const isAdmin = workspace ? hasRole(workspace.role, 'admin') : false;
  const isOwner = workspace?.role === 'owner';
  const { data: invites = [] } = useInvites(workspaceId, isAdmin);
  const updateRole = useUpdateMemberRole(workspaceId);
  const removeMember = useRemoveMember(workspaceId);
  const revoke = useRevokeInvite(workspaceId);

  if (isLoading || !workspace) return <PageSpinner />;
  if (!members) return <LoadError error={error} onRetry={refetch} />;

  const canManage = (m) =>
    m.id !== user.id && m.role !== 'owner' && (isOwner || (isAdmin && m.role !== 'admin'));

  const leave = async () => {
    if (!confirm(`Leave ${workspace.name}?`)) return;
    await removeMember.mutateAsync(user.id);
    router.replace('/app');
  };

  return (
    <div>
      <PageHeader
        title="Members"
        subtitle={`${members.length} ${members.length === 1 ? 'person' : 'people'} in ${workspace.name}`}
        actions={
          workspace.role !== 'owner' && (
            <Button variant="secondary" onClick={leave}>
              <UserMinus className="h-4 w-4" /> Leave workspace
            </Button>
          )
        }
      />
      <div className="max-w-4xl space-y-6 px-6 py-6 lg:px-8">
        {isAdmin && <InviteForm workspaceId={workspaceId} isOwner={isOwner} />}

        <ul className="divide-y divide-line rounded-2xl bg-panel shadow-lift ring-1 ring-line">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-4 px-5 py-3.5">
              <Avatar user={m} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-fg">
                  {m.name} {m.id === user.id && <span className="text-fg-3">(you)</span>}
                </p>
                <p className="truncate text-[13px] text-fg-3">{m.email}</p>
              </div>
              {canManage(m) ? (
                <>
                  <Select
                    value={m.role}
                    onChange={(e) => updateRole.mutate({ userId: m.id, role: e.target.value })}
                    className="w-32"
                    aria-label={`Role for ${m.name}`}
                  >
                    {isOwner && <option value="admin">Admin</option>}
                    <option value="member">Member</option>
                    <option value="guest">Guest</option>
                  </Select>
                  <Menu
                    align="right"
                    trigger={({ toggle }) => (
                      <button
                        onClick={toggle}
                        className="rounded-md p-1.5 text-fg-3 hover:bg-white/[.06] hover:text-fg-2"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    )}
                  >
                    <MenuItem
                      danger
                      icon={Trash2}
                      onClick={() =>
                        confirm(`Remove ${m.name} from ${workspace.name}?`) &&
                        removeMember.mutate(m.id)
                      }
                    >
                      Remove from workspace
                    </MenuItem>
                  </Menu>
                </>
              ) : (
                <RoleBadge role={m.role} />
              )}
            </li>
          ))}
        </ul>

        {isAdmin && invites.length > 0 && (
          <section>
            <h2 className="mb-3 text-sm font-semibold text-fg">Pending invites</h2>
            <ul className="divide-y divide-line rounded-2xl bg-panel shadow-lift ring-1 ring-line">
              {invites.map((inv) => (
                <li key={inv.id} className="flex items-center gap-4 px-5 py-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[.06] text-fg-3">
                    <Mail className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-fg">{inv.email}</p>
                    <p className="text-[13px] text-fg-3">
                      Invited by {inv.invitedBy?.name ?? 'someone'} · expires{' '}
                      {formatDue(inv.expiresAt)}
                    </p>
                  </div>
                  <RoleBadge role={inv.role} />
                  <Button variant="ghost" size="sm" onClick={() => revoke.mutate(inv.id)}>
                    Revoke
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
