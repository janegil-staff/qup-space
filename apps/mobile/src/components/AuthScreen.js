// apps/mobile/src/components/AuthScreen.js
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, text } from '../theme';
import { LogoMark } from './ui';

export function AuthScreen({ title, subtitle, children, footer }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#fff' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          s.container,
          { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.brand}>
          <LogoMark size={36} />
          <Text style={s.brandText}>
            Qup <Text style={{ color: colors.brand }}>Space</Text>
          </Text>
        </View>
        <Text style={text.title}>{title}</Text>
        {subtitle && <Text style={[text.small, { fontSize: 15, marginTop: 6 }]}>{subtitle}</Text>}
        <View style={{ marginTop: 28, gap: 16 }}>{children}</View>
        {footer && <View style={{ marginTop: 28, alignItems: 'center' }}>{footer}</View>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { paddingHorizontal: 24, flexGrow: 1 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 40 },
  brandText: { fontSize: 19, fontWeight: '700', color: colors.text, letterSpacing: -0.3 },
});
