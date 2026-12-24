// Modelos de viaje que usa la app.

import type { Coordinates } from './places';

/** Medio de pago que ofrece la pantalla de cotizacion. `corporate` solo se ofrece con vinculo empresarial habilitado. */
export type PaymentMethod = 'account_money' | 'cash' | 'corporate';

export interface FareOption {
  /** `fare_quote_id` de la confirmacion. */
  id: string;
  /** Codigo de la categoria en el backend (`prioridad`, `estandar`; la lista la decide el backend). */
  code: string;
  name: string;
  /** `shortest`: ruta mas corta en km (Estandar). `fastest`: la mas rapida (Prioridad). */
  routePreference: 'fastest' | 'shortest';
  /** Km, minutos y trazado de esta tarifa: Estandar va por otra ruta que Prioridad. */
  route: QuotedRoute;
  /** Importe exacto tal como lo mando el backend, para no perder centavos. */
  totalAmount: string;
  /** Mismo importe listo para mostrar, por ejemplo `$ 24.500`. */
  formattedTotal: string;
  currency: string;
  expiresAt: Date;
  /** Recargo por Zona Roja ya incluido en `totalAmount`; `null` si no hay. */
  redZoneSurcharge: FareBreakdownItem | null;
  /** Peaje de la ruta de esta tarifa, ya incluido en `totalAmount` (nunca se suma); `null` si no hay. */
  tolls: FareBreakdownItem | null;
  /** `unknown`: hay un peaje sin precio conocido, que el total no incluye. */
  tollsStatus: TollsStatus;
}

export type TollsStatus = 'none' | 'known' | 'unknown';

export interface QuotedRoute {
  distanceKm: number;
  durationMinutes: number;
  /** Trazado listo para `Polyline`, ya convertido a `{ latitude, longitude }`. */
  points: Coordinates[];
}

export interface RideQuote {
  /** Viaje en `draft`: es el `tripId` de la confirmacion. */
  tripId: string;
  publicCode: string;
  expiresAt: Date;
  route: QuotedRoute;
  options: FareOption[];
  /** Deuda de una cancelacion anterior; se suma si se paga en efectivo o Mercado Pago. `null` sin deuda. */
  pendingDebt: FareBreakdownItem | null;
  /** Aviso de Zona Roja sobre el origen o el destino; `null` si el viaje no toca ninguna. */
  redZone: RedZoneNotice | null;
}

/**
 * Que tan fuerte es el aviso de Zona Roja:
 * - `blocked`: no se puede pedir el viaje hasta cambiar el punto.
 * - `special`: condicion especial o recargo; hay que aceptarla antes de pedir.
 * - `info`: solo informativo (posible demora o menos choferes).
 */
export type RedZoneNoticeLevel = 'blocked' | 'special' | 'info';

export interface RedZoneNotice {
  level: RedZoneNoticeLevel;
  /** Que punto del viaje cae en la zona. */
  affects: 'origin' | 'destination' | 'both';
  zoneNames: string[];
  /** Texto listo para mostrar en el aviso. */
  message: string;
}

/** Datos del invitado que carga el titular para pedir un viaje para un tercero. */
export interface GuestPassenger {
  name: string;
  phoneE164: string;
  email: string | null;
}

export interface ConfirmedTrip {
  tripId: string;
  publicCode: string;
  status: string;
  /** Solo con transferencia: hay que abrir esta URL de Mercado Pago. */
  checkoutUrl: string | null;
}

/** Estados del viaje en el backend. */
export type TripStatus =
  | 'draft'
  | 'scheduled'
  | 'searching'
  | 'assigned'
  | 'driver_arriving'
  | 'driver_arrived'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface TripPoint {
  address: string;
  coordinates: Coordinates;
}

/** Lo que el pasajero ve del chofer asignado: sin telefono ni email. */
export interface TripDriver {
  /** Nombre y la inicial del apellido, por ejemplo `Carlos R.`. */
  displayName: string;
  /** Iniciales para el avatar cuando no hay foto. */
  initials: string;
  avatarUrl: string | null;
  ratingAverage: number;
  ratingCount: number;
}

