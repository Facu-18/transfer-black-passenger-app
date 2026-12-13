import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { ApiDataResponse } from '@/infrastructure/interfaces/api-responses';

/**
 * Rubros con beneficios vigentes para pasajeros (`GET /promotions/categories`),
 * para el filtro: no dependen de cuantas paginas del catalogo se cargaron.
 */
export async function listPromotionCategoriesAction(): Promise<string[]> {
  const { data } = await transferBlackApi.get<ApiDataResponse<{ categories: string[] }>>('/promotions/categories', {
    params: { audience: 'PASSENGER' },
  });
  return (data.data.categories ?? []).filter((category) => typeof category === 'string' && category.trim() !== '');
}
