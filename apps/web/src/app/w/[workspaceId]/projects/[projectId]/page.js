// apps/web/src/app/w/[workspaceId]/projects/[projectId]/page.js
'use client';

import { hasRole } from '@qup-space/shared';
import { Plus, Search, X } from 'lucide-react';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Board } from '@/components/board/Board';
import { TaskDrawer } from '@/components/board/TaskDrawer';
import { LiveBadge, PresenceStack } from '@/components/Presence';
import { Button } from '@/components/ui/Button';
import { LoadError } from '@/components/ui/LoadError';
import { PageSpinner } from '@/components/ui/Spinner';
import { CalendarView } from '@/components/views/CalendarView';
import { ListView } from '@/components/views/ListView';
import { ViewSwitcher, isView } from '@/components/views/ViewSwitcher';
import { useCreateTask, useProject, useTasks, useWorkspace } from '@/lib/queries';
import { useProjectPresence } from '@/lib/realtime';

function ProjectBoard() {
  const { workspaceId, projectId } = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const taskId = searchParams.get('task');
  const viewParam = searchParams.get('view');
  const viewKey = `qs:view:${projectId}`;
  // The view comes from ?view= (so links work), else the last one used for this project.
  const [storedView, setStoredView] = useState(null);
  useEffect(() => {
    try {
      setStoredView(localStorage.getItem(viewKey));
    } catch {}
  }, [viewKey]);
  const view = isView(viewParam) ? viewParam : isView(storedView) ? storedView : 'board';
  const { data: workspace } = useWorkspace(workspaceId);
  const { data: project, isLoading: loadingProject, error } = useProject(workspaceId, projectId);
  const {
    data: tasks,
    isLoading: loadingTasks,
    error: tasksError,
    refetch: refetchTasks,
  } = useTasks(workspaceId, projectId);
  const viewers = useProjectPresence(projectId);
  const createTask = useCreateTask(workspaceId, projectId);
  const [query, setQuery] = useState('');

  /** Build this page's URL, keeping the current view in it. */
  const urlWith = useCallback(
    (params) => {
      const q = new URLSearchParams();
      if (view !== 'board') q.set('view', view);
      for (const [k, v] of Object.entries(params)) {
        if (v == null) q.delete(k);
        else q.set(k, v);
      }
      const qs = q.toString();
      return qs ? `${pathname}?${qs}` : pathname;
    },
    [pathname, view],
  );
  const openTask = useCallback(
    (id) => router.push(urlWith({ task: id }), { scroll: false }),
    [router, urlWith],
  );
  const closeTask = useCallback(
    () => router.push(urlWith({}), { scroll: false }),
    [router, urlWith],
  );
  const setView = (next) => {
    try {
      localStorage.setItem(viewKey, next);
    } catch {}
    setStoredView(next);
    const q = new URLSearchParams();
    if (next !== 'board') q.set('view', next);
    if (taskId) q.set('task', taskId);
    const qs = q.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !tasks) return tasks;
    return tasks.filter(
      (t) => t.title.toLowerCase().includes(q) || t.key.toLowerCase().includes(q),
    );
  }, [tasks, query]);

  if (error) return <LoadError error={error} title="Couldn’t open this project" />;
  if (loadingProject || loadingTasks || !workspace) return <PageSpinner />;
  if (!tasks) return <LoadError error={tasksError} onRetry={refetchTasks} />;

  const canEdit = hasRole(workspace.role, 'member') && !project.archived;
  const total = tasks.length;
  const done = tasks.filter((t) => t.completedAt).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  const newTask = async () => {
    const task = await createTask.mutateAsync({ title: 'Untitled task' });
    openTask(task.id);
  };

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-line bg-panel px-6 py-4 lg:px-8">
        <div className="flex flex-wrap items-center gap-4">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-semibold text-white"
            style={{ background: project.color }}
          >
            {project.key.slice(0, 2)}
          </span>
          <div className="min-w-0 flex-1 basis-56">
            <h1 className="truncate text-xl font-semibold tracking-tight text-fg">
              {project.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-fg-3">
              <LiveBadge />
              <span className="font-mono">{project.key}</span>
              <span>·</span>
              <span className="whitespace-nowrap">
                {done}/{total} done
              </span>
              <span className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-white/[.06] sm:block">
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${pct}%`, background: project.color }}
                />
              </span>
              {project.archived && (
                <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-300">
                  Archived
                </span>
              )}
            </div>
          </div>

          <PresenceStack users={viewers} />

          <ViewSwitcher value={view} onChange={setView} />

          <div className="relative flex-1 sm:flex-none">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-3" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter tasks"
              className="h-9 w-full rounded-lg sm:w-48 border-0 bg-white/[.06] pl-8 pr-7 text-sm placeholder:text-fg-3 focus:bg-raised focus:outline-none focus:ring-2 focus:ring-iris-soft"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-fg-3 hover:text-fg-2"
                aria-label="Clear filter"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {canEdit && (
            <Button onClick={newTask} loading={createTask.isPending}>
              <Plus className="h-4 w-4" /> New task
            </Button>
          )}
        </div>
      </header>

      {view === 'board' && (
        <div className="min-h-0 flex-1">
          <Board
            workspaceId={workspaceId}
            project={project}
            tasks={visible}
            canEdit={canEdit}
            filtered={Boolean(query.trim())}
            onOpenTask={openTask}
          />
        </div>
      )}
      {view === 'list' && (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ListView
            workspaceId={workspaceId}
            project={project}
            tasks={visible}
            canEdit={canEdit}
            filtered={Boolean(query.trim())}
            onOpenTask={openTask}
          />
        </div>
      )}
      {view === 'calendar' && (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <CalendarView
            workspaceId={workspaceId}
            project={project}
            tasks={visible}
            canEdit={canEdit}
            onOpenTask={openTask}
          />
        </div>
      )}

      <TaskDrawer workspaceId={workspaceId} taskId={taskId} canEdit={canEdit} onClose={closeTask} />
    </div>
  );
}

export default function ProjectPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <ProjectBoard />
    </Suspense>
  );
}
