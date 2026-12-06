import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import type { IssuedVoucher } from '@/infrastructure/interfaces/promotions';
import { issuedVouchersStorage } from '@/infrastructure/storage/issued-vouchers-storage';
import { BackHeader } from '@/presentation/components/BackHeader';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { Screen } from '@/presentation/components/Screen';
import { Typography } from '@/presentation/components/Typography';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { usePromotionsStore } from '@/presentation/store/usePromotionsStore';
import { colors } from '@/presentation/theme/colors';
import { formatPromotionDateTime, formatRemaining } from '@/presentation/utils/promotion-dates';

/** Cada cuanto se actualiza la cuenta regresiva. */
const TICK_MS = 15_000;

/** Hora actual que se renueva sola, para la cuenta regresiva. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(interval);
  }, []);
  return now;
}

/**
 * Cupon emitido: codigo legible y QR para presentar en el comercio, con la
 * cuenta regresiva hasta el vencimiento. Si la app se reabrio, se lee del
 * dispositivo.
 */
export function VoucherScreen() {
  const { voucherId } = useLocalSearchParams<{ voucherId: string }>();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const fromStore = usePromotionsStore((state) => state.vouchers.find((voucher) => voucher.id === voucherId) ?? null);
  const [voucher, setVoucher] = useState<IssuedVoucher | null>(fromStore);
  const [isLoading, setIsLoading] = useState(fromStore === null);
  const now = useNow();

  useEffect(() => {
    if (fromStore || !userId) {
      setIsLoading(false);
      return;
    }
    void issuedVouchersStorage.get(userId).then((stored) => {
      setVoucher(stored.find((item) => item.id === voucherId) ?? null);
      setIsLoading(false);
    });
  }, [fromStore, userId, voucherId]);

  if (isLoading) {
    return (
      <Screen contentClassName="items-center justify-center">
        <ActivityIndicator color={colors.gold} />
      </Screen>
    );
  }

  if (!voucher) {
    return (
      <Screen contentClassName="gap-6">
        <BackHeader title="Tu cupón" fallbackHref="/home" />
        <Typography tone="secondary">No encontramos este cupón, o ya venció.</Typography>
      </Screen>
    );
  }

  const remaining = voucher.expiresAt.getTime() - now;
  const expired = remaining <= 0;

  return (
    <Screen scrollable contentClassName="gap-6">
      <BackHeader title="Tu cupón" fallbackHref="/home" />

      <View className="items-center gap-1">
        <Typography tone="secondary">{voucher.merchantName}</Typography>
        <Typography variant="h2" tone="accent" className="text-center">
          {voucher.discountLabel}
        </Typography>
        <Typography className="text-center">{voucher.promotionTitle}</Typography>
      </View>

      <GlassSurface className={`items-center gap-5 rounded-3xl px-5 py-6 ${expired ? 'opacity-50' : ''}`}>
        {/* El QR necesita fondo claro para que lo lea cualquier escaner. */}
        <View
          className="rounded-2xl bg-platinum p-4"
          accessible
          accessibilityRole="image"
          accessibilityLabel="Código QR del cupón para escanear en el comercio"
        >
          <QRCode value={voucher.qrToken} size={208} color={colors.obsidian} backgroundColor={colors.platinum} ecl="M" />
        </View>

        <View className="items-center gap-1">
          <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
            Código
          </Typography>
          <Typography
            variant="h2"
            selectable
            className="tracking-widest"
            accessibilityLabel={`Código ${voucher.code.split('').join(' ')}`}
          >
            {voucher.code}
          </Typography>
        </View>
      </GlassSurface>

      <View className="items-center gap-1" accessibilityLiveRegion="polite">
        {expired ? (
          <Typography weight="semibold" tone="danger">
            Este cupón venció
          </Typography>
        ) : (
          <Typography weight="semibold" tone="accent">
            Vence en {formatRemaining(remaining)}
          </Typography>
        )}
        <Typography variant="caption" tone="secondary">
          {expired ? 'Venció' : 'Válido hasta'} el {formatPromotionDateTime(voucher.expiresAt)}
        </Typography>
      </View>

      <Typography variant="caption" tone="secondary" className="text-center leading-5">
        Mostrá el QR o el código al pagar en el comercio. Se puede usar una sola vez.
      </Typography>
    </Screen>
  );
}
