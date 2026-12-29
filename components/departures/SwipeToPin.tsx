import { MaterialIcons } from '@expo/vector-icons';
import { impactAsync, ImpactFeedbackStyle } from 'expo-haptics';
import { PropsWithChildren, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, PanResponder, StyleSheet, View } from 'react-native';

import { useSettingsContext } from '../SettingsContext';
import { Text, useThemeColor } from '../Themed';

/** How far the row has to be pulled for the action to run on release. */
const TRIGGER_DISTANCE = 88;
/** Horizontal movement needed before the row takes the touch from the press and the list scroll. */
const ACTIVATION_DISTANCE = 10;
/** Past the trigger the row follows the finger at this rate, so it feels like it has reached its end. */
const OVERPULL_RATE = 0.2;
/** How far the row moves by itself to show that it can be pulled. */
const HINT_DISTANCE = 64;

interface SwipeToPinProps extends PropsWithChildren {
  enabled: boolean;
  pinned: boolean;
  onToggle: () => void;
  /** Keeps nudging the row until it is touched, to show the gesture. */
  hint?: boolean;
}

/** Pull the row left and let go to pin or unpin it. The row always springs back; it never stays open. */
export function SwipeToPin({ enabled, pinned, onToggle, hint = false, children }: SwipeToPinProps) {
  const { getHapticsEnabled } = useSettingsContext();
  const theme = useThemeColor({}, 'theme');
  const gray = useThemeColor({}, 'secondaryText');
  const translateX = useRef(new Animated.Value(0)).current;
  const armedRef = useRef(false);
  const [armed, setArmedState] = useState(false);

  // The responder is created once, so it reads the current props from a ref.
  const latest = useRef({ enabled, onToggle, getHapticsEnabled });
  latest.current = { enabled, onToggle, getHapticsEnabled };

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
        if (armedRef.current) latest.current.onToggle();
        settle();
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderTerminate: settle,
    })
  ).current;

  return (
    <View style={styles.container} {...responder.panHandlers}>
      {enabled && (
        <Animated.View
          accessibilityElementsHidden
          importantForAccessibility='no-hide-descendants'
          style={[
            styles.action,
            {
              backgroundColor: pinned ? gray : theme,
              opacity: translateX.interpolate({ inputRange: [-24, 0], outputRange: [1, 0], extrapolate: 'clamp' }),
            },
          ]}
        >
          <View style={[styles.actionContent, !armed && styles.notArmed]}>
            <MaterialIcons name='push-pin' size={22} color='white' />
            <Text style={styles.actionText}>{pinned ? 'Leállítás' : 'Követés'}</Text>
          </View>
        </Animated.View>
      )}
      <Animated.View style={{ transform: [{ translateX }] }}>{children}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 10,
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
