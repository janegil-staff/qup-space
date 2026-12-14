// apps/mobile/app/(app)/search.js
// Search tasks, projects and people in the current workspace. Same endpoint as the web ⌘K palette.
import { router } from 'expo-router';
import { ChevronLeft, Search as SearchIcon, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, EmptyState, PriorityIcon } from '../../src/components/ui';
import { useSearch } from '../../src/lib/queries';
import { useCurrentWorkspace } from '../../src/lib/workspace';
import { colors, inputProps, mono, radius, text } from '../../src/theme';

function useDebounced(value, ms) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

/** Bold the first part of `value` that matches `query`. */
function Highlight({ value, query, style, numberOfLines = 1 }) {
  const i = query ? value.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (i < 0) {
    return (
      <Text style={style} numberOfLines={numberOfLines}>
        {value}
      </Text>
    );
  }
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {value.slice(0, i)}
      <Text style={{ fontWeight: '800', color: colors.text }}>
        {value.slice(i, i + query.length)}
      </Text>
      {value.slice(i + query.length)}
    </Text>
  );
}

function TaskResult({ task, query }) {
  const done = task.status.category === 'done' || task.status.category === 'canceled';
  return (
    <Pressable
      onPress={() => router.push(`/task/${task.id}`)}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      <View style={[s.statusDot, { backgroundColor: task.status.color }]} />
      <View style={{ flex: 1, gap: 3 }}>
        <Highlight
          value={task.title}
          query={query}
          style={[s.title, done && { color: colors.muted, textDecorationLine: 'line-through' }]}
        />
        <View style={s.meta}>
          <Text style={s.key}>{task.key}</Text>
          <View style={[s.projectDot, { backgroundColor: task.project.color }]} />
          <Text style={text.small} numberOfLines={1}>
            {task.project.name} · {task.status.name}
          </Text>
        </View>
      </View>
      <PriorityIcon priority={task.priority} size={14} />
    </Pressable>
  );
}

function ProjectResult({ project, query }) {
  return (
    <Pressable
      onPress={() => router.push(`/project/${project.id}`)}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      <View style={[s.badge, { backgroundColor: project.color }]}>
        <Text style={s.badgeText}>{project.key.slice(0, 2)}</Text>
      </View>
      <Highlight value={project.name} query={query} style={[s.title, { flex: 1 }]} />
      {project.archived && <Text style={text.tiny}>Archived</Text>}
    </Pressable>
  );
}

function MemberResult({ member, query }) {
  return (
    <Pressable
      onPress={() => router.push('/members')}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      <Avatar user={member} size={34} ring={colors.card} />
      <View style={{ flex: 1, gap: 1 }}>
        <Highlight value={member.name} query={query} style={s.title} />
        <Highlight value={member.email} query={query} style={text.small} />
      </View>
      <Text style={[text.tiny, { textTransform: 'capitalize' }]}>{member.role}</Text>
    </Pressable>
  );
}

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const { workspaceId, workspace } = useCurrentWorkspace();
  const [query, setQuery] = useState('');
  const q = useDebounced(query.trim(), 200);
  const { data, isFetching, error } = useSearch(workspaceId, q);

  const sections =
    q && data
      ? [
          { title: 'Tasks', kind: 'task', data: data.tasks },
          { title: 'Projects', kind: 'project', data: data.projects },
          { title: 'People', kind: 'member', data: data.members },
        ].filter((x) => x.data.length)
      : [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <View style={[s.bar, { paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))}
          hitSlop={12}
          accessibilityLabel="Back"
        >
          <ChevronLeft size={26} color={colors.text} />
        </Pressable>
        <View style={s.field}>
          <SearchIcon size={18} color={colors.muted} />
          <TextInput
            {...inputProps}
            value={query}
            onChangeText={setQuery}
            placeholder={`Search ${workspace?.name ?? 'workspace'}`}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="never"
            style={s.input}
          />
          {isFetching && q ? (
            <ActivityIndicator size="small" color={colors.muted} />
          ) : query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
              <X size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item, i) => `${item.id}-${i}`}
        keyboardShouldPersistTaps="handled"
        onScrollBeginDrag={Keyboard.dismiss}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }}
        renderSectionHeader={({ section }) => <Text style={s.section}>{section.title}</Text>}
        renderItem={({ item, section, index }) => (
          <View
            style={[
              s.item,
              index === 0 ? s.first : s.divider,
              index === section.data.length - 1 && s.last,
            ]}
          >
            {section.kind === 'task' && <TaskResult task={item} query={q} />}
            {section.kind === 'project' && <ProjectResult project={item} query={q} />}
            {section.kind === 'member' && <MemberResult member={item} query={q} />}
          </View>
        )}
        ListEmptyComponent={
          <View style={{ paddingTop: 24 }}>
            {error ? (
              <EmptyState icon={SearchIcon} title="Search failed" description={error.message} />
            ) : !q ? (
              <EmptyState
                icon={SearchIcon}
                title="Find anything"
                description="Search task titles and descriptions, projects and people. Type a key like WEB-12 to jump straight to a task."
              />
            ) : data && !isFetching ? (
              <EmptyState
                icon={SearchIcon}
                title={`Nothing matches “${q}”`}
                description="Try fewer letters, or a task key like WEB-12."
              />
            ) : null}
          </View>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.raised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 0 },
  section: { ...text.overline, paddingTop: 20, paddingBottom: 8, paddingHorizontal: 4 },
  item: {
    backgroundColor: colors.card,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  first: { borderTopWidth: 1, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  last: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  pressed: { backgroundColor: colors.raised },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  title: { fontSize: 15, fontWeight: '500', color: colors.text2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  key: { fontSize: 11, color: colors.muted, fontFamily: mono },
  projectDot: { width: 7, height: 7, borderRadius: 2 },
  badge: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: colors.onBrand, fontWeight: '800', fontSize: 11 },
});
