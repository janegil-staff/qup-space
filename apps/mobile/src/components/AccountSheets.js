// apps/mobile/src/components/AccountSheets.js
// Bottom sheets for the Account tab: name, email, password and account deletion.
import {
  changeEmailSchema,
  changePasswordSchema,
  deleteAccountSchema,
  updateProfileSchema,
} from '@qup-space/shared';
import { ArrowRight } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { get, patch, post } from '../lib/api';
import { useAuth } from '../lib/auth';
import { registerForPush } from '../lib/push';
import { useBlocks, useUnblockUser } from '../lib/queries';
import { useForm } from '../lib/useForm';
import { colors, radius, text } from '../theme';
import { Avatar, Button, FormError, Sheet, TextField } from './ui';

export function NameSheet({ visible, onClose }) {
  const { user, setUser } = useAuth();
  const { field, setValues, formError, submitting, submit } = useForm(updateProfileSchema, {
    name: user.name,
  });
  useEffect(() => {
    if (visible) setValues({ name: user.name });
  }, [visible, user.name, setValues]);

  const onSubmit = submit(async (data) => {
    const res = await patch('/me', data);
    setUser(res.user);
    onClose();
  });

  return (
    <Sheet visible={visible} onClose={onClose} title="Your name">
      <View style={s.body}>
        <FormError>{formError}</FormError>
        <TextField
          label="Name"
          autoFocus
          autoComplete="name"
          textContentType="name"
          maxLength={80}
          {...field('name')}
        />
        <Button title="Save" onPress={onSubmit} loading={submitting} />
      </View>
    </Sheet>
  );
}

export function EmailSheet({ visible, onClose }) {
  const { setUser } = useAuth();
  const { field, setValues, formError, submitting, submit } = useForm(changeEmailSchema, {
    email: '',
    password: '',
  });
  useEffect(() => {
    if (visible) setValues({ email: '', password: '' });
  }, [visible, setValues]);

  const onSubmit = submit(async (data) => {
    const res = await post('/me/email', data);
    setUser(res.user);
    onClose();
    Alert.alert('Check your inbox', `We sent a confirmation link to ${data.email}.`);
  });

  return (
    <Sheet visible={visible} onClose={onClose} title="Change email">
      <View style={s.body}>
        <Text style={text.small}>
          We send a link to the new address. Your email changes once you open it.
        </Text>
        <FormError>{formError}</FormError>
        <TextField
          label="New email"
          autoFocus
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          {...field('email')}
        />
        <TextField
          label="Current password"
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          {...field('password')}
        />
        <Button title="Send confirmation link" onPress={onSubmit} loading={submitting} />
      </View>
    </Sheet>
  );
}

export function PasswordSheet({ visible, onClose }) {
  const { applySession } = useAuth();
  const { field, setValues, formError, submitting, submit } = useForm(changePasswordSchema, {
    currentPassword: '',
    newPassword: '',
  });
  useEffect(() => {
    if (visible) setValues({ currentPassword: '', newPassword: '' });
  }, [visible, setValues]);

  const onSubmit = submit(async (data) => {
    const session = await post('/me/password', data);
    await applySession(session);
    // Changing the password forgets every push device, this one included: register again.
    registerForPush().catch(() => {});
    onClose();
    Alert.alert('Password changed', 'Your other devices were logged out.');
  });

  return (
    <Sheet visible={visible} onClose={onClose} title="Change password">
      <View style={s.body}>
        <FormError>{formError}</FormError>
        <TextField
          label="Current password"
          autoFocus
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          {...field('currentPassword')}
        />
        <TextField
          label="New password"
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          hint="At least 8 characters, with a letter and a number."
          {...field('newPassword')}
        />
        <Button title="Change password" onPress={onSubmit} loading={submitting} />
      </View>
    </Sheet>
  );
}

export function DeleteAccountSheet({ visible, onClose }) {
  const { forget } = useAuth();
  const [plan, setPlan] = useState(null);
  const { field, setValues, formError, submitting, submit } = useForm(deleteAccountSchema, {
    password: '',
  });

  useEffect(() => {
    if (!visible) return;
    setPlan(null);
    setValues({ password: '' });
    get('/me/deletion-plan')
      .then((d) => setPlan(d.workspaces))
      .catch(() => setPlan([]));
  }, [visible, setValues]);

  const onSubmit = submit(async (data) => {
    await post('/me/delete', data);
    onClose();
    await forget();
    Alert.alert('Account deleted', 'Your account and personal data were deleted.');
  });

  return (
    <Sheet visible={visible} onClose={onClose} title="Delete account">
      <View style={s.body}>
        <Text style={text.body}>
          Your profile, inbox and devices are removed for good. Comments and task history stay in
          shared workspaces as “Deleted user”.
        </Text>

        {plan === null ? (
          <ActivityIndicator color={colors.muted} style={{ alignSelf: 'flex-start' }} />
        ) : (
          plan.length > 0 && (
            <View style={s.plan}>
              {plan.map((item, i) => (
                <View key={item.workspace.id} style={[s.planRow, i > 0 && s.divider]}>
                  <Text style={[text.body, { flex: 1, fontWeight: '600' }]} numberOfLines={1}>
                    {item.workspace.name}
                  </Text>
                  {item.action === 'transfer' ? (
                    <View style={s.transfer}>
                      <ArrowRight size={14} color={colors.muted} />
                      <Text style={text.small} numberOfLines={1}>
                        {item.newOwner.name} takes over
                      </Text>
                    </View>
                  ) : (
                    <Text style={[text.small, { color: colors.red, fontWeight: '600' }]}>
                      Deleted
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )
        )}

        <FormError>{formError}</FormError>
        <TextField
          label="Your password"
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          {...field('password')}
        />
        <Button
          title="Delete my account"
          variant="danger"
          onPress={onSubmit}
          loading={submitting}
          disabled={plan === null}
        />
      </View>
    </Sheet>
  );
}

export function BlockedUsersSheet({ visible, onClose }) {
  const { data: blocks, isLoading } = useBlocks();
  const unblock = useUnblockUser();

  const confirmUnblock = (b) =>
    Alert.alert(`Unblock ${b.name}?`, 'You will see their comments again.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Unblock', onPress: () => unblock.mutate(b.id) },
    ]);

  return (
    <Sheet visible={visible} onClose={onClose} title="Blocked users">
      <View style={s.body}>
        <Text style={text.small}>
          You don't see comments from people you block, and you aren't notified about their
          comments or mentions.
        </Text>
        {isLoading ? (
          <ActivityIndicator color={colors.muted} style={{ alignSelf: 'flex-start' }} />
        ) : !blocks?.length ? (
          <Text style={text.body}>You haven't blocked anyone.</Text>
        ) : (
          <View style={s.plan}>
            {blocks.map((b, i) => (
              <View key={b.id} style={[s.planRow, i > 0 && s.divider]}>
                <Avatar user={b} size={30} ring={colors.card} />
                <Text style={[text.body, { flex: 1 }]} numberOfLines={1}>
                  {b.name}
                </Text>
                <Pressable onPress={() => confirmUnblock(b)} hitSlop={8}>
                  <Text style={{ color: colors.brandText, fontWeight: '600' }}>Unblock</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  body: { gap: 16, paddingBottom: 8 },
  plan: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  transfer: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '55%' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
