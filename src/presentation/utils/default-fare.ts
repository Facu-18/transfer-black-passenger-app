/** Lo minimo de una tarifa para decidir cual queda elegida. */
interface SelectableFare {
  code: string;
  routePreference: 'fastest' | 'shortest';
}

/**
 * Tarifa que queda elegida al cotizar: se conserva la que el pasajero ya
 * eligio si sigue disponible; si no, Estandar (la ruta mas corta en km, la mas
 * barata); y si el backend no la ofrece, la primera.
 */
export function pickFareCode(options: readonly SelectableFare[], previousCode: string | null): string | null {
  if (previousCode && options.some((option) => option.code === previousCode)) {
    return previousCode;
  }

  return (options.find((option) => option.routePreference === 'shortest') ?? options[0])?.code ?? null;
}
