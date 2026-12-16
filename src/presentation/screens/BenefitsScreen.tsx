import { router } from 'expo-router';
import { Gift, QrCode, Search, SlidersHorizontal, X } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, TextInput, View } from 'react-native';

import type { Promotion } from '@/infrastructure/interfaces/promotions';
import { PromotionCard } from '@/presentation/components/PromotionCard';
import { PhotoBanner } from '@/presentation/components/PhotoBanner';
import { PromotionFiltersSheet } from '@/presentation/components/PromotionFiltersSheet';
import { SecondaryButton } from '@/presentation/components/SecondaryButton';
import { Typography } from '@/presentation/components/Typography';
import { usePromotionsCatalog } from '@/presentation/hooks/usePromotionsCatalog';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';
import { colors } from '@/presentation/theme/colors';
import { MAX_FONT_SCALE } from '@/presentation/theme/font-scale';

/** Espacio que ocupa la barra de navegacion flotante sobre el contenido. */
const TAB_BAR_SPACE = 112;

/**
 * Pestaña Beneficios: catalogo de beneficios para pasajeros con busqueda,
 * filtros (rubro, vencimiento, orden) y scroll infinito, y los cupones
 * vigentes que ya se emitieron.
 */
export function BenefitsScreen() {
  const insets = useSafeInsets();
  const catalog = usePromotionsCatalog();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { filters, activeFilterCount } = catalog;

  const header = (
    <View className="gap-6 pb-3">
      {/* Encabezado con foto de borde a borde (Figma 05.2), pegado a la barra de estado. */}
      <View className="-mx-5">
        <PhotoBanner
          image={require('../../../assets/images/headers/beneficios.jpg')}
          overline="Transfer Black"
          title="Beneficios"
          description="Descuentos en comercios para pasajeros. Obtené tu cupón y mostralo al pagar."
        />
      </View>

      {catalog.vouchers.length > 0 ? (
        <View className="gap-3">
          <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
            Mis cupones
          </Typography>
          {catalog.vouchers.map((voucher) => (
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

      <View className="gap-2">
        <View className="flex-row items-center gap-2">
          <View className="min-h-12 flex-1 flex-row items-center gap-3 rounded-2xl border border-charcoal bg-field px-4">
            <Search size={18} color={colors.ash} />
            <TextInput
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              className="flex-1 font-regular text-sm text-platinum"
              placeholder="Buscar comercio o beneficio"
              placeholderTextColor={colors.ash}
              selectionColor={colors.gold}
              cursorColor={colors.gold}
              accessibilityLabel="Buscar comercio o beneficio"
              autoCorrect={false}
              returnKeyType="search"
              value={filters.query}
              onChangeText={catalog.setQuery}
            />
            {filters.query ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda" hitSlop={8} onPress={() => catalog.setQuery('')}>
                <X size={16} color={colors.ash} />
              </Pressable>
            ) : null}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={activeFilterCount > 0 ? `Filtros, ${activeFilterCount} activos` : 'Filtros'}
            onPress={() => setFiltersOpen(true)}
            className={`h-12 w-12 items-center justify-center rounded-2xl border active:opacity-80 ${
              activeFilterCount > 0 ? 'border-gold bg-gold/15' : 'border-charcoal bg-field'
            }`}
          >
            <SlidersHorizontal size={18} color={activeFilterCount > 0 ? colors.gold : colors.platinum} />
            {activeFilterCount > 0 ? (
              <View className="absolute -right-1.5 -top-1.5 h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1">
                <Typography variant="caption" weight="bold" tone="inverse">
                  {activeFilterCount}
                </Typography>
              </View>
            ) : null}
          </Pressable>
        </View>

        {activeFilterCount > 0 ? (
          <Pressable accessibilityRole="button" onPress={catalog.clearFilters} hitSlop={6} className="self-start">
            <Typography variant="caption" weight="semibold" tone="accent">
              Limpiar filtros
            </Typography>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  const empty = catalog.isLoading ? (
    <View className="items-center py-12">
      <ActivityIndicator color={colors.gold} />
    </View>
  ) : catalog.error ? (
    <View className="items-center gap-4 py-8">
      <Typography tone="danger" className="text-center">
        {catalog.error}
      </Typography>
      <SecondaryButton title="Reintentar" onPress={catalog.retry} />
    </View>
  ) : (
    <View className="items-center gap-3 py-12">
      <Gift size={36} color={colors.ash} />
      <Typography tone="secondary" className="text-center">
        {catalog.isFiltered
          ? 'No encontramos beneficios con esa búsqueda o esos filtros.'
          : 'Por ahora no hay beneficios disponibles. Volvé a mirar pronto.'}
      </Typography>
    </View>
  );

  const footer = catalog.isLoadingMore ? (
    <View className="items-center py-6">
      <ActivityIndicator color={colors.gold} />
    </View>
  ) : catalog.loadMoreError ? (
    <View className="items-center gap-3 py-6">
      <Typography variant="caption" tone="danger" className="text-center">
        {catalog.loadMoreError}
      </Typography>
      <SecondaryButton title="Reintentar" onPress={catalog.loadMore} />
    </View>
  ) : undefined;

  return (
    <View className="flex-1 bg-obsidian">
      {/* Franja con la altura de la barra de estado: al desplazar, nada pasa por debajo. */}
      <View className="bg-obsidian" style={{ height: insets.top }} />
      <FlatList<Promotion>
        // Mientras carga la primera pagina (busqueda o filtros nuevos) se muestra el spinner, no la lista vieja.
        data={catalog.isLoading || catalog.error ? [] : catalog.promotions}
        keyExtractor={(promotion) => promotion.id}
        renderItem={({ item }) => (
          <PromotionCard
            promotion={item}
            onPress={() => router.push({ pathname: '/benefits/[promotionId]', params: { promotionId: item.id } })}
          />
        )}
        ItemSeparatorComponent={() => <View className="h-3" />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        onEndReached={catalog.loadMore}
        onEndReachedThreshold={0.5}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerClassName="px-5"
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={catalog.isRefreshing} onRefresh={catalog.refresh} tintColor={colors.gold} />
        }
      />

      <PromotionFiltersSheet
        visible={filtersOpen}
        filters={{ category: filters.category, expiresWithinDays: filters.expiresWithinDays, sort: filters.sort }}
        categories={catalog.categories}
        onApply={(next) => {
          catalog.applyFilters(next);
          setFiltersOpen(false);
        }}
        onClose={() => setFiltersOpen(false)}
      />
    </View>
  );
}
