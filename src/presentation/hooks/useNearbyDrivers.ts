import { useEffect, useState } from 'react';

import { getNearbyDriversAction } from '@/core/actions/get-nearby-drivers.action';
import type { Coordinates } from '@/infrastructure/interfaces/places';

/** Mismo ritmo que el despacho, que vuelve a ofrecer el viaje cada 10 s. */
const REFRESH_MS = 10_000;

const NONE: Coordinates[] = [];

/** Clave estable de una posicion redondeada: sirve de `key` del marcador. */
export function nearbyDriverKey(point: Coordinates): string {
  return `${point.latitude.toFixed(3)},${point.longitude.toFixed(3)}`;
}

/** Dos autos en la misma celda de ~110 m se dibujarian uno encima del otro. */
function unique(points: Coordinates[]): Coordinates[] {
  const seen = new Set<string>();
  return points.filter((point) => {
    const key = nearbyDriverKey(point);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Autos cercanos a la partida mientras se busca chofer, para el mapa. Es
 * decorativo: si la consulta falla (red, backend sin el endpoint) se deja lo
 * ultimo que se tenia y no se avisa nada. Al dejar de buscar se vacia.
 */
export function useNearbyDrivers(tripId: string | null, enabled: boolean): Coordinates[] {
  const [drivers, setDrivers] = useState<Coordinates[]>(NONE);

  useEffect(() => {
    if (!tripId || !enabled) {
      setDrivers(NONE);
      return undefined;
    }

    let active = true;
    const load = async () => {
      try {
        const next = await getNearbyDriversAction(tripId);
        if (active) setDrivers(unique(next));
      } catch {
        // Decorativo: un fallo no cambia nada en la pantalla.
      }
    };

    void load();
    const interval = setInterval(() => void load(), REFRESH_MS);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [tripId, enabled]);

  return drivers;
}
