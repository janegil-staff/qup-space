// apps/mobile/app/(app)/project/[projectId].js
// Board on a phone: one column per page, swipe or tap a chip to switch.
// Long-press a card to move it to another column.
import { hasRole } from '@qup-space/shared';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackHeader } from '../../../src/components/Header';
import { TaskCard } from '../../../src/components/TaskCard';
import { Avatar, Button, Chip, Loading, Sheet, TextField } from '../../../src/components/ui';
import { useAuth } from '../../../src/lib/auth';
import { useCreateTask, useMoveTask, useProject, useTasks } from '../../../src/lib/queries';
import { useProjectPresence, useRealtimeStatus } from '../../../src/lib/realtime';
import { useCurrentWorkspace } from '../../../src/lib/workspace';
import { colors, text } from '../../../src/theme';

const haptic = () =>
  Platform.OS !== 'web' && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

function Presence({ users }) {
  const { user: me } = useAuth();
  const live = useRealtimeStatus() === 'live';
  const others = users.filter((u) => u.id !== me.id);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {others.slice(0, 3).map((u, i) => (
        <View key={u.id} style={{ marginLeft: i ? -8 : 0 }}>
          <Avatar user={u} size={28} online ring={colors.canvas} />
        </View>
      ))}
      <View style={[s.live, { backgroundColor: live ? colors.green : colors.amber }]} />
    </View>
  );
}

export default function ProjectBoard() {
  const { projectId } = useLocalSearchParams();
  const { workspaceId, workspace } = useCurrentWorkspace();
  const { data: project, isLoading } = useProject(workspaceId, projectId);
  const { data: tasks = [], refetch, isRefetching } = useTasks(workspaceId, projectId);
  const viewers = useProjectPresence(projectId);
  const move = useMoveTask(workspaceId, projectId);
  const create = useCreateTask(workspaceId, projectId);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pager = useRef(null);
  const chips = useRef(null);
  const [page, setPage] = useState(0);
  const [moving, setMoving] = useState(null);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');

  const columns = useMemo(() => {
    if (!project) return [];
    return project.statuses.map((status) => ({
      status,
      tasks: tasks
        .filter((t) => t.status === status.id)
        .sort((a, b) => a.order - b.order || a.number - b.number),
    }));
  }, [project, tasks]);

  if (isLoading || !project) return <Loading />;

  const canEdit = hasRole(workspace?.role ?? 'guest', 'member') && !project.archived;
  const current = columns[page]?.status;

  const goTo = (i) => {
    setPage(i);
    pager.current?.scrollTo({ x: i * width, animated: true });
    chips.current?.scrollTo({ x: Math.max(0, i * 110 - 40), animated: true });
  };

  const addTask = async () => {
    const value = title.trim();
    if (!value) return;
    setTitle('');
    await create.mutateAsync({ title: value, status: current.id });
    haptic();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <BackHeader
        title={project.name}
        color={project.color}
        subtitle={
          <Text style={text.small}>
            {project.key} · {tasks.filter((t) => t.completedAt).length}/{tasks.length} done
          </Text>
        }
        right={<Presence users={viewers} />}
      />

      <ScrollView
        ref={chips}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.chips}
        style={{ flexGrow: 0 }}
      >
        {columns.map((c, i) => (
          <Chip
            key={c.status.id}
            label={`${c.status.name}  ${c.tasks.length}`}
            color={c.status.color}
            active={i === page}
            onPress={() => goTo(i)}
          />
        ))}
      </ScrollView>

      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / width);
          if (i !== page) goTo(i);
        }}
      >
        {columns.map((c) => (
          <FlatList
            key={c.status.id}
            style={{ width }}
            data={c.tasks}
            keyExtractor={(t) => t.id}
            contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 10 }}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={refetch}
                tintColor={colors.muted}
              />
            }
            renderItem={({ item }) => (
              <TaskCard
                task={item}
                onPress={() => router.push(`/task/${item.id}`)}
                onLongPress={
                  canEdit
                    ? () => {
                        haptic();
                        setMoving(item);
                      }
                    : undefined
                }
              />
            )}
            ListEmptyComponent={
              <View style={s.emptyColumn}>
                <Text style={text.small}>No tasks in {c.status.name}</Text>
              </View>
            }
          />
        ))}
      </ScrollView>

      {canEdit && (
        <Pressable style={[s.fab, { bottom: insets.bottom + 20 }]} onPress={() => setAdding(true)}>
          <Plus size={26} color={colors.onBrand} />
        </Pressable>
      )}

      <Sheet
        visible={Boolean(moving)}
        onClose={() => setMoving(null)}
        title={moving ? `Move ${moving.key}` : ''}
      >
        <View style={{ gap: 6, paddingBottom: 8 }}>
          {project.statuses.map((st) => (
            <Pressable
              key={st.id}
              onPress={() => {
                if (st.id !== moving.status) move.mutate({ id: moving.id, status: st.id });
                haptic();
                setMoving(null);
              }}
              style={[s.moveRow, moving?.status === st.id && { backgroundColor: colors.brandSoft }]}
            >
              <View style={[s.dot, { backgroundColor: st.color }]} />
              <Text style={[text.body, { flex: 1 }]}>{st.name}</Text>
              {moving?.status === st.id && <Text style={text.small}>Current</Text>}
            </Pressable>
          ))}
        </View>
      </Sheet>

      <Sheet
        visible={adding}
        onClose={() => setAdding(false)}
        title={`New task in ${current?.name ?? ''}`}
      >
        <View style={{ gap: 14, paddingBottom: 8 }}>
          <TextField
            placeholder="What needs to be done?"
            autoFocus
            value={title}
            onChangeText={setTitle}
            returnKeyType="done"
            blurOnSubmit={false}
            onSubmitEditing={addTask}
          />
          <Button title="Add task" onPress={addTask} loading={create.isPending} />
          <Text style={[text.small, { textAlign: 'center' }]}>
            Add several in a row — the sheet stays open.
          </Text>
        </View>
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  chips: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  emptyColumn: {
    alignItems: 'center',
    padding: 28,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.brand,
    shadowOpacity: 0.6,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  moveRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  live: { width: 8, height: 8, borderRadius: 4, marginLeft: 4 },
});
