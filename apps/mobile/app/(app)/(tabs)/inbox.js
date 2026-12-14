// apps/mobile/app/(app)/(tabs)/inbox.js
import { router } from 'expo-router';
import { Bell, CalendarClock } from 'lucide-react-native';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { LargeHeader } from '../../../src/components/Header';
import { Avatar, Button, EmptyState, Loading } from '../../../src/components/ui';
import { timeAgo } from '../../../src/lib/format';
import { useMarkRead, useNotifications } from '../../../src/lib/queries';
import { useCurrentWorkspace } from '../../../src/lib/workspace';
import { colors, text } from '../../../src/theme';

export default function Inbox() {
  const { workspaceId } = useCurrentWorkspace();
  const { data, isLoading, refetch, isRefetching } = useNotifications(workspaceId);
  const markRead = useMarkRead(workspaceId);

  if (isLoading || !data) return <Loading />;

  const open = (n) => {
    if (!n.readAt) markRead.mutate({ ids: [n.id] });
    if (n.data?.type === 'task' && n.data.taskId) router.push(`/task/${n.data.taskId}`);
    else router.push('/today');
  };

  return (
    <FlatList
      style={{ backgroundColor: colors.canvas }}
      data={data.notifications}
      keyExtractor={(n) => n.id}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.muted} />
      }
      contentContainerStyle={{ paddingBottom: 32 }}
      ListHeaderComponent={
        <LargeHeader
          title="Inbox"
          subtitle={data.unreadCount ? `${data.unreadCount} unread` : 'All caught up'}
          right={
            data.unreadCount > 0 && (
              <Button
                small
                variant="secondary"
                title="Read all"
                onPress={() => markRead.mutate({ all: true })}
              />
            )
          }
        />
      }
      renderItem={({ item: n, index }) => (
        <Pressable
          onPress={() => open(n)}
          style={({ pressed }) => [
            s.row,
            index === 0 && s.first,
            index === data.notifications.length - 1 && s.last,
            !n.readAt && { backgroundColor: colors.unread },
            pressed && { opacity: 0.8 },
          ]}
        >
          {n.actor ? (
            <Avatar user={n.actor} size={40} ring={n.readAt ? colors.card : colors.unread} />
          ) : (
            <View style={s.dueIcon}>
              <CalendarClock size={20} color={colors.amber} />
            </View>
          )}
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[text.body, !n.readAt && { fontWeight: '700' }]} numberOfLines={2}>
              {n.title}
            </Text>
            {n.body ? (
              <Text style={text.small} numberOfLines={2}>
                {n.body}
              </Text>
            ) : null}
          </View>
          <View style={{ alignItems: 'flex-end', gap: 6 }}>
            <Text style={text.tiny}>{timeAgo(n.createdAt)}</Text>
            {!n.readAt && <View style={s.dot} />}
          </View>
        </Pressable>
      )}
      ListEmptyComponent={
        <View style={{ padding: 16 }}>
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="Assignments, comments and moves on your tasks show up here."
          />
        </View>
      }
    />
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: colors.card,
    marginHorizontal: 16,
    padding: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  first: { borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  last: { borderBottomLeftRadius: 16, borderBottomRightRadius: 16, borderBottomWidth: 0 },
  dueIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.amberSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brandText },
});
