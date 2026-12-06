import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { ApiDataResponse } from '@/infrastructure/interfaces/api-responses';
import type { PromotionEligibility } from '@/infrastructure/interfaces/promotions';
import type { PromotionEligibilityResponse } from '@/infrastructure/interfaces/promotions-api';
import { PromotionMapper } from '@/infrastructure/mappers/promotion.mapper';

/** Si el pasajero puede obtener el cupon; si no, `reasons` explica por que (texto del backend). */
export async function getPromotionEligibilityAction(promotionId: string): Promise<PromotionEligibility> {
  const { data } = await transferBlackApi.get<ApiDataResponse<PromotionEligibilityResponse>>(
    `/promotions/${encodeURIComponent(promotionId)}/eligibility`,
  );
  return PromotionMapper.toEligibility(data.data);
}
