import { Image } from 'expo-image';
import { Star } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import type { TripDriver, TripVehicle } from '@/infrastructure/interfaces/trips';
import { colors } from '@/presentation/theme/colors';

import { PlatePill } from './PlatePill';
import { Typography } from './Typography';
import { VehicleImage } from './VehicleImage';

/** Medidas del diseño (Figma, `Trip/Driver & Vehicle` · Compacto). */
const MEDIA_WIDTH = 140;
const MEDIA_HEIGHT = 76;
const PHOTO_WIDTH = 124;
const PHOTO_HEIGHT = 53;
const AVATAR_OVER_PHOTO = 48;
const AVATAR_ALONE = 52;

function DriverAvatar({ driver, size }: { driver: TripDriver | null; size: number }) {
  const style = { width: size, height: size };
  if (driver?.avatarUrl) {
    return (
      // expo-image no toma className (NativeWind): el borde redondo va en el View.
      <View style={style} className="overflow-hidden rounded-full border-2 border-gold/60 bg-obsidian">
        <Image
          source={{ uri: driver.avatarUrl }}
          style={{ width: '100%', height: '100%' }}
          cachePolicy="memory-disk"
          transition={200}
        />
      </View>
    );
  }
  return (
    <View style={style} className="items-center justify-center rounded-full border-2 border-gold/60 bg-obsidian">
      <Typography weight="bold" tone="accent">
        {driver?.initials ?? '—'}
      </Typography>
    </View>
  );
}

interface DriverVehicleRowProps {
  driver: TripDriver | null;
  vehicle: TripVehicle | null;
}

/**
 * Chofer y auto asignado en una sola fila, plana sobre el panel (sin tarjeta
 * propia): la foto del auto con el avatar del chofer encima de la parte de
 * atras y, al lado, la patente, el modelo y el chofer. Sin foto (o si no
 * descarga) queda solo el avatar.
 */
export function DriverVehicleRow({ driver, vehicle }: DriverVehicleRowProps) {
  // Se guarda la URL que fallo: si llega otra foto, se vuelve a intentar.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const photoUrl = vehicle?.imageUrl ?? null;
  const showPhoto = vehicle !== null && photoUrl !== null && failedUrl !== photoUrl;

  return (
    <View className="flex-row items-center gap-3.5 border-t border-charcoal pt-4">
      {showPhoto ? (
        <View style={{ width: MEDIA_WIDTH, height: MEDIA_HEIGHT }}>
          <View style={{ position: 'absolute', top: 4, left: 0 }}>
            <VehicleImage
              vehicle={vehicle}
              width={PHOTO_WIDTH}
              height={PHOTO_HEIGHT}
              onError={() => setFailedUrl(photoUrl)}
            />
          </View>
          <View style={{ position: 'absolute', right: 0, bottom: 0 }}>
            <DriverAvatar driver={driver} size={AVATAR_OVER_PHOTO} />
          </View>
        </View>
      ) : (
        <DriverAvatar driver={driver} size={AVATAR_ALONE} />
      )}

      <View className="flex-1 items-start gap-1.5">
        {vehicle ? <PlatePill plate={vehicle.plate} /> : null}
        {vehicle ? (
          <Typography variant="caption" weight="semibold" numberOfLines={1}>
            {vehicle.name} · {vehicle.color}
          </Typography>
        ) : null}
        <View className="flex-row items-center gap-1.5">
          <Typography variant="caption" numberOfLines={1} className="shrink">
            {driver?.displayName ?? 'Tu chofer'}
          </Typography>
          {driver ? (
            <View className="flex-row items-center gap-1">
              <Star size={12} color={colors.gold} fill={colors.gold} />
              <Typography variant="caption" tone="secondary">
                {driver.ratingCount > 0 ? driver.ratingAverage.toFixed(2) : 'Chofer nuevo'}
              </Typography>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
