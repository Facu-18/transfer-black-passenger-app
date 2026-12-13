import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { listPromotionCategoriesAction } from '@/core/actions/list-promotion-categories.action';
import { listPromotionsAction } from '@/core/actions/list-promotions.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import type { Promotion, PromotionFilters } from '@/infrastructure/interfaces/promotions';
import { issuedVouchersStorage } from '@/infrastructure/storage/issued-vouchers-storage';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { usePromotionsStore } from '@/presentation/store/usePromotionsStore';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import { handleExpiredSession } from '@/presentation/utils/expired-session';

/** Espera tras la ultima tecla antes de buscar: no una consulta por letra. */
const SEARCH_DEBOUNCE_MS = 350;

export const DEFAULT_PROMOTION_FILTERS: PromotionFilters = {
  query: '',
  category: null,
  expiresWithinDays: null,
  sort: 'recent',
};

/** Filtros del modal (rubro, vencimiento, orden) distintos de los de siempre. */
export function countActiveFilters(filters: PromotionFilters): number {
  return (
    (filters.category !== null ? 1 : 0) + (filters.expiresWithinDays !== null ? 1 : 0) + (filters.sort !== 'recent' ? 1 : 0)
  );
}

/** Los logos se descargan apenas llega la pagina, no cuando cada tarjeta se dibuja. */
function prefetchLogos(promotions: Promotion[]) {
  const urls = [
    ...new Set(promotions.flatMap((promotion) => (promotion.merchant.logoUrl ? [promotion.merchant.logoUrl] : []))),
  ];
  if (urls.length > 0) void Image.prefetch(urls, 'memory-disk').catch(() => undefined);
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/**
 * Catalogo de beneficios con scroll infinito: busqueda por texto (con espera
 * entre teclas), filtros por rubro, vencimiento y orden, todo resuelto por el
 * backend pagina a pagina. Tambien trae los rubros para el filtro y los cupones
 * vigentes del pasajero (guardados en el dispositivo).
 */
export function usePromotionsCatalog() {
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const promotions = usePromotionsStore((state) => state.promotions);
  const vouchers = usePromotionsStore((state) => state.vouchers);
  const setPromotions = usePromotionsStore((state) => state.setPromotions);
  const appendPromotions = usePromotionsStore((state) => state.appendPromotions);
  const setVouchers = usePromotionsStore((state) => state.setVouchers);

  const [filters, setFilters] = useState<PromotionFilters>(DEFAULT_PROMOTION_FILTERS);
  const debouncedQuery = useDebouncedValue(filters.query, SEARCH_DEBOUNCE_MS);
  const appliedFilters = useMemo(() => ({ ...filters, query: debouncedQuery }), [filters, debouncedQuery]);

  const [categories, setCategories] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  // Cada consulta de la primera pagina tiene su numero: si cambian los filtros
  // mientras viaja una, su respuesta llega tarde y se descarta.
  const requestId = useRef(0);

  const handleError = useCallback((caught: unknown): string | null => {
    if (caught instanceof ApiRequestError && caught.status === 401) {
      handleExpiredSession();
      return null;
    }
    return getApiErrorMessage(caught, 'No pudimos cargar los beneficios. Intentá de nuevo.');
  }, []);

  const loadFirstPage = useCallback(
    async (mode: 'initial' | 'refresh') => {
      const id = ++requestId.current;
      if (mode === 'refresh') setIsRefreshing(true);
      else setIsLoading(true);
      setError(null);
      setLoadMoreError(null);
      try {
        const result = await listPromotionsAction(1, appliedFilters);
        if (id !== requestId.current) return;
        setPromotions(result.promotions);
        setPage(result.page);
        setTotalPages(result.totalPages);
        prefetchLogos(result.promotions);
      } catch (caught) {
        if (id !== requestId.current) return;
        setError(handleError(caught));
      } finally {
        if (id === requestId.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [appliedFilters, handleError, setPromotions],
  );

  const loadExtras = useCallback(async () => {
    // Los rubros y los cupones no frenan la lista: si fallan, el filtro queda en "Todos".
    try {
      setCategories(await listPromotionCategoriesAction());
    } catch {
      // Sin rubros, el modal ofrece solo vencimiento y orden.
    }
    if (userId) setVouchers(await issuedVouchersStorage.get(userId));
  }, [setVouchers, userId]);

  useEffect(() => {
    void loadFirstPage('initial');
  }, [loadFirstPage]);

  useEffect(() => {
    void loadExtras();
  }, [loadExtras]);

  const hasMore = page > 0 && page < totalPages;

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoading || isRefreshing || isLoadingMore) return;
    const id = requestId.current;
    setIsLoadingMore(true);
    setLoadMoreError(null);
    try {
      const result = await listPromotionsAction(page + 1, appliedFilters);
      if (id !== requestId.current) return;
      appendPromotions(result.promotions);
      setPage(result.page);
      setTotalPages(result.totalPages);
      prefetchLogos(result.promotions);
    } catch (caught) {
      if (id !== requestId.current) return;
      setLoadMoreError(handleError(caught));
    } finally {
      setIsLoadingMore(false);
    }
  }, [appendPromotions, appliedFilters, handleError, hasMore, isLoading, isLoadingMore, isRefreshing, page]);

  return {
    promotions,
    vouchers,
    categories,
    filters,
    /** El texto se aplica con espera entre teclas; el resto, al instante. */
    setQuery: (query: string) => setFilters((current) => ({ ...current, query })),
    applyFilters: (next: Omit<PromotionFilters, 'query'>) => setFilters((current) => ({ ...current, ...next })),
    clearFilters: () => setFilters((current) => ({ ...DEFAULT_PROMOTION_FILTERS, query: current.query })),
    activeFilterCount: countActiveFilters(filters),
    /** Hay busqueda o filtros: el vacio dice "no encontramos" en vez de "no hay". */
    isFiltered: appliedFilters.query.trim() !== '' || countActiveFilters(filters) > 0,
    isLoading,
    isRefreshing,
    isLoadingMore,
    hasMore,
    error,
    loadMoreError,
    loadMore: () => void loadMore(),
    refresh: () => {
      void loadFirstPage('refresh');
      void loadExtras();
    },
    retry: () => void loadFirstPage('initial'),
  };
}
