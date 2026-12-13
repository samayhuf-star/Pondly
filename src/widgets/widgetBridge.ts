import { Platform } from 'react-native';
import { WIDGETS_ENABLED } from '../config';
import { formatWidgetState, type HydrationWidgetState } from './widgetState';

export { formatWidgetState, type HydrationWidgetState };

type WidgetHandle = { updateSnapshot?: (props: HydrationWidgetState) => void };

function loadWidget(): WidgetHandle | null {
  if (Platform.OS === 'web' || !WIDGETS_ENABLED) return null;
  try {
    // Literal require so Metro bundles the widget. Missing native modules reject in Jest and on web.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const loaded = require('./HydrationWidget') as { default?: WidgetHandle };
    const widget = loaded.default;
    if (!widget || typeof widget.updateSnapshot !== 'function') return null;
    return widget;
  } catch {
    return null;
  }
}

/**
 * Pushes today's hydration snapshot to the Home Screen widget.
 * Returns false in Jest, on web, when widgets are switched off in config, and in any build where the
 * native widget API is missing.
 */
export function pushHydrationWidget(state: HydrationWidgetState): boolean {
  try {
    const widget = loadWidget();
    if (!widget?.updateSnapshot) return false;
    widget.updateSnapshot(state);
    return true;
  } catch {
    return false;
  }
}
