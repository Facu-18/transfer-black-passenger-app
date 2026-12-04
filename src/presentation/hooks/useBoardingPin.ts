import { useState } from 'react';

import { updateCurrentUserAction } from '@/core/actions/update-current-user.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import { handleExpiredSession } from '@/presentation/utils/expired-session';

/**
 * PIN de abordaje fijo de la cuenta. Activado, cada viaje lo exige y es siempre
 * el mismo: el backend lo genera la primera vez y no cambia mas, aunque se
 * desactive y se vuelva a activar.
 */
export function useBoardingPin() {
  const enabled = useAuthStore((state) => state.user?.boardingPinEnabled ?? false);
  const pin = useAuthStore((state) => state.user?.boardingPin ?? null);
  const setUser = useAuthStore((state) => state.setUser);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setEnabled = async (value: boolean) => {
    if (isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      setUser(await updateCurrentUserAction({ boarding_pin_enabled: value }));
    } catch (caught) {
      if (caught instanceof ApiRequestError && caught.status === 401) {
        handleExpiredSession();
        return;
      }
      setError(getApiErrorMessage(caught, 'No pudimos guardar el cambio. Intentá de nuevo.'));
    } finally {
      setIsSaving(false);
    }
  };

  return { enabled, pin, setEnabled, isSaving, error };
}
