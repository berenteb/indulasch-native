import { HStack, Overlay, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  fixedSize,
  font,
  foregroundStyle,
  frame,
  hidden,
  lineLimit,
  monospacedDigit,
  padding,
  shapes,
} from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';

/**
 * Everything the Live Activity renders. Props are JSON-serialized, so dates are epoch milliseconds
 * and times shown as text are formatted in the app.
 */
export type DepartureActivityProps = {
  routeText: string;
  /** `#RRGGBB` */
  routeColor: string;
  /** `#RRGGBB` */
  routeTextColor: string;
  /** BKK draws some routes (e.g. metro, HÉV) as a rounded box, the rest as a pill. */
  routeIsBox: boolean;
  headsign: string;
  stopName: string;
  /** Lower bound of the native countdown, epoch ms. Always <= departureAt. */
  timerStart: number;
  /** Predicted departure, epoch ms. */
  departureAt: number;
  /** Width placeholder for the timer, e.g. `00:00`, so it does not stretch across the island. */
  timerPlaceholder: string;
  /** Predicted departure as `HH:mm`. */
  departureTimeText: string;
  /** Last successful BKK refresh, epoch ms. */
  updatedAt: number;
  /** Last successful refresh as `HH:mm`. */
  updatedAtText: string;
  isDelayed: boolean;
};

// The 'widget' function is serialized and evaluated in the widget extension: it may only use its
// arguments, JS built-ins and @expo/ui components/modifiers. No module-scope references.
const DepartureActivity = (props: DepartureActivityProps, environment: LiveActivityEnvironment) => {
  'widget';
  const secondary = environment.colorScheme === 'dark' ? '#A1A1A6' : '#6C6C70';
  const timeColor = props.isDelayed ? '#FF453A' : '#30D158';
  const refreshAgeMs = Date.now() - props.updatedAt;
  const updatedColor = refreshAgeMs >= 3 * 60 * 1000 || environment.isStale ? '#FF9F0A' : secondary;

  const routeBadge = (size: 'small' | 'large') => (
    <Text
      modifiers={[
        font({ size: size === 'large' ? 18 : 14, weight: 'bold' }),
        foregroundStyle(props.routeTextColor),
        lineLimit(1),
        padding({ horizontal: size === 'large' ? 8 : 5, vertical: size === 'large' ? 3 : 1 }),
        frame({ minWidth: size === 'large' ? 44 : 26 }),
        background(
          props.routeColor,
          props.routeIsBox ? shapes.roundedRectangle({ cornerRadius: 5 }) : shapes.capsule()
        ),
      ]}
    >
      {props.routeText}
    </Text>
  );

  const countdown = (size: number) => (
    <Overlay modifiers={[monospacedDigit(), fixedSize({ horizontal: true, vertical: false })]}>
      <Text modifiers={[font({ size, weight: 'bold' }), hidden()]}>{props.timerPlaceholder}</Text>
      <Overlay.Content>
        <Text
          timerInterval={{ lower: new Date(props.timerStart), upper: new Date(props.departureAt) }}
          countsDown
          modifiers={[font({ size, weight: 'bold' }), foregroundStyle(timeColor)]}
        />
      </Overlay.Content>
    </Overlay>
  );

  return {
    banner: (
      <VStack alignment='leading' spacing={6} modifiers={[padding({ all: 14 })]}>
        <HStack spacing={10}>
          {routeBadge('large')}
          <VStack alignment='leading' spacing={2}>
            <Text modifiers={[font({ size: 16, weight: 'semibold' }), lineLimit(1)]}>{props.headsign}</Text>
            <Text modifiers={[font({ size: 13 }), foregroundStyle(secondary), lineLimit(1)]}>{props.stopName}</Text>
          </VStack>
          <Spacer />
          <VStack alignment='trailing' spacing={2}>
            {countdown(24)}
            <Text modifiers={[font({ size: 13 }), foregroundStyle(secondary)]}>{props.departureTimeText}</Text>
          </VStack>
        </HStack>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(updatedColor)]}>frissítve {props.updatedAtText}</Text>
      </VStack>
    ),
    compactLeading: routeBadge('small'),
    compactTrailing: countdown(15),
    minimal: (
      <Text
        modifiers={[
          font({ size: 11, weight: 'bold' }),
          foregroundStyle(props.routeTextColor),
          lineLimit(1),
          padding({ all: 3 }),
          background(props.routeColor, shapes.circle()),
        ]}
      >
        {props.routeText}
      </Text>
    ),
    expandedLeading: <VStack modifiers={[padding({ leading: 4, top: 4 })]}>{routeBadge('large')}</VStack>,
    expandedCenter: (
      <Text modifiers={[font({ size: 16, weight: 'semibold' }), lineLimit(1), padding({ top: 4 })]}>
        {props.headsign}
      </Text>
    ),
    expandedTrailing: <VStack modifiers={[padding({ trailing: 4, top: 4 })]}>{countdown(22)}</VStack>,
    expandedBottom: (
      <HStack modifiers={[padding({ horizontal: 4 })]}>
        <Text modifiers={[font({ size: 13 }), foregroundStyle(secondary), lineLimit(1)]}>{props.stopName}</Text>
        <Spacer />
        <Text modifiers={[font({ size: 13 }), foregroundStyle(secondary)]}>{props.departureTimeText} · </Text>
        <Text modifiers={[font({ size: 13 }), foregroundStyle(updatedColor)]}>frissítve {props.updatedAtText}</Text>
      </HStack>
    ),
  };
};

export default createLiveActivity<DepartureActivityProps>('DepartureActivity', DepartureActivity);
