// apps/web/src/app/w/[workspaceId]/page.js
'use client';

import clsx from 'clsx';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  Inbox,
  Plus,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { CreateProjectModal } from '@/components/CreateModals';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PriorityIcon } from '@/components/ui/Priority';
import { PageSpinner } from '@/components/ui/Spinner';
import { useAuth } from '@/lib/auth';
import { formatDue, greeting, isOverdue } from '@/lib/format';
import { useMyTasks, useProjects, useWorkspace } from '@/lib/queries';

function Stat({ icon: Icon, label, value, tone }) {
  const tones = {
    brand: 'bg-brand-50 text-brand-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    green: 'bg-emerald-50 text-emerald-600',
  };
  return (
    <div className="rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-200/70 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] text-slate-500 sm:text-sm">{label}</span>
        <span className={clsx('flex h-8 w-8 items-center justify-center rounded-lg', tones[tone])}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
        {value}
      </p>
    </div>
  );
}

function Progress({ value, color }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${value}%`, background: color }}
      />
    </div>
  );
}

export default function WorkspaceHome() {
  const { workspaceId } = useParams();
  const { user } = useAuth();
  const { data: workspace } = useWorkspace(workspaceId);
  const { data: projects, isLoading: loadingProjects } = useProjects(workspaceId);
  const { data: myTasks, isLoading: loadingTasks } = useMyTasks(workspaceId);
  const [creating, setCreating] = useState(false);

  if (loadingProjects || loadingTasks) return <PageSpinner />;

  const weekAhead = Date.now() + 7 * 86_400_000;
  const overdue = myTasks.filter((t) => isOverdue(t.dueDate)).length;
  const dueSoon = myTasks.filter(
    (t) => t.dueDate && new Date(t.dueDate).getTime() <= weekAhead,
  ).length;
  const done = projects.reduce((n, p) => n + p.taskCount.done, 0);
  const canCreate = workspace?.role !== 'guest';
  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div>
      <PageHeader
        title={greeting(user.name)}
        subtitle={`${today} · ${workspace?.name ?? ''}`}
        actions={
          canCreate && (
            <Button onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" /> New project
            </Button>
          )
        }
      />

      <div className="space-y-8 px-6 py-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <Stat icon={Inbox} label="Assigned to me" value={myTasks.length} tone="brand" />
          <Stat icon={CalendarClock} label="Due this week" value={dueSoon} tone="amber" />
          <Stat icon={AlertTriangle} label="Overdue" value={overdue} tone="red" />
          <Stat icon={CheckCircle2} label="Completed" value={done} tone="green" />
        </section>

        <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-900">My tasks</h2>
            {myTasks.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Nothing assigned to you"
                description="Tasks assigned to you across all projects show up here."
              />
            ) : (
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-slate-200/70">
                {myTasks.slice(0, 12).map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/w/${workspaceId}/projects/${t.project.id}?task=${t.id}`}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50"
                    >
                      <PriorityIcon priority={t.priority} />
                      <span className="hidden w-16 shrink-0 font-mono text-xs text-slate-400 sm:block">
                        {t.key}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm text-slate-800">
                        {t.title}
                      </span>
                      <span className="hidden items-center gap-1.5 text-xs text-slate-500 sm:flex">
                        <span
                          className="h-2 w-2 rounded-[3px]"
                          style={{ background: t.project.color }}
                        />
                        {t.project.name}
                      </span>
                      {t.dueDate && (
                        <span
                          className={clsx(
                            'shrink-0 text-right text-xs tabular-nums sm:w-20',
                            isOverdue(t.dueDate) ? 'font-medium text-red-600' : 'text-slate-500',
                          )}
                        >
                          {formatDue(t.dueDate)}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Projects</h2>
            {projects.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title="No projects yet"
                description="Create a project to start planning work on a board."
                action={
                  canCreate && (
                    <Button onClick={() => setCreating(true)}>
                      <Plus className="h-4 w-4" /> New project
                    </Button>
                  )
                }
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                {projects.map((p) => {
                  const pct = p.taskCount.total
                    ? Math.round((p.taskCount.done / p.taskCount.total) * 100)
                    : 0;
                  return (
                    <Link
                      key={p.id}
                      href={`/w/${workspaceId}/projects/${p.id}`}
                      className="group rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-pop"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-semibold text-white"
                          style={{ background: p.color }}
                        >
                          {p.key.slice(0, 2)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-slate-900">
                            {p.name}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {p.taskCount.total} task{p.taskCount.total === 1 ? '' : 's'} · {pct}%
                            done
                          </span>
                        </span>
                      </div>
                      <div className="mt-4">
                        <Progress value={pct} color={p.color} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      <CreateProjectModal
        workspaceId={workspaceId}
        open={creating}
        onClose={() => setCreating(false)}
      />
    </div>
  );
}
