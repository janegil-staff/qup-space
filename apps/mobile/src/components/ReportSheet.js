// apps/mobile/src/components/ReportSheet.js
// Pick a reason and report a comment or a person. `target` is { type, id, name? } or null.
import { REPORT_REASONS } from '@qup-space/shared';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useReport } from '../lib/queries';
import { colors, radius, text } from '../theme';
import { Sheet } from './ui';

export function ReportSheet({ target, workspaceId, onClose }) {
  const report = useReport(workspaceId);
  const [sending, setSending] = useState(null);

  const send = async (reason) => {
    setSending(reason);
    try {
      await report.mutateAsync({ targetType: target.type, targetId: target.id, reason });
      onClose();
      Alert.alert(
        'Thanks for reporting',
        'We review every report within 24 hours. You can also block this person so you no longer see their comments.',
      );
    } catch {
      // useReport already shows the error.
    } finally {
      setSending(null);
    }
  };

  const title = target?.type === 'user' ? `Report ${target.name}` : 'Report comment';
  return (
    <Sheet visible={Boolean(target)} onClose={onClose} title={title}>
      <View style={{ gap: 12, paddingBottom: 8 }}>
        <Text style={text.small}>Why are you reporting this? The person is not told who reported it.</Text>
        <View style={s.list}>
          {Object.entries(REPORT_REASONS).map(([key, label], i) => (
            <Pressable
              key={key}
              disabled={Boolean(sending)}
              onPress={() => send(key)}
              style={({ pressed }) => [s.row, i > 0 && s.divider, pressed && { opacity: 0.7 }]}
            >
              <Text style={[text.body, { flex: 1 }]}>{label}</Text>
              {sending === key ? (
                <ActivityIndicator color={colors.muted} />
              ) : (
                <ChevronRight size={18} color={colors.muted} />
              )}
            </Pressable>
          ))}
        </View>
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  list: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
