import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { Promotion } from '@/infrastructure/interfaces/promotions';
import type { PromotionListResponse } from '@/infrastructure/interfaces/promotions-api';
import { PromotionMapper } from '@/infrastructure/mappers/promotion.mapper';

/** Maximo que acepta el backend por pagina; el catalogo de un tenant entra en una sola. */
const PAGE_SIZE = 100;

/**
 * Beneficios vigentes para pasajeros (`GET /promotions?audience=PASSENGER`):
 * el backend devuelve los de pasajeros y los de ambos publicos. Los
 * exclusivos de conductores se descartan igual aca, por si algun dia el
 * filtro del backend cambia: el pasajero nunca tiene que verlos.
 */
export async function listPromotionsAction(): Promise<Promotion[]> {
  const { data } = await transferBlackApi.get<PromotionListResponse>('/promotions', {
    params: { audience: 'PASSENGER', limit: PAGE_SIZE },
  });

  return data.data
    .filter((promotion) => promotion.targetAudience !== 'DRIVER')
    .map(PromotionMapper.toPromotion);
}
