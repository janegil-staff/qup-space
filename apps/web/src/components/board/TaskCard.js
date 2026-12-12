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
        'group rounded-xl bg-white p-3 text-left ring-1 ring-slate-200/80 transition-shadow',
        overlay
          ? 'rotate-[1.5deg] shadow-pop ring-brand-200'
          : 'shadow-card hover:shadow-pop hover:ring-slate-300/80',
        dragging && 'opacity-40',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-slate-400">{task.key}</span>
        <PriorityIcon priority={task.priority} className="h-3.5 w-3.5" />
      </div>
      <p
        className={clsx(
          'mt-1.5 text-[13.5px] font-medium leading-snug text-slate-800',
          task.completedAt && 'text-slate-500 line-through decoration-slate-300',
        )}
      >
        {task.title}
      </p>
      {task.labels?.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {task.labels.map((l) => (
            <span
              key={l}
              className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600"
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
        <div className="mt-3 flex items-center gap-3 text-[12px] text-slate-500">
          {task.dueDate && (
            <span
              className={clsx(
                'inline-flex items-center gap-1',
                overdue && 'font-medium text-red-600',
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
      className="cursor-pointer touch-manipulation outline-none focus-visible:rounded-xl focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      <TaskCardBody task={task} dragging={isDragging} />
    </div>
  );
}
