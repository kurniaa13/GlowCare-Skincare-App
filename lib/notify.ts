import { Alert, Platform } from 'react-native';

// Alert.alert dari React Native tidak muncul di web, jadi di web dipakai window.alert.
export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n\n${message}` : title);
  } else {
    Alert.alert(title, message);
  }
}
