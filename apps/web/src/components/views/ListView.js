// apps/web/src/components/views/ListView.js
'use client';

import { PRIORITIES } from '@qup-space/shared';
import clsx from 'clsx';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  ListChecks,
  ListTree,
  MessageSquare,
  Rows3,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AvatarStack } from '../ui/Avatar';
import { EmptyState } from '../ui/EmptyState';
import { PRIORITY_META, PriorityIcon } from '../ui/Priority';
import { formatDue, isOverdue } from '@/lib/format';
import { useUpdateTask } from '@/lib/queries';

const PRIORITY_RANK = Object.fromEntries(PRIORITIES.map((p, i) => [p, i])); // none 0 … urgent 4

/** Sorters return a comparable value; empty values always sort last. */
const COLUMNS = [
  { id: 'key', label: 'Key', className: 'w-20', value: (t) => t.number },
  { id: 'title', label: 'Title', className: 'min-w-0 flex-1', value: (t) => t.title.toLowerCase() },
  { id: 'status', label: 'Status', className: 'w-36', value: null },
  {
    id: 'priority',
    label: 'Priority',
    className: 'w-32',
    value: (t) => -PRIORITY_RANK[t.priority],
  },
  {
    id: 'assignees',
    label: 'Assignees',
    className: 'hidden w-24 md:block',
    value: (t) => t.assignees?.[0]?.name?.toLowerCase() ?? null,
  },
  {
    id: 'due',
    label: 'Due',
    className: 'w-28',
    value: (t) => (t.dueDate ? new Date(t.dueDate).getTime() : null),
  },
];

function compare(column, dir) {
  return (a, b) => {
    const [x, y] = [column.value(a), column.value(b)];
    if (x == null && y == null) return a.number - b.number;
    if (x == null) return 1;
    if (y == null) return -1;
    const r = x < y ? -1 : x > y ? 1 : 0;
    return (dir === 'asc' ? r : -r) || a.number - b.number;
  };
}

/** Small native select styled like the rest of the app; clicks don't open the task. */
function InlineSelect({ value, onChange, disabled, children, label, className }) {
  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => onChange(e.target.value)}
      className={clsx(
        'h-7 w-full cursor-pointer appearance-none truncate rounded-md bg-transparent pl-2 pr-1 text-[13px] text-fg-2 ring-1 ring-inset ring-transparent transition hover:bg-white/[.05] hover:ring-line focus:bg-raised focus:outline-none focus:ring-iris-soft disabled:cursor-default disabled:hover:bg-transparent disabled:hover:ring-transparent [&>option]:bg-raised [&>option]:text-fg',
        className,
      )}
    >
      {children}
    </select>
  );
}

function Row({ task, project, canEdit, onOpen, onUpdate }) {
  const status = project.statuses.find((s) => s.id === task.status);
  const overdue = isOverdue(task.dueDate, task.completedAt);
  const subs = task.subtaskCount ?? { total: 0, done: 0 };
  return (
    <div
      role="row"
      tabIndex={0}
      onClick={() => onOpen(task.id)}
      onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && onOpen(task.id)}
      className="group flex cursor-pointer items-center gap-3 border-t border-line px-4 py-1.5 text-sm transition-colors hover:bg-white/[.03] focus-visible:bg-white/[.04] focus-visible:outline-none"
    >
      <span role="cell" className="w-20 shrink-0 font-mono text-[11px] text-fg-3">
        {task.key}
      </span>
      <span role="cell" className="flex min-w-0 flex-1 items-center gap-2">
        <span
          className={clsx(
            'truncate text-fg',
            task.completedAt && 'text-fg-3 line-through decoration-fg-4',
          )}
        >
          {task.title}
        </span>
        {task.labels?.slice(0, 2).map((l) => (
          <span
            key={l}
            className="hidden shrink-0 rounded-md bg-white/[.06] px-1.5 py-0.5 text-[11px] font-medium text-fg-3 lg:inline"
          >
            {l}
          </span>
        ))}
        {subs.total > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1 text-[12px] tabular-nums text-fg-3">
            <ListChecks className="h-3.5 w-3.5" />
            {subs.done}/{subs.total}
          </span>
        )}
        {task.commentCount > 0 && (
          <span className="hidden shrink-0 items-center gap-1 text-[12px] tabular-nums text-fg-3 sm:inline-flex">
            <MessageSquare className="h-3.5 w-3.5" />
            {task.commentCount}
          </span>
        )}
      </span>
      <span role="cell" className="relative flex w-36 shrink-0 items-center">
        <span
          className="pointer-events-none absolute left-2 h-2 w-2 rounded-full"
          style={{ background: status?.color }}
        />
        <InlineSelect
          label={`Status of ${task.key}`}
          value={task.status}
          disabled={!canEdit}
          onChange={(v) => onUpdate({ id: task.id, status: v })}
          className="pl-6"
        >
          {project.statuses.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </InlineSelect>
      </span>
      <span role="cell" className="relative flex w-32 shrink-0 items-center">
        <PriorityIcon
          priority={task.priority}
          className="pointer-events-none absolute left-2 h-3.5 w-3.5"
        />
        <InlineSelect
          label={`Priority of ${task.key}`}
          value={task.priority}
          disabled={!canEdit}
          onChange={(v) => onUpdate({ id: task.id, priority: v })}
          className="pl-7"
        >
          {[...PRIORITIES].reverse().map((p) => (
            <option key={p} value={p}>
              {PRIORITY_META[p].label}
            </option>
          ))}
        </InlineSelect>
      </span>
      <span role="cell" className="hidden w-24 shrink-0 md:block">
        <AvatarStack users={task.assignees ?? []} size="sm" />
      </span>
      <span
        role="cell"
        className={clsx(
          'w-28 shrink-0 text-[13px] tabular-nums',
          overdue ? 'font-medium text-red-400' : 'text-fg-3',
        )}
      >
        {task.dueDate ? formatDue(task.dueDate) : <span className="text-fg-4">—</span>}
      </span>
    </div>
  );
}

