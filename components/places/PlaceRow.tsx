import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { RouteStyle } from '../../types/bkk.type';
import { Text, useThemeColor } from '../Themed';

const MAX_LINES = 6;

interface PlaceRowProps {
  icon: keyof typeof MaterialIcons.glyphMap;
  name: string;
  lines?: RouteStyle[];
  /** Short text at the end of the row, such as the distance. */
  detail?: string;
  selected?: boolean;
  onPress: () => void;
  saved?: boolean;
  /** Offers saving and removal to screen readers, which cannot swipe the row. */
  onToggleSaved?: () => void;
}

export function PlaceRow({
  icon,
  name,
  lines = [],
  detail,
  selected = false,
  onPress,
  saved = false,
  onToggleSaved,
}: PlaceRowProps) {
  const backgroundColor = useThemeColor({}, 'sheetContentBackground');
  const secondaryText = useThemeColor({}, 'secondaryText');
  const tint = useThemeColor({}, 'tint');
  const shownLines = lines.slice(0, MAX_LINES);
  const hiddenCount = lines.length - shownLines.length;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor }, pressed && styles.pressed]}
      accessibilityRole='button'
      accessibilityLabel={[
        name,
        saved && 'mentett',
        detail,
        lines.length > 0 && `járatok: ${lines.map((l) => l.icon.text).join(', ')}`,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityState={{ selected }}
      accessibilityActions={onToggleSaved ? [{ name: 'toggleSaved', label: saved ? 'Törlés' : 'Mentés' }] : undefined}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === 'toggleSaved') onToggleSaved?.();
      }}
    >
      <MaterialIcons name={icon} size={22} color={tint} />
      <View style={styles.texts}>
        <Text style={selected && styles.selectedName}>{name}</Text>
        {shownLines.length > 0 && (
          <View style={styles.lines}>
            {shownLines.map(({ color, icon }) => (
              <View key={icon.text + color} style={[styles.line, { backgroundColor: '#' + color }]}>
                <Text style={[styles.lineText, { color: '#' + icon.textColor }]}>{icon.text}</Text>
              </View>
            ))}
            {hiddenCount > 0 && <Text style={[styles.lineText, { color: secondaryText }]}>+{hiddenCount}</Text>}
          </View>
        )}
      </View>
      {!!detail && <Text style={[styles.detail, { color: secondaryText }]}>{detail}</Text>}
      {selected && <MaterialIcons name='check' size={22} color={tint} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pressed: {
    opacity: 0.7,
  },
  texts: {
    flex: 1,
    gap: 4,
  },
  selectedName: {
    fontFamily: 'OpenSansBold',
  },
  lines: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 4,
  },
  line: {
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  lineText: {
    fontSize: 12,
  },
  detail: {
    fontSize: 13,
  },
});
