// apps/mobile/app/(app)/(tabs)/members.js
import { hasRole, inviteMemberSchema } from '@qup-space/shared';
import { Mail, MoreHorizontal } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { LargeHeader } from '../../../src/components/Header';
import { ReportSheet } from '../../../src/components/ReportSheet';
import {
  Avatar,
  Button,
  Chip,
  FormError,
  Loading,
  Sheet,
  TextField,
} from '../../../src/components/ui';
import { useAuth } from '../../../src/lib/auth';
import { confirmBlock, showActions } from '../../../src/lib/moderation';
import { useBlockUser, useBlocks, useInvite, useMembers } from '../../../src/lib/queries';
import { useForm } from '../../../src/lib/useForm';
import { useCurrentWorkspace } from '../../../src/lib/workspace';
import { colors, radius, text } from '../../../src/theme';

const ROLE_COLORS = {
  owner: [colors.brandSoft, colors.brandText],
  admin: ['rgba(167,139,250,0.16)', '#c4b5fd'],
  member: ['rgba(255,255,255,0.07)', colors.text2],
  guest: [colors.amberSoft, colors.amber],
};

function InviteSheet({ visible, onClose, workspaceId, isOwner }) {
  const invite = useInvite(workspaceId);
  const { field, values, setValues, formError, submitting, submit } = useForm(inviteMemberSchema, {
    email: '',
    role: 'member',
  });
  const onSubmit = submit(async (data) => {
    await invite.mutateAsync(data);
    Alert.alert('Invite sent', `We emailed ${data.email} a link to join.`);
    setValues({ email: '', role: data.role });
    onClose();
  });
  const roles = isOwner ? ['admin', 'member', 'guest'] : ['member', 'guest'];
  return (
    <Sheet visible={visible} onClose={onClose} title="Invite people">
      <View style={{ gap: 16, paddingBottom: 8 }}>
        <FormError>{formError}</FormError>
        <TextField
          label="Email"
          placeholder="colleague@company.com"
          autoCapitalize="none"
          keyboardType="email-address"
          autoFocus
          {...field('email')}
        />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {roles.map((r) => (
            <Chip
              key={r}
              label={r[0].toUpperCase() + r.slice(1)}
              active={values.role === r}
              onPress={() => setValues((v) => ({ ...v, role: r }))}
            />
          ))}
        </View>
        <Button title="Send invite" icon={Mail} onPress={onSubmit} loading={submitting} />
      </View>
    </Sheet>
  );
}

export default function Members() {
  const { user } = useAuth();
  const { workspaceId, workspace } = useCurrentWorkspace();
  const { data: members, isLoading, refetch, isRefetching } = useMembers(workspaceId);
  const [inviting, setInviting] = useState(false);
  const [reporting, setReporting] = useState(null);
  const block = useBlockUser();
  const { data: blocks = [] } = useBlocks();
  const blocked = new Set(blocks.map((b) => b.id));
  const memberOptions = (m) =>
    showActions(
      m.name,
      [
        ['Report', () => setReporting({ type: 'user', id: m.id, name: m.name })],
        blocked.has(m.id)
          ? null
          : [
              `Block ${m.name}`,
              () => confirmBlock(m.name, () => block.mutate(m.id)),
              { destructive: true },
            ],
      ].filter(Boolean),
    );
  const isAdmin = workspace ? hasRole(workspace.role, 'admin') : false;

  if (isLoading || !members) return <Loading />;

  return (
    <>
      <FlatList
        style={{ backgroundColor: colors.canvas }}
        data={members}
        keyExtractor={(m) => m.id}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.muted} />
        }
        ListHeaderComponent={
          <LargeHeader
            title="Team"
            subtitle={`${members.length} ${members.length === 1 ? 'person' : 'people'} in ${workspace?.name ?? ''}`}
            right={
              isAdmin && (
                <Button small title="Invite" icon={Mail} onPress={() => setInviting(true)} />
              )
            }
          />
        }
        contentContainerStyle={{ paddingBottom: 32 }}
        renderItem={({ item: m, index }) => {
          const [bg, fg] = ROLE_COLORS[m.role];
          return (
            <Pressable
              disabled={m.id === user.id}
              onPress={() => memberOptions(m)}
              style={[s.row, index === 0 && s.first, index === members.length - 1 && s.last]}
            >
              <Avatar user={m} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={[text.body, { fontWeight: '600' }]} numberOfLines={1}>
                  {m.name}
                  {m.id === user.id ? (
                    <Text style={{ color: colors.muted, fontWeight: '400' }}> (you)</Text>
                  ) : null}
                </Text>
                <Text style={text.small} numberOfLines={1}>
                  {m.email}
                </Text>
              </View>
              <Text style={[s.role, { backgroundColor: bg, color: fg }]}>{m.role}</Text>
              {m.id !== user.id && <MoreHorizontal size={18} color={colors.muted} />}
            </Pressable>
          );
        }}
      />
      <InviteSheet
        visible={inviting}
        onClose={() => setInviting(false)}
        workspaceId={workspaceId}
        isOwner={workspace?.role === 'owner'}
      />
      <ReportSheet target={reporting} workspaceId={workspaceId} onClose={() => setReporting(null)} />
    </>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  first: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  last: {
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    borderBottomWidth: 0,
  },
  role: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
    textTransform: 'capitalize',
  },
});
