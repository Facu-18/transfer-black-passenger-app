import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useCurrentUser } from '@/presentation/hooks/useCurrentUser';
import { usePushNotificationRegistration } from '@/presentation/hooks/usePushNotificationRegistration';
import { useTripNotificationNavigation } from '@/presentation/hooks/useTripNotificationNavigation';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { colors } from '@/presentation/theme/colors';
import { hasVerifiedIdentity } from '@/presentation/utils/account-access';

/**
 * Zona privada: solo con sesion y el correo o el celular verificado (ver
 * `hasVerifiedIdentity`). Sin sesion vuelve al login; sin ninguno de los dos,
 * a la pantalla del PIN del correo. Los datos incompletos no se miran aca: solo
 * frenan un pedido de viaje, en esas rutas (`RequireCompleteProfile`).
 */
export default function AppLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const verified = useAuthStore((state) => hasVerifiedIdentity(state.user));
  const { user, isLoading } = useCurrentUser(isAuthenticated && verified);
  usePushNotificationRegistration(isAuthenticated && verified);
  // Solo con el perfil cargado: antes, la zona privada todavia puede redirigir al login.
  useTripNotificationNavigation(user !== null && !isLoading);

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  if (!verified) {
    return <Redirect href="/verify-email" />;
  }

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-obsidian">
        <ActivityIndicator color={colors.gold} />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.obsidian },
        // Empuje nativo (la pantalla anterior se corre un poco, como en iOS) y
        // volver deslizando desde el borde.
        animation: 'ios_from_right',
        gestureEnabled: true,
      }}
    >
      <Stack.Screen name="(tabs)" />
      {/* "Mi cuenta" → "Eliminar mi cuenta": explica las consecuencias y pide la contraseña. */}
      <Stack.Screen name="delete-account" />
      {/* Desde "Mi cuenta": notificaciones, legales, eliminar la cuenta y cerrar sesion. */}
      <Stack.Screen name="settings" />
      {/* Beneficios: detalle de una promocion y el cupon emitido (codigo + QR). */}
      <Stack.Screen name="benefits/[promotionId]" />
      <Stack.Screen name="voucher/[voucherId]" />
      {/* Desde "Mi cuenta": el PIN de abordaje fijo de la cuenta. */}
      <Stack.Screen name="boarding-pin" />
      {/* Desde "Mi cuenta": preferencias que el chofer ve en cada viaje. */}
      <Stack.Screen name="trip-preferences" />
      <Stack.Screen name="transfer-black-empresas" />
      {/* Desde "Otros" de Servicios: telefonos de emergencia y contacto de Transfer Black. */}
      <Stack.Screen name="emergencies" />
      <Stack.Screen name="search" />
      {/* "Elegir en el mapa" desde la busqueda: el destino se fija moviendo el mapa. */}
      <Stack.Screen name="search-map" />
      <Stack.Screen name="guest" />
      <Stack.Screen name="pricing" />
      {/* Reservar un viaje para mas adelante: la agencia lo confirma por WhatsApp. */}
      <Stack.Screen name="reserve" />
      {/* Sin gesto de volver: mientras el viaje sigue, la pantalla no se abandona. */}
      <Stack.Screen name="trip/[tripId]" options={{ gestureEnabled: false, animation: 'fade' }} />
      {/* Chat del viaje con el chofer asignado. */}
      <Stack.Screen name="chat/[tripId]" />
      {/* Se llega con replace desde el seguimiento; salir es calificar u omitir. */}
      <Stack.Screen name="receipt/[tripId]" options={{ gestureEnabled: false, animation: 'fade' }} />
      {/* Detalle de un viaje ya terminado, desde el historial. */}
      <Stack.Screen name="trips/[tripId]" />
    </Stack>
  );
}
