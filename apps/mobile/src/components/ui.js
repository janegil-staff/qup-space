// apps/mobile/src/components/ui.js
// Small component kit for the mobile app, styled like the web app.
import { X } from 'lucide-react-native';
import { forwardRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { initials } from '../lib/format';
import { colors, radius, shadow, space, text } from '../theme';

// ---------------------------------------------------------------- brand

export function LogoMark({ size = 32 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Defs>
        <LinearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#6366f1" />
          <Stop offset="1" stopColor="#4338ca" />
        </LinearGradient>
      </Defs>
      <Rect width="32" height="32" rx="9" fill="url(#g)" />
      <Rect
        x="9"
        y="9"
        width="14"
        height="14"
        rx="3.5"
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
      />
      <Path d="M19.5 19.5 23.5 23.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </Svg>
  );
}

// ---------------------------------------------------------------- buttons & inputs

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  icon: Icon,
  style,
  small,
}) {
  const v = buttonVariants[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        v.container,
        (pressed || disabled) && { opacity: disabled ? 0.5 : 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.text.color} />
      ) : (
        <>
          {Icon && <Icon size={small ? 16 : 18} color={v.text.color} />}
          <Text style={[styles.buttonText, small && { fontSize: 14 }, v.text]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const buttonVariants = {
  primary: { container: { backgroundColor: colors.brand }, text: { color: '#fff' } },
  secondary: {
    container: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border },
    text: { color: colors.text },
  },
  ghost: { container: { backgroundColor: 'transparent' }, text: { color: colors.brand } },
  danger: { container: { backgroundColor: colors.redSoft }, text: { color: colors.red } },
};

export const TextField = forwardRef(function TextField(
  { label, error, hint, style, multiline, ...props },
  ref,
) {
  return (
    <View style={{ gap: 6 }}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        ref={ref}
        placeholderTextColor={colors.muted}
        multiline={multiline}
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          error && { borderColor: colors.red },
          style,
        ]}
        {...props}
      />
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={text.small}>{hint}</Text>
      ) : null}
    </View>
  );
});

export function FormError({ children }) {
  if (!children) return null;
  return (
    <View style={styles.formError}>
      <Text style={{ color: colors.red, fontSize: 14 }}>{children}</Text>
    </View>
  );
}

export function Chip({ label, active, onPress, color, icon }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        active && { backgroundColor: colors.ink800, borderColor: colors.ink800 },
      ]}
    >
      {color && <View style={[styles.dot, { backgroundColor: color }]} />}
      {icon}
      <Text style={[styles.chipText, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------- people

const avatarPalette = [
  ['#e0e7ff', '#4338ca'],
  ['#e0f2fe', '#0369a1'],
  ['#ccfbf1', '#0f766e'],
  ['#fef3c7', '#92400e'],
  ['#ffe4e6', '#be123c'],
  ['#ede9fe', '#6d28d9'],
  ['#d1fae5', '#047857'],
];

function avatarColours(seed = '') {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return avatarPalette[h % avatarPalette.length];
}

export function Avatar({ user, size = 32, online }) {
  const [bg, fg] = avatarColours(user?.id ?? user?.name);
  return (
    <View>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 2,
          borderColor: '#fff',
        }}
      >
        <Text style={{ color: fg, fontWeight: '700', fontSize: size * 0.36 }}>
          {initials(user?.name)}
        </Text>
      </View>
      {online && <View style={styles.online} />}
    </View>
  );
}

export function AvatarStack({ users = [], size = 24, max = 3 }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {users.slice(0, max).map((u, i) => (
        <View key={u.id} style={{ marginLeft: i ? -6 : 0 }}>
          <Avatar user={u} size={size} />
        </View>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------- tasks

const PRIORITY = {
  urgent: { color: '#dc2626', bars: 4, label: 'Urgent' },
  high: { color: '#f97316', bars: 3, label: 'High' },
  medium: { color: '#f59e0b', bars: 2, label: 'Medium' },
  low: { color: '#0ea5e9', bars: 1, label: 'Low' },
  none: { color: '#cbd5e1', bars: 0, label: 'No priority' },
};
export const priorityLabel = (p) => PRIORITY[p]?.label ?? p;

export function PriorityIcon({ priority = 'none', size = 16 }) {
  const meta = PRIORITY[priority] ?? PRIORITY.none;
  if (priority === 'urgent') {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16">
        <Rect x="1" y="1" width="14" height="14" rx="3.5" fill={meta.color} />
        <Rect x="7.1" y="4" width="1.8" height="5" rx="0.9" fill="#fff" />
        <Circle cx="8" cy="11.5" r="1" fill="#fff" />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      {[0, 1, 2].map((i) => (
        <Rect
          key={i}
          x={2 + i * 4.5}
          y={10 - i * 3.5}
          width="3"
          height={4 + i * 3.5}
          rx="1"
          fill={i < meta.bars ? meta.color : '#e2e8f0'}
        />
      ))}
    </Svg>
  );
}

// ---------------------------------------------------------------- layout

export function Card({ children, style, onPress, onLongPress }) {
  const Wrapper = onPress || onLongPress ? Pressable : View;
  return (
    <Wrapper
      onPress={onPress}
      onLongPress={onLongPress}
      style={(state) => [styles.card, state?.pressed && { opacity: 0.85 }, style]}
    >
      {children}
    </Wrapper>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <View style={styles.empty}>
      {Icon && (
        <View style={styles.emptyIcon}>
          <Icon size={22} color={colors.brand} />
        </View>
      )}
      <Text style={[text.h2, { textAlign: 'center' }]}>{title}</Text>
      {description && (
        <Text style={[text.small, { textAlign: 'center', marginTop: 4 }]}>{description}</Text>
      )}
      {action && <View style={{ marginTop: 16 }}>{action}</View>}
    </View>
  );
}

export function Loading() {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.canvas,
      }}
    >
      <ActivityIndicator color={colors.brand} />
    </View>
  );
}

/** Bottom sheet built on Modal. */
export function Sheet({ visible, onClose, title, children }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.grabber} />
          <View style={styles.sheetHeader}>
            <Text style={text.h2}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export const styles = StyleSheet.create({
  button: {
    height: 50,
    borderRadius: radius.md,
    paddingHorizontal: space(5),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonSmall: { height: 38, paddingHorizontal: space(3.5), borderRadius: radius.sm },
  buttonText: { fontSize: 16, fontWeight: '600' },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  input: {
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
  },
  inputMultiline: { height: undefined, minHeight: 110, paddingTop: 12, textAlignVertical: 'top' },
  error: { color: colors.red, fontSize: 13 },
  formError: { backgroundColor: colors.redSoft, borderRadius: radius.sm, padding: 12 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#fff',
  },
  chipText: { fontSize: 14, fontWeight: '500', color: colors.text2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  online: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#22c55e',
    borderWidth: 2,
    borderColor: '#fff',
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: '#eef0f3',
    ...shadow,
  },
  empty: {
    alignItems: 'center',
    padding: 32,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.35)' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 8,
    maxHeight: '85%',
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#e2e8f0',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
});
