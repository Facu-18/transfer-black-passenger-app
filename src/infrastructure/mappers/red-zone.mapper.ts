// Traduce la evaluacion de Zonas Rojas de la cotizacion al aviso que muestra la app.
// Funcion pura y sin imports de runtime: se testea sola (tests/red-zone-notice.test.cjs).

import type { RedZoneAlertResponse } from '@/infrastructure/interfaces/trips-api';
import type { RedZoneNotice } from '@/infrastructure/interfaces/trips';

const SUBJECTS: Record<RedZoneNotice['affects'], { subject: string; verb: string }> = {
  origin: { subject: 'El punto de partida', verb: 'está' },
  destination: { subject: 'El destino', verb: 'está' },
  both: { subject: 'El punto de partida y el destino', verb: 'están' },
};

/**
 * `null` cuando el viaje no toca ninguna Zona Roja (o el backend todavia no manda la
 * evaluacion): el flujo de cotizacion sigue igual que siempre.
 */
export function toRedZoneNotice(alert: RedZoneAlertResponse | null | undefined): RedZoneNotice | null {
  if (!alert || (!alert.originInRedZone && !alert.destinationInRedZone)) {
    return null;
  }

  const affects: RedZoneNotice['affects'] =
    alert.originInRedZone && alert.destinationInRedZone ? 'both' : alert.originInRedZone ? 'origin' : 'destination';
  const zoneNames = Array.from(new Set((alert.matchedZones ?? []).map((zone) => zone.name.trim()).filter(Boolean)));
  const { subject, verb } = SUBJECTS[affects];
  const names = zoneNames.length > 0 ? ` (${zoneNames.join(', ')})` : '';

  if (alert.dispatchBlocked) {
    return {
      level: 'blocked',
      affects,
      zoneNames,
      message: alert.blockReason?.trim() || `${subject} ${verb} en una zona restringida${names}. No es posible pedir este viaje.`,
    };
  }

  const hasSurcharge =
    (alert.surchargeAmount ?? 0) > 0 || (alert.matchedZones ?? []).some((zone) => zone.policy === 'surcharge');

  if (alert.requiresConfirmation || hasSurcharge) {
    return {
      level: 'special',
      affects,
      zoneNames,
      message: `${subject} ${verb} en una zona con condiciones especiales${names}.`,
    };
  }

  return {
    level: 'info',
    affects,
    zoneNames,
    message: `${subject} ${verb} en una zona con disponibilidad reducida${names}. Puede demorar más encontrar un chofer.`,
  };
}
