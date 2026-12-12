import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/** Catches render failures so a single bad screen does not take down the whole app. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (__DEV__) console.warn('Pondly render error', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <View style={{ flex: 1, backgroundColor: '#E4F3FF', alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 }}>
        <Text style={{ fontSize: 28, fontWeight: '800', color: '#0F3D3E', textAlign: 'center' }}>Something went wrong</Text>
        <Text style={{ fontSize: 16, fontWeight: '700', color: '#3F6465', textAlign: 'center' }}>
          Pondly hit an unexpected error. Try again, or reopen the app if this keeps happening.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try again"
          onPress={() => this.setState({ hasError: false })}
          style={{ minHeight: 48, paddingHorizontal: 22, borderRadius: 24, backgroundColor: '#1F7A78', alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ fontSize: 17, fontWeight: '800', color: '#FFFFFF' }}>Try again</Text>
        </Pressable>
      </View>
    );
  }
}
