// apps/mobile/src/components/TaskCard.js
import { CalendarDays, ListChecks, MessageSquare } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { formatDue, isOverdue } from '../lib/format';
import { colors, text } from '../theme';
import { AvatarStack, Card, PriorityIcon } from './ui';

/** Card on the board: key, priority, title, labels, due date, subtasks, assignees. */
export function TaskCard({ task, onPress, onLongPress }) {
  const overdue = isOverdue(task.dueDate, task.completedAt);
  const subs = task.subtaskCount ?? { total: 0, done: 0 };
  return (
    <Card onPress={onPress} onLongPress={onLongPress} style={{ gap: 7 }}>
      <View style={s.row}>
        <Text style={text.mono}>{task.key}</Text>
        <PriorityIcon priority={task.priority} size={14} />
      </View>
      <Text style={[s.title, task.completedAt && s.done]}>{task.title}</Text>
      {task.labels?.length > 0 && (
        <View style={s.labels}>
          {task.labels.map((l) => (
            <Text key={l} style={s.label}>
              {l}
            </Text>
          ))}
        </View>
      )}
      {(task.dueDate || subs.total > 0 || task.commentCount > 0 || task.assignees?.length > 0) && (
        <View style={[s.row, { marginTop: 4 }]}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {task.dueDate && (
              <View style={s.meta}>
                <CalendarDays size={14} color={overdue ? colors.red : colors.muted} />
                <Text style={[s.metaText, overdue && { color: colors.red, fontWeight: '600' }]}>
                  {formatDue(task.dueDate)}
                </Text>
              </View>
            )}
            {task.commentCount > 0 && (
              <View style={s.meta}>
                <MessageSquare size={14} color={colors.muted} />
                <Text style={s.metaText}>{task.commentCount}</Text>
              </View>
            )}
            {subs.total > 0 && (
              <View style={s.meta}>
                <ListChecks size={14} color={colors.muted} />
                <Text style={s.metaText}>
                  {subs.done}/{subs.total}
                </Text>
              </View>
            )}
          </View>
          <AvatarStack users={task.assignees ?? []} size={24} ring={colors.card} />
        </View>
      )}
    </Card>
  );
}

/**
 * Compact row for lists. On Today it shows the project; inside a project it can show the
 * task's column instead (`status`).
 */
export function TaskRow({ task, onPress, onLongPress, showProject = true, status = null }) {
  const overdue = isOverdue(task.dueDate, task.completedAt);
  const subs = task.subtaskCount ?? { total: 0, done: 0 };
  return (
    <Card onPress={onPress} onLongPress={onLongPress} style={s.taskRow}>
      <PriorityIcon priority={task.priority} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[s.rowTitle, task.completedAt && s.done]} numberOfLines={1}>
          {task.title}
        </Text>
        <View style={s.meta}>
          {showProject ? (
            <>
              <View
                style={[s.projectDot, { backgroundColor: task.project?.color ?? colors.brand }]}
              />
              <Text style={s.metaText} numberOfLines={1}>
                {task.key} · {task.project?.name}
              </Text>
            </>
          ) : (
            <>
              <Text style={text.mono}>{task.key}</Text>
              {status && (
                <>
                  <View style={[s.statusDot, { backgroundColor: status.color }]} />
                  <Text style={s.metaText}>{status.name}</Text>
                </>
              )}
              {subs.total > 0 && (
                <Text style={s.metaText}>
                  {' '}
                  · {subs.done}/{subs.total}
                </Text>
              )}
            </>
          )}
        </View>
      </View>
      {task.dueDate && (
        <Text style={[s.metaText, overdue && { color: colors.red, fontWeight: '600' }]}>
          {formatDue(task.dueDate)}
        </Text>
      )}
    </Card>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '600', color: colors.text, lineHeight: 20 },
  done: { color: colors.muted, textDecorationLine: 'line-through' },
  labels: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text2,
    backgroundColor: colors.raised,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, color: colors.text2 },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowTitle: { fontSize: 15, fontWeight: '500', color: colors.text },
  projectDot: { width: 7, height: 7, borderRadius: 2 },
  statusDot: { width: 7, height: 7, borderRadius: 4, marginLeft: 4 },
});
