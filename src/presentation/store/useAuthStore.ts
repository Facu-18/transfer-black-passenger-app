import { create } from 'zustand';

import { refreshSessionAction } from '@/core/actions/refresh-session.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import { setSessionRefresher } from '@/core/api/session-refresh';
import { setAccessTokenGetter } from '@/core/api/transfer-black-api';
import { setSentryUser } from '@/core/monitoring/sentry';
import type { AuthSession, AuthUser } from '@/infrastructure/interfaces/auth';
import { refreshTokenStorage } from '@/infrastructure/storage/refresh-token-storage';
import { invalidateCorporateEligibility } from '@/presentation/hooks/useCorporateEligibility';
import { isAccountSuspendedError, useAccountSuspendedStore } from '@/presentation/store/useAccountSuspendedStore';
import { usePromotionsStore } from '@/presentation/store/usePromotionsStore';

interface AuthState {
  /** Solo en memoria: se pierde al cerrar la app, a proposito. */
  accessToken: string | null;
  accessTokenExpiresAt: Date | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  setSession: (session: AuthSession, user: AuthUser) => Promise<void>;
  /** Guarda los tokens renovados sin tocar al usuario. */
  updateTokens: (session: AuthSession) => Promise<void>;
  /**
   * Cierra la restauracion de la sesion al abrir la app: los tokens ya se
   * guardaron con `updateTokens`, esto solo marca la sesion como vigente con
   * el perfil recien cargado.
   */
  markAuthenticated: (user: AuthUser) => void;
  /** Refleja en memoria que el backend ya confirmo el correo. */
  markEmailVerified: () => void;
  /** Reemplaza los datos del usuario con los ultimos del backend (`GET /users/me`). */
  setUser: (user: AuthUser) => void;
  markProfileIncomplete: () => void;
  clearSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set) => ({
  accessToken: null,
  accessTokenExpiresAt: null,
  user: null,
  isAuthenticated: false,

  async setSession(session, user) {
    // Primero el almacenamiento cifrado: si falla, la sesion no queda a medias en memoria.
    await refreshTokenStorage.save(session.refreshToken);

    set({
      accessToken: session.accessToken,
      accessTokenExpiresAt: session.accessTokenExpiresAt,
      user,
      isAuthenticated: true,
    });
    // Solo el id: nunca el email ni otro dato personal en los reportes de Sentry.
    setSentryUser(user.id);
  },

  async updateTokens(session) {
    await refreshTokenStorage.save(session.refreshToken);
    set({ accessToken: session.accessToken, accessTokenExpiresAt: session.accessTokenExpiresAt });
  },

  markAuthenticated(user) {
    set({ user, isAuthenticated: true });
    setSentryUser(user.id);
  },

  markEmailVerified() {
    set((state) => (state.user ? { user: { ...state.user, emailVerified: true } } : {}));
  },

  setUser(user) {
    set({ user });
  },

  markProfileIncomplete() {
    set((state) => (state.user ? { user: { ...state.user, profileComplete: false } } : {}));
  },

  async clearSession() {
    try {
      await refreshTokenStorage.clear();
    } finally {
      // Aunque falle el almacenamiento seguro, la sesion no puede seguir viva
      // en memoria. El logout remoto ya invalida el token persistido.
      set({ accessToken: null, accessTokenExpiresAt: null, user: null, isAuthenticated: false });
      // El proximo usuario en este dispositivo no puede heredar el vinculo
      // corporativo del anterior desde el cache compartido.
      invalidateCorporateEligibility();
      // Los cupones emitidos son de esta cuenta: no quedan en memoria para la siguiente.
      usePromotionsStore.getState().reset();
      setSentryUser(null);
    }
  },
}));

// Toda solicitud de `transferBlackApi` lleva el access token vigente.
setAccessTokenGetter(() => useAuthStore.getState().accessToken);

// Cuando el access token vence, la API y el socket lo renuevan con el refresh
// token guardado. Sin sesion abierta no hay nada que renovar.
setSessionRefresher(async () => {
  if (!useAuthStore.getState().isAuthenticated) {
    return null;
  }

  const refreshToken = await refreshTokenStorage.get();
  if (!refreshToken) {
    return null;
  }

  try {
    const session = await refreshSessionAction(refreshToken);
    await useAuthStore.getState().updateTokens(session);
    return session.accessToken;
  } catch (error: unknown) {
    // Solo un rechazo del backend termina la sesion; un corte de red se
    // propaga para que se reintente sin mandar al pasajero al login.
    if (error instanceof ApiRequestError && error.status !== null && error.status < 500) {
      // Un admin suspendio la cuenta en plena sesion: se cierra la sesion local
      // y el layout publico muestra "Cuenta suspendida" (sin el aviso de sesion vencida).
      if (isAccountSuspendedError(error)) {
        useAccountSuspendedStore.getState().markSuspended();
        void useAuthStore.getState().clearSession();
      }
      return null;
    }
    throw error;
  }
});
