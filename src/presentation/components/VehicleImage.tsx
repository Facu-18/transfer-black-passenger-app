import { Image } from 'expo-image';

import type { TripVehicle } from '@/infrastructure/interfaces/trips';

interface VehicleImageProps {
  vehicle: TripVehicle;
  width: number;
  height: number;
  /** La descarga fallo: quien la usa decide como reacomodar el resto. */
  onError?: () => void;
}

/**
 * Foto del vehiculo asignado (modelo y color reales, servida desde S3/CDN),
 * sin fondo propio: va directo sobre el panel. Sin URL no dibuja nada.
 */
export function VehicleImage({ vehicle, width, height, onError }: VehicleImageProps) {
  if (!vehicle.imageUrl) return null;

  return (
    <Image
      source={{ uri: vehicle.imageUrl }}
      style={{ width, height }}
      contentFit="contain"
      cachePolicy="memory-disk"
      transition={200}
      accessible
      accessibilityLabel={`${vehicle.name} color ${vehicle.color}`}
      onError={onError}
    />
  );
}
