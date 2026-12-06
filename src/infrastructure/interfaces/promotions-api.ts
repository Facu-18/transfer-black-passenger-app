// Contratos de beneficios (`/api/v1/promotions` y `/api/v1/vouchers`) tal como los
// devuelve el backend. Ojo: este modulo responde en camelCase, no en snake_case.

export type PromotionAudienceResponse = 'PASSENGER' | 'DRIVER' | 'BOTH';
export type PromotionDiscountTypeResponse = 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_ITEM';

export interface CatalogPromotionResponse {
  id: string;
  merchantId: string;
  title: string;
  description: string | null;
  targetAudience: PromotionAudienceResponse;
  discountType: PromotionDiscountTypeResponse | string;
  /** Decimal como texto: porcentaje (0-100) o importe en pesos. */
  discountValue: string;
  maxDiscountAmount: string | null;
  voucherTtlMinutes: number;
  /** `null` sin tope de emisiones. */
  remainingStock: number | null;
  validFrom: string;
  validUntil: string;
  terms: string | null;
  merchant: {
    id: string;
    name: string;
    slug: string;
    category: string | null;
    logoUrl: string | null;
    address: string | null;
  };
}

/** `GET /promotions`: lista paginada; no viene envuelta en un `data` con objeto, sino `data` + `pagination`. */
export interface PromotionListResponse {
  data: CatalogPromotionResponse[];
  pagination: { page: number; pageSize: number; totalCount: number; totalPages: number };
}

/** `GET /promotions/:promotionId/eligibility` (dentro de `data`). */
export interface PromotionEligibilityResponse {
  promotionId: string;
  eligible: boolean;
  /** Motivos en castellano, listos para mostrar. */
  reasons: string[];
  evaluatedAt: string;
}

/** `POST /vouchers/issue` (dentro de `data`). */
export interface IssuedVoucherResponse {
  id: string;
  merchantId: string;
  promotionId: string;
  /** Codigo legible, p. ej. `TB-XXXX-XXXX`. */
  code: string;
  status: 'ISSUED' | 'REDEEMED' | 'EXPIRED' | 'CANCELLED';
  issuedAt: string;
  expiresAt: string;
  /** Lo que se codifica en el QR que escanea el comercio. */
  qrToken: string;
}

/** Detalle de 422 `PROMOTION_ELIGIBILITY_FAILED` al emitir. */
export interface PromotionEligibilityFailedDetails {
  reasons?: string[];
}
