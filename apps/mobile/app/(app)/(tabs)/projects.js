// apps/mobile/app/(app)/(tabs)/projects.js
import { PROJECT_COLORS, createProjectSchema } from '@qup-space/shared';
import { router } from 'expo-router';
import { Check, FolderKanban, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { LargeHeader } from '../../../src/components/Header';
import {
  Button,
  Card,
  EmptyState,
  FormError,
  Loading,
  Sheet,
  TextField,
} from '../../../src/components/ui';
import { useCreateProject, useProjects } from '../../../src/lib/queries';
import { useForm } from '../../../src/lib/useForm';
import { useCurrentWorkspace } from '../../../src/lib/workspace';
import { colors, text } from '../../../src/theme';

function CreateProjectSheet({ visible, onClose, workspaceId }) {
  const create = useCreateProject(workspaceId);
  const { field, values, setValues, formError, submitting, submit } = useForm(createProjectSchema, {
    name: '',
    color: PROJECT_COLORS[0],
  });
  const onSubmit = submit(async (data) => {
    const project = await create.mutateAsync(data);
    setValues({ name: '', color: PROJECT_COLORS[0] });
    onClose();
    router.push(`/project/${project.id}`);
  });
  return (
    <Sheet visible={visible} onClose={onClose} title="New project">
      <View style={{ gap: 16, paddingBottom: 8 }}>
        <FormError>{formError}</FormError>
        <TextField label="Name" placeholder="Website relaunch" autoFocus {...field('name')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {PROJECT_COLORS.map((c) => (
            <Pressable
              key={c}
              onPress={() => setValues((v) => ({ ...v, color: c }))}
              style={[s.swatch, { backgroundColor: c }]}
            >
              {values.color === c && <Check size={16} color={colors.onBrand} />}
            </Pressable>
          ))}
        </View>
        <Button title="Create project" onPress={onSubmit} loading={submitting} />
      </View>
    </Sheet>
  );
}

export default function Projects() {
  const { workspaceId, workspace } = useCurrentWorkspace();
  const { data: projects, isLoading, refetch, isRefetching } = useProjects(workspaceId);
  const [creating, setCreating] = useState(false);
  const canCreate = workspace && workspace.role !== 'guest';

  if (isLoading || !projects) return <Loading />;

  return (
    <>
      <FlatList
        style={{ backgroundColor: colors.canvas }}
        data={projects}
        keyExtractor={(p) => p.id}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.muted} />
        }
        ListHeaderComponent={
          <LargeHeader
            title="Projects"
            subtitle={workspace?.name}
            right={
              canCreate && (
                <Button small title="New" icon={Plus} onPress={() => setCreating(true)} />
              )
            }
          />
        }
        contentContainerStyle={{ paddingBottom: 32 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item: p }) => {
          const pct = p.taskCount.total
            ? Math.round((p.taskCount.done / p.taskCount.total) * 100)
            : 0;
          return (
            <View style={{ paddingHorizontal: 16 }}>
              <Card onPress={() => router.push(`/project/${p.id}`)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={[s.badge, { backgroundColor: p.color }]}>
                    <Text style={s.badgeText}>{p.key.slice(0, 2)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={text.h2} numberOfLines={1}>
                      {p.name}
                    </Text>
                    <Text style={text.small}>
                      {p.taskCount.total - p.taskCount.done} open · {pct}% done
                    </Text>
                  </View>
                </View>
                <View style={s.track}>
                  <View style={[s.fill, { width: `${pct}%`, backgroundColor: p.color }]} />
                </View>
              </Card>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={{ padding: 16 }}>
            <EmptyState
              icon={FolderKanban}
              title="No projects yet"
              description="Projects hold a board of tasks."
              action={
                canCreate && (
                  <Button small title="New project" icon={Plus} onPress={() => setCreating(true)} />
                )
              }
            />
          </View>
        }
      />
      <CreateProjectSheet
        visible={creating}
        onClose={() => setCreating(false)}
        workspaceId={workspaceId}
      />
    </>
  );
}

const s = StyleSheet.create({
  badge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.onBrand, fontWeight: '800', fontSize: 13 },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.track,
    marginTop: 14,
    overflow: 'hidden',
  },
  fill: { height: 6, borderRadius: 3 },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
