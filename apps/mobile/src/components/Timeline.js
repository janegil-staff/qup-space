// apps/mobile/src/components/Timeline.js
import { hasRole } from '@qup-space/shared';
import { SendHorizontal } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../lib/auth';
import { formatDue, timeAgo } from '../lib/format';
import {
  useActivity,
  useAddComment,
  useComments,
  useDeleteComment,
  useEditComment,
} from '../lib/queries';
import { useCurrentWorkspace } from '../lib/workspace';
import { colors, radius, text } from '../theme';
import { Avatar, priorityLabel } from './ui';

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

function Comment({ comment, workspaceId, taskId, isMine, canModerate }) {
  const edit = useEditComment(workspaceId, taskId);
  const remove = useDeleteComment(workspaceId, taskId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.body);

  const confirmDelete = () =>
    Alert.alert('Delete comment?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(comment.id) },
    ]);

  const options = () => {
    if (!isMine && !canModerate) return;
    const actions = [
      ...(isMine ? [['Edit', () => setEditing(true)]] : []),
      ['Delete', confirmDelete],
    ];
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [...actions.map((a) => a[0]), 'Cancel'],
          destructiveButtonIndex: actions.length - 1,
          cancelButtonIndex: actions.length,
        },
        (i) => actions[i]?.[1](),
      );
    } else {
      Alert.alert('Comment', undefined, [
        ...actions.map(([label, fn]) => ({
          text: label,
          onPress: fn,
          style: label === 'Delete' ? 'destructive' : 'default',
        })),
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const save = () => {
    const body = draft.trim();
    if (body && body !== comment.body) edit.mutate({ id: comment.id, body });
    setEditing(false);
  };

  return (
    <View style={s.commentRow}>
      <Avatar user={comment.author} size={32} />
      <Pressable onLongPress={options} delayLongPress={300} style={s.bubble}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={s.author}>{comment.author?.name ?? 'Someone'}</Text>
          <Text style={text.tiny}>
            {timeAgo(comment.createdAt)}
            {comment.editedAt ? ' · edited' : ''}
          </Text>
        </View>
        {editing ? (
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onBlur={save}
            autoFocus
            multiline
            style={[text.body, { marginTop: 4, padding: 0 }]}
          />
        ) : (
          <Text style={[text.body, { marginTop: 3, lineHeight: 21 }]}>{comment.body}</Text>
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

  const items = useMemo(
    () =>
      [
        ...activity.map((a) => ({ kind: 'activity', at: a.createdAt, item: a })),
        ...comments.map((c) => ({ kind: 'comment', at: c.createdAt, item: c })),
      ].sort((a, b) => new Date(a.at) - new Date(b.at)),
    [activity, comments],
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
            />
          ) : (
            <View key={`a${item.id}`} style={s.activityRow}>
              <Avatar user={item.actor} size={20} />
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
    </View>
  );
}

/** Comment box pinned to the bottom of the task screen. */
export function Composer({ taskId }) {
  const insets = useSafeAreaInsets();
  const { workspaceId } = useCurrentWorkspace();
  const add = useAddComment(workspaceId, taskId);
  const [body, setBody] = useState('');

  const send = async () => {
    const value = body.trim();
    if (!value) return;
    setBody('');
    try {
      await add.mutateAsync(value);
    } catch {
      setBody(value);
    }
  };

  return (
    <View style={[s.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <TextInput
        value={body}
        onChangeText={setBody}
        placeholder="Write a comment…"
        placeholderTextColor={colors.muted}
        multiline
        style={s.input}
      />
      <Pressable
        onPress={send}
        disabled={!body.trim() || add.isPending}
        style={[s.send, (!body.trim() || add.isPending) && { backgroundColor: '#e2e8f0' }]}
        accessibilityLabel="Send comment"
      >
        <SendHorizontal size={18} color={body.trim() ? '#fff' : colors.muted} />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  activityRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 5 },
  commentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 6 },
  bubble: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#eef0f3',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  author: { fontSize: 14, fontWeight: '700', color: colors.text },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: '#fff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 140,
    borderRadius: 21,
    backgroundColor: '#f1f5f9',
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
