// apps/web/src/components/board/TaskTimeline.js
'use client';

import { hasRole, mentionsToText, textToMentions } from '@qup-space/shared';
import clsx from 'clsx';
import { MoreHorizontal, Pencil, SendHorizontal, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Menu, MenuItem } from '../ui/Menu';
import { CommentBody, MentionTextarea } from './Mentions';
import { PRIORITY_META } from '../ui/Priority';
import { useAuth } from '@/lib/auth';
import { formatDue, timeAgo } from '@/lib/format';
import {
  useActivity,
  useAddComment,
  useComments,
  useDeleteComment,
  useEditComment,
  useMembers,
  useWorkspace,
} from '@/lib/queries';

/** People you can @mention: everyone in the workspace except yourself. */
function useMentionable(workspaceId, meId) {
  const { data: members = [] } = useMembers(workspaceId);
  return useMemo(() => members.filter((m) => m.id !== meId), [members, meId]);
}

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
          renamed this to <b className="font-medium text-fg-2">{d.to}</b>
        </>
      );
    case 'status':
      return (
        <>
          moved this from <b className="font-medium text-fg-2">{d.from}</b> to{' '}
          <b className="font-medium text-fg-2">{d.to}</b>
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
    <li className="flex items-start gap-3 py-1.5 text-[13px] text-fg-3">
      <span className="mt-0.5">
        <Avatar user={item.actor} size="xs" className="ring-0" />
      </span>
      <span className="min-w-0 flex-1 leading-relaxed">
        <span className="font-medium text-fg-2">{item.actor?.name ?? 'Someone'}</span>{' '}
        {describe(item)}
        <span className="ml-1.5 text-fg-3">· {timeAgo(item.createdAt)}</span>
      </span>
    </li>
  );
}

function CommentItem({ comment, workspaceId, taskId, canModerate, isMine, meId, members }) {
  const edit = useEditComment(workspaceId, taskId);
  const remove = useDeleteComment(workspaceId, taskId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [picked, setPicked] = useState([]);

  // Edit as "@Name" text; the people already mentioned stay mentioned.
  const startEditing = () => {
    const known = new Map(members.map((m) => [m.id, m.name]));
    for (const m of comment.mentions ?? []) known.set(m.id, m.name);
    setDraft(mentionsToText(comment.body, (id) => known.get(id) ?? null));
    setPicked(comment.mentions ?? []);
    setEditing(true);
  };

  const save = async () => {
    const body = textToMentions(draft.trim(), picked);
    if (body && body !== comment.body) await edit.mutateAsync({ id: comment.id, body });
    setEditing(false);
  };

  return (
    <li className="flex gap-3 py-2">
      <Avatar user={comment.author} size="md" className="ring-0" />
      <div className="min-w-0 flex-1 rounded-xl bg-white/[.03] px-3.5 py-2.5 ring-1 ring-line">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-fg">
            {comment.author?.name ?? 'Someone'}
          </span>
          <span className="text-xs text-fg-3">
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
                    className="rounded p-0.5 text-fg-3 hover:bg-white/10 hover:text-fg-2"
                    aria-label="Comment options"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                )}
              >
                {isMine && (
                  <MenuItem icon={Pencil} onClick={startEditing}>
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
            <MentionTextarea
              autoFocus
              value={draft}
              onChange={setDraft}
              people={members}
              onPick={(p) => setPicked((list) => [...list, p])}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save();
                if (e.key === 'Escape') setEditing(false);
              }}
              className="block w-full resize-none rounded-lg border-0 bg-panel p-2 text-sm ring-1 ring-line [field-sizing:content] focus:outline-none focus:ring-2 focus:ring-iris-soft"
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
          <CommentBody
            body={comment.body}
            mentions={comment.mentions}
            members={members}
            meId={meId}
          />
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
  const { data: members = [] } = useMembers(workspaceId);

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
      <h3 className="mb-2 text-sm font-semibold text-fg">
        Activity
        {comments.length > 0 && (
          <span className="ml-2 text-xs font-normal text-fg-3">{comments.length} comments</span>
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
              meId={user?.id}
              members={members}
            />
          ) : (
            <ActivityLine key={`a${item.id}`} item={item} />
          ),
        )}
      </ul>
    </section>
  );
}

/** Sticky comment box at the bottom of the drawer. Ctrl/⌘ + Enter sends; "@" mentions someone. */
export function CommentComposer({ workspaceId, taskId }) {
  const { user } = useAuth();
  const add = useAddComment(workspaceId, taskId);
  const people = useMentionable(workspaceId, user?.id);
  const [body, setBody] = useState('');
  const [picked, setPicked] = useState([]);

  const send = async () => {
    const text = body.trim();
    if (!text) return;
    await add.mutateAsync(textToMentions(text, picked));
    setBody('');
    setPicked([]);
  };

  return (
    <div className="flex items-end gap-3 border-t border-line bg-panel px-6 py-3">
      <Avatar user={user} size="md" className="ring-0" />
      <div className="relative flex-1">
        <MentionTextarea
          value={body}
          rows={1}
          onChange={setBody}
          people={people}
          onPick={(p) => setPicked((list) => [...list, p])}
          onKeyDown={(e) => e.key === 'Enter' && (e.metaKey || e.ctrlKey) && send()}
          placeholder="Write a comment… (@ to mention)"
          className={clsx(
            'block max-h-40 min-h-10 w-full resize-none rounded-xl border-0 bg-white/[.03] py-2.5 pl-3.5 pr-11 text-sm ring-1 ring-line [field-sizing:content] placeholder:text-fg-3 focus:bg-raised focus:outline-none focus:ring-2 focus:ring-iris-soft',
          )}
        />
        <button
          onClick={send}
          disabled={!body.trim() || add.isPending}
          className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-iris text-white transition hover:bg-[#7d70ff] disabled:bg-white/10 disabled:text-fg-4"
          aria-label="Send comment"
          title="Send (Ctrl/⌘ + Enter)"
        >
          <SendHorizontal className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
