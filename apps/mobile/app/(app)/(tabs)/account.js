// apps/mobile/app/(app)/(tabs)/account.js
import { NOTIFICATION_KINDS, createWorkspaceSchema } from '@qup-space/shared';
import Constants from 'expo-constants';
import { useFocusEffect } from 'expo-router';
import {
  Ban,
  Bell,
  Check,
  ChevronRight,
  Download,
  FileText,
  KeyRound,
  LogOut,
  Mail,
  MonitorSmartphone,
  Plus,
  Shield,
  Trash2,
  UserRound,
} from 'lucide-react-native';
import { useCallback, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import {
  BlockedUsersSheet,
  DeleteAccountSheet,
  EmailSheet,
  NameSheet,
  PasswordSheet,
} from '../../../src/components/AccountSheets';
import { LargeHeader } from '../../../src/components/Header';
import { Avatar, Button, FormError, Sheet, TextField } from '../../../src/components/ui';
import { WEB_URL, del } from '../../../src/lib/api';
import { useAuth } from '../../../src/lib/auth';
import { openSystemSettings, pushPermission, registerForPush } from '../../../src/lib/push';
import {
  useCreateWorkspace,
  useNotificationSettings,
  useUpdateNotificationSettings,
} from '../../../src/lib/queries';
import { useForm } from '../../../src/lib/useForm';
import { useCurrentWorkspace } from '../../../src/lib/workspace';
import { colors, radius, text } from '../../../src/theme';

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

/** One tappable settings row: icon, label, optional value on the right. */
function Row({ icon: Icon, label, value, onPress, danger, first, tint = colors.brandText }) {
  const color = danger ? colors.red : tint;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [s.wsRow, !first && s.divider, pressed && { opacity: 0.7 }]}
    >
      <View style={[s.wsBadge, { backgroundColor: danger ? colors.redSoft : colors.brandSoft }]}>
        <Icon size={18} color={color} />
      </View>
      <Text style={[text.body, { flex: 1, fontWeight: '600' }, danger && { color: colors.red }]}>
        {label}
      </Text>
      {value ? (
        <Text style={[text.small, { maxWidth: '50%' }]} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {!danger && <ChevronRight size={18} color={colors.muted} />}
    </Pressable>
  );
}

function AccountRows({ workspaceId, open }) {
  const { user, setUser, logoutEverywhere } = useAuth();

  const cancelEmailChange = () =>
    Alert.alert('Cancel email change?', `${user.pendingEmail} will not be used.`, [
      { text: 'Keep waiting', style: 'cancel' },
      {
        text: 'Cancel change',
        style: 'destructive',
        onPress: () => del('/me/email').then((d) => setUser(d.user)),
      },
    ]);

  const confirmLogoutEverywhere = () =>
    Alert.alert(
      'Log out everywhere?',
      'You will be logged out on every phone and browser, including this one.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log out everywhere',
          style: 'destructive',
          onPress: () =>
            logoutEverywhere().catch((e) => Alert.alert('Something went wrong', e.message)),
        },
      ],
    );

  return (
    <>
      <Text style={s.section}>Your account</Text>
      <View style={s.card}>
        <Row first icon={UserRound} label="Name" value={user.name} onPress={() => open('name')} />
        <Row icon={Mail} label="Email" value={user.email} onPress={() => open('email')} />
        {user.pendingEmail && (
          <Pressable onPress={cancelEmailChange} style={[s.pending, s.divider]}>
            <Text style={[text.small, { color: colors.amber }]}>
              Waiting for you to confirm {user.pendingEmail}. Tap to cancel.
            </Text>
          </Pressable>
        )}
        <Row icon={KeyRound} label="Password" onPress={() => open('password')} />
        <Row
          icon={MonitorSmartphone}
          label="Log out everywhere"
          onPress={confirmLogoutEverywhere}
        />
      </View>

      <Text style={s.section}>Privacy</Text>
      <View style={s.card}>
        <Row
          first
          icon={Download}
          label="Download my data"
          onPress={() => Linking.openURL(`${WEB_URL}/w/${workspaceId}/account`)}
        />
        <Row icon={Ban} label="Blocked users" onPress={() => open('blocked')} />
        <Row
          icon={Shield}
          label="Privacy policy"
          onPress={() => Linking.openURL(`${WEB_URL}/privacy`)}
        />
        <Row
          icon={FileText}
          label="Terms of service"
          onPress={() => Linking.openURL(`${WEB_URL}/terms`)}
        />
      </View>
    </>
  );
}

const KIND_LABELS = {
  assigned: 'Assigned to me',
  statusChanged: 'Status changes',
  comments: 'Comments',
  mentions: 'Mentions',
  dueToday: 'Due today reminder',
};

