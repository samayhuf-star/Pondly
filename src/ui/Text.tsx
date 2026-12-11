import React from 'react';
import { Text as RNText, TextProps } from 'react-native';

/** System font (SF Pro on iOS). Kept as a wrapper so every screen shares one text entry point. */
export function Text(props: TextProps) {
  return <RNText maxFontSizeMultiplier={1.6} {...props} />;
}
