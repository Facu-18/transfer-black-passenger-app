import '../../global.css';

import { useFonts } from 'expo-font';
import { LucideProvider } from 'lucide-react-native';
import * as Notifications from 'expo-notifications';
import { router, Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { captureRenderError, initSentry, wrapWithSentry } from '@/core/monitoring/sentry';
import { ensureDefaultNotificationChannel } from '@/core/notifications/notification-channel';
import { AppDialogHost } from '@/presentation/components/AppDialogHost';
import { AppIntro } from '@/presentation/components/AppIntro';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { RouteErrorFallback } from '@/presentation/components/RouteErrorFallback';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
// Ajustes de accesibilidad para la barra de Liquid Glass de iOS (en Android no hace nada).
import { GlassExperienceProvider } from '@/presentation/components/glass/GlassExperience';
import { useSessionRestore } from '@/presentation/hooks/useSessionRestore';
import { colors } from '@/presentation/theme/colors';

// En scope global: dentro del componente llegaria tarde y el splash ya se habria ocultado.
void SplashScreen.preventAutoHideAsync();

/** Trazo de los iconos de linea del Figma (`icon/*`): mas fino que el 2 por defecto de lucide. */
const ICON_STROKE_WIDTH = 1.5;

// Tambien en scope global, antes de cualquier render: sin DSN (o en
// desarrollo sin pedirlo a mano) queda desactivado y estas llamadas no hacen nada.
initSentry();

// Sin esperar sesion: un push puede llegar antes de iniciar sesion y Android
// necesita el canal creado para mostrarlo (ver notification-channel.ts).
void ensureDefaultNotificationChannel();

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    // La push silenciosa del seguimiento (Live Update de Android) no tiene
    // texto: la procesa la tarea en segundo plano y no se muestra.
    const silent = notification.request.content.data?.type === 'live_update';
    return {
      shouldPlaySound: !silent,
      shouldSetBadge: false,
      shouldShowBanner: !silent,
      shouldShowList: !silent,
    };
  },
});

function RootLayout() {
  // Las claves son los nombres de familia que usa `fontFamily` en tailwind.config.js.
  const [fontsLoaded, fontError] = useFonts({
    DMSans_400Regular: require('../../assets/fonts/DMSans_400Regular.ttf'),
    DMSans_500Medium: require('../../assets/fonts/DMSans_500Medium.ttf'),
    DMSans_600SemiBold: require('../../assets/fonts/DMSans_600SemiBold.ttf'),
    DMSans_700Bold: require('../../assets/fonts/DMSans_700Bold.ttf'),
    Syne_700Bold: require('../../assets/fonts/Syne_700Bold.ttf'),
  });
  const { status: restoreStatus, retry: retryRestore } = useSessionRestore();

  // Si las fuentes fallan la app sigue con la tipografia del sistema en vez de quedar en el splash.
  const fontsReady = fontsLoaded || fontError !== null;
  const ready = fontsReady && restoreStatus !== 'restoring';

  useEffect(() => {
    if (ready) {
      SplashScreen.hide();
    }
  }, [ready]);

  // La animacion de apertura tapa la app ya montada y se quita sola al terminar.
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);
  const intro = introDone ? null : <AppIntro onFinish={finishIntro} />;

  if (!ready) {
    return null;
  }

  // Hay una sesion para renovar pero no hubo red: no se cierra la sesion, se
  // ofrece reintentar en vez de entrar sin saber si sigue siendo valida.
  if (restoreStatus === 'retry') {
    return (
      <GlassExperienceProvider>
      <LucideProvider strokeWidth={ICON_STROKE_WIDTH}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View className="flex-1 justify-center bg-obsidian px-5">
          <GlassSurface className="gap-4 rounded-3xl p-6">
          <Typography variant="h2" className="text-center">
            No pudimos restaurar tu sesión
          </Typography>
          <Typography tone="secondary" className="text-center">
            Revisá tu conexión e intentá de nuevo.
          </Typography>
          <VIPButton title="Reintentar" onPress={() => void retryRestore()} />
          </GlassSurface>
        </View>
        {intro}
        <StatusBar style="light" />
      </GestureHandlerRootView>
      </LucideProvider>
      </GlassExperienceProvider>
    );
  }

  return (
    <GlassExperienceProvider>
    <LucideProvider strokeWidth={ICON_STROKE_WIDTH}>
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.obsidian },
          animation: 'fade',
        }}
      />
      {/* Dialogos de `appAlert` (reemplazo con estilo de `Alert.alert`). */}
      <AppDialogHost />
      {intro}
      <StatusBar style="light" />
    </GestureHandlerRootView>
    </LucideProvider>
    </GlassExperienceProvider>
  );
}

// Captura errores de render que se escapan del arbol de React y suma
// contexto de navegacion a cada reporte.
export default wrapWithSentry(RootLayout);

/**
 * Red final: si una pantalla no tiene su propio `ErrorBoundary` (ver
 * `src/app/(app)/trip/[tripId].tsx`), un error de render que llegue hasta
 * acá sin esto tira abajo toda la app en un build de release.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error('Error de render en la raiz de la app:', error);
    captureRenderError(error);
  }, [error]);

  return <RouteErrorFallback onRetry={() => void retry()} onGoHome={() => router.replace('/home')} />;
}
