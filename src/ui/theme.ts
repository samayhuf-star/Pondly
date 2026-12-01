import { useColorScheme } from 'react-native';

/**
 * Soft-aquatic tokens. Light keeps the original pond palette; dark uses the same
 * hues at a higher contrast so text stays readable on the night water.
 */
export const lightColors = {
  bg: '#F4FBF7',
  sky: '#E3F5EE',
  card: '#FFFFFF',
  ink: '#0F3D3E',
  sub: '#3F6465',
  blue: '#14635F',
  blueSoft: '#D5F3E8',
  water: '#3AADA0',
  gold: '#E6A817',
  mint: '#0F7A66',
  line: '#D3E8DF',
  apricot: '#C65A1E',
  onPrimary: '#FFFFFF',
  danger: '#9F1239',
  banner: '#FFE8B8',
  bannerInk: '#4A3B14',
  scrim: 'rgba(15, 61, 62, 0.45)',
};

export const darkColors: { [K in keyof typeof lightColors]: string } = {
  bg: '#0B1F22',
  sky: '#102A2E',
  card: '#163438',
  ink: '#F3FFFC',
  sub: '#C5E6E0',
  blue: '#8EE8DB',
  blueSoft: '#1A4A4E',
  water: '#3EBFB0',
  gold: '#FFD56A',
  mint: '#7EEDD4',
  line: '#2C5558',
  apricot: '#FFB27A',
  onPrimary: '#062220',
  danger: '#FFB4C4',
  banner: '#3D3116',
  bannerInk: '#FFE8B8',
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
