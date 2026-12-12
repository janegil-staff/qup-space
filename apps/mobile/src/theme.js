// apps/mobile/src/theme.js
// Same palette as the web app.
import { Platform } from 'react-native';

export const mono = Platform.select({ ios: 'Menlo', default: 'monospace' });
export const colors = {
  brand: '#4f46e5',
  brandDark: '#4338ca',
  brandSoft: '#eef2ff',
  ink: '#0b0d12',
  ink800: '#1a1e27',
  ink400: '#8a91a0',
  canvas: '#f6f7f9',
  card: '#ffffff',
  border: '#e2e8f0',
  text: '#0f172a',
  text2: '#475569',
  muted: '#94a3b8',
  red: '#dc2626',
  redSoft: '#fef2f2',
  amber: '#d97706',
  amberSoft: '#fffbeb',
  green: '#16a34a',
  greenSoft: '#f0fdf4',
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, full: 999 };

export const space = (n) => n * 4;

export const shadow = {
  shadowColor: '#101828',
  shadowOpacity: 0.06,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
};

export const text = {
  title: { fontSize: 26, fontWeight: '700', color: colors.text, letterSpacing: -0.4 },
  h2: { fontSize: 17, fontWeight: '600', color: colors.text },
  body: { fontSize: 15, color: colors.text },
  small: { fontSize: 13, color: colors.text2 },
  tiny: { fontSize: 11, color: colors.muted },
  mono: { fontSize: 11, color: colors.muted, fontFamily: mono },
};
