import { decodePolyline } from './decode-polyline';
import { toRedZoneNotice } from './red-zone.mapper';
import type { Coordinates } from '@/infrastructure/interfaces/places';
import type {
  ConfirmedTrip,
  FareBreakdown,
  FareBreakdownItem,
  FareOption,
  QuotedRoute,
  RideQuote,
  Trip,
  TripCoordinator,
  TripDriver,
  TripEarlySettlement,
  TripPoint,
  TripRefund,
  TripStatus,
  TripThirdParty,
  TripVehicle,
} from '../interfaces/trips';
import type {
  ConfirmTripResponse,
  RideQuoteResponse,
  TripDetailResponse,
  TripFareBreakdownResponse,
  TripStopPointResponse,
  TripVehicleResponse,
} from '../interfaces/trips-api';

const currencyFormatters = new Map<string, Intl.NumberFormat>();

/**
 * Importe listo para mostrar (`$ 24.500`).
 *
 * El `Number` es solo para formatear: el valor exacto sigue viajando como texto
 * en `totalAmount`, que es el que se manda al backend. La reusan el mapper del
 * historial y el del detalle: un solo lugar decide como se ve un importe.
 */
export function formatAmount(amount: string, currency: string): string {
  let formatter = currencyFormatters.get(currency);

  if (!formatter) {
    formatter = new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    });
    currencyFormatters.set(currency, formatter);
  }

  return formatter.format(Number(amount));
}

/** GeoJSON guarda [longitud, latitud]; las lineas de la MultiLineString se recorren en orden. */
function toRoutePoints(geometry: TripDetailResponse['route_geometry']): Coordinates[] {
  if (!geometry || geometry.type !== 'MultiLineString' || !Array.isArray(geometry.coordinates)) return [];
  return geometry.coordinates.flatMap((line) =>
    line
      .filter((position) => position.length >= 2)
      .map(([longitude, latitude]) => ({ latitude: latitude as number, longitude: longitude as number })),
  );
}

function toTripPoint(point: TripStopPointResponse | null | undefined): TripPoint | null {
  return point
    ? { address: point.address, coordinates: { latitude: point.latitude, longitude: point.longitude } }
    : null;
}

/** Tambien la usa `toTrip` para `reserved_driver`: misma forma minima, con o sin vehiculo adentro. */
export function toTripDriver(driver: TripDetailResponse['driver']): TripDriver | null {
  if (!driver) {
    return null;
  }

  const firstName = driver.first_name.trim() || 'Tu chofer';
  const lastInitial = driver.last_initial ? ` ${driver.last_initial}.` : '';

  return {
    displayName: `${firstName}${lastInitial}`,
    initials: `${firstName.charAt(0)}${driver.last_initial ?? ''}`.toUpperCase(),
    avatarUrl: driver.avatar_url,
    ratingAverage: driver.rating_average,
    ratingCount: driver.rating_count,
  };
}

/** Tambien la usa el mapper del historial para el vehiculo del chofer reservado. */
export function toTripVehicle(vehicle: TripVehicleResponse | null | undefined): TripVehicle | null {
  return vehicle
    ? {
        name: `${vehicle.brand} ${vehicle.model}`,
        color: vehicle.color,
        plate: vehicle.plate,
        imageUrl: toImageUrl(vehicle.imageUrl ?? vehicle.image_url ?? null),
      }
    : null;
}

