import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Check, ChevronRight, Download, MessageCircle } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Image, Pressable, ScrollView, View } from 'react-native';

import type { RatingTag, Trip } from '@/infrastructure/interfaces/trips';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { VisualGradient } from '@/presentation/components/VisualGradient';
import { RatingStars } from '@/presentation/components/RatingStars';
import { Skeleton } from '@/presentation/components/Skeleton';
import { Toast } from '@/presentation/components/Toast';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { useDownloadReceipt } from '@/presentation/hooks/useDownloadReceipt';
import { useRateTrip } from '@/presentation/hooks/useRateTrip';
import { useToast } from '@/presentation/hooks/useToast';
import { useTripReceipt } from '@/presentation/hooks/useTripReceipt';
import { useTripStore } from '@/presentation/store/useTripStore';
import { colors } from '@/presentation/theme/colors';
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from '@/presentation/utils/payment-labels';
import { tollIncludedLabel } from '@/presentation/utils/toll-copy';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';

/** Tiempo que se ve el agradecimiento antes de volver al Home. */
const THANKS_DELAY_MS = 1400;
const RECEIPT_SUCCESS = '#34D399';
const RECEIPT_SUCCESS_BG = '#0F2922';

const STAR_LABELS = ['', 'Muy malo', 'Malo', 'Regular', 'Muy bueno', 'Excelente servicio'];

const TAG_OPTIONS: { value: RatingTag; label: string }[] = [
  { value: 'punctuality', label: 'Puntualidad' },
  { value: 'smooth_driving', label: 'Conducción suave' },
  { value: 'clean_vehicle', label: 'Vehículo impecable' },
];

const timeFormatter = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
const kmFormatter = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

/** "35 min de trayecto · 14,2 km recorridos · 09:41 hs", con lo que haya. */
function tripFacts(trip: Trip): string[] {
  const facts: string[] = [];

  if (trip.startedAt && trip.finishedAt) {
    const minutes = Math.max(1, Math.round((trip.finishedAt.getTime() - trip.startedAt.getTime()) / 60_000));
    facts.push(`${minutes} min de trayecto`);
  }
  if (trip.distanceKm !== null) {
    facts.push(`${kmFormatter.format(trip.distanceKm)} km recorridos`);
  }
  if (trip.finishedAt) {
    facts.push(`${timeFormatter.format(trip.finishedAt)} hs`);
  }

  return facts;
}

function ReceiptCard({ trip }: { trip: Trip }) {
  const method = PAYMENT_METHOD_LABELS[trip.paymentMethod] ?? 'Pago';
  const status = trip.paymentStatus ? PAYMENT_STATUS_LABELS[trip.paymentStatus] : null;
  const paid = trip.paymentStatus === 'paid';
  const tolls = tollIncludedLabel(trip.tolls);

  return (
    <>
    <GlassSurface className="gap-4 rounded-2xl p-[18px]">
      <View className="gap-2">
        <View className="gap-1">
          <Typography variant="caption" tone="secondary" className="uppercase tracking-widest">
            Comprobante de pago
          </Typography>
          <Typography variant="caption" tone="secondary">
            No válido como factura
          </Typography>
        </View>
        {/* Fila propia: un medio de pago largo ("Cuenta corporativa · Pagado") no
            entra al lado del titulo sin desbordar la card. */}
        <View className="flex-row items-center gap-1.5 self-start rounded-full border border-charcoal px-2.5 py-1" style={paid ? { backgroundColor: RECEIPT_SUCCESS_BG, borderColor: '#34D39959' } : undefined}>
          {paid ? <Check size={12} color={RECEIPT_SUCCESS} /> : null}
          <Typography variant="caption" weight="semibold" tone="secondary" className="shrink uppercase" style={paid ? { color: RECEIPT_SUCCESS } : undefined}>
            {status ? `${method} · ${status}` : method}
          </Typography>
        </View>
      </View>

      <View className="items-center gap-1 border-b border-charcoal pb-4">
        <Typography variant="caption" tone="secondary" className="uppercase tracking-widest">
          Monto total
        </Typography>
        {/* El elemento de mas peso de la pantalla: lo que se cobro. */}
        <Typography variant="h1" style={{ fontSize: 40, lineHeight: 46 }} accessibilityLabel={`Monto total ${trip.formattedFinalFare ?? trip.formattedFare ?? ''}`}>
          {trip.formattedFinalFare ?? trip.formattedFare ?? '—'}
        </Typography>
        {tolls ? (
          <Typography variant="caption" tone="secondary">
            {tolls}
          </Typography>
        ) : null}
      </View>

      {tripFacts(trip).length > 0 ? (
        <Typography variant="caption" tone="secondary" className="text-center">
          {tripFacts(trip).join('  ·  ')}
        </Typography>
      ) : null}
    </GlassSurface>

    <GlassSurface className="gap-3 rounded-2xl px-4 py-3.5">
       <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">Tu recorrido</Typography>
       <View className="gap-3">
        <View pointerEvents="none" className="absolute bottom-4 left-[9px] top-4 w-px bg-gold/40" />
        <View className="flex-row gap-3">
          <View className="mt-1.5 h-5 w-5 items-center justify-center overflow-hidden rounded-full bg-gold">
            <VisualGradient tone="electrum" />
            <Typography variant="caption" weight="bold" tone="inverse">A</Typography>
          </View>
          <View className="flex-1">
            <Typography variant="caption" tone="secondary" className="uppercase tracking-widest">
              Origen
            </Typography>
            <Typography weight="semibold">{trip.pickup?.address ?? '—'}</Typography>
          </View>
        </View>
        {trip.stops.map((stop, index) => (
          <View key={index} className="flex-row gap-3">
            <View className="mt-1.5 h-5 w-5 items-center justify-center rounded-full border border-gold bg-obsidian">
              <Typography variant="caption" weight="semibold" tone="accent">{index + 1}</Typography>
            </View>
            <View className="flex-1">
              <Typography variant="caption" tone="secondary" className="uppercase tracking-widest">
                {`Parada ${index + 1}`}
              </Typography>
              <Typography weight="semibold">{stop.address}</Typography>
            </View>
          </View>
        ))}
        <View className="flex-row gap-3">
          <View className="mt-1.5 h-5 w-5 items-center justify-center rounded-full bg-platinum">
            <Typography variant="caption" weight="bold" tone="inverse">B</Typography>
          </View>
          <View className="flex-1">
            <Typography variant="caption" tone="secondary" className="uppercase tracking-widest">
              Destino
            </Typography>
            <Typography weight="semibold">{trip.dropoff?.address ?? '—'}</Typography>
          </View>
        </View>
      </View>

    </GlassSurface>
    </>
  );
}

