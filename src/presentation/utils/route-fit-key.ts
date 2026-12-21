// Firma estable de lo que encuadra un mapa de ruta.
//
// Sin imports en tiempo de ejecucion: se prueba en `tests/route-fit-key.test.cjs`
// transpilando este archivo solo.
import type { Coordinates } from '@/infrastructure/interfaces/places';

function point(coordinate: Coordinates | undefined): string {
  return coordinate ? `${coordinate.latitude.toFixed(5)},${coordinate.longitude.toFixed(5)}` : '-';
}

/**
 * Misma cadena mientras el encuadre no cambie de verdad. Quien llama suele
 * pasar un array nuevo en cada render (`points ?? []`, paradas con `.map`):
 * comparando por referencia, el mapa se reencuadraba en cada render y la
 * camara no paraba de moverse. Alcanza con la cantidad de puntos y los
 * extremos y el del medio: una ruta nueva cambia alguno de ellos.
 */
export function routeFitKey(coordinates: readonly Coordinates[]): string {
  const middle = coordinates[Math.floor(coordinates.length / 2)];
  return [
    coordinates.length,
    point(coordinates[0]),
    point(middle),
    point(coordinates[coordinates.length - 1]),
  ].join('|');
}
