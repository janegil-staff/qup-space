// apps/web/src/components/board/TaskDrawer.js
'use client';

import { PRIORITIES } from '@qup-space/shared';
import clsx from 'clsx';
import {
  Check,
  CircleDot,
  Flag,
  Plus,
  Tag,
  Trash2,
  UserRound,
  X,
  CalendarDays,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Input';
import { Menu } from '../ui/Menu';
import { PRIORITY_META, PriorityIcon } from '../ui/Priority';
import { Spinner } from '../ui/Spinner';
import { CommentComposer, TaskTimeline } from './TaskTimeline';
import { toDateInput } from '@/lib/format';
import { useCreateTask, useDeleteTask, useMembers, useTask, useUpdateTask } from '@/lib/queries';

function Row({ icon: Icon, label, children }) {
  return (
    <div className="grid grid-cols-[120px_1fr] items-center gap-3 py-1.5">
      <span className="flex items-center gap-2 text-[13px] text-slate-500">
        <Icon className="h-4 w-4" />
        {label}
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Text field that saves on blur (and Enter for single-line fields). */
function useDraft(value) {
  const [draft, setDraft] = useState(value ?? '');
  useEffect(() => setDraft(value ?? ''), [value]);
  return [draft, setDraft];
}

function Assignees({ workspaceId, task, canEdit, onChange }) {
  const { data: members = [] } = useMembers(workspaceId);
  const selected = new Set(task.assignees.map((a) => a.id));
  const toggle = (id) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    onChange([...next]);
  };

  const trigger = ({ toggle: open }) => (
    <button
      disabled={!canEdit}
      onClick={open}
      className="flex min-h-8 w-full flex-wrap items-center gap-1.5 rounded-lg px-2 py-1 text-left text-sm hover:bg-slate-100 disabled:hover:bg-transparent"
    >
      {task.assignees.length === 0 ? (
        <span className="text-slate-400">Unassigned</span>
      ) : (
        task.assignees.map((a) => (
          <span
            key={a.id}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 py-0.5 pl-0.5 pr-2 text-[13px]"
          >
            <Avatar user={a} size="xs" className="ring-0" />
            {a.name}
          </span>
        ))
      )}
    </button>
  );

  return (
    <Menu trigger={trigger} className="w-64">
      <div onClick={(e) => e.stopPropagation()}>
        {members
          .filter((m) => m.role !== 'guest' || selected.has(m.id))
          .map((m) => (
            <button
              key={m.id}
              onClick={() => toggle(m.id)}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
            >
              <Avatar user={m} size="sm" className="ring-0" />
              <span className="flex-1 truncate">{m.name}</span>
              {selected.has(m.id) && <Check className="h-4 w-4 text-brand-600" />}
            </button>
          ))}
      </div>
    </Menu>
  );
}

function Subtasks({ workspaceId, task, canEdit }) {
  const create = useCreateTask(workspaceId, task.project.id);
  const update = useUpdateTask(workspaceId, task.project.id);
  const [title, setTitle] = useState('');
  const doneStatus = task.project.statuses.find((s) => s.category === 'done');
  const openStatus =
    task.project.statuses.find((s) => s.category === 'todo') ?? task.project.statuses[0];

  const add = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await create.mutateAsync({ title: title.trim(), parentId: task.id });
    setTitle('');
  };

  const done = task.subtasks.filter((s) => s.completedAt).length;
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Subtasks</h3>
        {task.subtasks.length > 0 && (
          <span className="text-xs tabular-nums text-slate-500">
            {done} of {task.subtasks.length} done
          </span>
        )}
      </div>
      <ul className="space-y-1">
        {task.subtasks.map((s) => (
          <li
            key={s.id}
            className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 hover:bg-slate-50"
          >
            <button
              disabled={!canEdit}
              onClick={() =>
                update.mutate({ id: s.id, status: s.completedAt ? openStatus.id : doneStatus.id })
              }
              className={clsx(
                'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full ring-1 ring-inset transition',
                s.completedAt
                  ? 'bg-emerald-500 text-white ring-emerald-500'
                  : 'ring-slate-300 hover:ring-brand-500',
              )}
              aria-label={s.completedAt ? 'Mark as not done' : 'Mark as done'}
            >
              {s.completedAt && <Check className="h-3 w-3" strokeWidth={3} />}
            </button>
            <span className="font-mono text-[11px] text-slate-400">{s.key}</span>
            <span
              className={clsx(
                'flex-1 truncate text-sm',
                s.completedAt ? 'text-slate-400 line-through' : 'text-slate-700',
              )}
            >
              {s.title}
            </span>
          </li>
        ))}
      </ul>
      {canEdit && (
        <form onSubmit={add} className="mt-1 flex items-center gap-2.5 px-1.5">
          <Plus className="h-[18px] w-[18px] text-slate-400" />
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a subtask"
            className="h-8 flex-1 border-0 bg-transparent text-sm placeholder:text-slate-400 focus:outline-none"
          />
        </form>
      )}
    </section>
  );
}

