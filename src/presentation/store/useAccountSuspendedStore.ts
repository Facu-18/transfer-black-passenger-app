import { create } from 'zustand';

import { ApiRequestError } from '@/core/api/api-request-error';

interface AccountSuspendedState {
  /**
   * El backend respondio `ACCOUNT_SUSPENDED` (al iniciar sesion, al restaurarla
   * o al renovar el token en plena sesion). Mientras este en `true`, el layout
   * publico manda a la pantalla "Cuenta suspendida" en vez de dejar entrar.
   */
  suspended: boolean;
  markSuspended: () => void;
  dismiss: () => void;
}

export const useAccountSuspendedStore = create<AccountSuspendedState>()((set) => ({
  suspended: false,
  markSuspended: () => set({ suspended: true }),
  dismiss: () => set({ suspended: false }),
}));

/** Un admin suspendio la cuenta: el backend lo avisa con este codigo en login, ingreso por celular y refresh. */
export function isAccountSuspendedError(error: unknown): boolean {
  return error instanceof ApiRequestError && error.code === 'ACCOUNT_SUSPENDED';
}
