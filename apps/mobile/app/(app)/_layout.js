// apps/mobile/app/(app)/_layout.js
import { Redirect, Stack, router } from 'expo-router';
import { useCallback } from 'react';
import { Loading } from '../../src/components/ui';
import { useAuth } from '../../src/lib/auth';
import { usePush } from '../../src/lib/push';
import { RealtimeProvider } from '../../src/lib/realtime';
import { WorkspaceProvider, useCurrentWorkspace } from '../../src/lib/workspace';
import { colors } from '../../src/theme';

function Realtime({ children }) {
  const { workspaceId, setWorkspaceId } = useCurrentWorkspace();
  usePush({ setWorkspaceId });
  const onRemoved = useCallback(() => router.replace('/today'), []);
  if (!workspaceId) return <Loading />;
  return (
    <RealtimeProvider workspaceId={workspaceId} onRemoved={onRemoved}>
      {children}
    </RealtimeProvider>
  );
}

export default function AppLayout() {
  const { status } = useAuth();
  if (status === 'loading') return <Loading />;
  if (status !== 'authenticated') return <Redirect href="/login" />;

  return (
    <WorkspaceProvider>
      <Realtime>
        <Stack
          screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="project/[projectId]" />
          <Stack.Screen name="search" options={{ animation: 'fade' }} />
          <Stack.Screen name="task/[taskId]" options={{ presentation: 'modal' }} />
        </Stack>
      </Realtime>
    </WorkspaceProvider>
  );
}
