import { CalendarCheck, CircleCheck, Clock, Navigation, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import type { TripHistoryItem } from '@/infrastructure/interfaces/trips';
import { Typography } from '@/presentation/components/Typography';
import { VisualGradient } from '@/presentation/components/VisualGradient';
import { colors } from '@/presentation/theme/colors';
import { formatHistoryCardDate } from '@/presentation/utils/trip-history-sections';

interface TripHistoryCardProps {
  item: TripHistoryItem;
  /** Para las fechas relativas; se pasa desde afuera para que un tick del reloj no repinte toda la lista. */
  now: Date;
  onPress: () => void;
}

type BadgeTone = 'success' | 'reserved' | 'danger' | 'active';

// Clases literales: Tailwind solo genera las clases que encuentra escritas enteras.
const BADGES: Record<BadgeTone, { label: string; icon: LucideIcon; color: string; className: string }> = {
  success: { label: 'Completado', icon: CircleCheck, color: colors.success, className: 'border-success/35 bg-success/10' },
  reserved: { label: 'Reservado', icon: CalendarCheck, color: colors.gold, className: 'border-gold/35 bg-gold/10' },
  danger: { label: 'Cancelado', icon: TriangleAlert, color: colors.danger, className: 'border-danger/35 bg-danger/10' },
  active: { label: 'En curso', icon: Navigation, color: colors.gold, className: 'border-gold/35 bg-gold/10' },
};

function badgeTone(item: TripHistoryItem): BadgeTone {
  if (item.status === 'completed') return 'success';
  if (item.status === 'cancelled') return 'danger';
  if (item.status === 'scheduled') return 'reserved';
  return 'active';
}

/** Renglon del medio: chofer de un reservado, invitado o desde donde salio. */
function subtitle(item: TripHistoryItem): string {
  if (item.status === 'scheduled') {
    return item.reservedDriver ? `Chofer asignado · ${item.reservedDriver.displayName}` : 'Chofer a confirmar';
  }
  const from = item.origin ? `Desde ${item.origin}` : 'Origen sin dato';
  return item.isThirdParty && item.thirdPartyName ? `Para ${item.thirdPartyName} · ${from}` : from;
}

/**
 * Tarjeta del historial (Figma, vista 17): destino y estado arriba, recorrido
 * en el medio, fecha y tarifa abajo. Todo el bloque abre el detalle; sin chevron.
 */
export function TripHistoryCard({ item, now, onPress }: TripHistoryCardProps) {
  const tone = badgeTone(item);
  const badge = BADGES[tone];
  const BadgeIcon = badge.icon;
  const isCancelled = tone === 'danger';
  const destinationLabel = item.destination ?? item.origin ?? 'Viaje';
  // Un reservado muestra la hora de retiro pedida, no cuando se armo el viaje.
  const dateLabel = formatHistoryCardDate(tone === 'reserved' && item.scheduledAt ? item.scheduledAt : item.date, now);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Viaje a ${destinationLabel}, ${badge.label}, ${dateLabel}`}
      onPress={onPress}
      className={`gap-2.5 overflow-hidden rounded-2xl border px-4 py-3.5 active:opacity-80 ${
        tone === 'reserved' ? 'border-gold/40' : 'border-charcoal'
      }`}
      style={{ elevation: 3, shadowColor: colors.obsidian, shadowOpacity: 0.45, shadowRadius: 8, shadowOffset: { width: 0, height: 6 } }}
    >
      <VisualGradient />
      <View pointerEvents="none" className="absolute left-0 right-0 top-0 h-px bg-platinum/5" />

      <View className="flex-row items-center gap-2.5">
        <Typography variant="bodyLarge" weight="semibold" numberOfLines={1} className="flex-1">
          {destinationLabel}
        </Typography>
        <View className={`flex-row items-center gap-1 rounded-full border py-0.5 pl-1.5 pr-2 ${badge.className}`}>
          <BadgeIcon size={12} color={badge.color} />
          <Typography variant="caption" weight="semibold" className="uppercase tracking-wider" style={{ color: badge.color }}>
            {badge.label}
          </Typography>
        </View>
      </View>

      <Typography variant="caption" tone="secondary" numberOfLines={1}>
        {subtitle(item)}
      </Typography>

      <View className="flex-row items-center justify-between border-t border-charcoal pt-2.5">
        <View className="flex-row items-center gap-1.5">
          <Clock size={14} color={colors.ash} />
          <Typography variant="caption" tone="secondary">
            {dateLabel}
          </Typography>
        </View>
        {/*
          Un cancelado muestra la tarifa apagada: no se puede afirmar "sin cargo"
          (uno pagado con Mercado Pago y cancelado fuera de la ventana de reembolso
          si se cobro), y el listado no trae el pago; eso esta en el detalle.
        */}
        <Typography variant="h3" tone={isCancelled ? 'secondary' : 'primary'}>
          {item.formattedFare ?? '—'}
        </Typography>
      </View>
    </Pressable>
  );
}
