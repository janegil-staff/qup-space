// apps/web/src/components/board/TaskTimeline.js
'use client';

import { hasRole } from '@qup-space/shared';
import clsx from 'clsx';
import { MoreHorizontal, Pencil, SendHorizontal, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Menu, MenuItem } from '../ui/Menu';
import { PRIORITY_META } from '../ui/Priority';
import { useAuth } from '@/lib/auth';
import { formatDue, timeAgo } from '@/lib/format';
import {
  useActivity,
  useAddComment,
  useComments,
  useDeleteComment,
  useEditComment,
  useWorkspace,
} from '@/lib/queries';

const names = (list) => list.map((u) => u.name).join(', ');

/** One line of history, e.g. "Kari moved this from To do to Done". */
function describe(item) {
  const d = item.data ?? {};
  switch (item.type) {
    case 'created':
      return 'created this task';
    case 'title':
      return (
        <>
          renamed this to <b className="font-medium text-slate-700">{d.to}</b>
        </>
      );
    case 'status':
      return (
        <>
          moved this from <b className="font-medium text-slate-700">{d.from}</b> to{' '}
          <b className="font-medium text-slate-700">{d.to}</b>
        </>
      );
    case 'priority':
      return `set priority to ${PRIORITY_META[d.to]?.label ?? d.to}`;
    case 'due':
      return d.to ? `set the due date to ${formatDue(d.to)}` : 'removed the due date';
    case 'assignees': {
      const parts = [];
      if (d.added?.length) parts.push(`assigned ${names(d.added)}`);
      if (d.removed?.length) parts.push(`unassigned ${names(d.removed)}`);
      return parts.join(' and ');
    }
    case 'labels':
      return d.to?.length ? `set labels to ${d.to.join(', ')}` : 'removed all labels';
    case 'description':
      return 'updated the description';
    default:
      return 'made a change';
  }
}

function ActivityLine({ item }) {
  return (
    <li className="flex items-start gap-3 py-1.5 text-[13px] text-slate-500">
      <span className="mt-0.5">
        <Avatar user={item.actor} size="xs" className="ring-0" />
      </span>
      <span className="min-w-0 flex-1 leading-relaxed">
        <span className="font-medium text-slate-700">{item.actor?.name ?? 'Someone'}</span>{' '}
        {describe(item)}
        <span className="ml-1.5 text-slate-400">· {timeAgo(item.createdAt)}</span>
      </span>
    </li>
  );
}

function CommentItem({ comment, workspaceId, taskId, canModerate, isMine }) {
  const edit = useEditComment(workspaceId, taskId);
  const remove = useDeleteComment(workspaceId, taskId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.body);

  const save = async () => {
    const body = draft.trim();
    if (body && body !== comment.body) await edit.mutateAsync({ id: comment.id, body });
    setEditing(false);
  };

  return (
    <li className="flex gap-3 py-2">
      <Avatar user={comment.author} size="md" className="ring-0" />
      <div className="min-w-0 flex-1 rounded-xl bg-slate-50 px-3.5 py-2.5 ring-1 ring-slate-200/70">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-slate-800">
            {comment.author?.name ?? 'Someone'}
          </span>
          <span className="text-xs text-slate-400">
            {timeAgo(comment.createdAt)}
            {comment.editedAt && ' · edited'}
          </span>
          {(isMine || canModerate) && !editing && (
            <span className="ml-auto">
              <Menu
                align="right"
                className="min-w-[160px]"
                trigger={({ toggle }) => (
                  <button
                    onClick={toggle}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                    aria-label="Comment options"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                )}
              >
                {isMine && (
                  <MenuItem icon={Pencil} onClick={() => setEditing(true)}>
                    Edit
                  </MenuItem>
                )}
                <MenuItem
                  danger
                  icon={Trash2}
                  onClick={() => confirm('Delete this comment?') && remove.mutate(comment.id)}
                >
                  Delete
                </MenuItem>
              </Menu>
            </span>
          )}
        </div>
        {editing ? (
          <div className="mt-2 space-y-2">
            <textarea
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save();
                if (e.key === 'Escape') setEditing(false);
              }}
              className="block w-full resize-none rounded-lg border-0 bg-white p-2 text-sm ring-1 ring-slate-200 [field-sizing:content] focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={save} loading={edit.isPending}>
                Save
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">
            {comment.body}
          </p>
        )}
      </div>
    </li>
  );
}

/** Comments and history of a task, oldest first. */
export function TaskTimeline({ workspaceId, taskId }) {
  const { user } = useAuth();
  const { data: workspace } = useWorkspace(workspaceId);
  const { data: comments = [] } = useComments(workspaceId, taskId);
  const { data: activity = [] } = useActivity(workspaceId, taskId);
  const canModerate = workspace ? hasRole(workspace.role, 'admin') : false;

  const items = useMemo(
    () =>
      [
        ...activity.map((a) => ({ kind: 'activity', at: a.createdAt, item: a })),
        ...comments.map((c) => ({ kind: 'comment', at: c.createdAt, item: c })),
      ].sort((a, b) => new Date(a.at) - new Date(b.at)),
    [activity, comments],
  );

  return (
    <section className="mt-8">
      <h3 className="mb-2 text-sm font-semibold text-slate-900">
        Activity
        {comments.length > 0 && (
          <span className="ml-2 text-xs font-normal text-slate-400">
            {comments.length} comments
          </span>
        )}
      </h3>
      <ul className="relative">
        {items.map(({ kind, item }) =>
          kind === 'comment' ? (
            <CommentItem
              key={`c${item.id}`}
              comment={item}
              workspaceId={workspaceId}
              taskId={taskId}
              isMine={item.author?.id === user?.id}
              canModerate={canModerate}
            />
          ) : (
            <ActivityLine key={`a${item.id}`} item={item} />
          ),
        )}
      </ul>
    </section>
  );
}

/** Sticky comment box at the bottom of the drawer. Ctrl/⌘ + Enter sends. */
export function CommentComposer({ workspaceId, taskId }) {
  const { user } = useAuth();
  const add = useAddComment(workspaceId, taskId);
  const [body, setBody] = useState('');

  const send = async () => {
    const text = body.trim();
    if (!text) return;
    await add.mutateAsync(text);
    setBody('');
  };

  return (
    <div className="flex items-end gap-3 border-t border-slate-100 bg-white px-6 py-3">
      <Avatar user={user} size="md" className="ring-0" />
      <div className="relative flex-1">
        <textarea
          value={body}
          rows={1}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.metaKey || e.ctrlKey) && send()}
          placeholder="Write a comment…"
          className={clsx(
            'block max-h-40 min-h-10 w-full resize-none rounded-xl border-0 bg-slate-50 py-2.5 pl-3.5 pr-11 text-sm ring-1 ring-slate-200 [field-sizing:content] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500',
          )}
        />
        <button
          onClick={send}
          disabled={!body.trim() || add.isPending}
          className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white transition hover:bg-brand-700 disabled:bg-slate-200 disabled:text-slate-400"
          aria-label="Send comment"
          title="Send (Ctrl/⌘ + Enter)"
        >
          <SendHorizontal className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
