import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

type LiveActivityStatusModule = {
  areActivitiesEnabled(): boolean;
};

const nativeModule =
  Platform.OS === 'ios' ? requireOptionalNativeModule<LiveActivityStatusModule>('LiveActivityStatus') : null;

/** Whether a Live Activity can be started right now. Always false outside iOS or without the native module. */
export function areActivitiesEnabled(): boolean {
  try {
    return nativeModule?.areActivitiesEnabled() ?? false;
  } catch {
    return false;
  }
}
