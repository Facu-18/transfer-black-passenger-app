/** Con que se confirma la baja: contraseña, codigo por SMS, o ninguna de las dos disponible. */
export type DeleteAccountMethod = 'password' | 'sms' | 'unavailable';

/**
 * Una cuenta creada con el celular no tiene contraseña: confirma con un codigo a su
 * celular verificado. El backend exige la prueba que corresponde a cada cuenta.
 */
export function deleteAccountMethod(
  user: { hasPassword: boolean; phone: string | null; phoneVerified: boolean } | null,
): DeleteAccountMethod {
  if (!user || user.hasPassword) return 'password';
  return user.phone && user.phoneVerified ? 'sms' : 'unavailable';
}
