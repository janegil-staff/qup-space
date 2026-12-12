// apps/mobile/app/(auth)/_layout.js
import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../src/lib/auth';

export default function AuthLayout() {
  const { status } = useAuth();
  if (status === 'authenticated') return <Redirect href="/today" />;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#fff' } }} />
  );
}
