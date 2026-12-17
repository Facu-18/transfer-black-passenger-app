// Textos de la politica de cancelacion: motivo mostrado en el detalle, y los
// mensajes de la confirmacion antes de cancelar y del aviso despues de hacerlo.

import type {
  CancellationPreview,
  CancellationResult,
  CancellationSettlementMode,
  FareBreakdownItem,
  RefundMode,
} from '@/infrastructure/interfaces/trips';

const clockFormatter = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

/** Motivos que la app sabe traducir; cualquier otro se omite (no hay texto para inventarle). */
export const CANCELLATION_REASON_LABELS: Record<string, string> = {
  passenger_cancelled: 'Cancelado por vos',
  /** El sistema cancelo porque nadie busco mas de `TRIP_SEARCH_TIMEOUT_MINUTES`. */
  no_driver_found: 'Sin chofer disponible',
  /** Un borrador (pago nunca confirmado) que un worker limpio solo; no deberia verse en el historial. */
  draft_expired: 'Venció sin confirmarse',
};

/** Linea sobre el reembolso, comun a la confirmacion previa y al aviso posterior. `null` si no hay nada que avisar (`none`). */
function refundLine(refundMode: RefundMode, formattedRefund: string, autoRefundWindowEndsAt: Date | null): string | null {
  if (refundMode === 'automatic') {
    const window = autoRefundWindowEndsAt
      ? ` Tenés hasta las ${clockFormatter.format(autoRefundWindowEndsAt)} para cancelar con devolución automática.`
      : '';
    return `Te devolvemos ${formattedRefund} automáticamente a tu medio de pago.${window}`;
  }
  if (refundMode === 'claim') {
    return `Si cancelás ahora, la devolución de ${formattedRefund} se gestiona por reclamo con la agencia.`;
  }
  return null;
}

/** En que punto del viaje se cancela: cambia lo que se le avisa al pasajero. */
export type CancelStage = 'payment' | 'searching' | 'driver' | 'arrived' | 'reserved' | 'onBoard';

export const CANCEL_CONFIRMATION_TITLE: Record<CancelStage, string> = {
  payment: '¿Cancelar el pedido?',
  searching: '¿Cancelar la búsqueda?',
  driver: '¿Cancelar el viaje?',
  arrived: '¿Cancelar con el chofer esperándote?',
  reserved: '¿Cancelar la reserva?',
  onBoard: '¿Finalizar el viaje acá?',
};

const CANCEL_CONFIRMATION_BASE: Record<CancelStage, string> = {
  // El backend reintegra un pago que se acredita despues de cancelar el borrador.
  payment: 'Si no llegaste a pagar, no se te cobra nada. Si ya pagaste, te devolvemos el pago.',
  searching: 'Dejamos de buscar un chofer para este viaje.',
  driver: 'Tu chofer ya está en camino. Si cancelás, queda libre para otro viaje.',
  // Con el chofer en el punto de retiro, cancelar tiene penalidad (`driver_arrived_penalty`).
  arrived: 'Tu chofer ya llegó y te está esperando. Cancelar ahora tiene un cargo.',
  reserved: 'Vas a cancelar este viaje reservado.',
  // A bordo no hay penalidad: se cobra el tramo recorrido, proporcional a lo cotizado.
  onBoard: 'El chofer te deja donde estás y se cobra solo el tramo recorrido hasta ahora.',
};

/** Primeros minutos desde que llego el chofer (`free_arrival_grace`): todavia es gratis. */
const ARRIVAL_GRACE_TEXT =
  'Tu chofer acaba de llegar. Si cancelás ahora no tiene cargo; en unos minutos se aplica una penalidad.';

/**
 * Sin vista previa no se sabe si hay cargo. Con el chofer en camino o ya en el
 * punto de retiro puede haberlo: se avisa en vez de callarlo.
 */
const NO_PREVIEW_WARNING: Partial<Record<CancelStage, string>> = {
  driver: 'No pudimos consultar si cancelar tiene un cargo en este momento.',
  arrived: 'No pudimos consultar el cargo exacto: como tu chofer ya llegó, puede aplicarse una penalidad.',
  reserved: 'No pudimos consultar si cancelar tiene un cargo.',
  onBoard: 'No pudimos consultar el importe exacto del tramo.',
};

/** Como se cobra la penalidad, segun el medio de pago (el reembolso va aparte). */
function chargeLines(debt: FareBreakdownItem, companyCharge: FareBreakdownItem): string[] {
  const lines: string[] = [];
  if (debt.amount > 0) {
    lines.push(`Como el viaje es en efectivo, ${debt.formattedAmount} quedan como saldo pendiente y se suman a tu próximo viaje.`);
  }
  if (companyCharge.amount > 0) {
    lines.push(`La penalidad de ${companyCharge.formattedAmount} se le cobra a tu empresa.`);
  }
  return lines;
}

