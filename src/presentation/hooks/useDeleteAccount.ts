import { router } from 'expo-router';
import { useState } from 'react';

import { deleteAccountAction } from '@/core/actions/delete-account.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import { pushDeviceStorage } from '@/infrastructure/storage/push-device-storage';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { usePushNotificationsStore } from '@/presentation/store/usePushNotificationsStore';
import { useTripStore } from '@/presentation/store/useTripStore';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import { appAlert } from '@/presentation/utils/app-alert';

/** Mensajes propios de este flujo; cualquier otro codigo cae al generico de `getApiErrorMessage`. */
const BUSINESS_ERROR_MESSAGES: Record<string, string> = {
  INVALID_PASSWORD: 'La contraseña ingresada no es correcta.',
  ACCOUNT_HAS_ACTIVE_TRIP: 'No podés eliminar tu cuenta con un viaje en curso. Esperá a que termine.',
  ACCOUNT_HAS_UPCOMING_RESERVATION:
    'Tenés una reserva próxima. Cancelala o esperá a que se complete para eliminar tu cuenta.',
};

/** Mensaje propio de la baja para ese error, o `null` si le corresponde el generico. */
export function deleteAccountErrorMessage(error: ApiRequestError): string | null {
  return BUSINESS_ERROR_MESSAGES[error.code] ?? null;
}

/**
 * Limpieza local despues de la baja. La cuenta ya se anonimizo y el backend ya
 * revoco la sesion y el dispositivo push: ningun fallo en esta parte puede hacer
 * parecer que la eliminacion fallo (la cuenta ya no existe del lado del servidor,
 * asi que no hay nada que repetir).
 */
export async function finishAccountDeletion(): Promise<void> {
  try {
    await pushDeviceStorage.clear();
  } catch {
    // Es solo un id local que ya no sirve: no revoca nada en el backend
    // (ya lo hizo la eliminacion), asi que no vale la pena reintentarlo.
  }

  try {
    await useAuthStore.getState().clearSession();
  } catch {
    // `clearSession` ya limpia la memoria en su propio finally.
  }

  useTripStore.getState().resetTrip();
  usePushNotificationsStore.getState().reset();

  appAlert(
    'Cuenta eliminada',
    'Eliminamos tu cuenta correctamente. Gracias por haber sido parte de Transfer Black.',
    [{ text: 'Entendido', onPress: () => router.replace('/login') }],
  );
}

/** Elimina (anonimiza) la cuenta del pasajero con su contraseña y cierra la sesion local. */
export function useDeleteAccount() {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submit = async (password: string) => {
    if (isDeleting || password.length === 0) return;

    setIsDeleting(true);
    setErrorMessage(null);

    try {
      await deleteAccountAction({ password });
    } catch (error: unknown) {
      setIsDeleting(false);

      const own = error instanceof ApiRequestError ? deleteAccountErrorMessage(error) : null;
      setErrorMessage(own ?? getApiErrorMessage(error, 'No pudimos eliminar tu cuenta. Intentá de nuevo.'));
      return;
    }

    await finishAccountDeletion();
    setIsDeleting(false);
  };

  return { submit, isDeleting, errorMessage };
}
