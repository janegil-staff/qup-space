// apps/mobile/app/(app)/(tabs)/today.js
import { router } from 'expo-router';
import { AlertTriangle, CalendarClock, Inbox } from 'lucide-react-native';
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { LargeHeader } from '../../../src/components/Header';
import { TaskRow } from '../../../src/components/TaskCard';
import { EmptyState, Loading } from '../../../src/components/ui';
import { useAuth } from '../../../src/lib/auth';
import { daysFromToday, greeting } from '../../../src/lib/format';
import { useMyTasks } from '../../../src/lib/queries';
import { useCurrentWorkspace } from '../../../src/lib/workspace';
import { colors, radius, shadow, text } from '../../../src/theme';

const GROUPS = [
  { key: 'overdue', title: 'Overdue', test: (d) => d !== null && d < 0 },
  { key: 'today', title: 'Today', test: (d) => d === 0 },
  { key: 'week', title: 'Next 7 days', test: (d) => d !== null && d > 0 && d <= 7 },
  { key: 'later', title: 'Later', test: (d) => d !== null && d > 7 },
  { key: 'none', title: 'No due date', test: (d) => d === null },
];

function Stat({ icon: Icon, label, value, color, bg }) {
  return (
    <View style={s.stat}>
      <View style={[s.statIcon, { backgroundColor: bg }]}>
        <Icon size={16} color={color} />
      </View>
      <Text style={s.statValue}>{value}</Text>
      <Text style={text.small}>{label}</Text>
    </View>
  );
}

export default function Today() {
  const { user } = useAuth();
  const { workspaceId, workspace } = useCurrentWorkspace();
  const { data: tasks, isLoading, refetch, isRefetching } = useMyTasks(workspaceId);

  if (isLoading || !tasks) return <Loading />;

  const withDays = tasks.map((t) => ({ ...t, days: t.dueDate ? daysFromToday(t.dueDate) : null }));
  const sections = GROUPS.map((g) => ({
    ...g,
    data: withDays.filter((t) => g.test(t.days)),
  })).filter((g) => g.data.length);
  const count = (key) => sections.find((x) => x.key === key)?.data.length ?? 0;
  const date = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <SectionList
      style={{ backgroundColor: colors.canvas }}
      sections={sections}
      keyExtractor={(t) => t.id}
      stickySectionHeadersEnabled={false}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.muted} />
      }
      ListHeaderComponent={
        <View>
          <LargeHeader
            title={greeting(user.name)}
            subtitle={`${date} · ${workspace?.name ?? ''}`}
          />
          {user.demo && (
            <View style={s.demo}>
              <Text style={s.demoText}>
                <Text style={{ fontWeight: '700', color: colors.text }}>You’re in the demo. </Text>
                Change anything you like; it resets every night.
              </Text>
            </View>
          )}
          <View style={s.stats}>
            <Stat
              icon={Inbox}
              label="Assigned"
              value={tasks.length}
              color={colors.brandText}
              bg={colors.brandSoft}
            />
            <Stat
              icon={CalendarClock}
              label="Today"
              value={count('today')}
              color={colors.amber}
              bg={colors.amberSoft}
            />
            <Stat
              icon={AlertTriangle}
              label="Overdue"
              value={count('overdue')}
              color={colors.red}
              bg={colors.redSoft}
            />
          </View>
        </View>
      }
      renderSectionHeader={({ section }) => (
        <Text style={[s.section, section.key === 'overdue' && { color: colors.red }]}>
          {section.title} · {section.data.length}
        </Text>
      )}
      renderItem={({ item }) => (
        <View style={{ paddingHorizontal: 16, marginBottom: 8 }}>
          <TaskRow task={item} onPress={() => router.push(`/task/${item.id}`)} />
        </View>
      )}
      ListEmptyComponent={
        <View style={{ padding: 16 }}>
          <EmptyState
            icon={Inbox}
            title="You're all caught up"
            description="Tasks assigned to you in this workspace show up here."
          />
        </View>
      }
      contentContainerStyle={{ paddingBottom: 32 }}
    />
  );
}

const s = StyleSheet.create({
  demo: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    borderWidth: 1,
    borderColor: 'rgba(109,94,252,0.35)',
  },
  demoText: { fontSize: 14, lineHeight: 20, color: colors.text2 },
  stats: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 8 },
  stat: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 4,
    ...shadow,
  },
  statIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    marginTop: 6,
    letterSpacing: -0.8,
  },
  section: { ...text.overline, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
});
