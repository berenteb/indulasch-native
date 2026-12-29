import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useThemeColor } from './Themed';

interface ContentProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Solid on purpose: Liquid Glass is for controls floating above content, and turns gray on a plain background. */
export function Content({ style, children }: ContentProps) {
  const backgroundColor = useThemeColor({}, 'contentBackground');
  return <View style={[styles.container, { backgroundColor }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  container: {
    margin: 10,
    padding: 10,
    borderRadius: 16,
    gap: 20,
  },
});
