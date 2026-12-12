// apps/mobile/app/(app)/(tabs)/_layout.js
import { Tabs } from 'expo-router';
import { CircleUserRound, FolderKanban, Sun, Users } from 'lucide-react-native';
import { colors } from '../../../src/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { borderTopColor: colors.border, backgroundColor: '#fff' },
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
