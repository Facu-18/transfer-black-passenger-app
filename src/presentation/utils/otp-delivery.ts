// Avance del aviso "tu codigo esta en camino".
//
// Sin imports en tiempo de ejecucion: se prueba en `tests/otp-delivery.test.cjs`.

/**
 * Fraccion (0 a 1) de la espera para reenviar que ya paso: la barra se llena
 * justo cuando se habilita "Reenviar codigo".
 */
export function otpDeliveryProgress(secondsLeft: number, totalSeconds: number): number {
  if (totalSeconds <= 0) return 1;
  const elapsed = 1 - secondsLeft / totalSeconds;
  return Math.min(1, Math.max(0, elapsed));
}