function DrawerContent({ workspaceId, task, canEdit, onClose }) {
  const update = useUpdateTask(workspaceId, task.project.id);
  const remove = useDeleteTask(workspaceId, task.project.id);
  const [title, setTitle] = useDraft(task.title);
  const [description, setDescription] = useDraft(task.description);
  const [labels, setLabels] = useDraft(task.labels.join(', '));

  const save = (body) => update.mutate({ id: task.id, ...body });

  return (
    <>
      <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-3.5">
        <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: task.project.color }} />
        <span className="text-[13px] text-slate-500">{task.project.name}</span>
        <span className="font-mono text-[13px] text-slate-400">/ {task.key}</span>
        <span className="ml-auto flex items-center gap-1">
          {update.isPending && <Spinner className="h-4 w-4 text-slate-400" />}
          {canEdit && (
            <button
              onClick={() => {
                if (
                  confirm(`Delete ${task.key}${task.subtasks.length ? ' and its subtasks' : ''}?`)
                ) {
                  remove.mutate(task.id, { onSuccess: onClose });
                }
              }}
              className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
              aria-label="Delete task"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </span>
      </div>

      <div className="scroll-thin flex-1 overflow-y-auto px-6 py-5">
        <textarea
          value={title}
          readOnly={!canEdit}
          rows={1}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur())}
          onBlur={() =>
            title.trim() && title.trim() !== task.title && save({ title: title.trim() })
          }
          className="block w-full resize-none border-0 bg-transparent p-0 text-xl font-semibold leading-snug tracking-tight text-slate-900 [field-sizing:content] focus:outline-none"
        />

        <div className="mt-5 border-y border-slate-100 py-3">
          <Row icon={CircleDot} label="Status">
            <Select
              value={task.status}
              disabled={!canEdit}
              onChange={(e) => save({ status: e.target.value })}
              className="w-48"
            >
              {task.project.statuses.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Row>
          <Row icon={Flag} label="Priority">
            <div className="flex items-center gap-2">
              <PriorityIcon priority={task.priority} />
              <Select
                value={task.priority}
                disabled={!canEdit}
                onChange={(e) => save({ priority: e.target.value })}
                className="w-40"
              >
                {[...PRIORITIES].reverse().map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_META[p].label}
                  </option>
                ))}
              </Select>
            </div>
          </Row>
          <Row icon={UserRound} label="Assignees">
            <Assignees
              workspaceId={workspaceId}
              task={task}
              canEdit={canEdit}
              onChange={(assignees) => save({ assignees })}
            />
          </Row>
          <Row icon={CalendarDays} label="Due date">
            <div className="flex items-center gap-2">
              <Input
                type="date"
                disabled={!canEdit}
                value={toDateInput(task.dueDate)}
                onChange={(e) => save({ dueDate: e.target.value || null })}
                className="h-9 !w-44"
              />
              {task.dueDate && canEdit && (
                <button
                  onClick={() => save({ dueDate: null })}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  Clear
                </button>
              )}
            </div>
          </Row>
          <Row icon={Tag} label="Labels">
            <Input
              value={labels}
              disabled={!canEdit}
              placeholder="design, bug"
              onChange={(e) => setLabels(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              onBlur={() => {
                const next = labels
                  .split(',')
                  .map((l) => l.trim())
                  .filter(Boolean);
                if (next.join(',') !== task.labels.join(',')) save({ labels: next });
              }}
              className="h-9 max-w-xs"
            />
          </Row>
        </div>

        <section className="mt-6">
          <h3 className="mb-2 text-sm font-semibold text-slate-900">Description</h3>
          <Textarea
            value={description}
            readOnly={!canEdit}
            rows={5}
            placeholder={canEdit ? 'Add more detail…' : 'No description'}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={() => description !== task.description && save({ description })}
            className="min-h-28 [field-sizing:content]"
          />
        </section>

        {!task.parent && <Subtasks workspaceId={workspaceId} task={task} canEdit={canEdit} />}
        <TaskTimeline workspaceId={workspaceId} taskId={task.id} />
      </div>
      <CommentComposer workspaceId={workspaceId} taskId={task.id} />
    </>
  );
}

/** Slide-over task detail on the right. */
export function TaskDrawer({ workspaceId, taskId, canEdit, onClose }) {
  const { data: task, isLoading, error } = useTask(workspaceId, taskId);

  useEffect(() => {
    if (!taskId) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [taskId, onClose]);

  if (!taskId) return null;
  return createPortal(
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-slate-900/20" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-[560px] flex-col bg-white shadow-pop ring-1 ring-slate-200">
        {isLoading ? (
          <div className="flex flex-1 items-center justify-center text-slate-400">
            <Spinner />
          </div>
        ) : error ? (
          <div className="p-6">
            <p className="text-sm text-red-600">{error.message}</p>
            <Button variant="secondary" className="mt-4" onClick={onClose}>
              Close
            </Button>
          </div>
        ) : (
          <DrawerContent
            workspaceId={workspaceId}
            task={task}
            canEdit={canEdit}
            onClose={onClose}
          />
        )}
      </aside>
    </div>,
    document.body,
  );
}
