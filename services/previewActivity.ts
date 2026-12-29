import type { LiveActivity, LiveActivityFactory } from 'expo-widgets';

import type { DepartureActivityProps } from '../widgets/DepartureActivity';

/**
 * In-memory stand-in for the Live Activity in Expo Go, which has no ExpoWidgets native module.
 * Pinning can be tried in a preview, but nothing shows up on the Lock Screen and pins are lost on restart.
 */
export function createPreviewActivityFactory() {
  let instances: LiveActivity<DepartureActivityProps>[] = [];

  const factory: Pick<LiveActivityFactory<DepartureActivityProps>, 'start' | 'getInstances'> = {
    start: () => {
      const id = `preview-${Date.now()}`;
      const activity = {
        getId: () => id,
        update: async () => {},
        end: async () => {
          instances = instances.filter((instance) => instance !== activity);
        },
      } as unknown as LiveActivity<DepartureActivityProps>;
      instances = [...instances, activity];
      return activity;
    },
    getInstances: () => instances,
  };
  return factory;
}
