// apps/mobile/src/components/Header.js
import { router } from 'expo-router';
import { ChevronLeft, Search } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, text } from '../theme';

/** Round search button that opens the search screen. */
export function SearchButton() {
  return (
    <Pressable
      onPress={() => router.push('/search')}
      hitSlop={8}
      accessibilityLabel="Search"
      style={({ pressed }) => [s.searchBtn, pressed && { opacity: 0.7 }]}
    >
      <Search size={18} color={colors.text2} />
    </Pressable>
  );
}

/** Large-title header used at the top of tab screens, with search on the right. */
export function LargeHeader({ title, subtitle, right, search = true }) {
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
      <View style={s.actions}>
        {search && <SearchButton />}
        {right}
      </View>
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
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 2 },
  searchBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
