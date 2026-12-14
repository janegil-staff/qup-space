// apps/web/src/components/board/TaskCard.js
'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import clsx from 'clsx';
import { CalendarDays, ListChecks, MessageSquare } from 'lucide-react';
import { AvatarStack } from '../ui/Avatar';
import { PriorityIcon } from '../ui/Priority';
import { formatDue, isOverdue } from '@/lib/format';

export function TaskCardBody({ task, dragging = false, overlay = false }) {
  const overdue = isOverdue(task.dueDate, task.completedAt);
  const subtasks = task.subtaskCount ?? { total: 0, done: 0 };
  return (
    <div
      className={clsx(
        'group rounded-xl bg-panel p-3 text-left ring-1 ring-line transition-shadow',
        overlay
          ? 'rotate-[1.5deg] shadow-float ring-iris/30'
          : 'shadow-lift hover:shadow-float hover:ring-line-strong',
        dragging && 'opacity-40',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-fg-3">{task.key}</span>
        <PriorityIcon priority={task.priority} className="h-3.5 w-3.5" />
      </div>
      <p
        className={clsx(
          'mt-1.5 text-[13.5px] font-medium leading-snug text-fg',
          task.completedAt && 'text-fg-3 line-through decoration-fg-4',
        )}
      >
        {task.title}
      </p>
      {task.labels?.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {task.labels.map((l) => (
            <span
              key={l}
              className="rounded-md bg-white/[.06] px-1.5 py-0.5 text-[11px] font-medium text-fg-2"
            >
              {l}
            </span>
          ))}
        </div>
      )}
      {(task.dueDate ||
        subtasks.total > 0 ||
        task.commentCount > 0 ||
        task.assignees?.length > 0) && (
        <div className="mt-3 flex items-center gap-3 text-[12px] text-fg-3">
          {task.dueDate && (
            <span
              className={clsx(
                'inline-flex items-center gap-1',
                overdue && 'font-medium text-red-400',
              )}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDue(task.dueDate)}
            </span>
          )}
          {subtasks.total > 0 && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <ListChecks className="h-3.5 w-3.5" />
              {subtasks.done}/{subtasks.total}
            </span>
          )}
          {task.commentCount > 0 && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <MessageSquare className="h-3.5 w-3.5" />
              {task.commentCount}
            </span>
          )}
          <span className="ml-auto">
            <AvatarStack users={task.assignees ?? []} size="sm" />
          </span>
        </div>
      )}
    </div>
  );
}

export function SortableTaskCard({ task, onOpen, disabled }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled,
  });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(task.id)}
      className="cursor-pointer touch-manipulation outline-none focus-visible:rounded-xl focus-visible:ring-2 focus-visible:ring-iris-soft"
    >
      <TaskCardBody task={task} dragging={isDragging} />
    </div>
  );
}
