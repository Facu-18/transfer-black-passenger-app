import type { FareBreakdownItem, TollsStatus } from '@/infrastructure/interfaces/trips';

/** "Ya sumado al total · Peajes: $ 1.500": aclara que el total ya lo trae. `null` sin peaje. */
export function tollIncludedLabel(tolls: FareBreakdownItem | null): string | null {
  return tolls ? `Ya sumado al total · Peajes: ${tolls.formattedAmount}` : null;
}

/** Aviso cuando la ruta pasa por un peaje cuyo precio el backend no conoce; `null` si no hace falta. */
export function tollWarning(status: TollsStatus): string | null {
  return status === 'unknown' ? 'La ruta puede tener un peaje no incluido en este precio' : null;
}
