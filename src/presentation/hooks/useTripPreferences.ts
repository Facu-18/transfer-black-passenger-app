import { useState } from 'react';

import { updateCurrentUserAction } from '@/core/actions/update-current-user.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import type { TripPreferenceCode } from '@/infrastructure/interfaces/auth';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import { handleExpiredSession } from '@/presentation/utils/expired-session';
import {
  type ConversationPreference,
  getConversationPreference,
  switchPreferencesFor,
  withConversationPreference,
  withPreferenceToggled,
} from '@/presentation/utils/trip-preferences';

const EMPTY: TripPreferenceCode[] = [];

/**
 * Preferencias de viaje de la cuenta. Cada cambio se guarda enseguida con la
 * lista completa (`PATCH /users/me`) y se muestra al instante; si falla, vuelve
 * al valor guardado y avisa. El backend las copia a cada viaje que se confirma.
 */
export function useTripPreferences() {
  const saved = useAuthStore((state) => state.user?.tripPreferences ?? EMPTY);
  const setUser = useAuthStore((state) => state.setUser);
  const gender = useAuthStore((state) => state.user?.gender ?? null);
  // Lo que se muestra mientras el guardado esta en curso.
  const [pending, setPending] = useState<TripPreferenceCode[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isSaving = pending !== null;
  const preferences = pending ?? saved;

  const save = async (next: TripPreferenceCode[]) => {
    if (isSaving) return;
    setPending(next);
    setError(null);
    try {
      setUser(await updateCurrentUserAction({ trip_preferences: next }));
    } catch (caught) {
      if (caught instanceof ApiRequestError && caught.status === 401) {
        handleExpiredSession();
        return;
      }
      setError(
        caught instanceof ApiRequestError && caught.code === 'FEMALE_DRIVER_PREFERENCE_NOT_ALLOWED'
          ? 'La preferencia Chofer mujer es solo para cuentas con género Femenino.'
          : getApiErrorMessage(caught, 'No pudimos guardar el cambio. Intentá de nuevo.'),
      );
    } finally {
      setPending(null);
    }
  };

  return {
    preferences,
    // Sin "Chofer mujer" si la cuenta no tiene genero femenino.
    switchPreferences: switchPreferencesFor(gender),
    conversation: getConversationPreference(preferences),
    isSaving,
    error,
    setEnabled: (code: TripPreferenceCode, enabled: boolean) => save(withPreferenceToggled(preferences, code, enabled)),
    setConversation: (value: ConversationPreference) => save(withConversationPreference(preferences, value)),
  };
}
