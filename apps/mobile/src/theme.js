// apps/mobile/src/theme.js
// The "night" palette of the landing page: deep indigo instead of black, iris as the accent.
import { Platform } from 'react-native';

export const mono = Platform.select({ ios: 'Menlo', default: 'monospace' });
export const colors = {
  // accent
  brand: '#6d5efc', // iris: buttons, active states
  brandDark: '#5a4be8',
  brandText: '#9d93ff', // iris-soft: links and icons on dark surfaces (readable contrast)
  brandSoft: 'rgba(109,94,252,0.16)',
  onBrand: '#ffffff',

  // surfaces, darkest first
  ink: '#08061a', // behind everything (tab bar, status bar area)
  canvas: '#0d0b1f', // night-950: screen background
  card: '#17143a', // night-900: cards, rows, sheets
  raised: '#221e4d', // night-800: inputs, bubbles, pressed rows
  unread: '#1f1a52', // inbox rows you haven't read
  track: '#2f2a63', // night-700: progress tracks, empty priority bars
  border: 'rgba(255,255,255,0.09)',
  borderStrong: 'rgba(255,255,255,0.16)',
  overlay: 'rgba(4,3,14,0.66)',

  // text
  text: '#f4f3ff', // paper
  text2: '#b9b4e6', // haze
  muted: '#8a84bd', // haze-dim

  // status
  red: '#f87171',
  redSoft: 'rgba(248,113,113,0.14)',
  amber: '#ffb547', // signal
  amberSoft: 'rgba(255,181,71,0.14)',
  green: '#4ade80',
  greenSoft: 'rgba(74,222,128,0.14)',
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, full: 999 };

export const space = (n) => n * 4;

// Shadows barely show on dark backgrounds; a soft black one still lifts cards off the canvas.
export const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.35,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
};

export const text = {
  display: {
    fontSize: 40,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -1.4,
    lineHeight: 42,
  },
  title: { fontSize: 30, fontWeight: '800', color: colors.text, letterSpacing: -0.9 },
  h2: { fontSize: 17, fontWeight: '600', color: colors.text },
  body: { fontSize: 15, color: colors.text },
  small: { fontSize: 13, color: colors.text2 },
  tiny: { fontSize: 11, color: colors.muted },
  mono: { fontSize: 11, color: colors.muted, fontFamily: mono },
  overline: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
};

// Shared props so every text field gets the dark keyboard and matching caret.
export const inputProps = {
  keyboardAppearance: 'dark',
  selectionColor: colors.brandText,
  placeholderTextColor: colors.muted,
};
