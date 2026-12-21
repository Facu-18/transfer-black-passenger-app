// Avance de la busqueda de chofer, para la barra del radar.
//
// Sin imports en tiempo de ejecucion: se prueba en `tests/search-progress.test.cjs`
// transpilando este archivo solo.

/**
 * Ventana por defecto si el backend todavia no manda `search_expires_at`: la
 * misma que `TRIP_SEARCH_TIMEOUT_MINUTES` (10 min), tras la cual el sistema
 * cancela el viaje por `no_driver_found`.
 */
export const DEFAULT_SEARCH_WINDOW_MS = 10 * 60_000;

interface SearchProgressInput {
  /** Cuando el viaje paso a buscar chofer, segun el backend. */
  searchingAt: Date | null;
  /** Hasta cuando busca antes de cancelarse, segun el backend. */
  searchExpiresAt: Date | null;
  /** Cuando la app empezo a mostrar la busqueda: respaldo si el backend no manda `searchingAt`. */
  fallbackStart: Date;
  now: Date;
}

/**
 * Fraccion (0 a 1) de la ventana de busqueda ya transcurrida. No es cuanto falta
 * para que acepte un chofer (eso nadie lo sabe): es cuanto queda de la busqueda.
 */
export function searchProgress({ searchingAt, searchExpiresAt, fallbackStart, now }: SearchProgressInput): number {
  const start = (searchingAt ?? fallbackStart).getTime();
  const end = searchExpiresAt?.getTime() ?? start + DEFAULT_SEARCH_WINDOW_MS;
  const window = end - start;
  if (window <= 0) return 1;
  return Math.min(1, Math.max(0, (now.getTime() - start) / window));
}
