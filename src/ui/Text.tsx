import React from 'react';
import { Text as RNText, TextProps, StyleSheet } from 'react-native';
import { fonts } from './theme';

/** Nunito display text. Falls back gracefully before fonts load. */
export function Text({ style, ...props }: TextProps) {
  return <RNText maxFontSizeMultiplier={1.6} {...props} style={[styles.base, style]} />;
}

const styles = StyleSheet.create({
  base: { fontFamily: fonts.regular },
});
