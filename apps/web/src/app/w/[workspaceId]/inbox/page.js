// apps/web/src/app/w/[workspaceId]/inbox/page.js
'use client';

import clsx from 'clsx';
import {
  AtSign,
  Bell,
  CalendarClock,
  CheckCheck,
  MessageSquare,
  MoveRight,
  UserPlus,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSpinner } from '@/components/ui/Spinner';
import { timeAgo } from '@/lib/format';
import { useMarkRead, useNotifications } from '@/lib/queries';

const ICONS = {
  assigned: UserPlus,
  statusChanged: MoveRight,
  comments: MessageSquare,
  dueToday: CalendarClock,
};

function Row({ n, onOpen }) {
  const Icon = ICONS[n.type] ?? AtSign;
  const unread = !n.readAt;
  return (
    <li>
      <button
        onClick={() => onOpen(n)}
        className={clsx(
          'flex w-full items-start gap-3 px-5 py-3.5 text-left transition-colors hover:bg-slate-50',
          unread && 'bg-brand-50/40',
        )}
      >
        <span className="relative">
          {n.actor ? (
            <Avatar user={n.actor} size="lg" className="ring-0" />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <CalendarClock className="h-5 w-5" />
            </span>
          )}
          <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-white text-slate-500 shadow-card ring-1 ring-slate-200">
            <Icon className="h-3 w-3" />
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={clsx(
              'block text-sm',
              unread ? 'font-semibold text-slate-900' : 'text-slate-700',
            )}
          >
            {n.title}
          </span>
          {n.body && (
            <span className="mt-0.5 line-clamp-2 block text-[13px] text-slate-500">{n.body}</span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-2 text-xs text-slate-400">
          {timeAgo(n.createdAt)}
          {unread && <span className="h-2 w-2 rounded-full bg-brand-600" />}
        </span>
      </button>
    </li>
  );
}

export default function InboxPage() {
  const { workspaceId } = useParams();
  const router = useRouter();
  const { data, isLoading } = useNotifications(workspaceId);
  const markRead = useMarkRead(workspaceId);

  if (isLoading || !data) return <PageSpinner />;
  const { notifications, unreadCount } = data;
  const unread = notifications.filter((n) => !n.readAt);
  const read = notifications.filter((n) => n.readAt);

  const open = (n) => {
    if (!n.readAt) markRead.mutate({ ids: [n.id] });
    const d = n.data ?? {};
    if (d.type === 'task' && d.projectId)
      router.push(`/w/${workspaceId}/projects/${d.projectId}?task=${d.taskId}`);
    else router.push(`/w/${workspaceId}`);
  };

  const section = (title, list) =>
    list.length > 0 && (
      <section>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </h2>
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-slate-200/70">
          {list.map((n) => (
            <Row key={n.id} n={n} onOpen={open} />
          ))}
        </ul>
      </section>
    );

  return (
    <div>
      <PageHeader
        title="Inbox"
        subtitle={unreadCount ? `${unreadCount} unread` : 'You’re all caught up'}
        actions={
          unreadCount > 0 && (
            <Button variant="secondary" onClick={() => markRead.mutate({ all: true })}>
              <CheckCheck className="h-4 w-4" /> Mark all as read
            </Button>
          )
        }
      />
      <div className="max-w-3xl space-y-6 px-6 py-6 lg:px-8">
        {notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="When someone assigns you a task, comments on your work or moves something you're on, it shows up here."
          />
        ) : (
          <>
            {section('New', unread)}
            {section('Earlier', read)}
          </>
        )}
      </div>
    </div>
  );
}
