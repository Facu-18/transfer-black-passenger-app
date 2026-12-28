import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * `app.json` sigue siendo la fuente de la config estatica: este archivo solo
 * agrega lo que depende de una variable de entorno. `EXPO_PUBLIC_*` queda
 * escrita en el bundle (nada secreto): es la key de Maps SDK for Android,
 * restringida por paquete + SHA-1 en Google Cloud Console, no la key de
 * servidor que usa el backend para Places/Routes/Geocoding. En iOS es otra key
 * (Maps SDK for iOS, restringida por bundle id); sin ella el build de iOS sale
 * con Apple Maps (ver `presentation/utils/map-provider.ts`).
 */
const androidGoogleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY;
const iosGoogleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_IOS_KEY;

export default ({ config }: ConfigContext): ExpoConfig => ({
  // `config` ya es `app.json` leido: siempre trae los campos obligatorios
  // (`name`, `slug`), el tipo de `ConfigContext` solo los marca opcionales
  // porque tambien acepta un `app.config.ts` sin `app.json` de base.
  ...(config as ExpoConfig),
  plugins: [
    ...(config.plugins ?? []),
    // Agrega el SDK de Google Maps al build de iOS. Lleva tambien la key de
    // Android: sin ella, este plugin la borra del manifest.
    ...(iosGoogleMapsApiKey
      ? [
          ['react-native-maps', { iosGoogleMapsApiKey, androidGoogleMapsApiKey }] as [
            string,
            Record<string, string | undefined>,
          ],
        ]
      : []),
    // El plugin de Sentry agrega al build de Android la tarea que sube los
    // source maps, y esa tarea corta el build si no hay organizacion/proyecto.
    // Solo se suma cuando Sentry esta configurado (`SENTRY_ORG`/`SENTRY_PROJECT`
    // son de build, en EAS, no `EXPO_PUBLIC_*`). El SDK nativo se enlaza igual
    // por autolinking, asi que la app reporta errores aunque falte el plugin.
    ...(process.env.SENTRY_ORG && process.env.SENTRY_PROJECT
      ? [
          [
            '@sentry/react-native',
            { organization: process.env.SENTRY_ORG, project: process.env.SENTRY_PROJECT },
          ] as [string, Record<string, string>],
        ]
      : []),
  ],
  android: {
    ...config.android,
    // `google-services.json` (Firebase/push) esta en .gitignore y EAS Build solo
    // sube lo trackeado por git: en EAS llega como variable de tipo archivo
    // (`GOOGLE_SERVICES_JSON`, cuyo valor es la ruta del archivo en el builder).
    // En local se sigue usando el archivo de la raiz.
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? config.android?.googleServicesFile,
    config: {
      ...config.android?.config,
      googleMaps: {
        apiKey: androidGoogleMapsApiKey,
      },
    },
  },
});
