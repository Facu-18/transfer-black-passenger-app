import type { AuthUser } from '@/infrastructure/interfaces/auth';

/**
 * Entra a la zona privada quien confirmo su mail **o** su celular. Una cuenta
 * que entro con el celular (web expres o "Ingresar con mi celular") no tiene
 * mail todavia: puede usar la app y recien al pedir un viaje se le pide el
 * mail verificado (`profileComplete`, que define el backend). Una cuenta
 * creada en la app con mail sin confirmar sigue yendo a la pantalla del PIN.
 */
export function hasVerifiedIdentity(user: AuthUser | null): boolean {
  return user !== null && (user.emailVerified || user.phoneVerified);
}
