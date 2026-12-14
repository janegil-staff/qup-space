// apps/mobile/app/(app)/(tabs)/_layout.js
import { Tabs } from 'expo-router';
import { Bell, CircleUserRound, FolderKanban, Sun, Users } from 'lucide-react-native';
import { useNotifications } from '../../../src/lib/queries';
import { useCurrentWorkspace } from '../../../src/lib/workspace';
import { colors } from '../../../src/theme';

export default function TabsLayout() {
  const { workspaceId } = useCurrentWorkspace();
  const { data: inbox } = useNotifications(workspaceId);
  const unread = inbox?.unreadCount ?? 0;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brandText,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { borderTopColor: colors.border, backgroundColor: colors.ink },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Tabs.Screen
        name="today"
        options={{ title: 'Today', tabBarIcon: ({ color }) => <Sun size={22} color={color} /> }}
      />
      <Tabs.Screen
        name="projects"
        options={{
          title: 'Projects',
          tabBarIcon: ({ color }) => <FolderKanban size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="inbox"
        options={{
          title: 'Inbox',
          tabBarIcon: ({ color }) => <Bell size={22} color={color} />,
          tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.brand, color: colors.onBrand, fontSize: 11 },
        }}
      />
      <Tabs.Screen
        name="members"
        options={{ title: 'Team', tabBarIcon: ({ color }) => <Users size={22} color={color} /> }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Account',
          tabBarIcon: ({ color }) => <CircleUserRound size={22} color={color} />,
        }}
      />
    </Tabs>
  );
}