/**
 * Every task in the project as a table. Sort by any column, group by status (the board's
 * columns) or show one flat list, and change status or priority right in the row.
 */
export function ListView({ workspaceId, project, tasks, canEdit, filtered, onOpenTask }) {
  const update = useUpdateTask(workspaceId, project.id);
  const [sort, setSort] = useState({ id: null, dir: 'asc' });
  const [grouped, setGrouped] = useState(true);
  const [collapsed, setCollapsed] = useState(() => new Set());

  const sorted = useMemo(() => {
    const column = COLUMNS.find((c) => c.id === sort.id);
    const list = [...tasks];
    if (column?.value) list.sort(compare(column, sort.dir));
    else list.sort((a, b) => a.order - b.order || a.number - b.number); // board order
    return list;
  }, [tasks, sort]);

  const groups = useMemo(() => {
    if (!grouped) return [{ status: null, tasks: sorted }];
    return project.statuses.map((status) => ({
      status,
      tasks: sorted.filter((t) => t.status === status.id),
    }));
  }, [grouped, sorted, project.statuses]);

  const toggleSort = (column) => {
    if (!column.value) return;
    setSort((s) =>
      s.id !== column.id
        ? { id: column.id, dir: 'asc' }
        : s.dir === 'asc'
          ? { id: column.id, dir: 'desc' }
          : { id: null, dir: 'asc' },
    );
  };

  const toggleGroup = (id) =>
    setCollapsed((c) => {
      const next = new Set(c);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  if (tasks.length === 0) {
    return (
      <div className="p-6 lg:p-8">
        <EmptyState
          icon={Rows3}
          title={filtered ? 'No tasks match the filter' : 'No tasks yet'}
          description={
            filtered
              ? 'Try another word or clear the filter.'
              : 'Add the first task with "New task".'
          }
        />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:px-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-[13px] text-fg-3">
          {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
          {sort.id && (
            <>
              {' · sorted by '}
              {COLUMNS.find((c) => c.id === sort.id).label.toLowerCase()}
              <button
                onClick={() => setSort({ id: null, dir: 'asc' })}
                className="ml-2 text-iris-soft hover:text-fg"
              >
                Reset
              </button>
            </>
          )}
        </p>
        <button
          onClick={() => setGrouped((g) => !g)}
          aria-pressed={grouped}
          className={clsx(
            'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium ring-1 ring-inset transition-colors',
            grouped
              ? 'bg-iris/15 text-fg ring-iris/30'
              : 'text-fg-3 ring-line hover:bg-white/[.04] hover:text-fg-2',
          )}
        >
          <ListTree className="h-4 w-4" /> Group by status
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-panel shadow-lift ring-1 ring-line">
        <div role="table" aria-label={`${project.name} tasks`} className="min-w-[720px]">
          <div
            role="row"
            className="sticky top-0 z-10 flex items-center gap-3 bg-panel px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-fg-3"
          >
            {COLUMNS.map((column) => {
              const active = sort.id === column.id;
              const Arrow = sort.dir === 'asc' ? ArrowUp : ArrowDown;
              return (
                <span
                  key={column.id}
                  role="columnheader"
                  aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  className={clsx('shrink-0', column.className)}
                >
                  {column.value ? (
                    <button
                      onClick={() => toggleSort(column)}
                      className={clsx(
                        'inline-flex items-center gap-1 uppercase hover:text-fg-2',
                        active && 'text-fg',
                      )}
                    >
                      {column.label}
                      {active && <Arrow className="h-3 w-3" />}
                    </button>
                  ) : (
                    column.label
                  )}
                </span>
              );
            })}
          </div>

          {groups.map(({ status, tasks: rows }) => {
            const id = status?.id ?? 'all';
            const open = !collapsed.has(id);
            if (status && rows.length === 0) return null;
            return (
              <div key={id} role="rowgroup">
                {status && (
                  <button
                    onClick={() => toggleGroup(id)}
                    aria-expanded={open}
                    className="flex w-full items-center gap-2 border-t border-line bg-white/[.02] px-4 py-2 text-left text-[13px] font-semibold text-fg-2 hover:bg-white/[.04]"
                  >
                    {open ? (
                      <ChevronDown className="h-4 w-4 text-fg-3" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-fg-3" />
                    )}
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: status.color }}
                    />
                    {status.name}
                    <span className="font-normal tabular-nums text-fg-3">{rows.length}</span>
                  </button>
                )}
                {open &&
                  rows.map((t) => (
                    <Row
                      key={t.id}
                      task={t}
                      project={project}
                      canEdit={canEdit}
                      onOpen={onOpenTask}
                      onUpdate={(body) => update.mutate(body)}
                    />
                  ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
