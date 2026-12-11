import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'drop' | 'chart' | 'pip' | 'gear' | 'bell' | 'sun' | 'lock' | 'chevron' | 'doc' | 'shield'
  | 'mail' | 'trash' | 'flame' | 'check' | 'plus' | 'crown' | 'close' | 'restore' | 'target'
  | 'dumbbell' | 'clock' | 'sparkle' | 'gift' | 'undo';

/** Small line icons drawn on a 24pt grid. */
export function Icon({ name, size = 22, color, strokeWidth = 2 }: { name: IconName; size?: number; color: string; strokeWidth?: number }) {
  const p = { stroke: color, strokeWidth, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'drop' && <Path {...p} d="M12 3.5c3.2 4 6 7.2 6 10.5a6 6 0 0 1-12 0c0-3.3 2.8-6.5 6-10.5z" />}
      {name === 'chart' && <><Path {...p} d="M5 19V11" /><Path {...p} d="M12 19V5" /><Path {...p} d="M19 19v-6" /></>}
      {name === 'pip' && <><Path {...p} d="M4 13c0-4 3.6-7 8-7s8 3 8 7-3.6 6-8 6-8-2-8-6z" /><Path {...p} d="M4.5 10 2 8M4 13H1.5M19.5 10 22 8M20 13h2.5" /><Circle cx="9.5" cy="12" r="1" fill={color} /><Circle cx="14.5" cy="12" r="1" fill={color} /></>}
      {name === 'gear' && <><Circle {...p} cx="12" cy="12" r="3" /><Path {...p} d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4 5.3 5.3" /></>}
      {name === 'bell' && <><Path {...p} d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" /><Path {...p} d="M10 20.5a2 2 0 0 0 4 0" /></>}
      {name === 'sun' && <><Circle {...p} cx="12" cy="12" r="4" /><Path {...p} d="M12 2.5v2M12 19.5v2M21.5 12h-2M4.5 12h-2M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4M18.7 18.7l-1.4-1.4M6.7 6.7 5.3 5.3" /></>}
      {name === 'lock' && <><Rect {...p} x="5" y="10.5" width="14" height="10" rx="2.5" /><Path {...p} d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>}
      {name === 'chevron' && <Path {...p} d="M9 5l7 7-7 7" />}
      {name === 'doc' && <><Path {...p} d="M7 3h7l4 4v14H7z" /><Path {...p} d="M10 12h5M10 16h5" /></>}
      {name === 'shield' && <Path {...p} d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />}
      {name === 'mail' && <><Rect {...p} x="3.5" y="6" width="17" height="12" rx="2.5" /><Path {...p} d="M4 7l8 6 8-6" /></>}
      {name === 'trash' && <><Path {...p} d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" /></>}
      {name === 'flame' && <Path {...p} d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.4 2.6-5 3.4-8.4 2.4 1.4 3 3.6 2.9 5.2 1-.6 1.6-1.8 1.7-3 1.9 1.6 4 3.6 4 6.4 0 3-2.4 5.4-6 5.4z" />}
      {name === 'check' && <Path {...p} d="M5 12.5l4.5 4.5L19 7.5" />}
      {name === 'plus' && <Path {...p} d="M12 5v14M5 12h14" />}
      {name === 'crown' && <Path {...p} d="M4 17.5 3 7.5l5 4 4-6 4 6 5-4-1 10z" />}
      {name === 'close' && <Path {...p} d="M6 6l12 12M18 6 6 18" />}
      {name === 'restore' && <><Path {...p} d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" /><Path {...p} d="M4.5 4.5v4h4" /></>}
      {name === 'target' && <><Circle {...p} cx="12" cy="12" r="8" /><Circle {...p} cx="12" cy="12" r="3.5" /></>}
      {name === 'dumbbell' && <Path {...p} d="M3 12h2M19 12h2M5 8.5v7M19 8.5v7M8 6.5v11M16 6.5v11M8 12h8" />}
      {name === 'clock' && <><Circle {...p} cx="12" cy="12" r="8.5" /><Path {...p} d="M12 7.5V12l3 2" /></>}
      {name === 'sparkle' && <Path {...p} d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />}
      {name === 'gift' && <><Rect {...p} x="4" y="9" width="16" height="11" rx="2" /><Path {...p} d="M3.5 9h17M12 9v11M12 9c-1.5-3-5-3-5-1s3 1 5 1zM12 9c1.5-3 5-3 5-1s-3 1-5 1z" /></>}
      {name === 'undo' && <><Path {...p} d="M9 7 4.5 11.5 9 16" /><Path {...p} d="M5 11.5h9a5 5 0 0 1 0 10h-2" /></>}
    </Svg>
  );
}