function Notifications() {
  const { data: settings } = useNotificationSettings();
  const update = useUpdateNotificationSettings();
  const [permission, setPermission] = useState(null);

  // Re-check when the screen is shown again (e.g. after visiting the system settings).
  useFocusEffect(
    useCallback(() => {
      pushPermission().then(setPermission);
    }, []),
  );

  const enable = async () => {
    if (permission === 'denied') return openSystemSettings();
    await registerForPush();
    setPermission(await pushPermission());
  };

  const status =
    permission === 'granted'
      ? { label: 'On', color: colors.green }
      : permission === 'unavailable'
        ? { label: 'Only on a real phone', color: colors.muted }
        : permission === 'expo-go'
          ? { label: 'Needs a development build (not Expo Go)', color: colors.muted }
          : {
              label: permission === 'denied' ? 'Off — turn on in Settings' : 'Off',
              color: colors.amber,
            };

  return (
    <>
      <Text style={s.section}>Notifications</Text>
      <View style={s.card}>
        <Pressable
          onPress={['undetermined', 'denied'].includes(permission) ? enable : undefined}
          style={s.wsRow}
        >
          <View style={[s.wsBadge, { backgroundColor: colors.brandSoft }]}>
            <Bell size={18} color={colors.brandText} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[text.body, { fontWeight: '600' }]}>Push notifications</Text>
            <Text style={[text.small, { color: status.color }]}>
              {permission ? status.label : ' '}
            </Text>
          </View>
          {(permission === 'undetermined' || permission === 'denied') && (
            <Text style={{ color: colors.brandText, fontWeight: '600' }}>Turn on</Text>
          )}
        </Pressable>
        {Object.keys(NOTIFICATION_KINDS).map((kind) => (
          <View key={kind} style={[s.wsRow, s.divider]}>
            <View style={{ flex: 1 }}>
              <Text style={text.body}>{KIND_LABELS[kind]}</Text>
              <Text style={text.small}>{NOTIFICATION_KINDS[kind]}</Text>
            </View>
            <Switch
              value={settings?.[kind] ?? true}
              disabled={!settings}
              onValueChange={(value) => update.mutate({ [kind]: value })}
              trackColor={{ true: colors.brand, false: colors.track }}
              ios_backgroundColor={colors.track}
              thumbColor={colors.onBrand}
            />
          </View>
        ))}
      </View>
    </>
  );
}

export default function Account() {
  const { user, logout } = useAuth();
  const { workspaces, workspaceId, setWorkspaceId } = useCurrentWorkspace();
  const [creating, setCreating] = useState(false);
  const [sheet, setSheet] = useState(null);
  const close = useCallback(() => setSheet(null), []);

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
      {user.demo && (
        <View style={[s.card, s.demoNote]}>
          <Text style={text.small}>
            This is the shared demo account, so its name, email, password and deletion are locked.
            Create your own free account to try these.
          </Text>
        </View>
      )}
      <View style={[s.card, s.profile]}>
        <Avatar user={user} size={52} ring={colors.card} />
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
              <Text style={{ color: colors.onBrand, fontWeight: '800' }}>
                {w.name[0]?.toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[text.body, { fontWeight: '600' }]}>{w.name}</Text>
              <Text style={[text.small, { textTransform: 'capitalize' }]}>{w.role}</Text>
            </View>
            {w.id === workspaceId && <Check size={20} color={colors.brandText} />}
          </Pressable>
        ))}
        <Pressable onPress={() => setCreating(true)} style={[s.wsRow, s.divider]}>
          <View style={[s.wsBadge, { backgroundColor: colors.brandSoft }]}>
            <Plus size={18} color={colors.brandText} />
          </View>
          <Text style={[text.body, { color: colors.brandText, fontWeight: '600' }]}>
            New workspace
          </Text>
        </Pressable>
      </View>

      <AccountRows workspaceId={workspaceId} open={setSheet} />

      <Notifications />

      <View style={[s.card, { marginTop: 28 }]}>
        <Row first danger icon={Trash2} label="Delete account" onPress={() => setSheet('delete')} />
      </View>

      <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
        <Button title="Log out" variant="secondary" icon={LogOut} onPress={confirmLogout} />
        <Text style={[text.tiny, { textAlign: 'center', marginTop: 16 }]}>
          Qup Space {Constants.expoConfig?.version ?? ''}
        </Text>
      </View>

      <NameSheet visible={sheet === 'name'} onClose={close} />
      <EmailSheet visible={sheet === 'email'} onClose={close} />
      <PasswordSheet visible={sheet === 'password'} onClose={close} />
      <DeleteAccountSheet visible={sheet === 'delete'} onClose={close} />
      <BlockedUsersSheet visible={sheet === 'blocked'} onClose={close} />
      <NewWorkspaceSheet
        visible={creating}
        onClose={() => setCreating(false)}
        onCreated={setWorkspaceId}
      />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: 16,
    overflow: 'hidden',
  },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  demoNote: { padding: 14, marginBottom: 12, backgroundColor: colors.brandSoft },
  section: {
    ...text.overline,
    paddingHorizontal: 20,
    marginTop: 24,
    marginBottom: 8,
  },
  wsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  pending: { paddingHorizontal: 14, paddingVertical: 10, backgroundColor: colors.amberSoft },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  wsBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
