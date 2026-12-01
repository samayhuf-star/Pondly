import { Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

type HydrationWidgetProps = {
  ml: number;
  goalMl: number;
  percent: number;
  streak: number;
};

const INITIAL: HydrationWidgetProps = { ml: 0, goalMl: 2000, percent: 0, streak: 0 };

const HydrationWidgetView = (props: HydrationWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const dark = environment.colorScheme === 'dark';
  const ink = dark ? '#F3FFFC' : '#0F3D3E';
  const sub = dark ? '#C5E6E0' : '#3F6465';
  const bg = dark ? '#0B1F22' : '#E3F5EE';
  const accent = dark ? '#8EE8DB' : '#14635F';
  const compact = environment.widgetFamily === 'systemSmall';
  return (
    <VStack alignment="leading" spacing={compact ? 2 : 6} modifiers={[containerBackground(bg, 'widget'), padding({ all: compact ? 10 : 14 })]}>
      <Text modifiers={[font({ weight: 'bold', size: compact ? 12 : 14 }), foregroundStyle(accent)]}>Pondly</Text>
      <Text modifiers={[font({ weight: 'bold', design: 'rounded', size: compact ? 26 : 34 }), foregroundStyle(ink)]}>{`${props.ml} ml`}</Text>
      <Text modifiers={[font({ weight: 'semibold', size: compact ? 13 : 16 }), foregroundStyle(sub)]}>{`${props.percent}%`}</Text>
      <Text modifiers={[font({ weight: 'bold', size: compact ? 13 : 16 }), foregroundStyle(ink)]}>{`${props.streak} day streak`}</Text>
    </VStack>
  );
};

const HydrationWidget = createWidget<HydrationWidgetProps>('HydrationWidget', HydrationWidgetView, INITIAL);

export default HydrationWidget;
