import { router } from 'expo-router';

import { useAccountSuspendedStore } from '@/presentation/store/useAccountSuspendedStore';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { appAlert } from '@/presentation/utils/app-alert';

/**
 * El access token se renueva solo (ver `session-refresh.ts`). Un 401 que llega
 * hasta aca significa que tampoco se pudo renovar: el refresh token vencio o
 * fue revocado, y hay que iniciar sesion de nuevo.
 */
export function handleExpiredSession(message = 'Inicia sesión de nuevo para continuar.'): void {
  // La renovacion fallo porque la cuenta fue suspendida: la sesion ya se cerro
  // y la pantalla "Cuenta suspendida" lo explica; no se suma este aviso.
  if (useAccountSuspendedStore.getState().suspended) return;

  appAlert('Tu sesión expiró', message, [
    {
      text: 'Iniciar sesión',
      onPress: () => {
        void useAuthStore.getState().clearSession();
        router.replace('/login');
      },
    },
  ]);
}