export interface TripVehicle {
  /** Marca y modelo, por ejemplo `Toyota Corolla`. */
  name: string;
  color: string;
  plate: string;
  /** Foto del vehiculo (modelo y color reales); `null` si no hay o no es una URL http(s). */
  imageUrl: string | null;
}

/** Datos del invitado que viaja, cuando el viaje se pidio para un tercero. */
export interface TripThirdParty {
  name: string;
  phoneE164: string;
  email: string | null;
}

/**
 * Quien coordina el viaje. Hoy la app solo usa `thirdParty` (arriba) y
 * `trackingUrl` en `Trip`; esto viaja para el chat (ticket aparte), sin uso
 * todavia.
 */
export interface TripCoordinator {
  coordinatorUserId: string;
  coordinatorRole: 'passenger' | 'requester';
  passengerUserId: string;
  isThirdPartyTrip: boolean;
  thirdParty: { name: string; phoneE164: string } | null;
}

/** `scheduled` es un viaje reservado con fecha y hora fijas; `immediate` es un viaje normal. */
export type BookingType = 'immediate' | 'scheduled';

export interface Trip {
  id: string;
  /** Codigo corto que ve el pasajero, por ejemplo `TB-8F3K2A`. */
  publicCode: string;
  status: TripStatus;
  paymentMethod: string;
  driverId: string | null;
  /** Tarifa lista para mostrar (`$ 18.500`); `null` si todavia no hay una confirmada. */
  formattedFare: string | null;
  /** `null` con un backend que todavia no los devuelve. */
  pickup: TripPoint | null;
  /** Paradas intermedias entre `pickup` y `dropoff`, en orden; vacio si el viaje es directo. */
  stops: TripPoint[];
  /** Ruta cotizada en orden (con sus paradas); vacia si el backend no la manda. Se dibuja a bordo. */
  routePoints: Coordinates[];
  dropoff: TripPoint | null;
  /** `null` mientras no hay chofer asignado. */
  driver: TripDriver | null;
  vehicle: TripVehicle | null;
  /** Lo que se cobro al finalizar, listo para mostrar; `null` hasta que termina. */
  formattedFinalFare: string | null;
  /** Cuando paso a buscar chofer; `null` si nunca busco o el backend no lo manda. */
  searchingAt: Date | null;
  /** Solo buscando chofer: hasta cuando busca antes de cancelarse por `no_driver_found`. */
  searchExpiresAt: Date | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  /** Cuando `status` es `cancelled`; `null` en cualquier otro caso. */
  cancelledAt: Date | null;
  /** Motivo en snake_case (`passenger_cancelled`...); `null` si no hay uno o el viaje no se cancelo. */
  cancellationReasonCode: string | null;
  /** Distancia de la ruta cotizada, en km. */
  distanceKm: number | null;
  /** Solo en un viaje cancelado en curso (`ended_early`); `null` en cualquier otro caso. */
  earlySettlement: TripEarlySettlement | null;
  paymentStatus: PaymentStatus | null;
  /** Reintegro en curso hacia Mercado Pago; `null` sin ninguno (ver `TripRefund`). */
  refund: TripRefund | null;
  /** Estrellas que dejo el pasajero; `null` mientras no califico. */
  ratingGiven: number | null;
  /** Invitado que viaja; `null` si el titular viaja. */
  thirdParty: TripThirdParty | null;
  /** Link de seguimiento para compartir con el invitado; solo lo trae el titular que pidio el viaje. */
  trackingUrl: string | null;
  /** Info de coordinacion (para el chat, ticket aparte); `null` con un backend que todavia no la manda. */
  coordinator: TripCoordinator | null;
  /** Categoria elegida al confirmar; `null` con un backend que todavia no la manda. */
  serviceType: { code: string; name: string } | null;
  /** Desglose de la cotizacion confirmada; `null` con un backend que todavia no lo manda. */
  fareBreakdown: FareBreakdown | null;
  /** Peaje ya incluido en la tarifa cotizada y en la cobrada; `null` si no hay. */
  tolls: FareBreakdownItem | null;
  /** Indica si el conductor debe validar un codigo antes de iniciar el viaje. */
  requirePin: boolean;
  /** Codigo visible para el pasajero; `null` cuando no se solicito o no esta disponible. */
  boardingPin: string | null;
  /** `scheduled` es un viaje reservado (ver tambien `status === 'scheduled'`, antes de activarse). */
  bookingType: BookingType;
  /** Hora de retiro pedida. `null` en un viaje inmediato. */
  scheduledAt: Date | null;
  /** Cuando se acredito el cobro por adelantado de un reservado. `null` en uno inmediato o sin cobrar. */
  prepaidAt: Date | null;
  /**
   * Chofer que la agencia reservo para este viaje, mientras todavia no se
   * activo. `null` en un viaje inmediato, en uno reservado sin chofer fijo, o
   * una vez activado (ahi ya corresponde mirar `driver`/`vehicle`).
   */
  reservedDriver: TripDriver | null;
  reservedVehicle: TripVehicle | null;
}

