import { useSafeInsets } from './useSafeInsets';

/** Alto de la barra de pestanas de vidrio de iOS. */
export const TAB_BAR_HEIGHT = 70;

/**
 * Geometria de la barra flotante de iOS. Como va en `position: absolute` no
 * reserva lugar: `listPaddingBottom` es lo que deja libre cada lista.
 */
export function useTabBarSpace(fabSize?: number) {
  const insets = useSafeInsets();
  const barBottom = Math.max(16, insets.bottom + 8);
  const barTop = barBottom + TAB_BAR_HEIGHT;
  const fabBottom = barTop + 16;
  const listPaddingBottom = fabSize ? fabBottom + fabSize + 16 : barTop + 24;
  return { barBottom, fabBottom, listPaddingBottom };
}
