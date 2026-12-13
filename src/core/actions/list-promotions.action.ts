import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { Promotion, PromotionFilters, PromotionPage } from '@/infrastructure/interfaces/promotions';
import type { PromotionListResponse } from '@/infrastructure/interfaces/promotions-api';
import { PromotionMapper } from '@/infrastructure/mappers/promotion.mapper';

/** Beneficios por pagina: suficientes para llenar la pantalla y pedir la siguiente al bajar. */
export const PROMOTIONS_PAGE_SIZE = 20;

/**
 * Una pagina del catalogo de beneficios para pasajeros
 * (`GET /promotions?audience=PASSENGER`), con busqueda y filtros resueltos por
 * el backend: asi buscar encuentra tambien lo que todavia no se cargo. Los
 * exclusivos de conductores se descartan igual aca, por si algun dia el filtro
 * del backend cambia: el pasajero nunca tiene que verlos.
 */
export async function listPromotionsAction(page: number, filters: PromotionFilters): Promise<PromotionPage> {
  const { data } = await transferBlackApi.get<PromotionListResponse>('/promotions', {
    params: {
      audience: 'PASSENGER',
      page,
      limit: PROMOTIONS_PAGE_SIZE,
      ...(filters.query.trim() ? { q: filters.query.trim() } : {}),
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.expiresWithinDays ? { expiresWithinDays: filters.expiresWithinDays } : {}),
      ...(filters.sort !== 'recent' ? { sort: filters.sort } : {}),
    },
  });

  const promotions: Promotion[] = data.data
    .filter((promotion) => promotion.targetAudience !== 'DRIVER')
    .map(PromotionMapper.toPromotion);

  return { promotions, page: data.pagination.page, totalPages: data.pagination.totalPages };
}
