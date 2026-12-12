// apps/mobile/app/index.js
import { Redirect } from 'expo-router';
import { Loading } from '../src/components/ui';
import { useAuth } from '../src/lib/auth';

export default function Index() {
  const { status } = useAuth();
  if (status === 'loading') return <Loading />;
  return <Redirect href={status === 'authenticated' ? '/today' : '/login'} />;
}
