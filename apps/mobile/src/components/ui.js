// apps/mobile/src/components/ui.js
// Small component kit for the mobile app, in the night style of the landing page.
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
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { initials } from '../lib/format';
import { colors, inputProps, radius, shadow, space, text } from '../theme';

// ---------------------------------------------------------------- brand

export function LogoMark({ size = 32 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Defs>
        <LinearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7d70ff" />
          <Stop offset="1" stopColor="#5a4be8" />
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
        stroke={colors.onBrand}
        strokeWidth="2.4"
      />
      <Path
        d="M19.5 19.5 23.5 23.5"
        stroke={colors.onBrand}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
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
  primary: {
    container: {
      backgroundColor: colors.brand,
      shadowColor: colors.brand,
      shadowOpacity: 0.5,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
      elevation: 6,
    },
    text: { color: colors.onBrand },
  },
  secondary: {
    container: {
      backgroundColor: 'rgba(255,255,255,0.05)',
      borderWidth: 1,
      borderColor: colors.borderStrong,
    },
    text: { color: colors.text },
  },
  ghost: { container: { backgroundColor: 'transparent' }, text: { color: colors.brandText } },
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
        {...inputProps}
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
      <Text style={{ color: '#fecaca', fontSize: 14, lineHeight: 20 }}>{children}</Text>
    </View>
  );
}

export function Chip({ label, active, onPress, color, icon }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && { backgroundColor: colors.brand, borderColor: colors.brand }]}
    >
      {color && <View style={[styles.dot, { backgroundColor: color }]} />}
      {icon}
      <Text style={[styles.chipText, active && { color: colors.onBrand }]}>{label}</Text>
    </Pressable>
  );
}

/** iOS-style segmented control: [{ id, label }] */
export function Segmented({ options, value, onChange }) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.segmentText, active && { color: colors.text }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------- people

// [background, initials] pairs that read well on the night surfaces.
const avatarPalette = [
  ['#3a3290', '#d4cfff'],
  ['#10405e', '#9ddcff'],
  ['#0f4a45', '#8ff0dc'],
  ['#5a3d0e', '#ffd08a'],
  ['#5c1f33', '#ffb3c2'],
  ['#47277a', '#dac8ff'],
  ['#14472f', '#94efb9'],
];

function avatarColours(seed = '') {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return avatarPalette[h % avatarPalette.length];
}

/** `ring` should match the surface behind the avatar so stacks look cut out. */
export function Avatar({ user, size = 32, online, ring = colors.card }) {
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
          borderColor: ring,
        }}
      >
        <Text style={{ color: fg, fontWeight: '700', fontSize: size * 0.36 }}>
          {initials(user?.name)}
        </Text>
      </View>
      {online && <View style={[styles.online, { borderColor: ring }]} />}
    </View>
  );
}

export function AvatarStack({ users = [], size = 24, max = 3, ring }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {users.slice(0, max).map((u, i) => (
        <View key={u.id} style={{ marginLeft: i ? -6 : 0 }}>
          <Avatar user={u} size={size} ring={ring} />
        </View>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------- tasks

const PRIORITY = {
  urgent: { color: '#f87171', bars: 4, label: 'Urgent' },
  high: { color: '#fb923c', bars: 3, label: 'High' },
  medium: { color: '#fbbf24', bars: 2, label: 'Medium' },
  low: { color: '#38bdf8', bars: 1, label: 'Low' },
  none: { color: colors.track, bars: 0, label: 'No priority' },
};
export const priorityLabel = (p) => PRIORITY[p]?.label ?? p;

export function PriorityIcon({ priority = 'none', size = 16 }) {
  const meta = PRIORITY[priority] ?? PRIORITY.none;
  if (priority === 'urgent') {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16">
        <Rect x="1" y="1" width="14" height="14" rx="3.5" fill={meta.color} />
        <Rect x="7.1" y="4" width="1.8" height="5" rx="0.9" fill={colors.canvas} />
        <Circle cx="8" cy="11.5" r="1" fill={colors.canvas} />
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
          fill={i < meta.bars ? meta.color : colors.track}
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
          <Icon size={22} color={colors.brandText} />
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
      <ActivityIndicator color={colors.brandText} />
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

/**
 * Soft iris glow behind a screen, like the landing page hero. Purely decorative:
 * position it absolutely and it ignores touches.
 */
export function Glow({ size = 520, style, opacity = 0.55 }) {
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#4c3fd6" stopOpacity={opacity} />
            <Stop offset="1" stopColor="#4c3fd6" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill="url(#glow)" />
      </Svg>
    </View>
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
  label: { fontSize: 14, fontWeight: '600', color: colors.text2 },
  input: {
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.raised,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
  },
  inputMultiline: { height: undefined, minHeight: 110, paddingTop: 12, textAlignVertical: 'top' },
  error: { color: colors.red, fontSize: 13 },
  formError: {
    backgroundColor: colors.redSoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.3)',
    padding: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipText: { fontSize: 14, fontWeight: '500', color: colors.text2 },
  segmented: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segment: { flex: 1, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentActive: {
    backgroundColor: colors.raised,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  segmentText: { fontSize: 14, fontWeight: '600', color: colors.muted },
  dot: { width: 8, height: 8, borderRadius: 4 },
  online: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.green,
    borderWidth: 2,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
  empty: {
    alignItems: 'center',
    padding: 32,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    backgroundColor: 'rgba(255,255,255,0.02)',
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
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.border,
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
    backgroundColor: colors.track,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
});
