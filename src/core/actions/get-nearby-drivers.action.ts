import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { ApiDataResponse } from '@/infrastructure/interfaces/api-responses';
import type { Coordinates } from '@/infrastructure/interfaces/places';

interface NearbyDriversResponse {
  drivers: { latitude: number; longitude: number }[];
}

/**
 * Autos disponibles cerca de la partida mientras se cotiza (`draft`) o se busca chofer
 * (`GET /rides/{tripId}/nearby-drivers`). Solo posiciones aproximadas (~110 m),
 * sin ids: es una referencia visual, no el despacho. Fuera de `draft` y
 * `searching` el backend devuelve una lista vacia.
 */
export async function getNearbyDriversAction(tripId: string): Promise<Coordinates[]> {
  const { data } = await transferBlackApi.get<ApiDataResponse<NearbyDriversResponse>>(
    `/rides/${tripId}/nearby-drivers`,
  );

  return (data.data.drivers ?? []).filter(
    (driver) => Number.isFinite(driver.latitude) && Number.isFinite(driver.longitude),
  );
}
