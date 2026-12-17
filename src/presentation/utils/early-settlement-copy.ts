// Textos de la liquidacion de un viaje cortado en curso (`ended_early`):
// quien lo finalizo, lo recorrido y que paso con la plata segun el medio de pago.

import type { CancelledByRole, PaymentStatus, RefundClaimStatus } from '@/infrastructure/interfaces/trips';

const kmFormatter = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

const ENDED_BY_LABELS: Record<CancelledByRole, string> = {
  passenger: 'Lo finalizaste vos',
  driver: 'Lo finalizó el chofer',
  admin: 'Lo finalizó Transfer Black',
  system: 'Lo finalizó el sistema',
};

const ENDED_BY_SHORT_LABELS: Record<CancelledByRole, string> = {
  passenger: 'Pasajero',
  driver: 'Chofer',
  admin: 'Transfer Black',
  system: 'Sistema',
};

/** Version corta para el comprobante ("Finalizado por: Chofer"). */
export function endedByShortLabel(endedBy: CancelledByRole | null): string | null {
  return endedBy ? ENDED_BY_SHORT_LABELS[endedBy] : null;
}

/** Quien corto el viaje; `null` si el backend no lo informa. */
export function describeEndedBy(endedBy: CancelledByRole | null): string | null {
  return endedBy ? ENDED_BY_LABELS[endedBy] : null;
}

/** "4,2 km · 12 min"; `null` si no hay ninguno de los dos datos. */
export function describeTravelled(distanceKm: number | null, durationMinutes: number | null): string | null {
  const parts = [
    distanceKm !== null ? `${kmFormatter.format(distanceKm)} km` : null,
    durationMinutes !== null ? `${durationMinutes} min` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : null;
}

interface SettlementInput {
  paymentMethod: string;
  paymentStatus: PaymentStatus | null;
  /** Reintegro hacia Mercado Pago, si hay uno. */
  refund: { status: RefundClaimStatus; formattedAmount: string } | null;
  /** Lo cobrado por el tramo, listo para mostrar. */
  formattedCharged: string;
}

/**
 * Que paso con la plata del viaje cortado, segun el medio de pago:
 * reembolso parcial en Mercado Pago, saldo pendiente en efectivo o imputacion
 * a la empresa. `null` si no hay nada que informar.
 */
export function describeSettlementStatus({ paymentMethod, paymentStatus, refund, formattedCharged }: SettlementInput): string | null {
  if (paymentMethod === 'account_money') {
    if (paymentStatus === 'partially_refunded') {
      return refund
        ? `Reembolso parcial: te devolvimos ${refund.formattedAmount} a Mercado Pago.`
        : 'Reembolso parcial: te devolvimos la diferencia a Mercado Pago.';
    }
    if (!refund) {
      return null;
    }
    switch (refund.status) {
      case 'processed':
        return `Te devolvimos ${refund.formattedAmount} a Mercado Pago.`;
      case 'claim_required':
        return `La devolución de ${refund.formattedAmount} se gestiona por reclamo con la agencia.`;
      case 'failed':
        return `No pudimos procesar la devolución de ${refund.formattedAmount}. Escribinos para resolverlo.`;
      default:
        return `Estamos devolviendo ${refund.formattedAmount} a tu Mercado Pago.`;
    }
  }

  if (paymentMethod === 'cash') {
    return `Saldo pendiente: ${formattedCharged} se suman automáticamente a tu próximo viaje.`;
  }

  if (paymentMethod === 'corporate' || paymentMethod === 'voucher') {
    return `Se imputaron ${formattedCharged} a la cuenta corporativa de tu empresa.`;
  }

  return null;
}
