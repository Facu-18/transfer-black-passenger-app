import { router } from 'expo-router';
import { CircleStop, MapPin, MessageCircle, Navigation, type LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';

import type { Trip } from '@/infrastructure/interfaces/trips';
import { colors } from '@/presentation/theme/colors';

import { DriverVehicleRow } from './DriverVehicleRow';
import { Typography } from './Typography';
import { GlassSurface } from './GlassSurface';

interface OnBoardPanelProps {
  trip: Trip;
  /** Minutos hasta el destino; `null` mientras no hay posicion del auto. */
  etaMinutes: number | null;
  /** Mensajes del chofer sin leer, para el badge del chat. */
  unreadChatCount?: number;
  /** Centra el mapa en el destino del viaje. */
  onFocusDestination: () => void;
  /** Finaliza el viaje antes de llegar: pide la vista previa y confirma. */
  onCancel: () => void;
  isCancelling: boolean;
}

const timeFormatter = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

function QuickAction({
  icon: Icon,
  label,
  badgeCount = 0,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  badgeCount?: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="relative flex-1 items-center justify-center gap-2 active:opacity-80"
    >
      <GlassSurface className="h-[52px] w-[52px] items-center justify-center rounded-full">
        <Icon size={21} color={colors.platinum} />
      </GlassSurface>
      <Typography variant="caption" weight="medium" tone="secondary" className="text-center">
        {label}
      </Typography>
      {badgeCount > 0 ? (
        <View className="absolute left-1/2 top-0 ml-3 min-w-[18px] items-center justify-center rounded-full bg-gold px-1 py-0.5">
          <Typography variant="caption" weight="bold" tone="inverse">
            {badgeCount > 9 ? '9+' : badgeCount}
          </Typography>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Panel "a bordo": cuanto falta para llegar, a donde, y con quien. */
export function OnBoardPanel({
  trip,
  etaMinutes,
  unreadChatCount = 0,
  onFocusDestination,
  onCancel,
  isCancelling,
}: OnBoardPanelProps) {
  const { driver, vehicle } = trip;
  const arrivalTime = etaMinutes !== null ? timeFormatter.format(new Date(Date.now() + etaMinutes * 60_000)) : null;

  return (
    <View className="gap-5">
      <View className="items-start gap-2">
        <View className="flex-row items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1">
          <View className="h-1.5 w-1.5 rounded-full bg-gold" />
          <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
            En ruta al destino
          </Typography>
        </View>

        <Typography variant="h1">{etaMinutes !== null ? `${etaMinutes} min` : 'Calculando…'}</Typography>

        <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
          {arrivalTime ? (
            <Typography weight="semibold" tone="accent">
              Llegada {arrivalTime}
            </Typography>
          ) : null}
          <View className="flex-row items-center gap-1">
            <MapPin size={14} color={colors.ash} />
            <Typography tone="secondary" numberOfLines={1}>
              {trip.dropoff?.address ?? 'Tu destino'}
            </Typography>
          </View>
        </View>
      </View>

      <DriverVehicleRow driver={driver} vehicle={vehicle} />

      <View className="flex-row gap-2">
        <QuickAction
          icon={MessageCircle}
          label="Chat"
          badgeCount={unreadChatCount}
          onPress={() => router.push({ pathname: '/chat/[tripId]', params: { tripId: trip.id } })}
        />
        <QuickAction icon={Navigation} label="Destino" onPress={onFocusDestination} />
      </View>

      {/* Accion destructiva aparte, como texto y bajo un divisor: no se toca sin querer junto a los accesos rapidos. */}
      <View className="items-center gap-3">
        <View className="h-px w-full bg-charcoal" />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Finalizar o cancelar el viaje antes de llegar"
          accessibilityState={{ disabled: isCancelling, busy: isCancelling }}
          disabled={isCancelling}
          hitSlop={8}
          onPress={onCancel}
          className="min-h-11 flex-row items-center justify-center gap-2 px-4 active:opacity-70"
        >
          {isCancelling ? <ActivityIndicator size="small" color={colors.danger} /> : <CircleStop size={16} color={colors.danger} />}
          <Typography weight="semibold" tone="danger">
            {isCancelling ? 'Un momento…' : 'Finalizar / Cancelar viaje'}
          </Typography>
        </Pressable>
      </View>
    </View>
  );
}
