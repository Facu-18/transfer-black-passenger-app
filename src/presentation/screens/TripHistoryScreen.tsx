import { router } from 'expo-router';
import { Ban, CalendarClock, Car, CircleCheckBig, ListFilter, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';

import type { TripHistoryFilter, TripHistoryItem } from '@/infrastructure/interfaces/trips';
import { FINISHED_TRIP_STATUSES } from '@/infrastructure/interfaces/trips';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { VisualGradient } from '@/presentation/components/VisualGradient';
import { Skeleton } from '@/presentation/components/Skeleton';
import { TripHistoryCard } from '@/presentation/components/TripHistoryCard';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { useTripHistory } from '@/presentation/hooks/useTripHistory';
import { colors } from '@/presentation/theme/colors';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';

/** Espacio que ocupa la barra de navegación flotante sobre el contenido, igual que en el Home. */
const TAB_BAR_SPACE = 112;

const FILTERS: { value: TripHistoryFilter; label: string; icon: LucideIcon }[] = [
  { value: 'all', label: 'Todos', icon: ListFilter },
  { value: 'scheduled', label: 'Reservados', icon: CalendarClock },
  { value: 'completed', label: 'Completados', icon: CircleCheckBig },
  { value: 'cancelled', label: 'Cancelados', icon: Ban },
];

const EMPTY_COPY: Record<TripHistoryFilter, string> = {
  all: 'Todavía no hiciste ningún viaje. Tu próximo destino te espera.',
  scheduled: 'No tenés viajes reservados.',
  completed: 'Todavía no tenés viajes completados.',
  cancelled: 'No tenés viajes cancelados.',
};

function FilterChips({ value, onChange }: { value: TripHistoryFilter; onChange: (filter: TripHistoryFilter) => void }) {
  return (
    <View>
      {/*
        Cuatro pestañas del mismo ancho, con el icono arriba del texto: en fila
        con scroll, "Cancelados" quedaba cortado en el borde y no se notaba que
        habia mas.
      */}
      <View className="flex-row gap-1.5">
        {FILTERS.map((option) => {
          const selected = option.value === value;
          const Icon = option.icon;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
               className={`min-h-12 flex-1 items-center justify-center gap-0.5 overflow-hidden rounded-full border px-1 active:opacity-80 ${
                 selected ? 'border-gold/60 bg-surface' : 'border-charcoal bg-surface/60'
              }`}
            >
              {selected ? <VisualGradient /> : null}
              <Icon size={14} color={selected ? colors.gold : colors.ash} />
              <Typography
                variant="caption"
                weight="semibold"
                tone={selected ? 'accent' : 'secondary'}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {option.label}
              </Typography>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function EmptyState({ filter }: { filter: TripHistoryFilter }) {
  return (
    <GlassSurface className="items-center gap-4 rounded-2xl px-6 py-10">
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

  const goToTrip = (item: TripHistoryItem) => {
    // Reservado sin activar (todavía `scheduled`): mismo detalle que un viaje
    // terminado, no la pantalla de seguimiento en vivo.
    if (item.status === 'scheduled' || FINISHED_TRIP_STATUSES.includes(item.status)) {
      router.push({ pathname: '/trips/[tripId]', params: { tripId: item.id } });
      return;
    }
    router.push({ pathname: '/trip/[tripId]', params: { tripId: item.id } });
  };

  return (
    <View className="flex-1 bg-obsidian px-5" style={{ paddingTop: insets.top + 16 }}>
      <View className="mb-4 gap-1">
        <Typography variant="h2">Tus viajes</Typography>
        <Typography variant="caption" tone="secondary">Recorridos, pagos y comprobantes.</Typography>
      </View>

      <FilterChips value={filter} onChange={setFilter} />

      <View className="mt-4 flex-1">
        {isLoading ? (
          <View className="gap-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </View>
        ) : error && items.length === 0 ? (
          <GlassSurface className="gap-4 rounded-2xl px-6 py-10">
            <Typography tone="danger" className="text-center">
              {error}
            </Typography>
            <VIPButton title="Reintentar" onPress={retry} />
          </GlassSurface>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <TripHistoryCard item={item} now={now} onPress={() => goToTrip(item)} />}
            ItemSeparatorComponent={() => <View className="h-3" />}
            contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={colors.gold} colors={[colors.gold]} />
            }
            onEndReachedThreshold={0.4}
            onEndReached={loadMore}
            ListEmptyComponent={<EmptyState filter={filter} />}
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
        )}
      </View>
    </View>
  );
}