/**
 * Recibo del viaje terminado y calificacion del chofer.
 *
 * Se llega con `router.replace` desde el seguimiento: "atras" no vuelve al mapa.
 * Al calificar u omitir se limpia el viaje en armado y se vuelve al Home.
 */
export function ReceiptScreen() {
  const { tripId: tripIdParam } = useLocalSearchParams<{ tripId?: string }>();
  const tripId = tripIdParam ?? null;
  const insets = useSafeInsets();

  const { trip, isLoading, error, retry } = useTripReceipt(tripId);
  const resetTrip = useTripStore((state) => state.resetTrip);

  const goHome = useCallback(() => {
    resetTrip();
    router.dismissTo('/home');
  }, [resetTrip]);

  const { toast, show: showToast } = useToast();
  const [isLeaving, setIsLeaving] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
    },
    [],
  );

  // El aviso vive en esta pantalla: se muestra un instante y recien despues se vuelve al Home.
  const handleRated = useCallback(() => {
    setIsLeaving(true);
    showToast('¡Gracias por calificar!');
    leaveTimer.current = setTimeout(goHome, THANKS_DELAY_MS);
  }, [goHome, showToast]);

  const { stars, selectStars, tags, toggleTag, submit, isSubmitting } = useRateTrip(tripId, { onRated: handleRated });
  const { download, isDownloading, error: downloadError } = useDownloadReceipt();

  // "Atras" en Android equivale a omitir: no hay pantalla previa a la que volver.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        goHome();
        return true;
      });
      return () => subscription.remove();
    }, [goHome]),
  );

  if (!tripId) {
    return <Redirect href="/home" />;
  }

  const alreadyRated = trip?.ratingGiven !== null && trip?.ratingGiven !== undefined;
  const driver = trip?.driver ?? null;

  return (
    <View className="flex-1 bg-obsidian">
      <ScrollView
        contentContainerClassName="gap-4 px-5"
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 20 }}
      >
        <View className="items-center gap-3">
          <View className="h-16 w-16 items-center justify-center rounded-full border" style={{ borderColor: '#34D39980', backgroundColor: RECEIPT_SUCCESS_BG }}>
            <Check size={30} color={RECEIPT_SUCCESS} />
          </View>
          <Typography variant="h2" className="text-center">
            Viaje completado
          </Typography>
          <Typography variant="caption" tone="secondary" className="text-center uppercase tracking-widest">
            Transfer Black · Servicio privado
          </Typography>
        </View>

        {isLoading ? (
          <View className="gap-4">
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </View>
        ) : error || !trip ? (
          <View className="gap-4">
            <Typography tone="danger" className="text-center">
              {error ?? 'No pudimos cargar el comprobante.'}
            </Typography>
            <VIPButton title="Reintentar" onPress={() => void retry()} />
          </View>
        ) : (
          <>
            <ReceiptCard trip={trip} />

            {/* Lejos de "Omitir": en el pie quedaban pegados y se descargaba sin querer. */}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isDownloading }}
              disabled={isDownloading}
              onPress={() => void download(trip)}
              hitSlop={4}
              className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl border border-gold/40 active:opacity-80"
            >
              {isDownloading ? (
                <ActivityIndicator size="small" color={colors.gold} />
              ) : (
                <Download size={14} color={colors.gold} />
              )}
              <Typography variant="caption" weight="semibold" tone="accent">
                {isDownloading ? 'Generando comprobante…' : 'Descargar comprobante en PDF'}
              </Typography>
            </Pressable>
            {downloadError ? (
              <Typography variant="caption" tone="danger" className="text-center">
                {downloadError}
              </Typography>
            ) : null}

            <GlassSurface className="gap-5 rounded-2xl p-5">
              <View className="flex-row items-center gap-3 border-b border-charcoal pb-4">
                {driver?.avatarUrl ? (
                  <Image source={{ uri: driver.avatarUrl }} className="h-12 w-12 rounded-full" />
                ) : (
                  <View className="h-12 w-12 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
                    <Typography weight="bold" tone="accent">
                      {driver?.initials ?? '—'}
                    </Typography>
                  </View>
                )}
                <View className="flex-1">
                  <Typography variant="bodyLarge" weight="bold">
                    {driver?.displayName ?? 'Tu chofer'}
                  </Typography>
                  {trip.vehicle ? (
                    <Typography variant="caption" tone="secondary" numberOfLines={1}>
                      {trip.vehicle.name} · Chofer VIP
                    </Typography>
                  ) : null}
                </View>
                {trip.driverId ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Chat con tu chofer"
                    hitSlop={8}
                    onPress={() => router.push({ pathname: '/chat/[tripId]', params: { tripId } })}
                    className="h-10 w-10 items-center justify-center rounded-full bg-charcoal active:opacity-80"
                  >
                    <MessageCircle size={18} color={colors.platinum} />
                  </Pressable>
                ) : null}
              </View>

              {alreadyRated ? (
                <View className="items-center gap-3">
                  <Typography weight="semibold">¡Gracias por calificar!</Typography>
                  <RatingStars value={trip.ratingGiven ?? 0} size={28} />
                </View>
              ) : (
                <View className="items-center gap-4">
                  <Typography variant="h2" className="text-center">¿Cómo calificarías tu experiencia?</Typography>
                  <RatingStars value={stars} onChange={selectStars} />
                  <Typography weight="semibold" tone={stars > 0 ? 'accent' : 'secondary'}>
                    {stars > 0 ? `${STAR_LABELS[stars]} · ${stars}.0` : 'Tocá una estrella'}
                  </Typography>

                  <View className="flex-row flex-wrap justify-center gap-2">
                    {TAG_OPTIONS.map((tag) => {
                      const selected = tags.includes(tag.value);
                      return (
                        <Pressable
                          key={tag.value}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: selected }}
                          onPress={() => toggleTag(tag.value)}
                          className={`flex-row items-center gap-1.5 rounded-lg border px-3 py-2 active:opacity-80 ${
                            selected ? 'border-gold/60 bg-gold/15' : 'border-charcoal bg-field'
                          }`}
                        >
                          {selected ? <Check size={13} color={colors.gold} /> : null}
                          <Typography variant="caption" weight="medium" tone={selected ? 'accent' : 'secondary'}>
                            {tag.label}
                          </Typography>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}
            </GlassSurface>
          </>
        )}
      </ScrollView>

      <View className="gap-3 border-t border-charcoal px-5 pt-4" style={{ paddingBottom: insets.bottom + 12 }}>
        {alreadyRated || error ? (
          <VIPButton title="Volver al inicio" onPress={goHome} />
        ) : (
          <>
            <VIPButton
              title="Calificar y finalizar"
              trailingIcon={ChevronRight}
              loading={isSubmitting || isLeaving}
              disabled={stars === 0 || !trip || isLeaving}
              onPress={() => void submit()}
            />
            <Pressable accessibilityRole="button" hitSlop={8} onPress={goHome} disabled={isSubmitting || isLeaving} className="items-center">
              <Typography tone="secondary" weight="medium">
                Omitir
              </Typography>
            </Pressable>
          </>
        )}
      </View>

      <Toast toast={toast} bottomOffset={180} />
    </View>
  );
}
