import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { ApiDataResponse } from '@/infrastructure/interfaces/api-responses';
import type { IssuedVoucher, Promotion } from '@/infrastructure/interfaces/promotions';
import type { IssuedVoucherResponse } from '@/infrastructure/interfaces/promotions-api';
import { PromotionMapper } from '@/infrastructure/mappers/promotion.mapper';

/**
 * Emite el cupon de un solo uso (`POST /vouchers/issue`). Si el pasajero ya
 * llego al tope por persona y tiene uno vigente, el backend devuelve ese mismo.
 *
 * Errores que interesan a la pantalla (`ApiRequestError.code`):
 * - 422 `PROMOTION_ELIGIBILITY_FAILED`: `details.reasons` con los motivos.
 * - 409 `PROMOTION_OUT_OF_STOCK`, `USER_EMISSION_LIMIT_REACHED`,
 *   `PROMOTION_OUTSIDE_VALIDITY_WINDOW`, `PROMOTION_EXPIRED`.
 * - 404 `PROMOTION_NOT_FOUND`: se dio de baja.
 */
export async function issueVoucherAction(promotion: Promotion): Promise<IssuedVoucher> {
  const { data } = await transferBlackApi.post<ApiDataResponse<IssuedVoucherResponse>>('/vouchers/issue', {
    promotionId: promotion.id,
  });
  return PromotionMapper.toIssuedVoucher(data.data, promotion);
}
