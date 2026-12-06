import { router } from 'expo-router';
import { Gift, QrCode } from 'lucide-react-native';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { PromotionCard } from '@/presentation/components/PromotionCard';
import { SecondaryButton } from '@/presentation/components/SecondaryButton';
import { Typography } from '@/presentation/components/Typography';
import { usePromotionsCatalog } from '@/presentation/hooks/usePromotionsCatalog';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';
import { colors } from '@/presentation/theme/colors';

/** Espacio que ocupa la barra de navegacion flotante sobre el contenido. */
const TAB_BAR_SPACE = 112;

function CategoryChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className={`min-h-10 justify-center rounded-full border px-4 ${selected ? 'border-gold bg-gold/15' : 'border-charcoal bg-field'}`}
    >
      <Typography variant="caption" weight="semibold" tone={selected ? 'accent' : 'secondary'}>
        {label}
      </Typography>
    </Pressable>
  );
}

/**
 * Pestaña Beneficios: catalogo de beneficios para pasajeros por rubro, y los
 * cupones vigentes que ya se emitieron.
 */
export function BenefitsScreen() {
  const insets = useSafeInsets();
  const { promotions, categories, category, setCategory, vouchers, isLoading, isRefreshing, error, refresh, retry } =
    usePromotionsCatalog();

  return (
    <ScrollView
      className="flex-1 bg-obsidian"
      contentContainerClassName="gap-6 px-5"
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: TAB_BAR_SPACE + insets.bottom }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={colors.gold} />}
    >
      <View className="gap-1">
        <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
          Transfer Black
        </Typography>
        <Typography variant="h2">Beneficios</Typography>
        <Typography tone="secondary">Descuentos en comercios para pasajeros. Obtené tu cupón y mostralo al pagar.</Typography>
      </View>

      {vouchers.length > 0 ? (
        <View className="gap-3">
          <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
            Mis cupones
          </Typography>
          {vouchers.map((voucher) => (
            <Pressable
              key={voucher.id}
              accessibilityRole="button"
              accessibilityLabel={`Ver cupón ${voucher.code} de ${voucher.merchantName}`}
              onPress={() => router.push({ pathname: '/voucher/[voucherId]', params: { voucherId: voucher.id } })}
              className="flex-row items-center gap-3 rounded-2xl border border-gold/40 bg-gold/10 px-4 py-3 active:opacity-80"
            >
              <QrCode size={22} color={colors.gold} />
              <View className="flex-1">
                <Typography weight="semibold" numberOfLines={1}>
                  {voucher.merchantName} · {voucher.discountLabel}
                </Typography>
                <Typography variant="caption" tone="secondary">
                  {voucher.code}
                </Typography>
              </View>
              <Typography variant="caption" weight="semibold" tone="accent">
                Ver
              </Typography>
            </Pressable>
          ))}
        </View>
      ) : null}

      {categories.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2" accessibilityRole="radiogroup">
          <CategoryChip label="Todos" selected={category === null} onPress={() => setCategory(null)} />
          {categories.map((item) => (
            <CategoryChip key={item} label={item} selected={category === item} onPress={() => setCategory(item)} />
          ))}
        </ScrollView>
      ) : null}

      {isLoading ? (
        <View className="items-center py-12">
          <ActivityIndicator color={colors.gold} />
        </View>
      ) : error && promotions.length === 0 ? (
        <View className="items-center gap-4 py-8">
          <Typography tone="danger" className="text-center">
            {error}
          </Typography>
          <SecondaryButton title="Reintentar" onPress={retry} />
        </View>
      ) : promotions.length === 0 ? (
        <View className="items-center gap-3 py-12">
          <Gift size={36} color={colors.ash} />
          <Typography tone="secondary" className="text-center">
            Por ahora no hay beneficios disponibles. Volvé a mirar pronto.
          </Typography>
        </View>
      ) : (
        <View className="gap-3">
          {promotions.map((promotion) => (
            <PromotionCard
              key={promotion.id}
              promotion={promotion}
              onPress={() => router.push({ pathname: '/benefits/[promotionId]', params: { promotionId: promotion.id } })}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}