/** Solo una URL http(s): cualquier otra cosa se trata como "sin imagen". */
export function toImageUrl(value: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed && /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

function toTripThirdParty(thirdParty: TripDetailResponse['third_party']): TripThirdParty | null {
  return thirdParty
    ? { name: thirdParty.name, phoneE164: thirdParty.phone_e164, email: thirdParty.email }
    : null;
}

/** Importe opcional que ya esta dentro del total (recargo, peaje): `null` si no vino o es cero. */
function toIncludedAmount(amount: string | undefined, currency: string): FareBreakdownItem | null {
  return amount && Number(amount) > 0
    ? { amount: Number(amount), formattedAmount: formatAmount(amount, currency) }
    : null;
}

function toFareBreakdown(fareBreakdown: TripFareBreakdownResponse | null | undefined): FareBreakdown | null {
  if (!fareBreakdown) {
    return null;
  }

  const toItem = (amount: string) => ({
    amount: Number(amount),
    formattedAmount: formatAmount(amount, fareBreakdown.currency),
  });

  return {
    base: toItem(fareBreakdown.base),
    distance: toItem(fareBreakdown.distance),
    time: toItem(fareBreakdown.time),
    discount: toItem(fareBreakdown.discount),
    fees: toItem(fareBreakdown.fees),
    tolls: toItem(fareBreakdown.tolls ?? '0'),
    total: toItem(fareBreakdown.total),
    currency: fareBreakdown.currency,
  };
}

function toTripRefund(refund: TripDetailResponse['refund'], currency: string): TripRefund | null {
  if (!refund) {
    return null;
  }

  return { status: refund.status, formattedAmount: formatAmount(refund.amount, currency) };
}

function toTripCoordinator(chat: TripDetailResponse['chat']): TripCoordinator | null {
  if (!chat) {
    return null;
  }

  return {
    coordinatorUserId: chat.coordinator_user_id,
    coordinatorRole: chat.coordinator_role,
    passengerUserId: chat.passenger_user_id,
    isThirdPartyTrip: chat.is_third_party_trip,
    thirdParty: chat.third_party
      ? { name: chat.third_party.name, phoneE164: chat.third_party.phone_e164 }
      : null,
  };
}

/**
 * Viaje cortado en curso: lo recorrido y lo cobrado por el tramo. Solo con
 * `status: cancelled` y `ended_early`; sin `final_fare` no hay nada que liquidar.
 */
function toEarlySettlement(trip: TripDetailResponse): TripEarlySettlement | null {
  if (trip.status !== 'cancelled' || !trip.ended_early || !trip.final_fare) {
    return null;
  }

  return {
    endedBy: trip.cancelled_by_role ?? null,
    distanceKm: typeof trip.actual_distance_m === 'number' ? trip.actual_distance_m / 1000 : null,
    durationMinutes: typeof trip.actual_duration_s === 'number' ? Math.round(trip.actual_duration_s / 60) : null,
    quoted: trip.estimated_fare
      ? { amount: Number(trip.estimated_fare), formattedAmount: formatAmount(trip.estimated_fare, trip.currency) }
      : null,
    charged: { amount: Number(trip.final_fare), formattedAmount: formatAmount(trip.final_fare, trip.currency) },
  };
}

export const TripQuoteMapper = {
  toTrip(trip: TripDetailResponse): Trip {
    return {
      id: trip.id,
      publicCode: trip.public_code,
      status: trip.status as TripStatus,
      paymentMethod: trip.payment_method,
      driverId: trip.driver_id,
      formattedFare: trip.estimated_fare ? formatAmount(trip.estimated_fare, trip.currency) : null,
      pickup: toTripPoint(trip.pickup),
      stops: (trip.stops ?? []).map((stop) => toTripPoint(stop)).filter((stop): stop is TripPoint => stop !== null),
      routePoints: toRoutePoints(trip.route_geometry),
      dropoff: toTripPoint(trip.dropoff),
      driver: toTripDriver(trip.driver),
      vehicle: toTripVehicle(trip.vehicle),
      formattedFinalFare: trip.final_fare ? formatAmount(trip.final_fare, trip.currency) : null,
      searchingAt: trip.searching_at ? new Date(trip.searching_at) : null,
      searchExpiresAt: trip.search_expires_at ? new Date(trip.search_expires_at) : null,
      startedAt: trip.started_at ? new Date(trip.started_at) : null,
      finishedAt: trip.finished_at ? new Date(trip.finished_at) : null,
      cancelledAt: trip.cancelled_at ? new Date(trip.cancelled_at) : null,
      cancellationReasonCode: trip.cancellation_reason_code ?? null,
      distanceKm: trip.estimated_distance_meters !== undefined ? trip.estimated_distance_meters / 1000 : null,
      earlySettlement: toEarlySettlement(trip),
      paymentStatus: trip.payment_status ?? null,
      refund: toTripRefund(trip.refund ?? null, trip.currency),
      ratingGiven: trip.rating?.rating ?? null,
      thirdParty: toTripThirdParty(trip.third_party ?? null),
      trackingUrl: trip.tracking_url ?? null,
      coordinator: toTripCoordinator(trip.chat ?? null),
      serviceType: trip.service_type ?? null,
      fareBreakdown: toFareBreakdown(trip.fare_breakdown),
      tolls: toIncludedAmount(trip.fare_breakdown?.tolls ?? trip.tolls_amount, trip.currency),
      requirePin: trip.require_pin ?? false,
      boardingPin: trip.boarding_pin ?? null,
      bookingType: trip.booking_type ?? 'immediate',
      scheduledAt: trip.scheduled_at ? new Date(trip.scheduled_at) : null,
      prepaidAt: trip.prepaid_at ? new Date(trip.prepaid_at) : null,
      reservedDriver: toTripDriver(trip.reserved_driver ?? null),
      reservedVehicle: toTripVehicle(trip.reserved_driver?.vehicle ?? null),
    };
  },

  toRideQuote(response: RideQuoteResponse): RideQuote {
    const route: QuotedRoute = {
      distanceKm: response.route.distance_km,
      durationMinutes: response.route.duration_minutes,
      points: decodePolyline(response.route.polyline),
    };

    const options: FareOption[] = response.quotes.map((quote) => ({
      id: quote.id,
      code: quote.service_type.code,
      name: quote.service_type.name,
      routePreference: quote.service_type.route_preference ?? 'fastest',
      // Sin ruta propia (backend anterior a Estandar), la del viaje.
      route: quote.route
        ? {
            distanceKm: quote.route.distance_km,
            durationMinutes: quote.route.duration_minutes,
            points: decodePolyline(quote.route.polyline),
          }
        : route,
      totalAmount: quote.pricing.total_amount,
      formattedTotal: formatAmount(quote.pricing.total_amount, quote.currency),
      currency: quote.currency,
      expiresAt: new Date(quote.expires_at),
      redZoneSurcharge: toIncludedAmount(quote.pricing.red_zone_surcharge_amount, quote.currency),
      tolls: toIncludedAmount(quote.pricing.tolls_amount, quote.currency),
      tollsStatus: quote.pricing.tolls_status ?? 'none',
    }));

    return {
      tripId: response.draft.id,
      publicCode: response.draft.public_code,
      expiresAt: new Date(response.draft.expires_at),
      route,
      options,
      pendingDebt: response.pending_debt
        ? { amount: Number(response.pending_debt.amount), formattedAmount: formatAmount(response.pending_debt.amount, response.pending_debt.currency) }
        : null,
      redZone: toRedZoneNotice(response.redZoneAlert ?? response.safetyFlags),
    };
  },

  toConfirmedTrip(response: ConfirmTripResponse): ConfirmedTrip {
    return {
      tripId: response.trip.id,
      publicCode: response.trip.public_code,
      status: response.trip.status,
      checkoutUrl: response.payment.checkout_url,
    };
  },
};
