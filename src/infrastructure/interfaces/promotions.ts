// Beneficios para pasajeros: modelos que usa la app.

export interface PromotionMerchant {
  name: string;
  /** Rubro del comercio; agrupa y filtra el catalogo. */
  category: string | null;
  logoUrl: string | null;
  address: string | null;
}

export interface Promotion {
  id: string;
  title: string;
  description: string | null;
  /** Descuento destacado, listo para mostrar: "20% OFF", "$500 OFF", "Regalo". */
  discountLabel: string;
  /** Tope del descuento porcentual ("hasta $3.000"); `null` sin tope o en importe fijo. */
  maxDiscountLabel: string | null;
  /** `null` sin tope de emisiones. */
  remainingStock: number | null;
  validFrom: Date;
  validUntil: Date;
  terms: string | null;
  merchant: PromotionMerchant;
}

export interface PromotionEligibility {
  eligible: boolean;
  reasons: string[];
}

/** Cupon emitido para el pasajero: se presenta en el comercio. */
export interface IssuedVoucher {
  id: string;
  promotionId: string;
  code: string;
  qrToken: string;
  issuedAt: Date;
  expiresAt: Date;
  /** Datos de la promocion al emitirlo, para mostrar el cupon sin volver a pedir el catalogo. */
  promotionTitle: string;
  merchantName: string;
  discountLabel: string;
}
