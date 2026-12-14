// apps/web/src/components/views/CalendarView.js
'use client';

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import clsx from 'clsx';
import { CalendarOff, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useCreateTask, useUpdateTask } from '@/lib/queries';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SHOWN_PER_DAY = 3;

/** Due dates are stored as UTC midnight ("2026-12-24T00:00:00Z"); the day is the first 10 chars. */
const dayOf = (iso) => (iso ? iso.slice(0, 10) : null);

/** yyyy-mm-dd for a local calendar date. */
function ymd(date) {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

/** The 6 × 7 days shown for a month, starting on the Monday on or before the 1st. */
function monthGrid(month) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  return Array.from(
    { length: 42 },
    (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - offset + i),
  );
}

/** How a task looks in the calendar; used for the cells, the side list and the drag preview. */
function ChipBody({ task, project, today, interactive, dragging, overlay, ...props }) {
  const status = project.statuses.find((s) => s.id === task.status);
  const done = status?.category === 'done' || status?.category === 'canceled';
  const overdue = !done && task.dueDate && dayOf(task.dueDate) < today;
  return (
    <button
      type="button"
      title={`${task.key} · ${task.title}`}
      className={clsx(
        'flex w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[12px] leading-tight ring-1 ring-inset transition-colors',
        overdue
          ? 'bg-red-500/10 text-red-200 ring-red-400/25 hover:bg-red-500/15'
          : 'bg-white/[.05] text-fg-2 ring-line hover:bg-white/[.09] hover:text-fg',
        interactive && 'cursor-grab active:cursor-grabbing',
        dragging && 'opacity-30',
        overlay && 'w-52 cursor-grabbing bg-raised shadow-float ring-iris/40',
      )}
      {...props}
    >
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: status?.color }} />
      <span className={clsx('truncate', done && 'text-fg-3 line-through decoration-fg-4')}>
        {task.title}
      </span>
    </button>
  );
}

function Chip({ task, project, today, canEdit, onOpen }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
    disabled: !canEdit,
  });
  return (
    <ChipBody
      ref={setNodeRef}
      task={task}
      project={project}
      today={today}
      interactive={canEdit}
      dragging={isDragging}
      onClick={() => onOpen(task.id)}
      {...attributes}
      {...listeners}
    />
  );
}