/** Un renglon del desglose, con el importe crudo (para comparar) y el listo para mostrar. */
export interface FareBreakdownItem {
  amount: number;
  formattedAmount: string;
}

export interface FareBreakdown {
  base: FareBreakdownItem;
  distance: FareBreakdownItem;
  time: FareBreakdownItem;
  /** Importe descontado; se muestra solo cuando es mayor a cero. */
  discount: FareBreakdownItem;
  /** Cargos adicionales; se muestra solo cuando es mayor a cero. */
  fees: FareBreakdownItem;
  /** Peaje, ya incluido en `total`; se muestra solo cuando es mayor a cero. */
  tolls: FareBreakdownItem;
  total: FareBreakdownItem;
  currency: string;
}

/** Filtro de la pestaña "Viajes"; sin filtro el backend trae todo lo no-borrador. */
export type TripHistoryFilter = 'all' | 'scheduled' | 'completed' | 'cancelled';

/** Chofer reservado en la vista liviana del historial: sin foto ni calificacion. */
export interface TripHistoryReservedDriver {
  displayName: string;
  initials: string;
  vehicle: TripVehicle | null;
}

/** Un renglon del historial, la vista liviana de `GET /rides` (y de `GET /rides/upcoming`). */
export interface TripHistoryItem {
  id: string;
  publicCode: string;
  status: TripStatus;
  /** Cuando se pidio el viaje: sirve para ordenar y mostrar, tanto si termino como si sigue en curso. */
  date: Date;
  origin: string | null;
  destination: string | null;
  /** Paradas intermedias, sin contar origen ni destino (0 con un backend anterior). */
  stopsCount: number;
  /** Motivo de un cancelado en snake_case; `null` si no se cancelo o el backend no lo manda. */
  cancellationReasonCode: string | null;
  /** `final_fare` y, si todavia no hay, `estimated_fare`; `null` sin ninguno de los dos. */
  formattedFare: string | null;
  serviceCode: string | null;
  serviceName: string | null;
  isThirdParty: boolean;
  thirdPartyName: string | null;
  rated: boolean;
  /** `scheduled` es un viaje reservado con fecha y hora fijas. */
  bookingType: BookingType;
  /** Hora de retiro pedida. `null` en un viaje inmediato. */
  scheduledAt: Date | null;
  /** Cuando se acredito el cobro por adelantado. `null` en uno inmediato o sin cobrar. */
  prepaidAt: Date | null;
  /** Chofer reservado, mientras el viaje reservado todavia no se activo. */
  reservedDriver: TripHistoryReservedDriver | null;
}