const kmFormatter = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

/** "4,2 km en 12 min"; `null` si el backend no midio ninguno de los dos. */
function travelledText(distanceKm: number | null, durationMinutes: number | null): string | null {
  const parts = [
    distanceKm !== null ? `${kmFormatter.format(distanceKm)} km` : null,
    durationMinutes !== null ? `${durationMinutes} min` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' en ') : null;
}

/**
 * Que pasa con la plata segun el medio de pago (`settlement_mode`) en un
 * viaje cortado en curso. `null` si no hay nada que mover (`none`).
 */
export function describeEarlySettlement(
  settlementMode: CancellationSettlementMode,
  amounts: { refund: FareBreakdownItem; debt: FareBreakdownItem; companyCharge: FareBreakdownItem; refundMode: RefundMode },
): string | null {
  switch (settlementMode) {
    case 'mercado_pago_partial_refund':
    case 'mercado_pago_full_refund':
      return amounts.refundMode === 'claim'
        ? `La diferencia de ${amounts.refund.formattedAmount} se devuelve por reclamo con la agencia.`
        : `Te devolvemos la diferencia, ${amounts.refund.formattedAmount}, automáticamente a Mercado Pago.`;
    case 'cash_passenger_debt':
      return `Como pagás en efectivo, ${amounts.debt.formattedAmount} quedan como saldo pendiente y se suman automáticamente a tu próximo viaje.`;
    case 'corporate_charge':
      return `Se imputan ${amounts.companyCharge.formattedAmount} a la cuenta corporativa de tu empresa.`;
    default:
      return null;
  }
}

/**
 * Confirmacion a bordo: lo recorrido, el importe proporcional exacto y como se
 * liquida segun el medio de pago. Todo sale de la vista previa del backend.
 */
function buildOnBoardConfirmationMessage(preview: CancellationPreview): string {
  const lines = [CANCEL_CONFIRMATION_BASE.onBoard];
  const travelled = travelledText(preview.actualDistanceKm, preview.actualDurationMinutes);
  if (travelled) {
    lines.push(`Recorriste ${travelled}.`);
  }
  lines.push(
    preview.quotedFare
      ? `Se cobra ${preview.penalty.formattedAmount} de los ${preview.quotedFare.formattedAmount} cotizados.`
      : `Se cobra ${preview.penalty.formattedAmount}.`,
  );
  const settlement = describeEarlySettlement(preview.settlementMode, preview);
  if (settlement) {
    lines.push(settlement);
  }
  return lines.join(' ');
}

/**
 * Mensaje de la confirmacion antes de cancelar: el texto de siempre segun la
 * etapa del viaje, mas la penalidad (si aplica) y que pasa con el reembolso.
 * Sin vista previa (no se pudo consultar) se queda con el texto de siempre: no
 * se bloquea la cancelacion por eso.
 */
export function buildCancelConfirmationMessage(stage: CancelStage, preview: CancellationPreview | null): string {
  if (!preview) {
    const warning = NO_PREVIEW_WARNING[stage];
    return warning ? `${CANCEL_CONFIRMATION_BASE[stage]} ${warning}` : CANCEL_CONFIRMATION_BASE[stage];
  }

  if (stage === 'onBoard') {
    return buildOnBoardConfirmationMessage(preview);
  }

  // El backend sabe mejor que la pantalla si el chofer ya llego y si sigue la gracia.
  const lines = [
    preview.policyCode === 'free_arrival_grace'
      ? ARRIVAL_GRACE_TEXT
      : CANCEL_CONFIRMATION_BASE[preview.policyCode === 'driver_arrived_penalty' ? 'arrived' : stage],
  ];

  if (preview.penalty.amount > 0) {
    lines.push(`Se aplica una penalidad de ${preview.penalty.formattedAmount}.`);
  }
  lines.push(...chargeLines(preview.debt, preview.companyCharge));

  const refund = refundLine(preview.refundMode, preview.refund.formattedAmount, preview.autoRefundWindowEndsAt);
  if (refund) {
    lines.push(refund);
  }

  return lines.join(' ');
}

/**
 * Aviso tras cancelar, con lo que aplico de verdad el backend: penalidad, como
 * se cobra (deuda o empresa) y el reembolso. `null` si no hay nada que avisar.
 */
export function buildCancelledRefundMessage(result: CancellationResult | null): string | null {
  if (!result) {
    return null;
  }

  const lines: string[] = [];
  if (result.penalty.amount > 0) {
    lines.push(`Se aplicó una penalidad de ${result.penalty.formattedAmount}.`);
  }
  lines.push(...chargeLines(result.debt, result.companyCharge));
  const refund = refundLine(result.refundMode, result.refund.formattedAmount, null);
  if (refund) {
    lines.push(refund);
  }

  return lines.length > 0 ? lines.join(' ') : null;
}
