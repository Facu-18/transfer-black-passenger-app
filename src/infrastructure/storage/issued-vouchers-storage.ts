import AsyncStorage from '@react-native-async-storage/async-storage';

import type { IssuedVoucher } from '../interfaces/promotions';

const KEY_PREFIX = 'transferblack.issued_vouchers.';

interface StoredVoucher extends Omit<IssuedVoucher, 'issuedAt' | 'expiresAt'> {
  issuedAt: string;
  expiresAt: string;
}

function isStoredVoucher(value: unknown): value is StoredVoucher {
  if (typeof value !== 'object' || value === null) return false;
  const voucher = value as Record<string, unknown>;
  return (
    typeof voucher.id === 'string' &&
    typeof voucher.promotionId === 'string' &&
    typeof voucher.code === 'string' &&
    typeof voucher.qrToken === 'string' &&
    typeof voucher.expiresAt === 'string'
  );
}

/**
 * Cupones emitidos por el pasajero, en el dispositivo y por usuario. El backend
 * no tiene un "mis cupones": sin esto, al salir de la pantalla el cupon se
 * perderia. Los vencidos se descartan al leer.
 */
export const issuedVouchersStorage = {
  async get(userId: string): Promise<IssuedVoucher[]> {
    try {
      const raw = await AsyncStorage.getItem(KEY_PREFIX + userId);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      const now = Date.now();
      return (Array.isArray(parsed) ? parsed : [])
        .filter(isStoredVoucher)
        .map((voucher) => ({
          ...voucher,
          issuedAt: new Date(voucher.issuedAt),
          expiresAt: new Date(voucher.expiresAt),
        }))
        .filter((voucher) => voucher.expiresAt.getTime() > now);
    } catch {
      return [];
    }
  },

  /** Guarda (o reemplaza por id) un cupon y limpia los vencidos. */
  async save(userId: string, voucher: IssuedVoucher): Promise<void> {
    const current = (await issuedVouchersStorage.get(userId)).filter((stored) => stored.id !== voucher.id);
    const next = [voucher, ...current].map((stored) => ({
      ...stored,
      issuedAt: stored.issuedAt.toISOString(),
      expiresAt: stored.expiresAt.toISOString(),
    }));
    await AsyncStorage.setItem(KEY_PREFIX + userId, JSON.stringify(next));
  },
};
