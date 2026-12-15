// Agrupado y fechas del historial de viajes (vista 17 del Figma).
//
// Sin imports en tiempo de ejecucion: se prueba en `tests/trip-history-sections.test.cjs`
// transpilando este archivo solo.
import type { TripHistoryItem, TripStatus } from '@/infrastructure/interfaces/trips';

const MS_PER_DAY = 86_400_000;

// Armado a mano y no con `Intl`: Hermes abrevia distinto segun la plataforma
// ("mar." / "mar") y el diseño pide "Mar 19 nov".
const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const FINISHED: readonly TripStatus[] = ['completed', 'cancelled'];

export interface TripHistorySection {
  title: string;
  data: TripHistoryItem[];
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function dayDiff(date: Date, now: Date): number {
  return Math.round((startOfDay(now) - startOfDay(date)) / MS_PER_DAY);
}

function clock(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/**
 * Fecha del pie de la tarjeta: "Hoy · 16:21", "Ayer · 09:10" o "Mar 19 nov · 20:05"
 * (con el año si no es el actual). Sirve para fechas pasadas y futuras (reservas).
 */
export function formatHistoryCardDate(date: Date, now: Date): string {
  const diff = dayDiff(date, now);
  if (diff === 0) return `Hoy · ${clock(date)}`;
  if (diff === 1) return `Ayer · ${clock(date)}`;
  if (diff === -1) return `Mañana · ${clock(date)}`;
  const year = date.getFullYear() === now.getFullYear() ? '' : ` ${date.getFullYear()}`;
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}${year} · ${clock(date)}`;
}

type SubtitleFields = Pick<
  TripHistoryItem,
  'status' | 'origin' | 'stopsCount' | 'cancellationReasonCode' | 'isThirdParty' | 'thirdPartyName' | 'reservedDriver'
>;

/**
 * Renglon del medio de la tarjeta: el chofer de un reservado; si no, desde
 * donde salio y cuantas paradas hizo, con el motivo adelante en un cancelado y
 * el invitado adelante en un viaje para otro. `reasonLabels` llega de afuera
 * (`CANCELLATION_REASON_LABELS`) para que este archivo no importe nada.
 */
export function historyCardSubtitle(item: SubtitleFields, reasonLabels: Record<string, string>): string {
  if (item.status === 'scheduled') {
    return item.reservedDriver ? `Chofer asignado · ${item.reservedDriver.displayName}` : 'Chofer a confirmar';
  }
  const parts: string[] = [];
  const reason = item.status === 'cancelled' && item.cancellationReasonCode ? reasonLabels[item.cancellationReasonCode] : undefined;
  if (reason) parts.push(reason);
  if (item.isThirdParty && item.thirdPartyName) parts.push(`Para ${item.thirdPartyName}`);
  parts.push(item.origin ? `Desde ${item.origin}` : 'Origen sin dato');
  if (item.stopsCount > 0) parts.push(item.stopsCount === 1 ? '1 parada' : `${item.stopsCount} paradas`);
  return parts.join(' · ');
}

/** Titulo de la seccion de un viaje ya pedido, segun cuando se pidio. */
function sectionTitle(item: TripHistoryItem, now: Date): string {
  if (item.status === 'scheduled') return 'Próximo';
  if (!FINISHED.includes(item.status)) return 'En curso';
  const diff = dayDiff(item.date, now);
  if (diff <= 0) return 'Hoy';
  if (diff === 1) return 'Ayer';
  if (diff < 7) return 'Esta semana';
  const year = item.date.getFullYear() === now.getFullYear() ? '' : ` ${item.date.getFullYear()}`;
  return `${MONTHS[item.date.getMonth()]}${year}`;
}

/**
 * Agrupa la lista ya ordenada por el backend: reservados ("Próximo") y en curso
 * arriba, despues por dia y, mas de una semana atras, por mes. Las secciones
 * conservan el orden en que aparece su primer viaje.
 */
export function groupTripsBySection(items: readonly TripHistoryItem[], now: Date): TripHistorySection[] {
  const pinned: TripHistorySection[] = [
    { title: 'Próximo', data: [] },
    { title: 'En curso', data: [] },
  ];
  const dated: TripHistorySection[] = [];

  for (const item of items) {
    const title = sectionTitle(item, now);
    const pin = pinned.find((section) => section.title === title);
    if (pin) {
      pin.data.push(item);
      continue;
    }
    const last = dated[dated.length - 1];
    const existing = last?.title === title ? last : dated.find((section) => section.title === title);
    if (existing) existing.data.push(item);
    else dated.push({ title, data: [item] });
  }

  return [...pinned.filter((section) => section.data.length > 0), ...dated];
}
