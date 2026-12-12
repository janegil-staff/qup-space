// apps/web/src/components/board/Board.js
'use client';

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Column } from './Column';
import { TaskCardBody } from './TaskCard';
import { keys, useCreateTask, useMoveTask } from '@/lib/queries';

const STEP = 1024;

/** Same fractional ranking as the API, so the card lands in place before the server answers. */
function orderBetween(above, below) {
  if (above == null && below == null) return STEP;
  if (above == null) return below - STEP;
  if (below == null) return above + STEP;
  return (above + below) / 2;
}

function groupByStatus(statuses, tasks) {
  const columns = Object.fromEntries(statuses.map((s) => [s.id, []]));
  [...tasks]
    .sort((a, b) => a.order - b.order || a.number - b.number)
    .forEach((t) => columns[t.status]?.push(t.id));
  return columns;
}

/**
 * Kanban board. While dragging, columns live in local state (so cards can move between
 * columns as you hover); on drop the task cache is updated optimistically and the move
 * is sent to the API.
 */
export function Board({ workspaceId, project, tasks, canEdit, filtered, onOpenTask }) {
  const qc = useQueryClient();
  const move = useMoveTask(workspaceId, project.id);
  const createTask = useCreateTask(workspaceId, project.id);

  const tasksById = useMemo(() => Object.fromEntries(tasks.map((t) => [t.id, t])), [tasks]);
  const derived = useMemo(() => groupByStatus(project.statuses, tasks), [project.statuses, tasks]);
  const [drag, setDrag] = useState(null); // { activeId, columns, start: { status, index } }
  const columns = drag?.columns ?? derived;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const findColumn = (id, cols = columns) =>
    id in cols ? id : Object.keys(cols).find((statusId) => cols[statusId].includes(id));

  function onDragStart({ active }) {
    const status = findColumn(active.id, derived);
    setDrag({
      activeId: active.id,
      columns: derived,
      start: { status, index: derived[status].indexOf(active.id) },
    });
  }

  function onDragOver({ active, over }) {
    if (!over) return;
    setDrag((d) => {
      if (!d) return d;
      const from = findColumn(active.id, d.columns);
      const to = findColumn(over.id, d.columns);
      if (!from || !to || from === to) return d;

      const toItems = d.columns[to];
      const overIndex = toItems.indexOf(over.id);
      const below =
        active.rect.current.translated && over.rect
          ? active.rect.current.translated.top > over.rect.top + over.rect.height / 2
          : false;
      const index = overIndex >= 0 ? overIndex + (below ? 1 : 0) : toItems.length;

      return {
        ...d,
        columns: {
          ...d.columns,
          [from]: d.columns[from].filter((id) => id !== active.id),
          [to]: [...toItems.slice(0, index), active.id, ...toItems.slice(index)],
        },
      };
    });
  }

  function onDragEnd({ active, over }) {
    const d = drag;
    setDrag(null);
    if (!d || !over) return;

    const status = findColumn(active.id, d.columns);
    let items = d.columns[status];
    const overColumn = findColumn(over.id, d.columns);
    if (overColumn === status && over.id !== status) {
      const from = items.indexOf(active.id);
      const to = items.indexOf(over.id);
      if (from !== to) items = arrayMove(items, from, to);
    }

    const index = items.indexOf(active.id);
    if (status === d.start.status && index === d.start.index) return;

    const afterId = items[index - 1] ?? null;
    const beforeId = items[index + 1] ?? null;
    const order = orderBetween(
      tasksById[afterId]?.order ?? null,
      tasksById[beforeId]?.order ?? null,
    );
    const done = project.statuses.find((s) => s.id === status)?.category === 'done';

    qc.setQueryData(keys.tasks(workspaceId, project.id), (old) =>
      old?.map((t) =>
        t.id === active.id
          ? {
              ...t,
              status,
              order,
              completedAt: done ? (t.completedAt ?? new Date().toISOString()) : null,
            }
          : t,
      ),
    );
    move.mutate({ id: active.id, status, afterId, beforeId });
  }

  const addTask = (status, title) => createTask.mutateAsync({ title, status });
  const activeTask = drag ? tasksById[drag.activeId] : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDrag(null)}
    >
      <div className="group/board flex h-full gap-4 overflow-x-auto px-6 pb-4 pt-5 lg:px-8">
        {project.statuses.map((status) => (
          <Column
            key={status.id}
            status={status}
            taskIds={columns[status.id] ?? []}
            tasksById={tasksById}
            onOpen={onOpenTask}
            onAdd={addTask}
            canEdit={canEdit}
            dragDisabled={!canEdit || filtered}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' }}>
        {activeTask ? <TaskCardBody task={activeTask} overlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
