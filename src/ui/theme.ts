import { useColorScheme } from 'react-native';

/**
 * Lagoon + blush tokens. Soft pink surfaces with lagoon-aqua actions —
 * distinct from the teal soft-aquatic build 16 look, matched to Pip.
 */
export const lightColors = {
  bg: '#FFF5F8',
  sky: '#E6F7F4',
  card: '#FFFFFF',
  ink: '#1A2430',
  sub: '#4E5F6D',
  blue: '#0A6B64',
  blueSoft: '#FFE0EB',
  water: '#5BBFCB',
  gold: '#C9920A',
  mint: '#0F7A6E',
  line: '#F0D6DE',
  apricot: '#C45C3A',
  onPrimary: '#FFFFFF',
  danger: '#B42345',
  banner: '#FFE8F0',
  bannerInk: '#6B2940',
  scrim: 'rgba(26, 36, 48, 0.45)',
};

export const darkColors: { [K in keyof typeof lightColors]: string } = {
  bg: '#12181F',
  sky: '#1A242C',
  card: '#1E2832',
  ink: '#F7FBFF',
  sub: '#B8C8D4',
  blue: '#7EE0D6',
  blueSoft: '#3A2A34',
  water: '#4AAFBC',
  gold: '#FFD56A',
  mint: '#7EEDD4',
  line: '#3A4552',
  apricot: '#FFB27A',
  onPrimary: '#0A1A1A',
  danger: '#FFB4C4',
  banner: '#3A2430',
  bannerInk: '#FFE8F0',
  scrim: 'rgba(0, 0, 0, 0.55)',
};

export type ThemeColors = typeof lightColors;
export type ColorSchemeName = 'light' | 'dark';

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
