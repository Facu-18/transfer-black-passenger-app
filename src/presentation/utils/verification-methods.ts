// Formas de verificar la cuenta nueva: codigo por correo o por SMS.
//
// Sin imports en tiempo de ejecucion: se prueba en `tests/verification-methods.test.cjs`.

export type VerificationMethod = 'email' | 'sms';

/**
 * Se ofrece verificar por SMS si la cuenta tiene un celular cargado (el registro
 * lo pide) que todavia no se verifico. Con el celular verificado ya se pueden
 * pedir viajes; el correo queda para recibos y para recuperar la contrasena.
 */
export function canVerifyBySms(user: { phone: string | null; phoneVerified: boolean } | null): boolean {
  return user !== null && !user.phoneVerified && user.phone !== null && user.phone.trim().length > 0;
}
