import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { View, ViewProps } from './Themed';

/**
 * Pads top + horizontal edges. Horizontal insets matter on iPhone Duo, where iOS puts
 * the status/nav chrome in a vertical rail (~84pt) that would otherwise cover the
 * settings control. Bottom is left to screens that scroll, so content can sit above
 * the home indicator without double-padding fixed chrome.
 */
export function Screen({ style, ...props }: ViewProps) {
  const { top, left, right } = useSafeAreaInsets();

  return (
    <View
      style={[{ paddingTop: top, paddingLeft: left, paddingRight: right, width: '100%', flex: 1 }, style]}
      {...props}
    />
  );
}
