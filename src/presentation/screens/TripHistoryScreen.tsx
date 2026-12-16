import { router } from 'expo-router';
import { Car } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, SectionList, View } from 'react-native';

import type { TripHistoryFilter, TripHistoryItem } from '@/infrastructure/interfaces/trips';
import { FINISHED_TRIP_STATUSES } from '@/infrastructure/interfaces/trips';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { PhotoBanner } from '@/presentation/components/PhotoBanner';
import { VisualGradient } from '@/presentation/components/VisualGradient';
import { Skeleton } from '@/presentation/components/Skeleton';
import { TripHistoryCard } from '@/presentation/components/TripHistoryCard';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { useTripHistory } from '@/presentation/hooks/useTripHistory';
import { colors } from '@/presentation/theme/colors';
import { groupTripsBySection } from '@/presentation/utils/trip-history-sections';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';

/** Espacio que ocupa la barra de navegación flotante sobre el contenido, igual que en el Home. */
const TAB_BAR_SPACE = 112;

const FILTERS: { value: TripHistoryFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'scheduled', label: 'Reservados' },
  { value: 'completed', label: 'Completados' },
  { value: 'cancelled', label: 'Cancelados' },
];

const EMPTY_COPY: Record<TripHistoryFilter, string> = {
  all: 'Todavía no hiciste ningún viaje. Tu próximo destino te espera.',
  scheduled: 'No tenés viajes reservados.',
  completed: 'Todavía no tenés viajes completados.',
  cancelled: 'No tenés viajes cancelados.',
};

function FilterChips({ value, onChange }: { value: TripHistoryFilter; onChange: (filter: TripHistoryFilter) => void }) {
  return (
    /*
      Pastillas solo con texto en una fila que se desliza (Figma, vista 17). El
      margen negativo deja que la ultima asome cortada contra el borde de la
      pantalla: asi se nota que hay mas.
    */
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5 grow-0" contentContainerClassName="gap-2 px-5">
      {FILTERS.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={`min-h-10 items-center justify-center overflow-hidden rounded-full border px-3.5 active:opacity-80 ${
              selected ? 'border-gold/45' : 'border-charcoal bg-surface'
            }`}
          >
            {selected ? <VisualGradient tone="tab" /> : null}
            <Typography weight="semibold" tone={selected ? 'accent' : 'secondary'} numberOfLines={1}>
              {option.label}
            </Typography>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function EmptyState({ filter }: { filter: TripHistoryFilter }) {
  return (
    <GlassSurface className="mt-4 items-center gap-4 rounded-2xl px-6 py-10">
      <View className="h-14 w-14 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
        <Car size={26} color={colors.gold} />
      </View>
      <Typography className="text-center" tone="secondary">
        {EMPTY_COPY[filter]}
      </Typography>
      {/* `self-stretch`: con el `items-center` del contenedor, el boton se encogia y cortaba el texto en Android. */}
      {filter === 'all' ? (
        <View className="self-stretch">
          <VIPButton title="Pedir un viaje" onPress={() => router.push('/home')} />
        </View>
      ) : null}
    </GlassSurface>
  );
}

/** Historial de viajes: filtros, scroll infinito, pull to refresh y estado vacío. */
export function TripHistoryScreen() {
  const insets = useSafeInsets();
  const { items, filter, setFilter, isLoading, isLoadingMore, isRefreshing, error, loadMore, refresh, retry } =
    useTripHistory();

  // Se calcula una vez por montaje: alcanza para que "Hoy" / "Ayer" tengan sentido en la sesión.
  const [now] = useState(() => new Date());
  const sections = useMemo(() => groupTripsBySection(items, now), [items, now]);

  const goToTrip = (item: TripHistoryItem) => {
    // Reservado sin activar (todavía `scheduled`): mismo detalle que un viaje
    // terminado, no la pantalla de seguimiento en vivo.
    if (item.status === 'scheduled' || FINISHED_TRIP_STATUSES.includes(item.status)) {
      router.push({ pathname: '/trips/[tripId]', params: { tripId: item.id } });
      return;
    }
    router.push({ pathname: '/trip/[tripId]', params: { tripId: item.id } });
  };

  // Encabezado y filtros se desplazan con la lista: si quedaran fijos, las
  // tarjetas se cortarian de golpe contra el borde inferior de los filtros.
  const header = (
    <View className="gap-4 pb-1">
      {/* Encabezado con foto de borde a borde (Figma 17), pegado a la barra de estado. */}
      <View className="-mx-5">
        <PhotoBanner
          image={require('../../../assets/images/headers/historial.jpg')}
          overline="Transfer Black"
          title="Tus viajes"
          description="Recorridos, pagos y comprobantes."
          actionLabel="Reservar viaje"
          onAction={() => router.push('/reserve')}
        />
      </View>
      <FilterChips value={filter} onChange={setFilter} />
    </View>
  );

  const empty = isLoading ? (
    <View className="mt-4 gap-2.5">
      <Skeleton className="h-32 w-full rounded-2xl" />
      <Skeleton className="h-32 w-full rounded-2xl" />
      <Skeleton className="h-32 w-full rounded-2xl" />
    </View>
  ) : error ? (
    <GlassSurface className="mt-4 gap-4 rounded-2xl px-6 py-10">
      <Typography tone="danger" className="text-center">
        {error}
      </Typography>
      <VIPButton title="Reintentar" onPress={retry} />
    </GlassSurface>
  ) : (
    <EmptyState filter={filter} />
  );

  return (
    <View className="flex-1 bg-obsidian">
      {/* Franja con la altura de la barra de estado: al desplazar, nada pasa por debajo. */}
      <View className="bg-obsidian" style={{ height: insets.top }} />
      <SectionList
        sections={isLoading || (error && items.length === 0) ? [] : sections}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <TripHistoryCard item={item} now={now} onPress={() => goToTrip(item)} />}
        renderSectionHeader={({ section }) => (
          <Typography variant="caption" weight="semibold" tone="secondary" className="bg-obsidian pb-2.5 pt-4 uppercase tracking-wider">
            {section.title}
          </Typography>
        )}
        stickySectionHeadersEnabled={false}
        ItemSeparatorComponent={() => <View className="h-2.5" />}
        ListHeaderComponent={header}
        contentContainerClassName="px-5"
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={colors.gold} colors={[colors.gold]} />
        }
        onEndReachedThreshold={0.4}
        onEndReached={loadMore}
        ListEmptyComponent={empty}
        ListFooterComponent={
          isLoadingMore ? (
            <View className="items-center py-4">
              <ActivityIndicator color={colors.gold} />
            </View>
          ) : error && items.length > 0 ? (
            <View className="items-center gap-3 py-4">
              <Typography tone="danger" variant="caption" className="text-center">
                {error}
              </Typography>
              <Pressable accessibilityRole="button" onPress={retry}>
                <Typography weight="semibold" tone="accent">
                  Reintentar
                </Typography>
              </Pressable>
            </View>
          ) : undefined
        }
      />
    </View>
  );
}
