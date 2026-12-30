import { PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';

import { SwipeAction } from '../SwipeAction';
import { useThemeColor } from '../Themed';

interface SwipeToPinProps extends PropsWithChildren {
  enabled: boolean;
  pinned: boolean;
  onToggle: () => void;
  /** Keeps nudging the row until it is touched, to show the gesture. */
  hint?: boolean;
}

/** Pull the row left and let go to pin or unpin it. */
export function SwipeToPin({ enabled, pinned, onToggle, hint, children }: SwipeToPinProps) {
  const theme = useThemeColor({}, 'theme');
  const gray = useThemeColor({}, 'secondaryText');

  return (
    <SwipeAction
      enabled={enabled}
      icon='push-pin'
      label={pinned ? 'Leállítás' : 'Követés'}
      color={pinned ? gray : theme}
      onAction={onToggle}
      hint={hint}
      style={styles.row}
    >
      {children}
    </SwipeAction>
  );
}

const styles = StyleSheet.create({
  row: {
    marginTop: 10,
  },
});