export interface TripHistoryPage {
  items: TripHistoryItem[];
  page: number;
  totalPages: number;
  total: number;
}

export type PaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'refunded'
  | 'partially_refunded'
  | 'charged_back';

export type CancelledByRole = 'passenger' | 'driver' | 'admin' | 'system';

export type CancellationSettlementMode =
  | 'mercado_pago_partial_refund'
  | 'mercado_pago_full_refund'
  | 'cash_passenger_debt'
  | 'corporate_charge'
  | 'none';

/** Viaje cortado en curso: lo recorrido y lo cobrado por ese tramo. */
export interface TripEarlySettlement {
  /** Quien lo finalizo; `null` si el backend no lo informa. */
  endedBy: CancelledByRole | null;
  /** Km recorridos; `null` sin medicion del odometro. */
  distanceKm: number | null;
  /** Minutos recorridos; `null` sin dato. */
  durationMinutes: number | null;
  /** Total cotizado al pedir el viaje. */
  quoted: FareBreakdownItem | null;
  /** Lo cobrado por el tramo (`final_fare`). */
  charged: FareBreakdownItem;
}

/** Como se reintegra `refund`, cuando corresponde: `automatic` (un worker llama a Mercado Pago),
 *  `claim` (reclamo: lo resuelve un admin a mano) o `none` (no hay nada que reintegrar). */
export type RefundMode = 'automatic' | 'claim' | 'none';
export type RefundKind = 'none' | 'full' | 'partial';
/** Estado del reintegro hacia Mercado Pago; `claim_required` queda a cargo de un admin. */
export type RefundClaimStatus = 'pending' | 'processing' | 'processed' | 'failed' | 'claim_required';

/** Reintegro en curso de un viaje cancelado; `null` sin pago por Mercado Pago que reintegrar. */
export interface TripRefund {
  status: RefundClaimStatus;
  formattedAmount: string;
}

/** Vista previa de la politica de cancelacion (`GET /rides/{tripId}/cancellation-preview`), sin ejecutarla. */
export interface CancellationPreview {
  cancellable: boolean;
  /** `driver_arrived_penalty` cuando el chofer ya llego; `null` con un backend que no lo manda. */
  policyCode: string | null;
  penalty: FareBreakdownItem;
  refund: FareBreakdownItem;
  /** Penalidad que queda como deuda (viaje en efectivo): se suma al proximo viaje. */
  debt: FareBreakdownItem;
  /** Penalidad que se le cobra a la empresa (viaje corporativo). */
  companyCharge: FareBreakdownItem;
  refundKind: RefundKind;
  refundMode: RefundMode;
  /** Fin de la ventana de reembolso automatico; `null` sin pago acreditado todavia. */
  autoRefundWindowEndsAt: Date | null;
  /** Como se liquida segun el medio de pago; `none` con un backend anterior. */
  settlementMode: CancellationSettlementMode;
  /** Total cotizado al pedir el viaje; `null` si el backend no lo manda. */
  quotedFare: FareBreakdownItem | null;
  /** En curso: km y minutos recorridos hasta ahora; `null` sin dato. */
  actualDistanceKm: number | null;
  actualDurationMinutes: number | null;
}

/** Como quedo la cancelacion recien hecha (respuesta de `POST /rides/{tripId}/cancel`). */
export interface CancellationResult {
  penalty: FareBreakdownItem;
  refund: FareBreakdownItem;
  debt: FareBreakdownItem;
  companyCharge: FareBreakdownItem;
  refundKind: RefundKind;
  refundMode: RefundMode;
}

/** Motivos que se pueden marcar junto a las estrellas. */
export type RatingTag = 'punctuality' | 'smooth_driving' | 'clean_vehicle';

export interface TripRatingInput {
  stars: number;
  tags: RatingTag[];
}

/** Estados en los que el viaje ya no cambia: no hay nada que seguir en vivo. */
export const FINISHED_TRIP_STATUSES: readonly TripStatus[] = ['completed', 'cancelled'];
