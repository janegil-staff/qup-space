// apps/mobile/app/(app)/task/[taskId].js
import { PRIORITIES, hasRole } from '@qup-space/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Plus, Trash2, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Composer, Timeline } from '../../../src/components/Timeline';
import {
  Avatar,
  Chip,
  Loading,
  PriorityIcon,
  Sheet,
  priorityLabel,
} from '../../../src/components/ui';
import { dateFromToday, formatDue, isOverdue } from '../../../src/lib/format';
import {
  useCreateTask,
  useDeleteTask,
  useMembers,
  useTask,
  useUpdateTask,
} from '../../../src/lib/queries';
import { useCurrentWorkspace } from '../../../src/lib/workspace';
import { colors, mono, radius, text } from '../../../src/theme';

function Section({ title, children, right }) {
  return (
    <View style={{ marginTop: 22 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
        <Text style={s.sectionTitle}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

function Draft({ value, onSave, style, multiline, placeholder, editable }) {
  const [draft, setDraft] = useState(value ?? '');
  useEffect(() => setDraft(value ?? ''), [value]);
  return (
    <TextInput
      value={draft}
      editable={editable}
      onChangeText={setDraft}
      onBlur={() => draft !== (value ?? '') && onSave(draft)}
      multiline={multiline}
      placeholder={placeholder}
      placeholderTextColor={colors.muted}
      blurOnSubmit={!multiline}
      style={style}
    />
  );
}

export default function TaskScreen() {
  const { taskId } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { workspaceId, workspace } = useCurrentWorkspace();
  const { data: task, isLoading, error } = useTask(workspaceId, taskId);
  const { data: members = [] } = useMembers(workspaceId);
  const projectId = task?.project?.id;
  const update = useUpdateTask(workspaceId, projectId);
  const remove = useDeleteTask(workspaceId, projectId);
  const createSub = useCreateTask(workspaceId, projectId);
  const [picking, setPicking] = useState(false);
  const [subtask, setSubtask] = useState('');

  if (error) {
    return (
      <View style={{ flex: 1, padding: 24, paddingTop: insets.top + 24 }}>
        <Text style={text.body}>{error.message}</Text>
      </View>
    );
  }
  if (isLoading || !task) return <Loading />;

  const canEdit = hasRole(workspace?.role ?? 'guest', 'member');
  const save = (body) => update.mutate({ id: task.id, ...body });
  const assigned = new Set(task.assignees.map((a) => a.id));
  const doneStatus = task.project.statuses.find((x) => x.category === 'done');
  const openStatus =
    task.project.statuses.find((x) => x.category === 'todo') ?? task.project.statuses[0];
  const dueOptions = [
    ['Today', dateFromToday(0)],
    ['Tomorrow', dateFromToday(1)],
    ['Next week', dateFromToday(7)],
  ];

  const confirmDelete = () =>
    Alert.alert(
      `Delete ${task.key}?`,
      task.subtasks.length ? 'Its subtasks are deleted too.' : undefined,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => remove.mutate(task.id, { onSuccess: () => router.back() }),
        },
      ],
    );

  const toggleAssignee = (id) => {
    const next = new Set(assigned);
    next.has(id) ? next.delete(id) : next.add(id);
    save({ assignees: [...next] });
  };

  const addSubtask = async () => {
    const value = subtask.trim();
    if (!value) return;
    setSubtask('');
    await createSub.mutateAsync({ title: value, parentId: task.id });
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={[s.top, { paddingTop: insets.top + 8 }]}>
        <View style={[s.dot, { backgroundColor: task.project.color }]} />
        <Text style={text.small} numberOfLines={1}>
          {task.project.name} / <Text style={{ fontFamily: mono }}>{task.key}</Text>
        </Text>
        <View style={{ flex: 1 }} />
        {canEdit && (
          <Pressable onPress={confirmDelete} hitSlop={10} style={s.iconBtn}>
            <Trash2 size={20} color={colors.muted} />
          </Pressable>
        )}
        <Pressable onPress={() => router.back()} hitSlop={10} style={s.iconBtn}>
          <X size={22} color={colors.text} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          <Draft
            value={task.title}
            editable={canEdit}
            onSave={(v) => v.trim() && save({ title: v.trim() })}
            style={s.title}
            multiline
          />

          <Section title="Status">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {task.project.statuses.map((st) => (
                <Chip
                  key={st.id}
                  label={st.name}
                  color={st.color}
                  active={task.status === st.id}
                  onPress={() => canEdit && st.id !== task.status && save({ status: st.id })}
                />
              ))}
            </ScrollView>
          </Section>

          <Section title="Priority">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {[...PRIORITIES].reverse().map((p) => (
                <Chip
                  key={p}
                  label={priorityLabel(p)}
                  icon={<PriorityIcon priority={p} size={14} />}
                  active={task.priority === p}
                  onPress={() => canEdit && save({ priority: p })}
                />
              ))}
            </ScrollView>
          </Section>

          <Section
            title="Due date"
            right={
              task.dueDate ? (
                <Text
                  style={[
                    text.small,
                    isOverdue(task.dueDate, task.completedAt) && {
                      color: colors.red,
                      fontWeight: '600',
                    },
                  ]}
                >
                  {formatDue(task.dueDate)}
                </Text>
              ) : null
            }
          >
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {dueOptions.map(([label, date]) => (
                <Chip
                  key={label}
                  label={label}
                  active={task.dueDate?.slice(0, 10) === date}
                  onPress={() => canEdit && save({ dueDate: date })}
                />
              ))}
              {task.dueDate && (
                <Chip label="Clear" onPress={() => canEdit && save({ dueDate: null })} />
              )}
            </View>
          </Section>

          <Section
            title="Assignees"
            right={
              canEdit && (
                <Pressable onPress={() => setPicking(true)} hitSlop={8}>
                  <Text style={{ color: colors.brand, fontWeight: '600' }}>Edit</Text>
                </Pressable>
              )
            }
          >
            {task.assignees.length === 0 ? (
              <Text style={text.small}>Nobody yet</Text>
            ) : (
              <View style={{ gap: 10 }}>
                {task.assignees.map((a) => (
                  <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Avatar user={a} size={30} />
                    <Text style={text.body}>{a.name}</Text>
                  </View>
                ))}
              </View>
            )}
          </Section>

          <Section title="Labels">
            <Draft
              value={task.labels.join(', ')}
              editable={canEdit}
              placeholder="design, bug"
              onSave={(v) =>
                save({
                  labels: v
                    .split(',')
                    .map((l) => l.trim())
                    .filter(Boolean),
                })
              }
              style={s.input}
            />
          </Section>

          <Section title="Description">
            <Draft
              value={task.description}
              editable={canEdit}
              placeholder={canEdit ? 'Add more detail…' : 'No description'}
              onSave={(v) => save({ description: v })}
              multiline
              style={[s.input, { minHeight: 110, paddingTop: 12, textAlignVertical: 'top' }]}
            />
          </Section>

          {!task.parent && (
            <Section
              title="Subtasks"
              right={
                task.subtasks.length > 0 && (
                  <Text style={text.small}>
                    {task.subtasks.filter((x) => x.completedAt).length} of {task.subtasks.length}
                  </Text>
                )
              }
            >
              <View style={{ gap: 4 }}>
                {task.subtasks.map((sub) => (
                  <Pressable
                    key={sub.id}
                    disabled={!canEdit}
                    onPress={() =>
                      update.mutate({
                        id: sub.id,
                        status: sub.completedAt ? openStatus.id : doneStatus.id,
                      })
                    }
                    style={s.subRow}
                  >
                    <View style={[s.check, sub.completedAt && s.checked]}>
                      {sub.completedAt && <Check size={13} color="#fff" strokeWidth={3} />}
                    </View>
                    <Text
                      style={[
                        text.body,
                        { flex: 1 },
                        sub.completedAt && {
                          color: colors.muted,
                          textDecorationLine: 'line-through',
                        },
                      ]}
                    >
                      {sub.title}
                    </Text>
                  </Pressable>
                ))}
                {canEdit && (
                  <View style={s.subRow}>
                    <Plus size={20} color={colors.muted} />
                    <TextInput
                      value={subtask}
                      onChangeText={setSubtask}
                      placeholder="Add a subtask"
                      placeholderTextColor={colors.muted}
                      onSubmitEditing={addSubtask}
                      blurOnSubmit={false}
                      returnKeyType="done"
                      style={[text.body, { flex: 1, paddingVertical: 6 }]}
                    />
                  </View>
                )}
              </View>
            </Section>
          )}
          <Timeline taskId={task.id} />
        </ScrollView>
        <Composer taskId={task.id} />
      </KeyboardAvoidingView>

      <Sheet visible={picking} onClose={() => setPicking(false)} title="Assignees">
        <ScrollView style={{ maxHeight: 420 }}>
          {members
            .filter((m) => m.role !== 'guest' || assigned.has(m.id))
            .map((m) => (
              <Pressable key={m.id} onPress={() => toggleAssignee(m.id)} style={s.memberRow}>
                <Avatar user={m} size={34} />
                <Text style={[text.body, { flex: 1 }]}>{m.name}</Text>
                {assigned.has(m.id) && <Check size={20} color={colors.brand} />}
              </Pressable>
            ))}
        </ScrollView>
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  dot: { width: 10, height: 10, borderRadius: 3 },
  iconBtn: { padding: 6 },
  title: { fontSize: 22, fontWeight: '700', color: colors.text, letterSpacing: -0.3, padding: 0 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    minHeight: 46,
    fontSize: 15,
    color: colors.text,
  },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: '#22c55e', borderColor: '#22c55e' },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
});
