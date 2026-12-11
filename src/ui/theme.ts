import { useColorScheme } from 'react-native';

/**
 * Pondly design tokens. Blush-to-lagoon background, white cards, one strong lagoon accent.
 * Pip supplies the pink, so the accent stays teal to keep contrast and calm.
 */
export const lightColors = {
  bg: '#FFF4F7',
  bgTop: '#FFEFF4',
  bgBottom: '#E6F6F5',
  sky: '#EAF8F8',
  card: '#FFFFFF',
  ink: '#1C2230',
  sub: '#5A6475',
  blue: '#0B6F6B',
  blueSoft: '#DDF2F0',
  water: '#4EC3D0',
  waterDeep: '#1E9BB0',
  gold: '#B7800A',
  mint: '#0B6F6B',
  line: '#EEE3E8',
  apricot: '#C45C3A',
  pink: '#F48FB1',
  pinkSoft: '#FFE3EC',
  onPrimary: '#FFFFFF',
  danger: '#C21F4A',
  banner: '#FFE8F0',
  bannerInk: '#6B2940',
  scrim: 'rgba(28, 34, 48, 0.45)',
  shadow: '#4A2335',
};

export const darkColors: { [K in keyof typeof lightColors]: string } = {
  bg: '#12161E',
  bgTop: '#1A1620',
  bgBottom: '#0E2026',
  sky: '#14262C',
  card: '#1D2430',
  ink: '#F5F7FB',
  sub: '#B4BECC',
  blue: '#6FDCD3',
  blueSoft: '#173A3C',
  water: '#2E9DB0',
  waterDeep: '#1B6E82',
  gold: '#FFD56A',
  mint: '#7EEDD4',
  line: '#2C3442',
  apricot: '#FFB27A',
  pink: '#F48FB1',
  pinkSoft: '#3A2430',
  onPrimary: '#06201F',
  danger: '#FF9FB6',
  banner: '#3A2430',
  bannerInk: '#FFE8F0',
  scrim: 'rgba(0, 0, 0, 0.55)',
  shadow: '#000000',
};

export type ThemeColors = typeof lightColors;
export type ColorSchemeName = 'light' | 'dark';

/** 8pt grid. */
export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 40, screen: 20 } as const;

/** iOS-style type scale, system font. */
export const type = {
  largeTitle: { fontSize: 34, fontWeight: '700' as const, letterSpacing: 0.2 },
  title: { fontSize: 28, fontWeight: '700' as const },
  title2: { fontSize: 22, fontWeight: '600' as const },
  headline: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 17, fontWeight: '400' as const },
  callout: { fontSize: 16, fontWeight: '400' as const },
  subhead: { fontSize: 15, fontWeight: '400' as const },
  caption: { fontSize: 13, fontWeight: '500' as const },
};

export const radius = { card: 20, large: 28, pill: 999 } as const;

export function cardShadow(colors: ThemeColors) {
  return {
    shadowColor: colors.shadow,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  } as const;
}

/** Light palette. Kept so non-UI callers can still read the original tokens. */
export const C = lightColors;

export function useTheme(): { scheme: ColorSchemeName; colors: ThemeColors } {
  const scheme: ColorSchemeName = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { scheme, colors: scheme === 'dark' ? darkColors : lightColors };
}

function channel(hex: string, index: number): number {
  const s = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG contrast ratio for two #RRGGBB colors. */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
  const left = lum(a);
  const right = lum(b);
  const [hi, lo] = left > right ? [left, right] : [right, left];
  return (hi + 0.05) / (lo + 0.05);
}
