import { MaterialIcons } from '@expo/vector-icons';
import { impactAsync, ImpactFeedbackStyle } from 'expo-haptics';
import { PropsWithChildren, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  PanResponder,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useSettingsContext } from './SettingsContext';
import { Text } from './Themed';

/** How far the row has to be pulled for the action to run on release. */
const TRIGGER_DISTANCE = 88;
/** Horizontal movement needed before the row takes the touch from the press and the list scroll. */
const ACTIVATION_DISTANCE = 10;
/** Past the trigger the row follows the finger at this rate, so it feels like it has reached its end. */
const OVERPULL_RATE = 0.2;
/** How far the row moves by itself to show that it can be pulled. */
const HINT_DISTANCE = 64;

interface SwipeActionProps extends PropsWithChildren {
  enabled?: boolean;
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  /** Background behind the row while it is pulled. */
  color: string;
  onAction: () => void;
  style?: StyleProp<ViewStyle>;
  /** Keeps nudging the row until it is touched, to show the gesture. */
  hint?: boolean;
}

/** Pull the row left and let go to run the action. The row always springs back; it never stays open. */
export function SwipeAction({
  enabled = true,
  icon,
  label,
  color,
  onAction,
  style,
  hint = false,
  children,
}: SwipeActionProps) {
  const { getHapticsEnabled } = useSettingsContext();
  const translateX = useRef(new Animated.Value(0)).current;
  const armedRef = useRef(false);
  const [armed, setArmedState] = useState(false);

  // The responder is created once, so it reads the current props from a ref.
  const latest = useRef({ enabled, onAction, getHapticsEnabled });
  latest.current = { enabled, onAction, getHapticsEnabled };

  const setArmed = (value: boolean) => {
    if (armedRef.current === value) return;
    armedRef.current = value;
    setArmedState(value);
    if (value && latest.current.getHapticsEnabled()) void impactAsync(ImpactFeedbackStyle.Medium);
  };

  const settle = () => {
    armedRef.current = false;
    Animated.spring(translateX, { toValue: 0, useNativeDriver: true, bounciness: 0, speed: 20 }).start(() =>
      setArmedState(armedRef.current)
    );
  };

  const hintAnimation = useRef<Animated.CompositeAnimation | null>(null);
  useEffect(() => {
    if (!hint) return;
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (cancelled || reduceMotion) return;
      const slide = (toValue: number, duration: number) =>
        Animated.timing(translateX, { toValue, duration, useNativeDriver: true });
      hintAnimation.current = Animated.loop(
        Animated.sequence([
          Animated.delay(900),
          slide(-HINT_DISTANCE, 450),
          Animated.delay(400),
          slide(0, 350),
          Animated.delay(900),
        ])
      );
      hintAnimation.current.start();
    });
    return () => {
      cancelled = true;
      hintAnimation.current?.stop();
      hintAnimation.current = null;
    };
  }, [hint, translateX]);

  const responder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        latest.current.enabled && dx < -ACTIVATION_DISTANCE && Math.abs(dx) > Math.abs(dy) * 2,
      onPanResponderGrant: () => hintAnimation.current?.stop(),
      onPanResponderMove: (_, { dx }) => {
        const pull = Math.max(0, -dx - ACTIVATION_DISTANCE);
        const overpull = Math.max(0, pull - TRIGGER_DISTANCE);
        translateX.setValue(-(Math.min(pull, TRIGGER_DISTANCE) + overpull * OVERPULL_RATE));
        setArmed(pull >= TRIGGER_DISTANCE);
      },
      onPanResponderRelease: () => {
        if (armedRef.current) latest.current.onAction();
        settle();
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderTerminate: settle,
    })
  ).current;

  return (
    <View style={[styles.container, style]} {...responder.panHandlers}>
      {enabled && (
        <Animated.View
          accessibilityElementsHidden
          importantForAccessibility='no-hide-descendants'
          style={[
            styles.action,
            {
              backgroundColor: color,
              opacity: translateX.interpolate({ inputRange: [-24, 0], outputRange: [1, 0], extrapolate: 'clamp' }),
            },
          ]}
        >
          <View style={[styles.actionContent, !armed && styles.notArmed]}>
            <MaterialIcons name={icon} size={22} color='white' />
            <Text style={styles.actionText}>{label}</Text>
          </View>
        </Animated.View>
      )}
      <Animated.View style={{ transform: [{ translateX }] }}>{children}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  action: {
    ...StyleSheet.absoluteFill,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  actionContent: {
    width: TRIGGER_DISTANCE,
    alignItems: 'center',
  },
  notArmed: {
    opacity: 0.6,
  },
  actionText: {
    color: 'white',
    fontSize: 12,
    fontFamily: 'OpenSansBold',
  },
});
