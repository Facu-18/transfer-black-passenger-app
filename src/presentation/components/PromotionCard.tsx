import { ChevronRight, Store } from 'lucide-react-native';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { Promotion } from '@/infrastructure/interfaces/promotions';
import { colors } from '@/presentation/theme/colors';
import { formatPromotionDate } from '@/presentation/utils/promotion-dates';

import { GlassSurface } from './GlassSurface';
import { Typography } from './Typography';

/** Stock disponible: `null` es sin tope y no se muestra. */
export function stockLabel(remainingStock: number | null): string | null {
  if (remainingStock === null) return null;
  if (remainingStock <= 0) return 'Agotado';
  return remainingStock === 1 ? 'Queda 1' : `Quedan ${remainingStock}`;
}

/**
 * Logo del comercio. El icono de tienda queda de fondo mientras el logo
 * descarga (y si falla), y el logo aparece con un fundido en vez de saltar.
 */
export function MerchantLogo({ logoUrl, size = 52 }: { logoUrl: string | null; size?: number }) {
  // Se guarda la URL que fallo: si cambia el logo, se vuelve a intentar.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showLogo = logoUrl !== null && failedUrl !== logoUrl;

  return (
    <View
      className="items-center justify-center overflow-hidden rounded-2xl border border-charcoal bg-field"
      style={{ width: size, height: size }}
    >
      <Store size={size * 0.42} color={colors.gold} />
      {showLogo ? (
        <Image
          source={{ uri: logoUrl }}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={200}
          recyclingKey={logoUrl}
          style={{ position: 'absolute', top: 0, left: 0, width: size, height: size }}
          onError={() => setFailedUrl(logoUrl)}
        />
      ) : null}
    </View>
  );
}

/** Beneficio del catalogo: comercio, descuento destacado, stock y vigencia. */
export function PromotionCard({ promotion, onPress }: { promotion: Promotion; onPress: () => void }) {
  const stock = stockLabel(promotion.remainingStock);
  const soldOut = promotion.remainingStock !== null && promotion.remainingStock <= 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${promotion.discountLabel} en ${promotion.merchant.name}: ${promotion.title}`}
      onPress={onPress}
      className="active:opacity-80"
    >
      <GlassSurface className={`flex-row items-center gap-4 rounded-2xl p-4 ${soldOut ? 'opacity-60' : ''}`}>
        <MerchantLogo logoUrl={promotion.merchant.logoUrl} />
        <View className="flex-1 gap-1">
          <Typography variant="caption" tone="secondary" numberOfLines={1}>
            {promotion.merchant.name}
          </Typography>
          <Typography weight="semibold" numberOfLines={2}>
            {promotion.title}
          </Typography>
          <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
            <Typography variant="caption" tone="secondary">
              Hasta el {formatPromotionDate(promotion.validUntil)}
            </Typography>
            {stock ? (
              <Typography variant="caption" weight="semibold" tone={soldOut ? 'danger' : 'accent'}>
                {stock}
              </Typography>
            ) : null}
          </View>
        </View>
        <View className="items-end gap-1">
          <View className="rounded-full border border-gold/40 bg-gold/15 px-3 py-1">
            <Typography variant="caption" weight="bold" tone="accent">
              {promotion.discountLabel}
            </Typography>
          </View>
          {promotion.maxDiscountLabel ? (
            <Typography variant="caption" tone="secondary">
              {promotion.maxDiscountLabel}
            </Typography>
          ) : null}
          <ChevronRight size={18} color={colors.ash} />
        </View>
      </GlassSurface>
    </Pressable>
  );
}
