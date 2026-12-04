import { router } from 'expo-router';
import { useState } from 'react';

import { logoutAction } from '@/core/actions/logout.action';
import { revokePushDeviceAction } from '@/core/actions/revoke-push-device.action';
import { pushDeviceStorage } from '@/infrastructure/storage/push-device-storage';
import { refreshTokenStorage } from '@/infrastructure/storage/refresh-token-storage';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { usePushNotificationsStore } from '@/presentation/store/usePushNotificationsStore';
import { useTripStore } from '@/presentation/store/useTripStore';

/**
 * Cierra la sesion: revoca el dispositivo de notificaciones y el refresh token
 * en el backend, y limpia el dispositivo aunque algo de eso falle.
 */
export function useLogout() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const clearSession = useAuthStore((state) => state.clearSession);
  const resetTrip = useTripStore((state) => state.resetTrip);
  const resetNotifications = usePushNotificationsStore((state) => state.reset);

  const logout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      const pushDeviceId = await pushDeviceStorage.get();
      if (pushDeviceId) {
        try {
          await revokePushDeviceAction(pushDeviceId);
          await pushDeviceStorage.clear();
        } catch {
          // La revocacion de la sesion sigue siendo prioritaria.
        }
      }

      const refreshToken = await refreshTokenStorage.get();
      if (refreshToken) {
        await logoutAction(refreshToken);
      }
    } catch {
      // Un fallo remoto nunca deja abierta la sesion en este dispositivo.
    } finally {
      try {
        await clearSession();
      } catch {
        // El store limpia la memoria en su finally, incluso si SecureStore falla.
      } finally {
        resetTrip();
        resetNotifications();
        router.replace('/login');
      }
    }
  };

  return { logout, isLoggingOut };
}
