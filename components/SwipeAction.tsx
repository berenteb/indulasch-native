import { MaterialIcons } from '@expo/vector-icons';
import { impactAsync, ImpactFeedbackStyle } from 'expo-haptics';
import { ComponentRef, PropsWithChildren, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useSettingsContext } from './SettingsContext';
import { Text } from './Themed';

/** How far the row can be pulled. */
const ACTION_WIDTH = 88;
/** How far the row has to be pulled for the action to run on release. */
const TRIGGER_DISTANCE = 56;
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

/**
 * Pull the row left and let go to run the action. The row always slides back; it never stays open.
 *
 * The row is a native horizontal scroll view, because a JS gesture is cancelled as soon as the list or the sheet
 * around it starts to scroll. This way the platform picks one direction and keeps it until the finger is lifted.
 */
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
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const hintX = useRef(new Animated.Value(0)).current;
  const pull = useRef(Animated.add(scrollX, hintX)).current;
  const hintOffset = useRef(Animated.multiply(hintX, -1)).current;
  const dragging = useRef(false);
  const armedRef = useRef(false);
  const [armed, setArmed] = useState(false);
  const [width, setWidth] = useState(0);

  const onScroll = Animated.event<NativeScrollEvent>([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
    useNativeDriver: true,
    listener: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      const value = nativeEvent.contentOffset.x >= TRIGGER_DISTANCE;
      if (armedRef.current === value) return;
      armedRef.current = value;
      setArmed(value);
      if (value && dragging.current && getHapticsEnabled()) void impactAsync(ImpactFeedbackStyle.Medium);
    },
  });

  const close = () => scrollRef.current?.scrollTo({ x: 0, animated: true });

  const hintAnimation = useRef<Animated.CompositeAnimation | null>(null);
  const stopHint = () => {
    hintAnimation.current?.stop();
    hintAnimation.current = null;
    Animated.timing(hintX, { toValue: 0, duration: 100, useNativeDriver: true }).start();
  };

  useEffect(() => {
    if (!hint) return;
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (cancelled || reduceMotion) return;
      const slide = (toValue: number, duration: number) =>
        Animated.timing(hintX, { toValue, duration, useNativeDriver: true });
      hintAnimation.current = Animated.loop(
        Animated.sequence([
          Animated.delay(900),
          slide(HINT_DISTANCE, 450),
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
  }, [hint, hintX]);

  return (
    <View style={[styles.container, style]} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      {enabled && (
        <Animated.View
          accessibilityElementsHidden
          importantForAccessibility='no-hide-descendants'
          style={[
            styles.action,
            {
              backgroundColor: color,
              opacity: pull.interpolate({ inputRange: [0, 24], outputRange: [0, 1], extrapolate: 'clamp' }),
            },
          ]}
        >
          <View style={[styles.actionContent, !armed && styles.notArmed]}>
            <MaterialIcons name={icon} size={22} color='white' />
            <Text style={styles.actionText}>{label}</Text>
          </View>
        </Animated.View>
      )}
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        scrollEnabled={enabled}
        bounces={false}
        overScrollMode='never'
        decelerationRate={0}
        showsHorizontalScrollIndicator={false}
        // Otherwise tapping the iOS status bar no longer scrolls the list around the rows to the top.
        scrollsToTop={false}
        keyboardShouldPersistTaps='handled'
        scrollEventThrottle={16}
        onScroll={onScroll}
        onScrollBeginDrag={() => {
          dragging.current = true;
          stopHint();
        }}
        onScrollEndDrag={({ nativeEvent }) => {
          dragging.current = false;
          close();
          if (nativeEvent.contentOffset.x >= TRIGGER_DISTANCE) onAction();
        }}
        onMomentumScrollEnd={({ nativeEvent }) => {
          if (!dragging.current && nativeEvent.contentOffset.x > 0) close();
        }}
        contentContainerStyle={width > 0 ? { width: width + ACTION_WIDTH } : styles.unmeasured}
      >
        <Animated.View style={[width > 0 ? { width } : styles.unmeasured, { transform: [{ translateX: hintOffset }] }]}>
          {children}
        </Animated.View>
      </Animated.ScrollView>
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
    width: ACTION_WIDTH,
    alignItems: 'center',
  },
  unmeasured: {
    width: '100%',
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
