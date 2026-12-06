import type { IssuedVoucher, Promotion, PromotionEligibility } from '../interfaces/promotions';
import type {
  CatalogPromotionResponse,
  IssuedVoucherResponse,
  PromotionEligibilityResponse,
} from '../interfaces/promotions-api';
import { formatAmount } from './trip-quote.mapper';

const CURRENCY = 'ARS';

function percentLabel(value: string): string {
  const percent = Number(value);
  return `${Number.isInteger(percent) ? percent : percent.toFixed(1)}%`;
}

/** Descuento destacado de la tarjeta, segun el tipo. */
function toDiscountLabel(response: CatalogPromotionResponse): string {
  switch (response.discountType) {
    case 'PERCENTAGE':
      return `${percentLabel(response.discountValue)} OFF`;
    case 'FIXED_AMOUNT':
      return `${formatAmount(response.discountValue, CURRENCY)} OFF`;
    case 'FREE_ITEM':
      return 'Regalo';
    default:
      return 'Beneficio';
  }
}

export const PromotionMapper = {
  toPromotion(response: CatalogPromotionResponse): Promotion {
    return {
      id: response.id,
      title: response.title,
      description: response.description,
      discountLabel: toDiscountLabel(response),
      maxDiscountLabel:
        response.discountType === 'PERCENTAGE' && response.maxDiscountAmount
          ? `hasta ${formatAmount(response.maxDiscountAmount, CURRENCY)}`
          : null,
      remainingStock: response.remainingStock,
      validFrom: new Date(response.validFrom),
      validUntil: new Date(response.validUntil),
      terms: response.terms,
      merchant: {
        name: response.merchant.name,
        category: response.merchant.category?.trim() || null,
        logoUrl: response.merchant.logoUrl,
        address: response.merchant.address,
      },
    };
  },

  toEligibility(response: PromotionEligibilityResponse): PromotionEligibility {
    return { eligible: response.eligible, reasons: response.reasons };
  },

  toIssuedVoucher(response: IssuedVoucherResponse, promotion: Promotion): IssuedVoucher {
    return {
      id: response.id,
      promotionId: response.promotionId,
      code: response.code,
      qrToken: response.qrToken,
      issuedAt: new Date(response.issuedAt),
      expiresAt: new Date(response.expiresAt),
      promotionTitle: promotion.title,
      merchantName: promotion.merchant.name,
      discountLabel: promotion.discountLabel,
    };
  },
};
