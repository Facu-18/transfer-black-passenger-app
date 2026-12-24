import type { FareBreakdownItem, TollsStatus } from '@/infrastructure/interfaces/trips';

/** "Incluye $ 1.500 de peaje": aclara el total, que ya lo trae sumado. `null` sin peaje. */
export function tollIncludedLabel(tolls: FareBreakdownItem | null): string | null {
  return tolls ? `Incluye ${tolls.formattedAmount} de peaje` : null;
}

/** Aviso cuando la ruta pasa por un peaje cuyo precio el backend no conoce; `null` si no hace falta. */
export function tollWarning(status: TollsStatus): string | null {
  return status === 'unknown' ? 'La ruta puede tener un peaje no incluido en este precio' : null;
}
