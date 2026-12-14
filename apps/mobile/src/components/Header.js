// apps/mobile/src/components/Header.js
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, text } from '../theme';

/** Large-title header used at the top of tab screens. */
export function LargeHeader({ title, subtitle, right }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.large, { paddingTop: insets.top + 12 }]}>
      <View style={{ flex: 1 }}>
        {subtitle && (
          <Text style={[text.small, { marginBottom: 4 }]} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
        <Text style={text.title}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

/** Compact header with a back button for pushed screens. */
export function BackHeader({ title, subtitle, right, color }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.back, { paddingTop: insets.top + 6 }]}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        hitSlop={12}
        style={s.backBtn}
      >
        <ChevronLeft size={26} color={colors.text} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {color && (
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} />
          )}
          <Text style={[text.h2, { fontSize: 18 }]} numberOfLines={1}>
            {title}
          </Text>
        </View>
        {subtitle}
      </View>
      {right}
    </View>
  );
}

const s = StyleSheet.create({
  large: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: 'transparent',
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingBottom: 10,
    backgroundColor: colors.canvas,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  backBtn: { padding: 2 },
});
