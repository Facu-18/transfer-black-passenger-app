import { Image } from 'expo-image';
import { useState } from 'react';

import type { TripVehicle } from '@/infrastructure/interfaces/trips';

/** Proporcion 16:7, como las fotos del catalogo de vehiculos. */
const HEIGHT = 84;
const WIDTH = Math.round((HEIGHT * 16) / 7);

/**
 * Foto del vehiculo asignado (modelo y color reales, servida desde S3/CDN).
 * Sin URL, o si la descarga falla, no ocupa lugar: el panel sigue con el nombre,
 * el color y la patente como siempre.
 */
export function VehicleImage({ vehicle }: { vehicle: TripVehicle }) {
  // Se guarda la URL que fallo: si llega otra (otro chofer u otra foto), se vuelve a intentar.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (!vehicle.imageUrl || failedUrl === vehicle.imageUrl) {
    return null;
  }

  const url = vehicle.imageUrl;
  return (
    <Image
      source={{ uri: url }}
      style={{ width: WIDTH, height: HEIGHT, alignSelf: 'center' }}
      contentFit="contain"
      cachePolicy="memory-disk"
      transition={200}
      accessible
      accessibilityLabel={`${vehicle.name} color ${vehicle.color}`}
      onError={() => setFailedUrl(url)}
    />
  );
}
