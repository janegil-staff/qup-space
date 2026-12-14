// apps/web/src/app/w/[workspaceId]/account/page.js
'use client';

import {
  changeEmailSchema,
  changePasswordSchema,
  deleteAccountSchema,
  updateProfileSchema,
} from '@qup-space/shared';
import clsx from 'clsx';
import { AlertTriangle, ArrowRight, Download, LogOut, MailCheck, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { FormError } from '@/components/AuthHeading';
import { PageHeader } from '@/components/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { del, get, patch, post } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useForm } from '@/lib/useForm';

/** Title and description on the left, the form on the right (stacked on phones). */
function Section({ title, description, danger = false, children }) {
  return (
    <section
      className={clsx(
        'grid gap-6 rounded-2xl bg-panel p-6 shadow-lift ring-1 md:grid-cols-[220px_1fr] md:gap-10',
        danger ? 'ring-red-400/25' : 'ring-line',
      )}
    >
      <div>
        <h2 className={clsx('text-[15px] font-semibold', danger ? 'text-red-300' : 'text-fg')}>
          {title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-fg-3">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function ProfileForm({ user, setUser }) {
  const { field, errors, formError, submitting, handleSubmit, values } = useForm(
    updateProfileSchema,
    { name: user.name },
  );
  const onSubmit = handleSubmit(async (data) => {
    const res = await patch('/me', data);
    setUser(res.user);
    toast.success('Name saved');
  });
  const unchanged = values.name.trim() === user.name;

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex items-center gap-4">
        <Avatar user={user} size="lg" />
        <p className="text-sm text-fg-3">
          Your avatar shows your initials, in a colour that stays the same everywhere.
        </p>
      </div>
      <Field label="Name" htmlFor="name" error={errors.name}>
        <Input {...field('name')} autoComplete="name" maxLength={80} />
      </Field>
      <FormError message={formError} />
      <Button type="submit" loading={submitting} disabled={unchanged}>
        Save name
      </Button>
    </form>
  );
}

function EmailForm({ user, setUser }) {
  const [editing, setEditing] = useState(false);
  const { field, errors, formError, submitting, handleSubmit, setValues } = useForm(
    changeEmailSchema,
    { email: '', password: '' },
  );
  const [cancelling, setCancelling] = useState(false);

  const onSubmit = handleSubmit(async (data) => {
    const res = await post('/me/email', data);
    setUser(res.user);
    setValues({ email: '', password: '' });
    setEditing(false);
    toast.success(`We sent a confirmation link to ${data.email}`);
  });

  async function cancel() {
    setCancelling(true);
    try {
      const res = await del('/me/email');
      setUser(res.user);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-fg">{user.email}</p>
          <p className="text-xs text-fg-3">
            {user.emailVerified ? 'Verified' : 'Not verified yet'}
          </p>
        </div>
        {!editing && (
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            Change email
          </Button>
        )}
      </div>

      {user.pendingEmail && (
        <div className="flex flex-col gap-2 rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-300 ring-1 ring-inset ring-amber-400/25 sm:flex-row sm:items-center sm:gap-3">
          <MailCheck className="hidden h-4 w-4 shrink-0 sm:block" />
          <span className="min-w-0 flex-1">
            Waiting for you to confirm{' '}
            <strong className="font-semibold">{user.pendingEmail}</strong>. Check that inbox for the
            link.
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={cancel}
            loading={cancelling}
            className="-ml-3 self-start sm:ml-0 sm:self-auto"
          >
            Cancel change
          </Button>
        </div>
      )}

      {editing && (
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-xl bg-white/[.03] p-4 ring-1 ring-inset ring-line"
        >
          <Field label="New email" htmlFor="email" error={errors.email}>
            <Input {...field('email')} type="email" autoComplete="email" autoFocus />
          </Field>
          <Field label="Current password" htmlFor="password" error={errors.password}>
            <Input {...field('password')} type="password" autoComplete="current-password" />
          </Field>
          <FormError message={formError} />
          <div className="flex gap-2">
            <Button type="submit" loading={submitting}>
              Send confirmation link
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function PasswordForm({ applySession }) {
  const { field, errors, formError, submitting, handleSubmit, setValues } = useForm(
    changePasswordSchema,
    { currentPassword: '', newPassword: '' },
  );
  const onSubmit = handleSubmit(async (data) => {
    const session = await post('/me/password', data);
    applySession(session);
    setValues({ currentPassword: '', newPassword: '' });
    toast.success('Password changed. Your other devices were logged out.');
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="Current password" htmlFor="currentPassword" error={errors.currentPassword}>
        <Input {...field('currentPassword')} type="password" autoComplete="current-password" />
      </Field>
      <Field
        label="New password"
        htmlFor="newPassword"
        error={errors.newPassword}
        hint="At least 8 characters, with a letter and a number."
      >
        <Input {...field('newPassword')} type="password" autoComplete="new-password" />
      </Field>
      <FormError message={formError} />
      <Button type="submit" loading={submitting}>
        Change password
      </Button>
    </form>
  );
}

function Sessions({ logoutEverywhere }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function run() {
    setBusy(true);
    try {
      await logoutEverywhere();
      router.replace('/login');
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-fg-2">
        Lost a phone, or logged in on a shared computer? This logs you out on every browser and
        device, including this one.
      </p>
      <Button variant="secondary" onClick={run} loading={busy}>
        <LogOut className="h-4 w-4" />
        Log out everywhere
      </Button>
    </div>
  );
}

function ExportData() {
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    try {
      const data = await get('/me/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `qup-space-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-fg-2">
        A JSON file with your profile, workspaces, the tasks you created or are assigned to, and
        your comments.
      </p>
      <Button variant="secondary" onClick={download} loading={busy}>
        <Download className="h-4 w-4" />
        Download my data
      </Button>
    </div>
  );
}

function DeleteAccountModal({ open, onClose }) {
  const [plan, setPlan] = useState(null);
  const { field, errors, formError, submitting, handleSubmit, setValues } = useForm(
    deleteAccountSchema,
    { password: '' },
  );

  useEffect(() => {
    if (!open) return;
    setPlan(null);
    setValues({ password: '' });
    get('/me/deletion-plan')
      .then((data) => setPlan(data.workspaces))
      .catch(() => setPlan([]));
  }, [open, setValues]);

  const onSubmit = handleSubmit(async (data) => {
    await post('/me/delete', data);
    // A full page load drops every cached query and the socket; the landing page confirms.
    window.location.replace('/?deleted=1');
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Delete your account?"
      description="Your profile, inbox and devices are removed for good. Your comments and task history stay in shared workspaces, shown as “Deleted user”."
    >
      <div className="space-y-5">
        {plan === null ? (
          <div className="flex items-center gap-2 text-sm text-fg-3">
            <Spinner className="h-4 w-4" /> Checking your workspaces…
          </div>
        ) : (
          plan.length > 0 && (
            <div>
              <p className="text-sm font-medium text-fg-2">Workspaces you own</p>
              <ul className="mt-2 divide-y divide-line rounded-xl ring-1 ring-line">
                {plan.map((item) => (
                  <li
                    key={item.workspace.id}
                    className="flex items-center gap-2 px-3 py-2.5 text-sm"
                  >
                    <span className="min-w-0 flex-1 truncate font-medium text-fg">
                      {item.workspace.name}
                    </span>
                    {item.action === 'transfer' ? (
                      <span className="flex shrink-0 items-center gap-1 text-fg-3">
                        <ArrowRight className="h-3.5 w-3.5" />
                        {item.newOwner.name} becomes owner
                      </span>
                    ) : (
                      <span className="shrink-0 font-medium text-red-400">
                        Deleted with everything in it
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Your password" htmlFor="delete-password" error={errors.password}>
            <Input
              {...field('password')}
              id="delete-password"
              type="password"
              autoComplete="current-password"
            />
          </Field>
          <FormError message={formError} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Keep my account
            </Button>
            <Button type="submit" variant="danger" loading={submitting} disabled={plan === null}>
              Delete my account
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

export default function AccountPage() {
  const { user, setUser, applySession, logoutEverywhere } = useAuth();
  const [deleting, setDeleting] = useState(false);
  if (!user) return null;

  return (
    <div className="min-h-full">
      <PageHeader title="Account" subtitle="Your profile, login and data." />
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {user.demo && (
          <p className="rounded-xl bg-iris/10 px-4 py-3 text-sm text-fg-2 ring-1 ring-inset ring-iris/25">
            This is the shared demo account, so its name, email, password and deletion are locked.
            Create your own free account to try these.
          </p>
        )}
        <Section title="Profile" description="How you appear to people in your workspaces.">
          <ProfileForm user={user} setUser={setUser} />
        </Section>
        <Section title="Email" description="Used to log in and for invites and notifications.">
          <EmailForm user={user} setUser={setUser} />
        </Section>
        <Section title="Password" description="Changing it logs you out on your other devices.">
          <PasswordForm applySession={applySession} />
        </Section>
        <Section title="Sessions" description="Where you are logged in.">
          <Sessions logoutEverywhere={logoutEverywhere} />
        </Section>
        <Section title="Your data" description="Take a copy of everything we store about you.">
          <ExportData />
        </Section>
        <Section
          danger
          title="Delete account"
          description="Permanently remove your account. This can't be undone."
        >
          <div className="space-y-3">
            <p className="flex gap-2 text-sm text-fg-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
              Workspaces you own go to an admin or member. Workspaces with nobody else in them are
              deleted.
            </p>
            <Button variant="danger" onClick={() => setDeleting(true)}>
              <Trash2 className="h-4 w-4" />
              Delete account…
            </Button>
          </div>
        </Section>
      </div>
      <DeleteAccountModal open={deleting} onClose={() => setDeleting(false)} />
    </div>
  );
}
