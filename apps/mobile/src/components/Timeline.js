// apps/mobile/src/components/Timeline.js
import {
  filterMentionable,
  hasRole,
  mentionAtCursor,
  mentionsToText,
  splitMentions,
  textToMentions,
} from '@qup-space/shared';
import { MoreHorizontal, SendHorizontal } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../lib/auth';
import { formatDue, timeAgo } from '../lib/format';
import { confirmBlock, showActions } from '../lib/moderation';
import {
  useActivity,
  useAddComment,
  useBlockUser,
  useBlocks,
  useComments,
  useDeleteComment,
  useEditComment,
  useMembers,
} from '../lib/queries';
import { useCurrentWorkspace } from '../lib/workspace';
import { colors, inputProps, radius, text } from '../theme';
import { ReportSheet } from './ReportSheet';
import { Avatar, Button, priorityLabel } from './ui';

const names = (list = []) => list.map((u) => u.name).join(', ');

function describe(item) {
  const d = item.data ?? {};
  switch (item.type) {
    case 'created':
      return 'created this task';
    case 'title':
      return `renamed this to “${d.to}”`;
    case 'status':
      return `moved this from ${d.from} to ${d.to}`;
    case 'priority':
      return `set priority to ${priorityLabel(d.to)}`;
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

/** Comment text with <@id> tokens shown as highlighted @Name. */
function Body({ comment, members, meId }) {
  const names = new Map(members.map((m) => [m.id, m.name]));
  for (const m of comment.mentions ?? []) names.set(m.id, m.name);
  return (
    <Text style={[text.body, { marginTop: 3, lineHeight: 21 }]}>
      {splitMentions(comment.body).map((part, i) =>
        part.mention ? (
          <Text key={i} style={[s.mention, part.mention === meId && s.mentionMe]}>
            @{names.get(part.mention) ?? 'someone'}
          </Text>
        ) : (
          part.text
        ),
      )}
    </Text>
  );
}

/** People to suggest while typing "@query" before the cursor. Tap one to insert "@Name ". */
function MentionSuggestions({ people, onPick }) {
  if (!people.length) return null;
  return (
    <View style={s.suggestions}>
      {people.map((p) => (
        <Pressable
          key={p.id}
          onPress={() => onPick(p)}
          style={({ pressed }) => [s.suggestion, pressed && { backgroundColor: colors.raised }]}
        >
          <Avatar user={p} size={26} ring={colors.card} />
          <Text style={[text.body, { flex: 1 }]} numberOfLines={1}>
            {p.name}
          </Text>
          {p.role === 'guest' && <Text style={text.tiny}>guest</Text>}
        </Pressable>
      ))}
    </View>
  );
}

/** Text + cursor + picked people for a mention-aware TextInput. */
function useMentionInput(people, initial = '', initialPicked = []) {
  const [value, setValue] = useState(initial);
  const [cursor, setCursor] = useState(null);
  const [picked, setPicked] = useState(initialPicked);
  const ref = useRef(null);
  const at = cursor == null ? null : mentionAtCursor(value, cursor);
  const suggestions = at ? filterMentionable(people, at.query, 5) : [];
  const pick = (person) => {
    const next = `${value.slice(0, at.start)}@${person.name} ${value.slice(cursor)}`;
    setValue(next);
    setCursor(at.start + person.name.length + 2);
    setPicked((list) => [...list, person]);
    ref.current?.focus(); // keep typing after the name
  };
  return {
    value,
    setValue,
    suggestions,
    pick,
    encode: () => textToMentions(value.trim(), picked),
    reset: (v = '', p = []) => {
      setValue(v);
      setPicked(p);
      setCursor(null);
    },
    inputProps: {
      ref,
      value,
      onChangeText: setValue,
      onSelectionChange: (e) => setCursor(e.nativeEvent.selection.end),
    },
  };
}

function Comment({ comment, workspaceId, taskId, isMine, canModerate, members, meId, onReport }) {
  const edit = useEditComment(workspaceId, taskId);
  const block = useBlockUser();
  const remove = useDeleteComment(workspaceId, taskId);
  const [editing, setEditing] = useState(false);
  const draft = useMentionInput(members);

  const startEditing = () => {
    const names = new Map(members.map((m) => [m.id, m.name]));
    for (const m of comment.mentions ?? []) names.set(m.id, m.name);
    draft.reset(
      mentionsToText(comment.body, (id) => names.get(id) ?? null),
      comment.mentions ?? [],
    );
    setEditing(true);
  };

  const confirmDelete = () =>
    Alert.alert('Delete comment?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(comment.id) },
    ]);

  /** Your own comments: edit/delete. Others': report/block (+ delete for admins). */
  const options = () => {
    const author = comment.author;
    const canReport = !isMine && Boolean(author?.id);
    const blockAuthor = () => confirmBlock(author.name, () => block.mutate(author.id));
    showActions('Comment', [
      ...(isMine ? [['Edit', startEditing]] : []),
      ...(canReport ? [['Report comment', () => onReport({ type: 'comment', id: comment.id })]] : []),
      ...(canReport ? [[`Block ${author.name}`, blockAuthor, { destructive: true }]] : []),
      ...(isMine || canModerate ? [['Delete', confirmDelete, { destructive: true }]] : []),
    ]);
  };

  const save = () => {
    const body = draft.encode();
    if (body && body !== comment.body) edit.mutate({ id: comment.id, body });
    setEditing(false);
  };

  return (
    <View style={s.commentRow}>
      <Avatar user={comment.author} size={32} ring={colors.canvas} />
      <Pressable onLongPress={options} delayLongPress={300} style={s.bubble}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={s.author}>{comment.author?.name ?? 'Someone'}</Text>
          <Text style={text.tiny}>
            {timeAgo(comment.createdAt)}
            {comment.editedAt ? ' · edited' : ''}
          </Text>
          <View style={{ flex: 1 }} />
          <Pressable onPress={options} hitSlop={10} accessibilityLabel="Comment options">
            <MoreHorizontal size={16} color={colors.muted} />
          </Pressable>
        </View>
        {editing ? (
          <>
            <TextInput
              {...inputProps}
              {...draft.inputProps}
              autoFocus
              multiline
              style={[text.body, { marginTop: 4, padding: 0 }]}
            />
            <MentionSuggestions people={draft.suggestions} onPick={draft.pick} />
            <View style={s.editActions}>
              <Button small variant="ghost" title="Cancel" onPress={() => setEditing(false)} />
              <Button small title="Save" onPress={save} loading={edit.isPending} />
            </View>
          </>
        ) : (
          <Body comment={comment} members={members} meId={meId} />
        )}
      </Pressable>
    </View>
  );
}

/** Comments and history of a task, oldest first. Long-press a comment to edit or delete it. */
export function Timeline({ taskId }) {
  const { user } = useAuth();
  const { workspaceId, workspace } = useCurrentWorkspace();
  const { data: comments = [] } = useComments(workspaceId, taskId);
  const { data: activity = [] } = useActivity(workspaceId, taskId);
  const canModerate = workspace ? hasRole(workspace.role, 'admin') : false;
  const { data: members = [] } = useMembers(workspaceId);
  const { data: blocks = [] } = useBlocks();
  const [reporting, setReporting] = useState(null);
  const hidden = useMemo(() => new Set(blocks.map((b) => b.id)), [blocks]);

  const items = useMemo(
    () =>
      [
        ...activity.map((a) => ({ kind: 'activity', at: a.createdAt, item: a })),
        ...comments
          .filter((c) => !hidden.has(c.author?.id))
          .map((c) => ({ kind: 'comment', at: c.createdAt, item: c })),
      ].sort((a, b) => new Date(a.at) - new Date(b.at)),
    [activity, comments, hidden],
  );

  return (
    <View style={{ marginTop: 26 }}>
      <Text style={s.sectionTitle}>
        Activity
        {comments.length
          ? `  ·  ${comments.length} comment${comments.length === 1 ? '' : 's'}`
          : ''}
      </Text>
      <View style={{ gap: 4, marginTop: 10 }}>
        {items.map(({ kind, item }) =>
          kind === 'comment' ? (
            <Comment
              key={`c${item.id}`}
              comment={item}
              workspaceId={workspaceId}
              taskId={taskId}
              isMine={item.author?.id === user.id}
              canModerate={canModerate}
              members={members}
              meId={user.id}
              onReport={setReporting}
            />
          ) : (
            <View key={`a${item.id}`} style={s.activityRow}>
              <Avatar user={item.actor} size={20} ring={colors.canvas} />
              <Text style={[text.small, { flex: 1, lineHeight: 19 }]}>
                <Text style={{ fontWeight: '600', color: colors.text }}>
                  {item.actor?.name ?? 'Someone'}
                </Text>{' '}
                {describe(item)}
                <Text style={{ color: colors.muted }}> · {timeAgo(item.createdAt)}</Text>
              </Text>
            </View>
          ),
        )}
      </View>
      <ReportSheet target={reporting} workspaceId={workspaceId} onClose={() => setReporting(null)} />
    </View>
  );
}

/** Comment box pinned to the bottom of the task screen. Type "@" to mention someone. */
export function Composer({ taskId }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { workspaceId } = useCurrentWorkspace();
  const add = useAddComment(workspaceId, taskId);
  const { data: members = [] } = useMembers(workspaceId);
  const people = useMemo(() => members.filter((m) => m.id !== user.id), [members, user.id]);
  const draft = useMentionInput(people);
  const body = draft.value;

  const send = async () => {
    const value = draft.encode();
    if (!value) return;
    const typed = draft.value;
    draft.reset();
    try {
      await add.mutateAsync(value);
    } catch {
      draft.setValue(typed);
    }
  };

  return (
    <View style={[s.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {draft.suggestions.length > 0 && (
        <View style={s.suggestionsAbove}>
          <MentionSuggestions people={draft.suggestions} onPick={draft.pick} />
        </View>
      )}
      <TextInput
        {...draft.inputProps}
        {...inputProps}
        placeholder="Write a comment… (@ to mention)"
        multiline
        style={s.input}
      />
      <Pressable
        onPress={send}
        disabled={!body.trim() || add.isPending}
        style={[s.send, (!body.trim() || add.isPending) && { backgroundColor: colors.raised }]}
        accessibilityLabel="Send comment"
      >
        <SendHorizontal size={18} color={body.trim() ? colors.onBrand : colors.muted} />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  sectionTitle: text.overline,
  activityRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 5 },
  commentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 6 },
  bubble: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  author: { fontSize: 14, fontWeight: '700', color: colors.text },
  editActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10 },
  mention: { color: colors.brandText, fontWeight: '600' },
  mentionMe: { color: colors.text, backgroundColor: 'rgba(109,94,252,0.3)' },
  suggestions: {
    marginTop: 8,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
  },
  suggestionsAbove: { position: 'absolute', left: 14, right: 14, bottom: '100%', marginBottom: 4 },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: colors.ink,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 140,
    borderRadius: 21,
    backgroundColor: colors.raised,
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: 15,
    color: colors.text,
  },
  send: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
