import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';
import { PROVIDER_GOOGLE } from 'react-native-maps';

/**
 * Google Maps en las dos plataformas. En iOS hacen falta dos cosas que solo
 * existen en un build propio: el SDK nativo, que `app.config.ts` agrega cuando
 * hay `EXPO_PUBLIC_GOOGLE_MAPS_IOS_KEY`, y la key. Expo Go para iOS no lo trae,
 * asi que ahi (y sin key) se usa Apple Maps: pedir Google sin el SDK deja el
 * mapa vacio.
 */
function usesGoogleMaps(): boolean {
  if (Platform.OS === 'android') return true;
  if (Platform.OS !== 'ios') return false;
  return Boolean(process.env.EXPO_PUBLIC_GOOGLE_MAPS_IOS_KEY) && !isRunningInExpoGo();
}

/** `provider` de todos los `MapView` de la app; `undefined` es el de la plataforma (Apple Maps). */
export const MAP_PROVIDER = usesGoogleMaps() ? PROVIDER_GOOGLE : undefined;
