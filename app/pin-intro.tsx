import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { DepartureRow } from '../components/departures/DepartureRow';
import { LockScreenPreview } from '../components/departures/LockScreenPreview';
import { SwipeToPin } from '../components/departures/SwipeToPin';
import { Text, useThemeColor } from '../components/Themed';
import { markPinIntroSeen } from '../components/usePinIntro';
import { Departure, VehicleIcons } from '../types/departures.type';

const SAMPLE: Departure = {
  type: 'TRAM',
  style: {
    color: 'FFD800',
    icon: { type: 'BOX', text: '6', textColor: '000000' },
    vehicleIcon: { name: VehicleIcons.TRAM },
  },
  headsign: 'Széll Kálmán tér M',
  scheduled: 0,
  predicted: 0,
  alert: undefined,
  isDelayed: false,
  departureText: '4 perc',
  tripId: 'sample',
  stopId: 'sample',
  stopName: 'Blaha Lujza tér M',
};

const POINTS: { icon: keyof typeof MaterialIcons.glyphMap; title: string; text: string }[] = [
  {
    icon: 'lock-clock',
    title: 'Nem kell megnyitnod az appot',
    text: 'A zárolási képernyőn és a Dynamic Islanden is látod, mennyi időd van még.',
  },
  {
    icon: 'notifications-active',
    title: 'Szólunk, mielőtt indul',
    text: 'Egy perccel indulás előtt értesítést kapsz, ha engedélyezed.',
  },
  {
    icon: 'update',
    title: 'Követi a változásokat',
    text: 'Ha módosul az indulási idő, a visszaszámlálás is igazodik, amint megnyitod az appot.',
  },
];

/** Shown once before the first use of swipe to pin, and from the settings. The sample row never starts a real activity. */
export default function PinIntro() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const backgroundColor = useThemeColor({}, 'screenBackground');
  const secondaryText = useThemeColor({}, 'secondaryText');
  const tint = useThemeColor({}, 'tint');
  const [pinned, setPinned] = useState(false);
  const [tried, setTried] = useState(false);

  // Covers the button and swiping the sheet down.
  useEffect(() => () => void markPinIntroSeen(), []);

  const toggle = () => {
    setPinned((value) => !value);
    setTried(true);
  };

  let hint = 'Próbáld ki: húzd balra ezt a sort';
  if (tried) hint = pinned ? 'Ez az! Ugyanígy tudod leállítani is.' : 'Leállítva. Húzd balra újra a követéshez.';

  return (
    <View style={[styles.screen, { backgroundColor }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole='header'>
          Kövesd a járatod
        </Text>
        <Text>Húzz balra egy indulást a listában, és a visszaszámlálás kikerül a zárolási képernyőre.</Text>

        <View style={styles.demo}>
          <Text style={[styles.hint, { color: tint }]} accessibilityLiveRegion='polite'>
            {hint}
          </Text>
          <SwipeToPin enabled pinned={pinned} onToggle={toggle} hint={!tried}>
            <View
              accessible
              accessibilityLabel={`Minta: ${SAMPLE.style.icon.text}, ${SAMPLE.headsign}, ${SAMPLE.departureText}`}
              accessibilityState={{ selected: pinned }}
              accessibilityActions={[{ name: 'togglePin', label: pinned ? 'Követés leállítása' : 'Követés' }]}
              onAccessibilityAction={toggle}
            >
              <DepartureRow departure={SAMPLE} pinned={pinned} />
            </View>
          </SwipeToPin>
          <Text style={[styles.caption, { color: secondaryText }]}>A zárolási képernyőn</Text>
          <LockScreenPreview departure={SAMPLE} active={pinned} />
        </View>

        {POINTS.map(({ icon, title, text }) => (
          <View key={title} style={styles.point} accessible>
            <MaterialIcons name={icon} size={26} color={tint} />
            <View style={styles.pointTexts}>
              <Text style={styles.pointTitle}>{title}</Text>
              <Text style={{ color: secondaryText }}>{text}</Text>
            </View>
          </View>
        ))}
        <Text style={[styles.caption, { color: secondaryText }]}>Egyszerre egy járatot követhetsz.</Text>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: bottom + 10 }]}>
        <Button onPress={() => router.back()}>Értem</Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 32,
    gap: 18,
  },
  title: {
    fontFamily: 'OpenSansBold',
    fontSize: 28,
  },
  demo: {
    marginVertical: 6,
  },
  hint: {
    fontFamily: 'OpenSansBold',
  },
  caption: {
    fontSize: 13,
    marginTop: 14,
    marginBottom: 6,
  },
  point: {
    flexDirection: 'row',
    gap: 14,
  },
  pointTexts: {
    flex: 1,
  },
  pointTitle: {
    fontFamily: 'OpenSansBold',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
});
