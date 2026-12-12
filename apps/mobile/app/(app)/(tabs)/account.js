// apps/mobile/app/(app)/(tabs)/account.js
import { createWorkspaceSchema } from '@qup-space/shared';
import Constants from 'expo-constants';
import { Check, LogOut, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LargeHeader } from '../../../src/components/Header';
import { Avatar, Button, FormError, Sheet, TextField } from '../../../src/components/ui';
import { useAuth } from '../../../src/lib/auth';
import { useCreateWorkspace } from '../../../src/lib/queries';
import { useForm } from '../../../src/lib/useForm';
import { useCurrentWorkspace } from '../../../src/lib/workspace';
import { colors, radius, shadow, text } from '../../../src/theme';

function NewWorkspaceSheet({ visible, onClose, onCreated }) {
  const create = useCreateWorkspace();
  const { field, setValues, formError, submitting, submit } = useForm(createWorkspaceSchema, {
    name: '',
  });
  const onSubmit = submit(async (data) => {
    const ws = await create.mutateAsync(data);
    setValues({ name: '' });
    onClose();
    onCreated(ws.id);
  });
  return (
    <Sheet visible={visible} onClose={onClose} title="New workspace">
      <View style={{ gap: 16, paddingBottom: 8 }}>
        <FormError>{formError}</FormError>
        <TextField label="Workspace name" placeholder="Qup DA" autoFocus {...field('name')} />
        <Button title="Create workspace" onPress={onSubmit} loading={submitting} />
      </View>
    </Sheet>
  );
}

export default function Account() {
  const { user, logout } = useAuth();
  const { workspaces, workspaceId, setWorkspaceId } = useCurrentWorkspace();
  const [creating, setCreating] = useState(false);

  const confirmLogout = () =>
    Alert.alert('Log out?', 'You can log in again any time.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: logout },
    ]);

  return (
    <ScrollView
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      <LargeHeader title="Account" />
      <View style={[s.card, s.profile]}>
        <Avatar user={user} size={52} />
        <View style={{ flex: 1 }}>
          <Text style={text.h2}>{user.name}</Text>
          <Text style={text.small}>{user.email}</Text>
          {!user.emailVerified && (
            <Text style={[text.small, { color: colors.amber, marginTop: 2 }]}>
              Email not verified yet
            </Text>
          )}
        </View>
      </View>

      <Text style={s.section}>Workspaces</Text>
      <View style={s.card}>
        {workspaces.map((w, i) => (
          <Pressable
            key={w.id}
            onPress={() => setWorkspaceId(w.id)}
            style={[s.wsRow, i > 0 && s.divider]}
          >
            <View style={[s.wsBadge, { backgroundColor: w.color }]}>
              <Text style={{ color: '#fff', fontWeight: '700' }}>{w.name[0]?.toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[text.body, { fontWeight: '600' }]}>{w.name}</Text>
              <Text style={[text.small, { textTransform: 'capitalize' }]}>{w.role}</Text>
            </View>
            {w.id === workspaceId && <Check size={20} color={colors.brand} />}
          </Pressable>
        ))}
        <Pressable onPress={() => setCreating(true)} style={[s.wsRow, s.divider]}>
          <View style={[s.wsBadge, { backgroundColor: colors.brandSoft }]}>
            <Plus size={18} color={colors.brand} />
          </View>
          <Text style={[text.body, { color: colors.brand, fontWeight: '600' }]}>New workspace</Text>
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: 16, marginTop: 28 }}>
        <Button title="Log out" variant="danger" icon={LogOut} onPress={confirmLogout} />
        <Text style={[text.tiny, { textAlign: 'center', marginTop: 16 }]}>
          Qup Space {Constants.expoConfig?.version ?? ''}
        </Text>
      </View>

      <NewWorkspaceSheet
        visible={creating}
        onClose={() => setCreating(false)}
        onCreated={setWorkspaceId}
      />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: radius.lg, marginHorizontal: 16, ...shadow },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  section: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 20,
    marginTop: 24,
    marginBottom: 8,
  },
  wsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  wsBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
