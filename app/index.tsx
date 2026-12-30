import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Field } from '../components/departures/Field';
import { ErrorMessage } from '../components/ErrorMessage';
import { useLiveActivity } from '../components/LiveActivityContext';
import { useLocationContext } from '../components/LocationContext';
import { Logo } from '../components/Logo';
import { PlaceBar } from '../components/PlaceBar';
import { usePlaces } from '../components/PlaceContext';
import { Screen } from '../components/Screen';
import { SettingsButton } from '../components/SettingsButton';
import { Text, useThemeColor, View } from '../components/Themed';
import { TitleBar } from '../components/TitleBar';
import { usePinIntro } from '../components/usePinIntro';
import { useDepartures } from '../network/useDepartures';

export default function Index() {
  const { ready, granted, servicesEnabled } = useLocationContext();
  const { selectedStop } = usePlaces();
  const backgroundColor = useThemeColor({}, 'homeBackground');
  const { bottom } = useSafeAreaInsets();
  const { data, isLoading, refetch, isError } = useDepartures();
  const { available } = useLiveActivity();
  // Waits for departures, so it neither covers the location prompt nor explains an empty list.
  usePinIntro(available && !!data?.departures.length);
  return (
    <Screen style={{ backgroundColor }}>
      <TitleBar>
        {/* Shrink before the settings control when Duo's rail leaves a narrow column. */}
        <Logo width={222} height={40} style={{ flexShrink: 1, maxWidth: '100%' }} />
        <SettingsButton />
      </TitleBar>
      <PlaceBar />
      <ScrollView refreshControl={<RefreshControl refreshing={isLoading} onRefresh={() => void refetch()} />}>
        <View
          style={[
            styles.content,
            {
              paddingBottom: bottom + 10,
            },
          ]}
        >
          {!selectedStop && ready && !granted && (
            <ErrorMessage
              message='Engedélyezned kell a helymeghatározást az eszköz beállításaiban!'
              iconName='location-off'
            />
          )}
          {!selectedStop && granted && !servicesEnabled && (
            <ErrorMessage message='Kapcsold be a helymeghatározást az eszközön!' iconName='location-off' />
          )}
          {isError && <ErrorMessage message='Nem sikerült lekérdezni az indulásokat.' iconName='error' />}
          {data?.departures.map((d) => (
            // Stable across refreshes, so a row keeps its departure while it is being swiped.
            <Field departure={d} key={`${d.tripId}-${d.stopId}-${d.scheduled}`} />
          ))}
          {data?.departures.length === 0 && (
            <Text style={{ textAlign: 'center', marginTop: 50 }}>
              {selectedStop ? 'Innen most nem indul járat.' : 'Nincsenek indulások a közelben.'}
            </Text>
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 10,
    backgroundColor: 'transparent',
  },
});
