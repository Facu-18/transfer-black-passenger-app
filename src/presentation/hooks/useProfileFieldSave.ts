import { useState } from 'react';

import { updateCurrentUserAction } from '@/core/actions/update-current-user.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import type { UpdateCurrentUserRequest } from '@/infrastructure/interfaces/user-api';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import { handleExpiredSession } from '@/presentation/utils/expired-session';

/**
 * Guarda un solo dato del perfil (`PATCH /users/me` es parcial: solo toca lo
 * enviado) y reemplaza el perfil de la sesion. Devuelve si se guardo.
 */
export function useProfileFieldSave() {
  const setUser = useAuthStore((state) => state.setUser);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (input: UpdateCurrentUserRequest): Promise<boolean> => {
    if (isSaving) return false;
    setIsSaving(true);
    setError(null);
    try {
      setUser(await updateCurrentUserAction(input));
      return true;
    } catch (caught: unknown) {
      if (caught instanceof ApiRequestError && caught.status === 401) {
        handleExpiredSession();
        return false;
      }
      setError(getApiErrorMessage(caught, 'No pudimos guardar el cambio. Intentá de nuevo.'));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  return { save, isSaving, error, clearError: () => setError(null) };
}
