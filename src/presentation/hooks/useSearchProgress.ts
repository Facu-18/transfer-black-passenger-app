import { useEffect, useRef, useState } from 'react';

import { searchProgress } from '@/presentation/utils/search-progress';

/** Cada cuanto se mueve la barra: alcanza con un segundo para una ventana de minutos. */
const TICK_MS = 1_000;

/**
 * Avance (0 a 1) de la busqueda de chofer, para la barra del radar. Usa la
 * ventana que manda el backend (`searchingAt` / `searchExpiresAt`); si todavia
 * no la manda, cuenta desde que esta pantalla empezo a mostrar la busqueda.
 */
export function useSearchProgress(
  active: boolean,
  searchingAt: Date | null,
  searchExpiresAt: Date | null,
): number {
  const fallbackStart = useRef<Date | null>(null);
  const [now, setNow] = useState(() => new Date());

  if (active && fallbackStart.current === null) fallbackStart.current = new Date();
  if (!active) fallbackStart.current = null;

  useEffect(() => {
    if (!active) return undefined;
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), TICK_MS);
    return () => clearInterval(timer);
  }, [active]);

  if (!active) return 0;
  return searchProgress({ searchingAt, searchExpiresAt, fallbackStart: fallbackStart.current ?? now, now });
}
