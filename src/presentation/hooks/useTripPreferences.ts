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
      setError(getApiErrorMessage(caught, 'No pudimos guardar el cambio. Intentá de nuevo.'));
    } finally {
      setPending(null);
    }
  };

  return {
    preferences,
    conversation: getConversationPreference(preferences),
    isSaving,
    error,
    setEnabled: (code: TripPreferenceCode, enabled: boolean) => save(withPreferenceToggled(preferences, code, enabled)),
    setConversation: (value: ConversationPreference) => save(withConversationPreference(preferences, value)),
  };
}