function DayCell({ date, inMonth, isToday, tasks, expanded, onExpand, children, onAdd, canEdit }) {
  const id = `day:${ymd(date)}`;
  const { setNodeRef, isOver } = useDroppable({ id });
  const hidden = tasks.length - SHOWN_PER_DAY;
  return (
    <div
      ref={setNodeRef}
      className={clsx(
        'group/day relative flex min-h-[7.5rem] flex-col gap-1 border-l border-t border-line p-1.5 transition-colors',
        !inMonth && 'bg-black/20',
        isOver && 'bg-iris/10 ring-2 ring-inset ring-iris/50',
      )}
    >
      <div className="flex items-center justify-between px-0.5">
        <span
          className={clsx(
            'flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[12px] tabular-nums',
            isToday ? 'bg-iris font-semibold text-white' : inMonth ? 'text-fg-2' : 'text-fg-4',
          )}
        >
          {date.getDate()}
        </span>
        {canEdit && (
          <button
            onClick={onAdd}
            aria-label={`Add task due ${date.toDateString()}`}
            className="rounded p-0.5 text-fg-3 opacity-0 transition hover:bg-white/10 hover:text-fg group-hover/day:opacity-100 focus:opacity-100"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {children}
      {hidden > 0 && (
        <button
          onClick={onExpand}
          className="mt-auto rounded px-1.5 py-0.5 text-left text-[11px] font-medium text-fg-3 hover:bg-white/[.06] hover:text-fg-2"
        >
          {expanded ? 'Show less' : `+${hidden} more`}
        </button>
      )}
    </div>
  );
}

function NoDateList({ tasks, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'nodate' });
  return (
    <aside
      ref={setNodeRef}
      className={clsx(
        'flex max-h-[calc(100vh-14rem)] flex-col rounded-2xl bg-panel shadow-lift ring-1 ring-line transition-colors',
        isOver && 'ring-2 ring-iris/50',
      )}
    >
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <CalendarOff className="h-4 w-4 text-fg-3" />
        <h3 className="text-[13px] font-semibold text-fg-2">No due date</h3>
        <span className="ml-auto text-[12px] tabular-nums text-fg-3">{tasks.length}</span>
      </div>
      <div className="scroll-thin flex-1 space-y-1 overflow-y-auto p-2">
        {tasks.length === 0 ? (
          <p className="px-2 py-6 text-center text-[12px] text-fg-3">
            Every open task has a date. Drop a task here to remove its date.
          </p>
        ) : (
          children
        )}
      </div>
    </aside>
  );
}

/**
 * A month of due dates. Drag a task to another day to change its due date, or onto
 * "No due date" to clear it. Open tasks without a date wait in the side list.
 */
export function CalendarView({ workspaceId, project, tasks, canEdit, onOpenTask }) {
  const update = useUpdateTask(workspaceId, project.id);
  const create = useCreateTask(workspaceId, project.id);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [expanded, setExpanded] = useState(null);
  const [dragging, setDragging] = useState(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const today = ymd(new Date());
  const days = useMemo(() => monthGrid(month), [month]);

  const byDay = useMemo(() => {
    const map = new Map();
    const rank = (t) =>
      project.statuses.find((s) => s.id === t.status)?.category === 'done' ? 1 : 0;
    for (const t of tasks) {
      const day = dayOf(t.dueDate);
      if (!day) continue;
      if (!map.has(day)) map.set(day, []);
      map.get(day).push(t);
    }
    for (const list of map.values()) list.sort((a, b) => rank(a) - rank(b) || a.number - b.number);
    return map;
  }, [tasks, project.statuses]);

  const noDate = useMemo(
    () =>
      tasks
        .filter((t) => !t.dueDate && !t.completedAt)
        .sort((a, b) => a.order - b.order || a.number - b.number),
    [tasks],
  );

  const shift = (n) => {
    setExpanded(null);
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  };
  const goToday = () => {
    const now = new Date();
    setExpanded(null);
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
  };

  const onDragEnd = ({ active, over }) => {
    setDragging(null);
    if (!over) return;
    const task = tasks.find((t) => t.id === active.id);
    const target = over.id === 'nodate' ? null : over.id.slice(4);
    if (!task || dayOf(task.dueDate) === target) return;
    update.mutate({ id: task.id, dueDate: target });
  };

  const addOn = async (date) => {
    const task = await create.mutateAsync({ title: 'Untitled task', dueDate: ymd(date) });
    onOpenTask(task.id);
  };

  const monthLabel = month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const datedThisMonth = days.reduce((n, d) => n + (byDay.get(ymd(d))?.length ?? 0), 0);

  return (
    <DndContext
      sensors={sensors}
      // Drop on the day under the pointer, not the one the (wider) preview overlaps most.
      collisionDetection={pointerWithin}
      onDragStart={({ active }) => setDragging(tasks.find((t) => t.id === active.id) ?? null)}
      onDragCancel={() => setDragging(null)}
      onDragEnd={onDragEnd}
    >
      <div className="grid gap-5 p-4 sm:p-6 lg:px-8 xl:grid-cols-[minmax(0,1fr)_16rem]">
        <section className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="mr-2 text-lg font-semibold tracking-tight text-fg">{monthLabel}</h2>
            <div className="flex items-center rounded-lg ring-1 ring-inset ring-line">
              <button
                onClick={() => shift(-1)}
                aria-label="Previous month"
                className="rounded-l-lg p-1.5 text-fg-3 hover:bg-white/[.06] hover:text-fg"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={goToday}
                className="border-x border-line px-2.5 py-1 text-[13px] font-medium text-fg-2 hover:bg-white/[.06] hover:text-fg"
              >
                Today
              </button>
              <button
                onClick={() => shift(1)}
                aria-label="Next month"
                className="rounded-r-lg p-1.5 text-fg-3 hover:bg-white/[.06] hover:text-fg"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <p className="ml-auto text-[13px] text-fg-3">
              {datedThisMonth} {datedThisMonth === 1 ? 'task' : 'tasks'} with a due date
              {canEdit && <span className="hidden lg:inline"> · drag to reschedule</span>}
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl bg-panel shadow-lift ring-1 ring-line">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-7">
                {WEEKDAYS.map((d) => (
                  <div
                    key={d}
                    className="border-l border-line px-2 py-2 text-[11px] font-semibold uppercase tracking-wider text-fg-3 first:border-l-0"
                  >
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 [&>*:nth-child(7n+1)]:border-l-0">
                {days.map((date) => {
                  const key = ymd(date);
                  const list = byDay.get(key) ?? [];
                  const open = expanded === key;
                  return (
                    <DayCell
                      key={key}
                      date={date}
                      inMonth={date.getMonth() === month.getMonth()}
                      isToday={key === today}
                      tasks={list}
                      expanded={open}
                      onExpand={() => setExpanded(open ? null : key)}
                      onAdd={() => addOn(date)}
                      canEdit={canEdit}
                    >
                      {(open ? list : list.slice(0, SHOWN_PER_DAY)).map((t) => (
                        <Chip
                          key={t.id}
                          task={t}
                          project={project}
                          today={today}
                          canEdit={canEdit}
                          onOpen={onOpenTask}
                        />
                      ))}
                    </DayCell>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <NoDateList tasks={noDate}>
          {noDate.map((t) => (
            <Chip
              key={t.id}
              task={t}
              project={project}
              today={today}
              canEdit={canEdit}
              onOpen={onOpenTask}
            />
          ))}
        </NoDateList>
      </div>

      <DragOverlay dropAnimation={null}>
        {dragging && <ChipBody task={dragging} project={project} today={today} overlay />}
      </DragOverlay>
    </DndContext>
  );
}
