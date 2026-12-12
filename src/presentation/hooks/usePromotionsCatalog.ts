import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { listPromotionsAction } from '@/core/actions/list-promotions.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import { issuedVouchersStorage } from '@/infrastructure/storage/issued-vouchers-storage';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { usePromotionsStore } from '@/presentation/store/usePromotionsStore';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import { handleExpiredSession } from '@/presentation/utils/expired-session';

/** Rubro de los comercios sin rubro cargado. */
export const OTHER_CATEGORY = 'Otros';

/**
 * Catalogo de beneficios por rubro: la lista, los rubros para filtrar y los
 * cupones vigentes del pasajero (guardados en el dispositivo).
 */
export function usePromotionsCatalog() {
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const promotions = usePromotionsStore((state) => state.promotions);
  const vouchers = usePromotionsStore((state) => state.vouchers);
  const setPromotions = usePromotionsStore((state) => state.setPromotions);
  const setVouchers = usePromotionsStore((state) => state.setVouchers);
  const [category, setCategory] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(promotions.length === 0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (mode === 'refresh') setIsRefreshing(true);
      setError(null);
      try {
        setPromotions(await listPromotionsAction());
        if (userId) setVouchers(await issuedVouchersStorage.get(userId));
      } catch (caught) {
        if (caught instanceof ApiRequestError && caught.status === 401) {
          handleExpiredSession();
          return;
        }
        setError(getApiErrorMessage(caught, 'No pudimos cargar los beneficios. Intentá de nuevo.'));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [setPromotions, setVouchers, userId],
  );

  useEffect(() => {
    void load('initial');
  }, [load]);

  // Los logos se descargan apenas llega la lista, no cuando cada tarjeta se
  // dibuja: asi la pestaña no muestra los recuadros vacios y despues los logos
  // de a uno. Quedan en cache de disco para la proxima vez.
  useEffect(() => {
    const urls = [
      ...new Set(promotions.flatMap((promotion) => (promotion.merchant.logoUrl ? [promotion.merchant.logoUrl] : []))),
    ];
    if (urls.length > 0) void Image.prefetch(urls, 'memory-disk').catch(() => undefined);
  }, [promotions]);

  const categories = useMemo(
    () =>
      [...new Set(promotions.map((promotion) => promotion.merchant.category ?? OTHER_CATEGORY))].sort((a, b) =>
        a.localeCompare(b, 'es'),
      ),
    [promotions],
  );

  const visible = useMemo(
    () =>
      category === null
        ? promotions
        : promotions.filter((promotion) => (promotion.merchant.category ?? OTHER_CATEGORY) === category),
    [promotions, category],
  );

  return {
    promotions: visible,
    categories,
    category,
    // Un rubro que desaparecio al recargar vuelve a "Todos".
    setCategory: (next: string | null) => setCategory(next !== null && !categories.includes(next) ? null : next),
    vouchers,
    isLoading,
    isRefreshing,
    error,
    refresh: () => void load('refresh'),
    retry: () => {
      setIsLoading(true);
      void load('initial');
    },
  };
}
