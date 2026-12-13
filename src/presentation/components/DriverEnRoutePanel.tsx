import { router } from 'expo-router';
import { MessageCircle, X, type LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';

import type { Trip } from '@/infrastructure/interfaces/trips';
import { colors } from '@/presentation/theme/colors';

import { BoardingPinCard } from './BoardingPinCard';
import { DriverVehicleRow } from './DriverVehicleRow';
import { TripRouteCard } from './TripRouteCard';
import { Typography } from './Typography';
import { GlassSurface } from './GlassSurface';

interface DriverEnRoutePanelProps {
  trip: Trip;
  /** `true` cuando el chofer ya esta en el punto de partida. */
  arrived: boolean;
  etaMinutes: number | null;
  distanceKm: number | null;
  isCancelling: boolean;
  onCancel: () => void;
  /** Mensajes del chofer sin leer, para el badge del boton de chat. */
  unreadChatCount?: number;
  /** PIN que el pasajero le dicta al chofer al subir; `null` si el viaje no lo pide. */
  boardingPin?: string | null;
}

function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1).replace('.', ',')} km`;
}

function ActionButton({
  icon: Icon,
  label,
  loading = false,
  disabled = false,
  badgeCount = 0,
  destructive = false,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  loading?: boolean;
  disabled?: boolean;
  badgeCount?: number;
  destructive?: boolean;
  onPress: () => void;
}) {
  const isDisabled = loading || disabled;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
      className={`flex-1 items-center gap-2 active:opacity-80 ${disabled && !loading ? 'opacity-40' : ''}`}
    >
      <View className="relative">
        <GlassSurface tone={destructive ? 'sheet' : 'surface'} className="h-[52px] w-[52px] items-center justify-center rounded-full" style={destructive ? { borderColor: colors.danger } : undefined}>
          {loading ? <ActivityIndicator color={colors.platinum} /> : <Icon size={22} color={destructive ? colors.danger : colors.platinum} />}
        </GlassSurface>
        {badgeCount > 0 ? (
          <View className="absolute -right-1 -top-1 min-w-[18px] items-center justify-center rounded-full bg-gold px-1 py-0.5">
            <Typography variant="caption" weight="bold" tone="inverse">
              {badgeCount > 9 ? '9+' : badgeCount}
            </Typography>
          </View>
        ) : null}
      </View>
      <Typography variant="caption" weight="medium" tone={destructive ? 'danger' : 'secondary'}>
        {label}
      </Typography>
    </Pressable>
  );
}

/** Panel "Conductor en camino": cuanto falta, quien viene y en que auto. */
export function DriverEnRoutePanel({
  trip,
  arrived,
  etaMinutes,
  distanceKm,
  isCancelling,
  onCancel,
  unreadChatCount = 0,
  boardingPin = null,
}: DriverEnRoutePanelProps) {
  const { driver, vehicle } = trip;

  const headline = arrived
    ? 'Tu chofer llegó'
    : etaMinutes !== null
      ? `En ${etaMinutes} ${etaMinutes === 1 ? 'minuto' : 'minutos'}`
      : 'Calculando llegada…';

  const subtitle = arrived
    ? 'Te espera en el punto de partida.'
    : distanceKm !== null
      ? `${formatDistance(distanceKm)} de distancia`
      : 'Esperando la ubicación del chofer';

  return (
    <View className="gap-5">
      <View className="gap-1.5">
        <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
          {arrived ? 'Punto de encuentro' : 'Conductor en camino'}
        </Typography>
        <Typography variant={arrived || etaMinutes === null ? 'h2' : 'h1'}>{headline}</Typography>
        <Typography tone="secondary">{subtitle}</Typography>
      </View>

      {boardingPin ? <BoardingPinCard pin={boardingPin} /> : null}

      <DriverVehicleRow driver={driver} vehicle={vehicle} />

      <TripRouteCard
        origin={trip.pickup?.address ?? null}
        stops={trip.stops.map((stop) => stop.address)}
        destination={trip.dropoff?.address ?? null}
        fare={trip.formattedFare}
      />

      <View className="flex-row">
        <ActionButton
          icon={MessageCircle}
          label="Chat"
          disabled={!trip.driverId}
          badgeCount={unreadChatCount}
          onPress={() => router.push({ pathname: '/chat/[tripId]', params: { tripId: trip.id } })}
        />
        <ActionButton icon={X} label="Cancelar" destructive loading={isCancelling} onPress={onCancel} />
      </View>
    </View>
  );
}
