// apps/web/src/components/board/Column.js
'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import clsx from 'clsx';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { SortableTaskCard } from './TaskCard';

function QuickAdd({ onAdd, onDone }) {
  const [title, setTitle] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    const value = title.trim();
    if (!value) return onDone();
    setTitle('');
    await onAdd(value);
  };
  return (
    <form onSubmit={submit} className="rounded-xl bg-panel p-2 shadow-lift ring-1 ring-iris/40">
      <textarea
        autoFocus
        rows={2}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) submit(e);
          if (e.key === 'Escape') onDone();
        }}
        onBlur={() => !title.trim() && onDone()}
        placeholder="Task title… (Enter to add)"
        className="block w-full resize-none border-0 bg-transparent p-1 text-[13.5px] text-fg placeholder:text-fg-3 focus:outline-none"
      />
    </form>
  );
}

export function Column({ status, taskIds, tasksById, onOpen, onAdd, canEdit, dragDisabled }) {
  const { setNodeRef, isOver } = useDroppable({ id: status.id });
  const [adding, setAdding] = useState(false);

  return (
    <section className="flex h-full w-[296px] shrink-0 flex-col">
      <header className="mb-2 flex items-center gap-2 px-1">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: status.color }} />
        <h3 className="text-[13px] font-semibold text-fg-2">{status.name}</h3>
        <span className="rounded-full bg-white/[.08] px-1.5 text-[11px] font-medium tabular-nums text-fg-2">
          {taskIds.length}
        </span>
        {canEdit && (
          <button
            onClick={() => setAdding(true)}
            className="ml-auto rounded-md p-1 text-fg-3 hover:bg-white/10 hover:text-fg-2"
            aria-label={`Add task to ${status.name}`}
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </header>

      <div
        ref={setNodeRef}
        className={clsx(
          'scroll-thin flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto rounded-2xl p-1.5 pb-4 transition-colors',
          isOver ? 'bg-iris/10' : 'bg-panel/55',
        )}
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {taskIds.map((id) =>
            tasksById[id] ? (
              <SortableTaskCard
                key={id}
                task={tasksById[id]}
                onOpen={onOpen}
                disabled={dragDisabled}
              />
            ) : null,
          )}
        </SortableContext>

        {adding ? (
          <QuickAdd onAdd={(title) => onAdd(status.id, title)} onDone={() => setAdding(false)} />
        ) : (
          canEdit && (
            <button
              onClick={() => setAdding(true)}
              className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] text-fg-3 opacity-0 transition hover:bg-white/10 hover:text-fg-2 group-hover/board:opacity-100 focus:opacity-100"
            >
              <Plus className="h-3.5 w-3.5" /> Add task
            </button>
          )
        )}
      </div>
    </section>
  );
}
