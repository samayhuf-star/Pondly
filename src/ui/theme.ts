import { useColorScheme } from 'react-native';

/**
 * Pondly v3 tokens — cute & playful, Finch/Duolingo-grade polish.
 * Soft pastel aqua/pink family, one strong lagoon accent, Nunito display type.
 */
export const lightColors = {
  bg: '#FFF6F9',
  bgTop: '#FFEAF2',
  bgBottom: '#DFF7F4',
  sky: '#EAF9F8',
  card: '#FFFFFF',
  ink: '#1B2430',
  sub: '#5B6678',
  blue: '#0B6F6B',
  blueSoft: '#D7F3EF',
  water: '#5AD0DC',
  waterDeep: '#1E9BB0',
  gold: '#C48912',
  mint: '#0B6F6B',
  line: '#F0E4EA',
  apricot: '#E07A4A',
  pink: '#FF8FB4',
  pinkSoft: '#FFE3EC',
  onPrimary: '#FFFFFF',
  danger: '#C21F4A',
  banner: '#FFE8F0',
  bannerInk: '#6B2940',
  scrim: 'rgba(27, 36, 48, 0.45)',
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

/** Rounded display scale (Nunito). */
export const fonts = {
  regular: 'Nunito_400Regular',
  medium: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extra: 'Nunito_800ExtraBold',
} as const;

export const type = {
  largeTitle: { fontSize: 34, fontFamily: fonts.extra, letterSpacing: -0.4 },
  title: { fontSize: 28, fontFamily: fonts.extra, letterSpacing: -0.3 },
  title2: { fontSize: 22, fontFamily: fonts.bold },
  headline: { fontSize: 17, fontFamily: fonts.bold },
  body: { fontSize: 17, fontFamily: fonts.regular },
  callout: { fontSize: 16, fontFamily: fonts.medium },
  subhead: { fontSize: 15, fontFamily: fonts.medium },
  caption: { fontSize: 13, fontFamily: fonts.bold },
};

export const radius = { card: 24, large: 32, pill: 999 } as const;

export function cardShadow(colors: ThemeColors) {
  return {
    shadowColor: colors.shadow,
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  };
}

export function useTheme(): { colors: ThemeColors; scheme: ColorSchemeName } {
  const scheme = (useColorScheme() === 'dark' ? 'dark' : 'light') as ColorSchemeName;
  return { colors: scheme === 'dark' ? darkColors : lightColors, scheme };
}

/** Relative luminance contrast (WCAG). */
export function contrastRatio(fg: string, bg: string): number {
  const L = (hex: string) => {
    const n = hex.replace('#', '');
    const full = n.length === 3 ? n.split('').map((c) => c + c).join('') : n;
    const rgb = [0, 2, 4].map((i) => {
      const v = parseInt(full.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const a = L(fg);
  const b = L(bg);
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  return (hi + 0.05) / (lo + 0.05);
}

/** @deprecated alias kept for older imports */
export const C = lightColors;
