import { router } from 'expo-router';
import { MessageCircle, Star, X, type LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';

import type { Trip } from '@/infrastructure/interfaces/trips';
import { colors } from '@/presentation/theme/colors';

import { PlatePill } from './PlatePill';
import { VehicleImage } from './VehicleImage';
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
}

const countFormatter = new Intl.NumberFormat('es-AR');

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

      <GlassSurface className="gap-3 rounded-2xl p-3.5">
        <View className="flex-row items-center gap-3">
          {driver?.avatarUrl ? (
            <Image source={{ uri: driver.avatarUrl }} className="h-14 w-14 rounded-full" />
          ) : (
            <View className="h-14 w-14 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
              <Typography variant="bodyLarge" weight="bold" tone="accent">
                {driver?.initials ?? '—'}
              </Typography>
            </View>
          )}

          <View className="flex-1 gap-1">
            <Typography variant="bodyLarge" weight="semibold" numberOfLines={1}>
              {driver?.displayName ?? 'Tu chofer'}
            </Typography>
            {driver ? (
              <View className="flex-row items-center gap-1">
                <Star size={14} color={colors.gold} fill={colors.gold} />
                {driver.ratingCount > 0 ? (
                  <Typography variant="caption" tone="secondary">
                    <Typography variant="caption" weight="semibold">
                      {driver.ratingAverage.toFixed(2)}
                    </Typography>{' '}
                    ({countFormatter.format(driver.ratingCount)} viajes)
                  </Typography>
                ) : (
                  <Typography variant="caption" tone="secondary">
                    Chofer nuevo
                  </Typography>
                )}
              </View>
            ) : null}
          </View>
        </View>

        {vehicle ? (
          <View className="gap-2 border-t border-charcoal pt-3">
            <VehicleImage vehicle={vehicle} />
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1 gap-0.5">
                <Typography weight="semibold" numberOfLines={1}>
                  {vehicle.name}
                </Typography>
                <Typography variant="caption" tone="secondary">
                  {vehicle.color}
                </Typography>
              </View>
              <PlatePill plate={vehicle.plate} />
            </View>
          </View>
        ) : null}
      </GlassSurface>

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
