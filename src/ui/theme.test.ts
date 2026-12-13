import { contrastRatio, darkColors, lightColors } from './theme';

const TEXT = 4.5;

describe('lagoon blush theme', () => {
  it('keeps light text readable on the surfaces it sits on', () => {
    expect(contrastRatio(lightColors.ink, lightColors.bg)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(lightColors.sub, lightColors.bg)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(lightColors.ink, lightColors.card)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(lightColors.sub, lightColors.card)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(lightColors.onPrimary, lightColors.blue)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(lightColors.blue, lightColors.blueSoft)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(lightColors.blue, lightColors.bg)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(lightColors.mint, lightColors.card)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(lightColors.bannerInk, lightColors.banner)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(lightColors.ink, lightColors.banner)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(lightColors.danger, lightColors.card)).toBeGreaterThanOrEqual(TEXT);
  });

  it('keeps dark text readable on the night pond', () => {
    expect(contrastRatio(darkColors.ink, darkColors.bg)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(darkColors.sub, darkColors.bg)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(darkColors.ink, darkColors.card)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(darkColors.sub, darkColors.card)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(darkColors.onPrimary, darkColors.blue)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(darkColors.blue, darkColors.blueSoft)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(darkColors.blue, darkColors.bg)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(darkColors.mint, darkColors.card)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(darkColors.bannerInk, darkColors.banner)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(darkColors.ink, darkColors.banner)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(darkColors.danger, darkColors.card)).toBeGreaterThanOrEqual(TEXT);
  });

  it('uses the same token names in both schemes', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
  });
});
