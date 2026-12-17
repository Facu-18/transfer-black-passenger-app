// Casos borde de disponibilidad de choferes: un reservado cuyo chofer ya no
// puede tomarlo y un viaje en efectivo sin choferes habilitados. Nunca se
// muestra el motivo interno del chofer (por ejemplo, una pausa por deuda).

import type { PaymentMethod, Trip } from '@/infrastructure/interfaces/trips';

/** Copia neutra del radar cuando el chofer reservado no tomo el viaje. */
export const REASSIGNING_DRIVER_TITLE = 'Estamos asignando un nuevo conductor para tu viaje';
export const REASSIGNING_DRIVER_DESCRIPTION = 'Te confirmamos apenas otro chofer acepte. No tenés que hacer nada.';

/**
 * Reservado que se activo sin su chofer: el backend lo pasa a `searching` y
 * sigue informando `reserved_driver` mientras no haya otro asignado.
 */
export function isReassigningDriver(trip: Pick<Trip, 'status' | 'reservedDriver' | 'driver'> | null): boolean {
  return trip !== null && trip.status === 'searching' && trip.reservedDriver !== null && trip.driver === null;
}

/** Codigos con los que el backend avisa que no hay choferes para ese viaje. */
const NO_DRIVERS_CODES = new Set(['NO_CASH_DRIVERS_AVAILABLE', 'NO_DRIVERS_AVAILABLE']);

/** En efectivo, la falta de choferes se resuelve ofreciendo Mercado Pago. */
export function shouldSuggestMercadoPago(code: string | null | undefined, paymentMethod: PaymentMethod | string | null): boolean {
  return paymentMethod === 'cash' && typeof code === 'string' && NO_DRIVERS_CODES.has(code);
}

export const NO_CASH_DRIVERS_TITLE = 'No hay choferes disponibles para efectivo';
export const NO_CASH_DRIVERS_MESSAGE =
  'En este momento no encontramos choferes cerca que acepten efectivo. Con Mercado Pago tenés más choferes disponibles.';
