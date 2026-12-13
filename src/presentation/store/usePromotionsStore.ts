import { create } from 'zustand';

import type { IssuedVoucher, Promotion } from '@/infrastructure/interfaces/promotions';

interface PromotionsState {
  /** Catalogo cargado; el detalle lo lee de aca (el backend no tiene detalle para la app). */
  promotions: Promotion[];
  /** Cupones vigentes del pasajero, espejo de `issuedVouchersStorage`. */
  vouchers: IssuedVoucher[];
  setPromotions: (promotions: Promotion[]) => void;
  /** Suma la pagina siguiente sin repetir beneficios (la lista puede correrse entre paginas). */
  appendPromotions: (promotions: Promotion[]) => void;
  setVouchers: (vouchers: IssuedVoucher[]) => void;
  addVoucher: (voucher: IssuedVoucher) => void;
  reset: () => void;
}

export const usePromotionsStore = create<PromotionsState>()((set) => ({
  promotions: [],
  vouchers: [],
  setPromotions: (promotions) => set({ promotions }),
  appendPromotions: (promotions) =>
    set((state) => {
      const known = new Set(state.promotions.map((promotion) => promotion.id));
      return { promotions: [...state.promotions, ...promotions.filter((promotion) => !known.has(promotion.id))] };
    }),
  setVouchers: (vouchers) => set({ vouchers }),
  addVoucher: (voucher) =>
    set((state) => ({ vouchers: [voucher, ...state.vouchers.filter((stored) => stored.id !== voucher.id)] })),
  reset: () => set({ promotions: [], vouchers: [] }),
}));
