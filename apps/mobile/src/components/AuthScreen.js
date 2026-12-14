// apps/mobile/src/components/AuthScreen.js
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, text } from '../theme';
import { Glow, LogoMark } from './ui';

/** Login, sign-up and reset: the landing page's night look with a big, tight headline. */
export function AuthScreen({ title, subtitle, children, footer }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Glow size={560} style={{ top: -260, right: -240 }} />
      <ScrollView
        contentContainerStyle={[
          s.container,
          { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.brand}>
          <LogoMark size={34} />
          <Text style={s.brandText}>
            Qup <Text style={{ color: colors.brandText }}>Space</Text>
          </Text>
        </View>
        <Text style={text.display}>{title}</Text>
        {subtitle && <Text style={s.subtitle}>{subtitle}</Text>}
        <View style={{ marginTop: 32, gap: 18 }}>{children}</View>
        {footer && <View style={{ marginTop: 32, alignItems: 'center' }}>{footer}</View>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { paddingHorizontal: 24, flexGrow: 1 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 56 },
  brandText: { fontSize: 19, fontWeight: '700', color: colors.text, letterSpacing: -0.3 },
  subtitle: { fontSize: 16, lineHeight: 23, color: colors.text2, marginTop: 10 },
});
